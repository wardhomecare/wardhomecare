type OfficeMail = {
  kind?: 'note' | 'application';
  subject: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  company?: string;
  openedAt?: number;
  application?: unknown;
};

/** Sends a note through the site’s mail route. Nothing is stored on this website. */
export async function sendOfficeEmail(note: OfficeMail) {
  let response: Response;
  try {
    response = await fetch('/api/office-mail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(note),
    });
  } catch {
    throw new Error('The message could not be sent.');
  }

  const body = (await response.json().catch(() => ({}))) as { copySent?: boolean; error?: string };
  if (!response.ok) throw new Error(body.error || 'The message could not be sent.');
  return { copySent: body.copySent === true };
}
