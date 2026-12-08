type Turn = { role: 'user' | 'office'; text: string };

/** Asks the office guide. The question is not stored on this website. */
export async function askTheOffice(question: string, history: Turn[]) {
  let response: Response;
  try {
    response = await fetch('/api/office-guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ question, history }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    throw new Error('The office guide could not answer just now.');
  }

  const body = (await response.json().catch(() => ({}))) as { answer?: string; error?: string };
  if (!response.ok || !body.answer) {
    throw new Error(body.error || 'The office guide could not answer just now.');
  }
  return body.answer;
}
