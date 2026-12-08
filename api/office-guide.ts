import { answerOfficeQuestion } from './office-answer';

export const maxDuration = 30;

type GuideResponse = {
  status: (code: number) => { json: (body: unknown) => void };
  setHeader: (name: string, value: string) => void;
};

export default async function handler(req: { method?: string; body?: unknown }, res: GuideResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  try {
    const result = await answerOfficeQuestion(req.body, {
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL,
    });
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: 'The office guide could not answer just now.' });
  }
}
