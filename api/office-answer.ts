import { OFFICE_KNOWLEDGE } from './office-knowledge';

const MODEL = 'gemini-3.5-flash';
const FALLBACK =
  'I do not have that detail. You can call the office at 669-204-4551, or write through the Contact us page. If someone is in danger now, call 911.';

type Turn = { role: 'user' | 'office'; text: string };

type GuideEnv = { apiKey?: string; model?: string };

type GeminiBody = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

function clean(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F]/g, ' ').replace(/[ ]{2,}/g, ' ').trim().slice(0, max);
}

function parseTurns(value: unknown): Turn[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-6)
    .map((item) => {
      const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      const role = record.role === 'office' ? 'office' : record.role === 'user' ? 'user' : '';
      const text = clean(record.text, 700);
      return role && text ? { role, text } : null;
    })
    .filter((item): item is Turn => item !== null);
}

function answerText(payload: unknown) {
  const body = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const candidates = Array.isArray(body.candidates) ? body.candidates : [];
  const first = candidates[0] && typeof candidates[0] === 'object' ? (candidates[0] as Record<string, unknown>) : {};
  const content = first.content && typeof first.content === 'object' ? (first.content as Record<string, unknown>) : {};
  const parts = Array.isArray(content.parts) ? content.parts : [];
  const text = parts
    .map((part) => {
      if (!part || typeof part !== 'object') return '';
      const record = part as Record<string, unknown>;
      if (record.thought === true) return '';
      return typeof record.text === 'string' ? record.text.trim() : '';
    })
    .filter(Boolean)
    .join('\n')
    .trim();
  return text.slice(0, 1200);
}

export async function answerOfficeQuestion(
  input: unknown,
  env: GuideEnv,
): Promise<{ status: number; body: { answer?: string; error?: string } }> {
  const body = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const question = clean(body.question, 700);
  if (question.length < 2) return { status: 400, body: { error: 'Enter a question.' } };

  const apiKey = env.apiKey?.trim();
  if (!apiKey) return { status: 503, body: { error: 'The office guide is not available right now.' } };

  const history = parseTurns(body.history);
  const transcript = [
    ...history.map((turn) => `${turn.role === 'user' ? 'Person' : 'Office'}: ${turn.text}`),
    `Person: ${question}`,
  ].join('\n');

  let response: GeminiBody;
  try {
    response = (await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.model?.trim() || MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: [
                  'You are the Ward Home Care office guide on the public website.',
                  'Answer only from the facts below. If the facts do not cover the question, say you do not have that detail and give the office phone 669-204-4551 and the Contact us page.',
                  'Do not invent statistics, wait times, testimonials, medical advice, diagnoses, bed availability, or a promise of a job or placement.',
                  'Do not call Ward Home Care an Adult Foster Home.',
                  'Do not mention whcwebsite2027@gmail.com.',
                  'If someone is in danger now, say to call 911.',
                  'If the question is a mental health crisis, say Ward Home Care is not a crisis center, give 988, and say to text HOME to 741741.',
                  'If the question is about suspected abuse, give 1-855-503-SAFE (7233) and say the person does not have to contact Ward Home Care first.',
                  'Write a short answer in plain sentences. No headings.',
                  '',
                  OFFICE_KNOWLEDGE,
                ].join('\n'),
              },
            ],
          },
          contents: [{ role: 'user', parts: [{ text: transcript }] }],
        }),
      } as RequestInit,
    )) as GeminiBody;
  } catch (error) {
    console.error(error);
    return { status: 200, body: { answer: FALLBACK } };
  }

  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    const message = detail && typeof detail === 'object' && 'error' in detail ? JSON.stringify(detail).slice(0, 300) : '';
    console.error('Gemini refused the question', response.status, message);
    return { status: 200, body: { answer: FALLBACK } };
  }

  const answer = answerText(await response.json());
  return { status: 200, body: { answer: answer || FALLBACK } };
}
