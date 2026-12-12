import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearch } from 'wouter';
import { SEO } from '@/components/SEO';
import { CurveDefs, OrganicSectionTop } from '@/components/home/curves';
import { PageProgress } from '@/components/home/experience';
import { PosterHero } from '@/components/home/PosterHero';
import { RevealText } from '@/components/home/motion';
import { CONTACT } from '@/lib/brand';
import { sendOfficeEmail } from '@/lib/officeMail';
import { phoneProblem } from '@/lib/phone';

const OFFICE_ADDRESS = `${CONTACT.addressLines[0]}, ${CONTACT.addressLines[1]}`;
const OFFICE_MAP_QUERY = encodeURIComponent(OFFICE_ADDRESS);

const IVORY = '#f3efe6';

export default function Connect() {
  return (
    <>
      <SEO
        title="Contact Us"
        description="Contact Ward Home Care or apply to join our team. Main office in Salem, Oregon. Email info@wardhomecare.org."
      />
      <PageProgress />
      <CurveDefs />
      <PosterHero
        label="Contact us"
        folder="contact"
        name="hero"
        alt="Quiet wood-paneled room ready for conversation"
        title={
          <>
            <RevealText immediate>Let’s start</RevealText>
            <RevealText immediate delay={0.12} className="italic text-ivory">
              a conversation.
            </RevealText>
          </>
        }
      />
      <ContactDetails />
      <ConnectForm />
    </>
  );
}

