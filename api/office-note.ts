import { phoneProblem } from './phone';
import { guardWebsiteNote } from './note-guard';
import { buildApplicationPdf, type ApplicationRecord } from './application-pdf';
import {
  officeApplicationLetter,
  officeNoteLetter,
  visitorApplicationLetter,
  visitorNoteLetter,
  type ApplicationLetter,
} from './letter';

const OFFICE_EMAIL = 'whcwebsite2027@gmail.com';
const DEFAULT_FROM = 'Ward Home Care <notes@wardhomecare.org>';

type Note = { subject: string; name: string; email: string; phone: string; message: string };

type MailEnv = { apiKey?: string; from?: string; to?: string };

function cleanLine(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F]/g, ' ').replace(/[ ]{2,}/g, ' ').trim().slice(0, max);
}

function cleanText(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0009\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, max);
}

function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseNote(input: Record<string, unknown>): { note: Note } | { error: string } {
  const subject = cleanLine(input.subject, 180);
  const name = cleanLine(input.name, 160);
  const email = cleanLine(input.email, 180);
  const phone = cleanLine(input.phone, 40);
  const message = cleanText(input.message, 8000);
  if (!subject || !name || !message || !emailOk(email)) {
    return { error: 'Enter a name, email, phone, subject, and message.' };
  }
  const problem = phoneProblem(phone);
  if (problem) return { error: problem };
  return { note: { subject, name, email, phone, message } };
}

function lines<T>(value: unknown, count: number, map: (item: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, count).map((item) => {
    const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return map(record);
  });
}

function parseApplication(input: Record<string, unknown>): { application: ApplicationRecord } | { error: string } {
  const raw = input.application;
  if (!raw || typeof raw !== 'object') return { error: 'Enter a name, email, subject, and message.' };
  const body = raw as Record<string, unknown>;
  const application: ApplicationRecord = {
    date: cleanLine(body.date, 40),
    lastName: cleanLine(body.lastName, 80),
    firstName: cleanLine(body.firstName, 80),
    middle: cleanLine(body.middle, 80),
    address: cleanLine(body.address, 180),
    city: cleanLine(body.city, 80),
    state: cleanLine(body.state, 40),
    zip: cleanLine(body.zip, 20),
    phone: cleanLine(body.phone, 40),
    email: cleanLine(body.email, 180),
    position: cleanLine(body.position, 120),
    employed: cleanLine(body.employed, 8),
    employerName: cleanLine(body.employerName, 160),
    employerAddress: cleanLine(body.employerAddress, 200),
    howLong: cleanLine(body.howLong, 80),
    reportDate: cleanLine(body.reportDate, 40),
    dismissed: cleanLine(body.dismissed, 8),
    convicted: cleanLine(body.convicted, 8),
    abuse: cleanLine(body.abuse, 8),
    explain: cleanText(body.explain, 4000),
    schools: lines(body.schools, 6, (item) => ({
      school: cleanLine(item.school, 160),
      subjects: cleanLine(item.subjects, 160),
      degree: cleanLine(item.degree, 160),
    })),
    jobs: lines(body.jobs, 8, (item) => ({
      employer: cleanLine(item.employer, 160),
      position: cleanLine(item.position, 120),
      dates: cleanLine(item.dates, 80),
      reason: cleanLine(item.reason, 200),
    })),
    references: lines(body.references, 6, (item) => ({
      nameAddress: cleanLine(item.nameAddress, 200),
      phone: cleanLine(item.phone, 40),
      relationship: cleanLine(item.relationship, 80),
    })),
    skills: cleanText(body.skills, 4000),
    signature: cleanLine(body.signature, 160),
    signatureDate: cleanLine(body.signatureDate, 40),
  };
  if (!application.firstName || !application.lastName || !application.position || !emailOk(application.email)) {
    return { error: 'Enter a name, email, subject, and message.' };
  }
  const problem = phoneProblem(application.phone);
  if (problem) return { error: problem };
  for (let index = 0; index < application.references.length; index += 1) {
    const referencePhone = application.references[index]?.phone.trim() ?? '';
    if (!referencePhone) continue;
    const referenceProblem = phoneProblem(referencePhone);
    if (referenceProblem) return { error: `Reference ${index + 1}: ${referenceProblem}` };
  }
  return { application };
}

