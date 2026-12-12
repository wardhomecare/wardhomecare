const SERIF = "Georgia,'Iowan Old Style','Palatino Linotype',Palatino,serif";
const SANS = "'Avenir Next','Segoe UI',Helvetica,Arial,sans-serif";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function prettyDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value.trim();
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
}

function yesNo(value: string) {
  if (value === 'yes') return 'Yes';
  if (value === 'no') return 'No';
  return '';
}

function shown(value: string) {
  const text = value.replace(/\r\n/g, '\n').trim();
  return text || 'None given';
}

type Letter = {
  preheader: string;
  eyebrow: string;
  title: string;
  dek: string;
  intro: string;
  rows: string;
};

function shell({ preheader, eyebrow, title, dek, intro, rows }: Letter) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#ece8e1;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#ece8e1;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece8e1;margin:0;padding:0;">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#f7f4ee;">
        <tr>
          <td style="background:#12110f;padding:40px 36px 34px;">
            <p style="margin:0;font-family:${SANS};font-size:11px;letter-spacing:0.32em;text-transform:uppercase;color:#d4cebe;">${escapeHtml(eyebrow)}</p>
            <p style="margin:18px 0 0;font-family:${SERIF};font-size:42px;line-height:0.95;color:#f3efe6;">${escapeHtml(title)}</p>
            <p style="margin:12px 0 0;font-family:${SERIF};font-style:italic;font-size:20px;line-height:1.3;color:#f3efe6;">${escapeHtml(dek)}</p>
          </td>
        </tr>
        <tr>
          <td style="background:#a8573c;height:4px;font-size:0;line-height:0;">&nbsp;</td>
        </tr>
        <tr>
          <td style="padding:36px 36px 8px;">
            <p style="margin:0;font-family:${SERIF};font-size:18px;line-height:1.55;color:#454137;">${escapeHtml(intro)}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:8px 36px 36px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              ${rows}
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 36px;">
            <div style="height:1px;background:#d4cebe;font-size:0;line-height:0;">&nbsp;</div>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 36px 36px;">
            <p style="margin:0;font-family:${SERIF};font-style:italic;font-size:16px;color:#26231c;">Every Life Deserves a place to Thrive.</p>
            <p style="margin:10px 0 0;font-family:${SANS};font-size:12px;letter-spacing:0.04em;line-height:1.6;color:#5a6858;">Ward Home Care<br>4382 45th Avenue NE, Salem, Oregon<br>669-204-4551</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

function label(text: string) {
  return `<div style="font-family:${SANS};font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#5a6858;">${escapeHtml(text)}</div>`;
}

function value(text: string, accent = false) {
  const empty = !text.trim();
  const color = empty ? '#8a8478' : accent ? '#a8573c' : '#26231c';
  return `<div style="font-family:${SERIF};font-size:18px;line-height:1.45;color:${color};padding-top:5px;white-space:pre-wrap;">${escapeHtml(shown(text))}</div>`;
}

function field(name: string, text: string, accent = false) {
  return `<tr><td colspan="2" style="padding:0 0 20px;">${label(name)}${value(text, accent)}</td></tr>`;
}

function pair(left: [string, string, boolean?], right: [string, string, boolean?]) {
  return `<tr>
    <td width="50%" valign="top" style="padding:0 18px 20px 0;">${label(left[0])}${value(left[1], Boolean(left[2]))}</td>
    <td width="50%" valign="top" style="padding:0 0 20px 18px;">${label(right[0])}${value(right[1], Boolean(right[2]))}</td>
  </tr>`;
}

function section(index: string, title: string) {
  return `<tr><td colspan="2" style="padding:14px 0 16px;">
    <div style="font-family:${SANS};font-size:11px;letter-spacing:0.24em;text-transform:uppercase;color:#a8573c;">${escapeHtml(index)}</div>
    <div style="font-family:${SERIF};font-size:30px;line-height:1.1;color:#12110f;padding-top:4px;">${escapeHtml(title)}</div>
  </td></tr>`;
}

function textBlock(lines: string[]) {
  return lines.filter((line) => line !== '').join('\n');
}

export type NoteLetter = { subject: string; name: string; email: string; phone: string; message: string };

export function officeNoteLetter(note: NoteLetter) {
  const html = shell({
    preheader: `${note.name} wrote about ${note.subject}.`,
    eyebrow: 'Ward Home Care',
    title: 'A note arrived.',
    dek: note.subject,
    intro: 'Someone wrote through the website. Reply to this message to answer them directly.',
    rows: [
      pair(['From', note.name], ['Phone', note.phone]),
      field('Email', note.email),
      field('Message', note.message),
    ].join(''),
  });
  const text = textBlock([
    'A note arrived.',
    note.subject,
    '',
    `From: ${note.name}`,
    `Phone: ${note.phone}`,
    `Email: ${note.email}`,
    '',
    note.message,
    '',
    'Ward Home Care',
    '4382 45th Avenue NE, Salem, Oregon',
    '669-204-4551',
  ]);
  return { html, text };
}

export function visitorNoteLetter(note: NoteLetter) {
  const first = note.name.trim().split(/\s+/)[0] || note.name;
  const html = shell({
    preheader: `We received your note about ${note.subject}.`,
    eyebrow: 'Ward Home Care',
    title: `Thank you, ${first}.`,
    dek: 'The office has your note.',
    intro: 'This is a copy of what you sent. Nothing from this form is stored on the website.',
    rows: [field('Subject', note.subject), field('Phone', note.phone), field('Your message', note.message)].join(''),
  });
  const text = textBlock([
    `Thank you, ${first}.`,
    'The office has your note.',
    '',
    `Subject: ${note.subject}`,
    `Phone: ${note.phone}`,
    '',
    note.message,
    '',
    'Ward Home Care',
    '4382 45th Avenue NE, Salem, Oregon',
    '669-204-4551',
  ]);
  return { html, text };
}