function ContactDetails() {
  return (
    <section id="contact" className="scroll-mt-24 bg-ivory pb-28 pt-6 text-ink lg:pb-36">
      <div className="container-wide grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-moss">Contact us</p>
          <h2 className="mt-4 font-serif text-[clamp(40px,5vw,72px)] leading-[0.95] tracking-tight">
            <RevealText>{CONTACT.director}</RevealText>
            <RevealText delay={0.1} className="italic text-[0.55em]">
              {CONTACT.title}
            </RevealText>
          </h2>
          <p className="mt-4 font-serif text-2xl text-ink-soft">{CONTACT.organization}</p>
          <p className="mt-6 max-w-md text-base font-light leading-relaxed text-ink-soft">
            Reach our team for referrals, questions, or volunteering.
          </p>
        </div>
        <div className="space-y-8 lg:col-span-6 lg:col-start-7">
          <div>
            <p className="font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-moss">Main office</p>
            <p className="mt-3 text-lg font-light leading-relaxed">
              {CONTACT.addressLines[0]}
              <br />
              {CONTACT.addressLines[1]}
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-moss">Cell phone</p>
              <ul className="mt-3 space-y-2 text-base font-light">
                <li>
                  <a className="link-editorial pb-1" href={CONTACT.phoneHref.cellPrimary}>
                    {CONTACT.phones.cellPrimary}
                  </a>
                </li>
                <li>
                  <a className="link-editorial pb-1" href={CONTACT.phoneHref.cellSecondary}>
                    {CONTACT.phones.cellSecondary}
                  </a>
                </li>
              </ul>
              <p className="mt-6 font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-moss">Home phone</p>
              <a className="mt-3 inline-block text-base font-light link-editorial pb-1" href={CONTACT.phoneHref.home}>
                {CONTACT.phones.home}
              </a>
              <p className="mt-6 font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-moss">Home fax</p>
              <p className="mt-3 text-base font-light text-ink-soft">{CONTACT.phones.homeFax}</p>
            </div>
            <div>
              <p className="font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-moss">Email</p>
              <a className="mt-3 inline-block text-lg font-light link-editorial pb-1" href={CONTACT.emailHref}>
                {CONTACT.email}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ConnectForm() {
  const search = useSearch();
  const params = new URLSearchParams(search.replace(/^\?/, ''));
  const presetSubject = params.get('subject') ?? '';
  const presetMessage = params.get('message') ?? '';
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [sentName, setSentName] = useState('');
  const [copySent, setCopySent] = useState(false);
  const [error, setError] = useState('');
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    if (!presetSubject && !presetMessage) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = window.setTimeout(() => {
      document.getElementById('apply')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }, 0);
    return () => window.clearTimeout(frame);
  }, [presetSubject, presetMessage]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get('firstName') || '').trim();
    const lastName = String(data.get('lastName') || '').trim();
    const email = String(data.get('email') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const subject = String(data.get('subject') || '').trim();
    const message = String(data.get('message') || '').trim();
    if (!firstName || !lastName || !email || !subject || !message) return;

    const phoneField = event.currentTarget.elements.namedItem('phone');
    const problem = phoneProblem(phone);
    if (phoneField instanceof HTMLInputElement) phoneField.setCustomValidity(problem);
    if (problem) {
      if (phoneField instanceof HTMLInputElement) phoneField.reportValidity();
      setError(problem);
      setStatus('failed');
      return;
    }

    const name = `${firstName} ${lastName}`;
    setStatus('sending');
    setError('');
    try {
      const result = await sendOfficeEmail({
        kind: 'note',
        subject,
        name,
        email,
        phone,
        message,
        company: String(data.get('company') || ''),
        openedAt,
      });
      setCopySent(result.copySent);
      setSentName(firstName);
      setStatus('sent');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The note could not be sent.');
      setStatus('failed');
    }
  }

  return (
    <section id="apply" className="relative scroll-mt-24 bg-ivory text-ink">
      <OrganicSectionTop fill={IVORY} variant="wave" className="-mt-16 md:-mt-24" />
      <div className="container-wide pb-28 lg:pb-36">
        <div className="relative">
          <div className="h-[22rem] overflow-hidden rounded-[1.5rem] border border-ink/10 sm:h-[26rem] lg:h-[34rem]">
            <iframe
              title={`Map of the Ward Home Care main office at ${OFFICE_ADDRESS}`}
              src={`https://maps.google.com/maps?q=${OFFICE_MAP_QUERY}&z=16&output=embed&iwloc=near`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
            />
          </div>
          <a
            href={`https://maps.google.com/?q=${OFFICE_MAP_QUERY}`}
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-4 left-4 right-4 rounded-[1.15rem] bg-ivory/95 px-5 py-4 shadow-[0_18px_50px_rgba(18,17,15,0.16)] backdrop-blur-md sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-xs"
          >
            <span className="font-sans text-[10px] font-medium uppercase tracking-[0.22em] text-moss">Main office</span>
            <span className="mt-1 block font-serif text-2xl leading-tight tracking-tight">{CONTACT.addressLines[0]}</span>
            <span className="mt-1 block text-sm font-light text-ink-soft">{CONTACT.addressLines[1]}</span>
            <span className="mt-3 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em]">
              Get directions
              <span aria-hidden>→</span>
            </span>
          </a>
        </div>

        <div className="mt-12 grid gap-14 lg:mt-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-moss">
            A note to the office
          </p>
          <h2 className="mt-4 font-serif text-[clamp(40px,5vw,64px)] leading-[0.95] tracking-tight">
            <RevealText>Tell us a little</RevealText>
            <RevealText delay={0.1} className="italic">
              about yourself.
            </RevealText>
          </h2>
          <p className="mt-6 max-w-md text-base font-light leading-relaxed text-ink-soft">
            Use this form for a referral, a question, or volunteering. To apply for work, complete the employment application on the{' '}
            <Link href="/careers" className="link-editorial pb-1">
              Careers
            </Link>{' '}
            page, or call us directly.
          </p>
          <p className="mt-4 text-base font-light">
            Phone:{' '}
            <a className="link-editorial pb-1" href={CONTACT.phoneHref.cellPrimary}>
              {CONTACT.phones.cellPrimary}
            </a>
          </p>
        </div>

        {status === 'sent' ? (
          <div className="lg:col-span-6 lg:col-start-7" role="status">
            <p className="font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-moss">Note sent</p>
            <h3 className="mt-4 font-serif text-4xl leading-tight tracking-tight">Thank you, {sentName}.</h3>
            <p className="mt-4 max-w-xl text-base font-light leading-relaxed text-ink-soft">
              {copySent
                ? 'The office has your note, and a copy was sent to your email. Nothing is stored on this website.'
                : `The office has your note. A copy could not be sent to your email. You can call ${CONTACT.phones.cellPrimary}. Nothing is stored on this website.`}
            </p>
          </div>
        ) : (
        <form
          key={`${presetSubject}|${presetMessage}`}
          onSubmit={onSubmit}
          className="relative space-y-6 lg:col-span-6 lg:col-start-7"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="First Name" name="firstName" required autoComplete="given-name" />
            <Field label="Last Name" name="lastName" required autoComplete="family-name" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Email" name="email" type="email" required autoComplete="email" />
            <Field
              label="Phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              onInput={(event) => event.currentTarget.setCustomValidity(phoneProblem(event.currentTarget.value))}
              onInvalid={(event) => {
                setError(event.currentTarget.validationMessage || phoneProblem(event.currentTarget.value));
                setStatus('failed');
              }}
            />
          </div>
          <Field label="Subject" name="subject" required defaultValue={presetSubject} />
          <div hidden aria-hidden="true">
            <input name="company" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <input type="hidden" name="openedAt" value={openedAt} />
          <label className="block">
            <span className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-moss">
              Message <span className="text-clay">*</span>
            </span>
            <textarea
              name="message"
              required
              rows={6}
              defaultValue={presetMessage}
              className="mt-3 w-full border border-ink/15 bg-transparent px-4 py-3 text-base font-light text-ink outline-none transition-colors focus:border-ink focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-4"
            />
          </label>
          <button
            type="submit"
            disabled={status === 'sending'}
            className="inline-flex items-center justify-center rounded-full bg-ink px-10 py-4 text-[11px] font-medium uppercase tracking-[0.2em] text-paper transition-colors duration-500 hover:bg-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-4 disabled:opacity-60"
          >
            {status === 'sending' ? 'Sending' : 'Submit'}
          </button>
          {status === 'failed' ? (
            <p className="text-sm font-light leading-relaxed text-clay" role="alert">
              {error || `The note could not be sent. Email ${CONTACT.email} or call ${CONTACT.phones.cellPrimary}.`}
            </p>
          ) : null}
          <p className="text-sm font-light leading-relaxed text-ink-soft">
            This sends your note to the office and a copy to your email. Nothing is stored on this website.
          </p>
        </form>
        )}
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  name,
  type = 'text',
  required,
  autoComplete,
  defaultValue,
  inputMode,
  onInput,
  onInvalid,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
  inputMode?: 'tel' | 'email' | 'text';
  onInput?: (event: FormEvent<HTMLInputElement>) => void;
  onInvalid?: (event: FormEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="block">
      <span className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-moss">
        {label} {required ? <span className="text-clay">*</span> : null}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        inputMode={inputMode}
        onInput={onInput}
        onInvalid={onInvalid}
        className="mt-3 w-full border border-ink/15 bg-transparent px-4 py-3 text-base font-light text-ink outline-none transition-colors focus:border-ink focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-4"
      />
    </label>
  );
}