type MailFetch = {
  ok: boolean;
  status: number;
  text: () => Promise<string>;
};

async function postMail(
  apiKey: string,
  payload: {
    from: string;
    to: string[];
    reply_to: string;
    subject: string;
    html: string;
    text: string;
    attachments?: { filename: string; content: string }[];
  },
) {
  // Vercel's checker types the global Response as an empty object, so the
  // status fields are read through this local shape.
  const response = (await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  } as RequestInit)) as MailFetch;
  if (!response.ok) {
    const detail = await response.text();
    console.error('Resend refused a message', response.status, detail.slice(0, 400));
    return false;
  }
  return true;
}

function fileName(application: ApplicationLetter) {
  const slug = `${application.firstName}-${application.lastName}`.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'Applicant';
  return `Ward-Home-Care-Application-${slug}.pdf`;
}

export async function deliverOfficeNote(
  input: unknown,
  env: MailEnv,
): Promise<{ status: number; body: { ok?: true; copySent?: boolean; error?: string } }> {
  if (!input || typeof input !== 'object') {
    return { status: 400, body: { error: 'Enter a name, email, subject, and message.' } };
  }
  const body = input as Record<string, unknown>;
  const apiKey = env.apiKey?.trim();
  if (!apiKey) return { status: 503, body: { error: 'Mail is not configured.' } };

  const configuredFrom = env.from?.trim() || '';
  const from = !configuredFrom || configuredFrom.includes('onboarding@resend.dev') ? DEFAULT_FROM : configuredFrom;
  const office = env.to?.trim() || OFFICE_EMAIL;
  const kind = body.kind === 'application' ? 'application' : 'note';

  try {
    if (kind === 'application') {
      const parsedApplication = parseApplication(body);
      if ('error' in parsedApplication) return { status: 400, body: { error: parsedApplication.error } };
      const application = parsedApplication.application;
      const pdf = await buildApplicationPdf(application);
      const attachment = { filename: fileName(application), content: Buffer.from(pdf).toString('base64') };
      const officeLetter = officeApplicationLetter(application);
      const visitorLetter = visitorApplicationLetter(application);
      const name = [application.firstName, application.lastName].filter(Boolean).join(' ');
      const delivered = await postMail(apiKey, {
        from,
        to: [office],
        reply_to: application.email,
        subject: `Employment application — ${name}`,
        html: officeLetter.html,
        text: officeLetter.text,
        attachments: [attachment],
      });
      if (!delivered) return { status: 502, body: { error: 'The message could not be sent.' } };
      const copySent = await postMail(apiKey, {
        from,
        to: [application.email],
        reply_to: office,
        subject: 'We received your application',
        html: visitorLetter.html,
        text: visitorLetter.text,
        attachments: [attachment],
      });
      return { status: 200, body: { ok: true, copySent } };
    }

    const parsed = parseNote(body);
    if ('error' in parsed) return { status: 400, body: { error: parsed.error } };
    const note = parsed.note;
    const openedAt = typeof body.openedAt === 'number' ? body.openedAt : Number(body.openedAt);
    const guard = guardWebsiteNote({
      ...note,
      company: typeof body.company === 'string' ? body.company : '',
      openedAt: Number.isFinite(openedAt) ? openedAt : undefined,
    });
    if (guard === 'drop') return { status: 200, body: { ok: true, copySent: false } };
    if (guard === 'rewrite') {
      return { status: 400, body: { error: 'Please write the subject and message in a few ordinary words.' } };
    }
    const officeLetter = officeNoteLetter(note);
    const visitorLetter = visitorNoteLetter(note);
    const delivered = await postMail(apiKey, {
      from,
      to: [office],
      reply_to: note.email,
      subject: `Website note — ${note.subject}`,
      html: officeLetter.html,
      text: officeLetter.text,
    });
    if (!delivered) return { status: 502, body: { error: 'The message could not be sent.' } };
    const copySent = await postMail(apiKey, {
      from,
      to: [note.email],
      reply_to: office,
      subject: 'We received your note',
      html: visitorLetter.html,
      text: visitorLetter.text,
    });
    return { status: 200, body: { ok: true, copySent } };
  } catch (error) {
    console.error(error);
    return { status: 502, body: { error: 'The message could not be sent.' } };
  }
}