type School = { school: string; subjects: string; degree: string };
type Job = { employer: string; position: string; dates: string; reason: string };
type Reference = { nameAddress: string; phone: string; relationship: string };

export type ApplicationLetter = {
  date: string;
  lastName: string;
  firstName: string;
  middle: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email: string;
  position: string;
  employed: string;
  employerName: string;
  employerAddress: string;
  howLong: string;
  reportDate: string;
  dismissed: string;
  convicted: string;
  abuse: string;
  explain: string;
  schools: School[];
  jobs: Job[];
  references: Reference[];
  skills: string;
  signature: string;
  signatureDate: string;
};

function fullName(application: ApplicationLetter) {
  return [application.firstName, application.middle, application.lastName].filter(Boolean).join(' ');
}

function place(application: ApplicationLetter) {
  return [application.city, [application.state, application.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

function applicationRows(application: ApplicationLetter) {
  const schools = application.schools.filter((item) => item.school || item.subjects || item.degree);
  const jobs = application.jobs.filter((item) => item.employer || item.position || item.dates || item.reason);
  const references = application.references.filter((item) => item.nameAddress || item.phone || item.relationship);
  const employed = yesNo(application.employed);
  const rows = [
    pair(['Applicant', fullName(application)], ['Date', prettyDate(application.date)]),
    pair(['Position', application.position], ['Phone', application.phone]),
    field('Email', application.email),
    section('01', 'Personal'),
    field('Address', [application.address, place(application)].filter(Boolean).join('\n')),
    section('02', 'Employment'),
    pair(
      ['Currently employed', employed],
      ['Can report for work', application.reportDate ? prettyDate(application.reportDate) : ''],
    ),
  ];
  if (application.employed === 'yes') {
    rows.push(field('Current employer', application.employerName));
    rows.push(field('Employer address', application.employerAddress));
    rows.push(field('How long with this employer', application.howLong));
  }
  rows.push(
    pair(
      ['Dismissed or asked to resign', yesNo(application.dismissed), application.dismissed === 'yes'],
      ['Convicted of a crime', yesNo(application.convicted), application.convicted === 'yes'],
    ),
    field('Founded or substantiated for abuse', yesNo(application.abuse), application.abuse === 'yes'),
  );
  if (application.explain.trim()) rows.push(field('Explanation', application.explain));
  rows.push(section('03', 'Education'));
  if (!schools.length) rows.push(field('Schools', ''));
  schools.forEach((item, index) => {
    rows.push(field(`School ${index + 1}`, [item.school, item.subjects, item.degree].filter(Boolean).join('\n')));
  });
  rows.push(section('04', 'Experience'));
  if (!jobs.length) rows.push(field('Previous employment', ''));
  jobs.forEach((item, index) => {
    rows.push(
      field(
        `Position ${index + 1}`,
        [item.employer, [item.position, item.dates].filter(Boolean).join('  |  '), item.reason].filter(Boolean).join('\n'),
      ),
    );
  });
  rows.push(section('05', 'References'));
  if (!references.length) rows.push(field('References', ''));
  references.forEach((item, index) => {
    rows.push(field(`Reference ${index + 1}`, [item.nameAddress, item.phone, item.relationship].filter(Boolean).join('\n')));
  });
  rows.push(section('06', 'Skills and certification'));
  rows.push(field('Additional skills and training', application.skills));
  rows.push(pair(['Signature', application.signature], ['Signed', prettyDate(application.signatureDate)]));
  return rows.join('');
}

export function officeApplicationLetter(application: ApplicationLetter) {
  const name = fullName(application);
  const html = shell({
    preheader: `${name} applied for ${application.position}. The PDF is attached.`,
    eyebrow: 'Ward Home Care',
    title: 'An application.',
    dek: application.position || 'Employment',
    intro: `${name} applied through the website. The same application is attached as a PDF. Reply to this message to write to them directly.`,
    rows: applicationRows(application),
  });
  const text = textBlock([
    'An application arrived.',
    `${name} — ${application.position}`,
    application.email,
    application.phone,
    '',
    'The complete application is attached as a PDF.',
    '',
    'Ward Home Care',
    '4382 45th Avenue NE, Salem, Oregon',
    '669-204-4551',
  ]);
  return { html, text };
}

export function visitorApplicationLetter(application: ApplicationLetter) {
  const first = application.firstName.trim() || 'there';
  const html = shell({
    preheader: 'The office has your employment application. A PDF is attached.',
    eyebrow: 'Ward Home Care',
    title: `Thank you, ${first}.`,
    dek: 'The office has your application.',
    intro: 'A PDF of your application is attached for your records. Nothing from this form is stored on the website.',
    rows: [
      pair(['Position', application.position], ['Signed', prettyDate(application.signatureDate)]),
      field('Sent from', application.email),
    ].join(''),
  });
  const text = textBlock([
    `Thank you, ${first}.`,
    'The office has your application.',
    'A PDF of your application is attached.',
    '',
    `Position: ${application.position}`,
    `Email: ${application.email}`,
    '',
    'Ward Home Care',
    '4382 45th Avenue NE, Salem, Oregon',
    '669-204-4551',
  ]);
  return { html, text };
}
