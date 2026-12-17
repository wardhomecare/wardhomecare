import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CAREERS, CONTACT } from '@/lib/brand';
import { askTheOffice } from '@/lib/officeGuide';

const QUESTIONS = [
  {
    question: 'Who does Ward Home Care serve?',
    answer:
      'Ward Home Care, Inc. (WHC) provides 24-hour residential services for adults with intellectual and developmental disabilities (I/DD), including those with co-occurring mental health needs.',
  },
  {
    question: 'Where are your homes located?',
    answer:
      'Our homes are in established Northeast Salem neighborhoods. Specific addresses are shared during the referral process for appropriate placement and admission discussions. The main office is at 4382 45th Avenue NE, Salem, Oregon.',
  },
  {
    question: 'How do referrals and admissions work?',
    answer:
      'Admission decisions are based on individual needs, person preferences, the home’s ability to provide appropriate services, and applicable state requirements. We accept referrals through Marion County IDD.',
  },
  {
    question: 'Do you provide 24-hour staffing?',
    answer: 'Yes. Direct Support Professionals (DSPs) are on-site around the clock with awake overnight coverage.',
  },
  {
    question: 'Are you hiring?',
    answer:
      'Yes. WHC is hiring Direct Support Professionals. The Careers page lists perks, applicant requirements, and the employment application.',
  },
  {
    question: 'How can I contact WHC?',
    answer: `You can reach Executive Director Abraham Zewoldie by email at ${CONTACT.email}, by cell phone at ${CONTACT.phones.cellPrimary} or ${CONTACT.phones.cellSecondary}, by home phone at ${CONTACT.phones.home}, or through the form on the Contact us page.`,
  },
] as const;

type Choice = { label: string; next?: string; href?: string };

type Beat = {
  office: string;
  lines?: readonly string[];
  choices?: Choice[];
  note?: boolean;
  ask?: boolean;
};

const connectHref = (subject: string, message = '') => {
  const params = new URLSearchParams({ subject });
  if (message.trim()) params.set('message', message.trim());
  return `/connect?${params.toString()}#apply`;
};

const BEATS: Record<string, Beat> = {
  start: {
    office: 'How can the office help?',
    choices: [
      { label: 'I’m looking for a home', next: 'home' },
      { label: 'I want to work here', next: 'work' },
      { label: 'I have a question', next: 'questions' },
    ],
  },
  home: {
    office: 'Who are you asking about?',
    choices: [
      { label: 'An adult who needs a home', next: 'home-fit' },
      { label: 'I’m not sure this is the right fit', next: 'home-unsure' },
    ],
  },
  'home-fit': {
    office:
      'Ward Home Care, Inc. (WHC) provides 24-hour residential services for adults with intellectual and developmental disabilities (I/DD), including those with co-occurring mental health needs. Direct Support Professionals (DSPs) are on-site around the clock with awake overnight coverage.',
    choices: [{ label: 'Where are the homes?', next: 'home-where' }],
  },
  'home-where': {
    office: QUESTIONS[1].answer,
    choices: [{ label: 'How does a referral work?', next: 'home-referral' }],
  },
  'home-referral': {
    office: QUESTIONS[2].answer,
    choices: [
      { label: 'Write a referral note', href: connectHref('Referral') },
      { label: 'Read about admissions', href: '/admissions' },
      { label: 'Start over', next: 'start' },
    ],
  },
  'home-unsure': {
    office:
      'The homes serve adults with intellectual and developmental disabilities, including people with co-occurring mental health needs. The office can talk through whether this is the right fit.',
    choices: [
      { label: 'Write to the office', href: connectHref('A question about the right fit') },
      { label: 'Read about admissions', href: '/admissions' },
      { label: 'Start over', next: 'start' },
    ],
  },
  work: {
    office: `${CAREERS.intro} These are the requirements and perks listed on the Careers page.`,
    lines: [...CAREERS.requirements, ...CAREERS.perks],
    choices: [
      { label: 'Open the application', href: '/careers#apply' },
      { label: 'Ask the office about the role', href: connectHref('Careers') },
      { label: 'Start over', next: 'start' },
    ],
  },
  questions: {
    office: 'These are the questions the office already answers.',
    choices: [
      ...QUESTIONS.map((item, index) => ({ label: item.question, next: `answer-${index}` })),
      { label: 'Ask in your own words', next: 'ask' },
    ],
  },
  ask: {
    office: 'Ask in your own words. The answer uses the information published on this site.',
    ask: true,
  },
  reply: {
    office: '',
    choices: [
      { label: 'Ask another question', next: 'ask' },
      { label: 'Write to the office', href: connectHref('A question for the office') },
      { label: 'Start over', next: 'start' },
    ],
  },
  note: {
    office: 'Write it in a sentence or two. This opens the contact form. Nothing is saved on this website.',
    note: true,
  },
};

