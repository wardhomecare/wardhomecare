import { OFFICE_KNOWLEDGE } from './office-knowledge';

const MODEL = 'gemini-3.5-flash-lite';
const REFUSAL =
  'I can only answer from the information published on this website. Call the office at 669-204-4551, or write through Contact us.';
const UNAVAILABLE =
  'The office guide could not answer just now. Call the office at 669-204-4551, or write through Contact us.';
const CRISIS =
  'Ward Home Care is not a crisis center. Call or text 988, or text HOME to 741741. If someone is in danger now, call 911.';
const ABUSE =
  'To report suspected abuse, call 1-855-503-SAFE (7233). You do not have to contact Ward Home Care first. If someone is in danger now, call 911.';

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

function publishedSafety(question: string) {
  const text = question.toLowerCase();
  if (/\b(suicide|suicidal|kill myself|want to die|end my life|self-harm|self harm)\b/.test(text)) return CRISIS;
  if (/\b(abuse|neglect|exploitation|mandatory reporter)\b/.test(text)) return ABUSE;
  if (/\b(in danger|call 911|emergency now)\b/.test(text)) return 'If someone is in danger now, call 911.';
  return '';
}

function isOnlyGreeting(question: string) {
  const text = question
    .toLowerCase()
    .replace(/[!?.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return /^(hi|hello|hey|yo)( there| everyone)?( how are you( doing)?)?$/.test(text)
    || /^(how are you( doing)?|thanks|thank you( so much)?|good morning|good afternoon|good evening)$/.test(text);
}

function withoutGreeting(answer: string) {
  const stripped = answer
    .replace(/^(hello|hi|hey|good morning|good afternoon|good evening)[!.,\s]+/i, '')
    .replace(/^(i am|i'm) doing well[^.?!]*[.?!]\s*/i, '')
    .replace(/^how can i (assist|help)( you)?( today)?[.?!]?\s*/i, '')
    .trim();
  if (!stripped || /^(how can i|i am here|let me know)/i.test(stripped)) return REFUSAL;
  return stripped;
}

function websiteAnswer(payload: unknown) {
  const text = answerText(payload);
  const json = text.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  try {
    const parsed = JSON.parse(json) as { fromWebsite?: unknown; answer?: unknown };
    if (parsed.fromWebsite !== true) return REFUSAL;
    const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : '';
    return answer ? withoutGreeting(answer) : REFUSAL;
  } catch {
    return text ? withoutGreeting(text) : REFUSAL;
  }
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

  if (isOnlyGreeting(question)) return { status: 200, body: { answer: REFUSAL } };
  const safety = publishedSafety(question);
  if (safety) return { status: 200, body: { answer: safety } };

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
                  'You are the Ward Home Care office guide. Reply only as JSON with two fields: fromWebsite (boolean) and answer (string).',
                  'Set fromWebsite to true only when every sentence in answer comes from the facts below.',
                  'If the person greets you, makes small talk, or asks anything the facts do not cover, set fromWebsite to false and answer to an empty string.',
                  'Do not greet. Do not say hello. Do not say how you are. Do not offer extra help. Do not write poems, jokes, stories, opinions, general knowledge, or advice that is not written in the facts.',
                  'Do not invent statistics, wait times, testimonials, medical advice, diagnoses, bed availability, or a promise of a job or placement.',
                  'Do not call Ward Home Care an Adult Foster Home.',
                  'Do not mention whcwebsite2027@gmail.com.',
                  'Danger, a mental health crisis, and suspected abuse are covered by the facts. Use those facts when the question is about them, including 911, 988, text HOME to 741741, and 1-855-503-SAFE (7233).',
                  'When fromWebsite is true, write a short answer in plain sentences. No headings and no greeting.',
                  '',
                  OFFICE_KNOWLEDGE,
                ].join('\n'),
              },
            ],
          },
          contents: [{ role: 'user', parts: [{ text: transcript }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: 'object',
              properties: {
                fromWebsite: { type: 'boolean' },
                answer: { type: 'string' },
              },
              required: ['fromWebsite', 'answer'],
            },
          },
        }),
      } as RequestInit,
    )) as GeminiBody;
  } catch (error) {
    console.error(error);
    return { status: 200, body: { answer: UNAVAILABLE } };
  }

  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    const message = detail && typeof detail === 'object' && 'error' in detail ? JSON.stringify(detail).slice(0, 900) : '';
    console.error('Gemini refused the question', response.status, message);
    return { status: 200, body: { answer: UNAVAILABLE } };
  }

  return { status: 200, body: { answer: websiteAnswer(await response.json()) } };
}