QUESTIONS.forEach((item, index) => {
  BEATS[`answer-${index}`] = {
    office: item.answer,
    choices: [
      { label: 'Write to the office', href: connectHref(item.question) },
      { label: 'Another question', next: 'questions' },
      { label: 'Start over', next: 'start' },
    ],
  };
});

type Step = { beat: string; choice?: string; office?: string };

const choiceClass =
  'w-full rounded-full border border-ink/15 bg-transparent px-4 py-3 text-left font-serif text-lg leading-tight tracking-tight text-ink transition-colors hover:border-ink hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2';

export function OfficeGuide() {
  const reduce = useReducedMotion() === true;
  const [, navigate] = useLocation();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [open, setOpen] = useState(false);
  const [steps, setSteps] = useState<Step[]>([{ beat: 'start' }]);
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');

  const current = steps[steps.length - 1];
  const beat = BEATS[current.beat];

  useEffect(() => {
    if (!open) {
      if (wasOpen.current) buttonRef.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const panel = panelRef.current;
    const focusable = () =>
      [...(panel?.querySelectorAll<HTMLElement>('button, a[href], textarea') ?? [])].filter(
        (el) => !el.hasAttribute('disabled'),
      );

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('[data-office-choices] button, [data-office-choices] a, textarea')?.focus();
  }, [open, steps]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [steps, open, note]);

  function choose(choice: Choice) {
    if (choice.next === 'start') {
      setSteps([{ beat: 'start' }]);
      setNote('');
      return;
    }
    if (choice.next) {
      setSteps((prev) => {
        const next = [...prev];
        next[next.length - 1] = { ...next[next.length - 1], choice: choice.label };
        next.push({ beat: choice.next! });
        return next;
      });
      return;
    }
    setOpen(false);
  }

  function priorTurns(currentSteps: Step[]) {
    const turns: { role: 'user' | 'office'; text: string }[] = [];
    for (let index = 0; index < currentSteps.length - 1; index += 1) {
      const step = currentSteps[index];
      const next = currentSteps[index + 1];
      if (step.beat === 'ask' && step.choice && next?.beat === 'reply' && next.office) {
        turns.push({ role: 'user', text: step.choice }, { role: 'office', text: next.office });
      }
    }
    return turns.slice(-6);
  }

  async function ask(question: string) {
    setAsking(true);
    setAskError('');
    try {
      const answer = await askTheOffice(question, priorTurns(steps));
      setSteps((prev) => {
        const next = [...prev];
        next[next.length - 1] = { ...next[next.length - 1], choice: question };
        next.push({ beat: 'reply', office: answer });
        return next;
      });
      setNote('');
    } catch {
      setAskError(`The office guide could not answer just now. Call ${CONTACT.phones.cellPrimary}, or write through Contact us.`);
    } finally {
      setAsking(false);
    }
  }

  function back() {
    setSteps((prev) => (prev.length > 1 ? prev.slice(0, -1).map((step, index, all) => (index === all.length - 1 ? { beat: step.beat } : step)) : prev));
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`fixed bottom-5 right-5 z-30 items-center gap-2 rounded-full bg-ink py-2.5 pl-2.5 pr-4 text-paper shadow-[0_16px_40px_rgba(18,17,15,0.28)] transition-colors hover:bg-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-4 ${open ? 'hidden' : 'inline-flex'}`}
        aria-expanded={open}
        aria-controls="office-guide"
        aria-label="Ask the office"
        onClick={() => {
          setSteps([{ beat: 'start' }]);
          setNote('');
          setOpen(true);
        }}
      >
        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-ivory">
          <img src="/images/brand/mark.webp?v=3" alt="" className="h-8 w-8 object-contain" draggable={false} />
        </span>
        <span className="font-sans text-[11px] font-medium uppercase tracking-[0.18em]">Ask</span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            ref={panelRef}
            id="office-guide"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: [0.19, 1, 0.22, 1] }}
            className="fixed inset-0 z-[60] flex flex-col bg-ivory text-ink sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(40rem,calc(100dvh-2.5rem))] sm:w-[26rem] sm:overflow-hidden sm:rounded-[1.5rem] sm:border sm:border-ink/10 sm:shadow-[0_24px_80px_rgba(18,17,15,0.22)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-ink/10 px-5 py-4">
              <div>
                <p id={titleId} className="font-serif text-2xl italic leading-none tracking-tight">
                  The office
                </p>
                <p className="mt-1 font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-moss">A short conversation</p>
              </div>
              <button
                type="button"
                className="rounded-full px-3 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ink/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>

            <div ref={logRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
              {steps.map((step, index) => {
                const item = BEATS[step.beat];
                const isLast = index === steps.length - 1;
                return (
                  <div key={`${step.beat}-${index}`} className="space-y-3">
                    <p className="max-w-[95%] font-serif text-xl leading-snug tracking-tight">{step.office || item.office}</p>
                    {isLast && item.lines ? (
                      <ul className="space-y-1 text-sm font-light leading-relaxed text-ink-soft">
                        {item.lines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    ) : null}
                    {step.choice ? (
                      <p className="ml-auto w-fit max-w-[90%] rounded-full bg-ink px-4 py-2 text-sm font-light text-paper">{step.choice}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div data-office-choices className="max-h-[46%] overflow-y-auto border-t border-ink/10 px-5 py-4">
              {steps.length > 1 ? (
                <button
                  type="button"
                  className="mb-3 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-ink/55 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                  onClick={back}
                >
                  Back
                </button>
              ) : null}
              {beat.ask ? (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const question = note.trim();
                    if (question.length < 2 || asking) return;
                    void ask(question);
                  }}
                >
                  <label className="block">
                    <span className="sr-only">Your question</span>
                    <textarea
                      value={note}
                      onChange={(event) => {
                        setNote(event.target.value.slice(0, 700));
                        setAskError('');
                      }}
                      rows={3}
                      required
                      disabled={asking}
                      placeholder="What would you like to know?"
                      className="w-full border border-ink/15 bg-transparent px-4 py-3 text-base font-light text-ink outline-none focus:border-ink focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-60"
                    />
                  </label>
                  {askError ? (
                    <p className="text-sm font-light leading-relaxed text-clay" role="alert">
                      {askError}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={asking}
                    className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-paper transition-colors hover:bg-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-60"
                  >
                    {asking ? 'One moment' : 'Ask'}
                  </button>
                </form>
              ) : beat.note ? (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const href = connectHref('A question for the office', note);
                    setOpen(false);
                    navigate(href);
                  }}
                >
                  <label className="block">
                    <span className="sr-only">Your note</span>
                    <textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value.slice(0, 500))}
                      rows={3}
                      required
                      className="w-full border border-ink/15 bg-transparent px-4 py-3 text-base font-light text-ink outline-none focus:border-ink focus-visible:ring-2 focus-visible:ring-clay"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-paper transition-colors hover:bg-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
                  >
                    Open the note
                  </button>
                </form>
              ) : (
                <div className="flex flex-col gap-2">
                  {beat.choices?.map((choice) =>
                    choice.href ? (
                      <Link key={choice.label} href={choice.href} onClick={() => setOpen(false)} className={choiceClass}>
                        {choice.label}
                      </Link>
                    ) : (
                      <button key={choice.label} type="button" className={choiceClass} onClick={() => choose(choice)}>
                        {choice.label}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
