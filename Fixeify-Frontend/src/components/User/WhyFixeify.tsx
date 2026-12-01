import { ReactNode, useEffect, useRef, useState } from "react";
import { UserCheck, CalendarCheck, MessageCircle, ShieldCheck, Lock, LockOpen, BadgeCheck, Star, Wrench, type LucideIcon } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  MotionConfig,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.45, delay: index * 0.1, ease: "easeOut" as const },
});

const cardHover =
  "transition-[scale,box-shadow,border-color] duration-300 ease-out hover:scale-[1.02] hover:shadow-lg";

// Steps through a little story on a loop, holding each step for its duration. It only runs while
// the snippet is on screen, and with reduced motion it stays on the final step without moving.
// Every snippet reserves space for all of its states, so stepping never changes the page layout.
const useStoryLoop = (durations: number[]) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduceMotion = !!useReducedMotion();
  const finalStep = durations.length - 2;
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduceMotion || !inView) return;
    const timer = window.setTimeout(() => setStep((s) => (s + 1) % durations.length), durations[step]);
    return () => window.clearTimeout(timer);
  }, [step, inView, reduceMotion, durations]);

  return { ref, step: reduceMotion ? finalStep : step, reduceMotion };
};

const caption = { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 } };

// ---------------------------------------------------------------------------
// No double-booking: you pick a slot, it locks to you, and nobody else can take it
// ---------------------------------------------------------------------------

const SLOT_TIMES = ["09:00 – 10:00", "10:00 – 11:00", "11:00 – 12:00", "14:00 – 15:00", "16:00 – 17:00"];
// You browse the open slots (the white highlight passes over 10:00), pick 11:00 (open padlock),
// confirm so the padlock snaps shut, then it settles as "Your slot"; someone else tries it and
// the lock holds, and they take 14:00 instead
const SLOT_STORY = [1400, 1400, 1000, 1500, 1800, 1800, 1600, 2000, 500];
const SLOT_CAPTIONS = [
  "Slots open for tomorrow",
  "09:00 just got booked",
  "Choosing a time…",
  "11:00 selected",
  "You booked 11:00, it's locked to you",
  "Someone else tried 11:00, still yours",
  "They booked 14:00 instead",
  "They booked 14:00 instead",
  "",
];
const LOCK_STEP = 4;

// "browsing" is the highlight passing over a slot; "selected" is the slot you picked (open
// padlock); "locked" is the brief moment the padlock snaps shut; "mine" is how it settles after
type SlotState = "available" | "browsing" | "selected" | "booked" | "locked" | "mine";
const slotStateAt = (index: number, step: number): SlotState => {
  if (step >= 8) return "available";
  if (index === 0 && step >= 1) return "booked";
  if (index === 1 && step === 2) return "browsing";
  if (index === 2 && step === 3) return "selected";
  if (index === 2 && step === LOCK_STEP) return "locked";
  if (index === 2 && step > LOCK_STEP) return "mine";
  if (index === 3 && step >= 6) return "booked";
  return "available";
};

const slotStyles: Record<SlotState, string> = {
  mine: "bg-white text-[#032B44] font-medium shadow",
  locked: "bg-white text-[#032B44] font-medium shadow",
  selected: "bg-white text-[#032B44] font-medium shadow",
  browsing: "bg-white text-[#032B44] shadow",
  available: "bg-white/10 text-sky-100/80",
  booked: "bg-white/[0.04] text-sky-100/35",
};

const slotLabel: Record<SlotState, string> = {
  mine: "Your slot",
  locked: "Locked",
  selected: "Selected",
  browsing: "Available",
  available: "Available",
  booked: "Booked",
};

const SlotsPreview = () => {
  const { ref, step } = useStoryLoop(SLOT_STORY);
  return (
    <div ref={ref} aria-hidden="true">
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-sky-100/60">Tomorrow</p>
      <ul className="space-y-2.5">
        {SLOT_TIMES.map((time, index) => {
          const state = slotStateAt(index, step);
          // The one success moment: green ring and a single vibration as the padlock snaps shut
          const locking = state === "locked";
          return (
            <motion.li
              key={time}
              animate={locking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={locking ? { duration: 0.45, delay: 0.4 } : { duration: 0.2 }}
              className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm ring-2 transition-[background-color,color,box-shadow] duration-300 ${slotStyles[state]} ${
                locking ? "ring-emerald-400" : "ring-transparent"
              }`}
            >
              <span className="relative">
                {time}
                <motion.span
                  className="absolute left-0 right-0 top-1/2 h-px origin-left bg-sky-100/40"
                  initial={false}
                  animate={{ scaleX: state === "booked" ? 1 : 0 }}
                  transition={{ duration: 0.35 }}
                />
              </span>
              <span className="relative flex items-center gap-1.5 text-xs">
                {/* Open padlock when picked; on booking it presses down and snaps shut */}
                {(state === "selected" || state === "locked") && (
                  <span className="relative inline-grid h-3.5 w-3.5 place-items-center">
                    <AnimatePresence initial={false} mode="popLayout">
                      {state === "selected" ? (
                        <motion.span
                          key="open"
                          className="inline-flex"
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.7, y: 2 }}
                          transition={{ duration: 0.2 }}
                        >
                          <LockOpen className="h-3.5 w-3.5" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="closed"
                          className="inline-flex text-emerald-600"
                          initial={{ opacity: 0, scale: 1.3, y: -3 }}
                          animate={{ opacity: 1, scale: [1.3, 0.85, 1], y: 0 }}
                          transition={{ duration: 0.45, ease: "easeOut" }}
                        >
                          <Lock className="h-3.5 w-3.5" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                )}
                <span className={state === "locked" ? "font-medium text-emerald-600" : ""}>{slotLabel[state]}</span>
              </span>
            </motion.li>
          );
        })}
      </ul>
      <div className="relative mt-4 h-5 text-sm text-sky-100/80">
        <AnimatePresence mode="wait">
          <motion.p key={SLOT_CAPTIONS[step]} {...caption} transition={{ duration: 0.25 }} className="absolute inset-0">
            {SLOT_CAPTIONS[step]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Verified pros: the name types in, the pro's "about" line appears, then the badge is applied
// ---------------------------------------------------------------------------

const PRO_NAME = "Electrician";
const PRO_ABOUT = "10+ years with wiring, switchboards and lighting. Fully insured.";
// typing, about line, badge (hold), reset
const VERIFIED_STORY = [PRO_NAME.length * 85 + 300, 900, 2600, 450];
const BADGE_STEP = 2;

// The Verified and Chat snippets sit side by side, so they share a height
const SNIPPET_MIN_HEIGHT = "min-h-[8.75rem]";

const VerifiedPreview = () => {
  const { ref, step, reduceMotion } = useStoryLoop(VERIFIED_STORY);
  const [typed, setTyped] = useState(0);

  // Type the name one letter at a time during the first step
  useEffect(() => {
    if (reduceMotion) return;
    if (step !== 0) return;
    setTyped(0);
    const timer = window.setInterval(() => setTyped((n) => (n >= PRO_NAME.length ? n : n + 1)), 85);
    return () => window.clearInterval(timer);
  }, [step, reduceMotion]);

  const resetting = step === VERIFIED_STORY.length - 1;
  const shownName = reduceMotion || step > 0 ? PRO_NAME : PRO_NAME.slice(0, typed);
  const verified = step === BADGE_STEP;

  return (
    <div ref={ref} className={`rounded-xl bg-white p-3 shadow-sm dark:bg-gray-900/40 ${SNIPPET_MIN_HEIGHT}`} aria-hidden="true">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#032B44]/10 text-[#032B44] dark:bg-sky-400/10 dark:text-sky-300">
          <UserCheck className="h-5 w-5" />
        </div>
        <motion.div className="min-w-0 flex-1" animate={{ opacity: resetting ? 0 : 1 }} transition={{ duration: 0.3 }}>
          <p className="h-5 text-sm font-medium text-gray-900 dark:text-gray-100">
            {shownName}
            {step === 0 && !reduceMotion && <span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-gray-700 dark:bg-gray-200" />}
          </p>
          <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> 4.8 · 2.1 km away
          </p>
        </motion.div>
        <motion.span
          animate={verified ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
          transition={verified ? { type: "spring", stiffness: 420, damping: 15 } : { duration: 0.2 }}
          className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
        >
          <BadgeCheck className="h-3.5 w-3.5" /> Verified
        </motion.span>
      </div>

      {/* The pro's "about" line, like on their profile */}
      <motion.p
        className="mt-3 border-t border-gray-100 pt-3 text-xs leading-relaxed text-gray-600 dark:border-gray-700 dark:text-gray-400"
        animate={step >= 1 && !resetting ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
        transition={{ duration: 0.35 }}
      >
        {PRO_ABOUT}
      </motion.p>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Real-time chat: your question, the pro typing, then their reply
// ---------------------------------------------------------------------------

const CHAT_STORY = [600, 900, 1400, 2800, 400];

const TypingDots = () => (
  <span className="flex h-4 items-center gap-1">
    {[0, 1, 2].map((i) => (
      <motion.span
        key={i}
        className="h-1.5 w-1.5 rounded-full bg-gray-400"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
      />
    ))}
  </span>
);

const ChatPreview = () => {
  const { ref, step } = useStoryLoop(CHAT_STORY);
  const showQuestion = step >= 1 && step <= 3;

  return (
    <div ref={ref} className={`rounded-xl bg-white p-3 shadow-sm dark:bg-gray-900/40 ${SNIPPET_MIN_HEIGHT}`} aria-hidden="true">
      <div className="mb-3 flex items-center gap-2 border-b border-gray-100 pb-2.5 dark:border-gray-700">
        <div className="grid h-7 w-7 place-items-center rounded-full bg-[#032B44]/10 text-[#032B44] dark:bg-sky-400/10 dark:text-sky-300">
          <Wrench className="h-3.5 w-3.5" />
        </div>
        <span className="text-xs font-medium text-gray-900 dark:text-gray-100">Electrician</span>
        <span className="ml-auto flex items-center gap-1 text-[0.6875rem] text-emerald-600 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
        </span>
      </div>
      {/* Both rows always take up their space; only their contents fade in and out */}
      <div className="space-y-2">
        <div className="flex h-7 justify-end">
          <motion.p
            animate={showQuestion ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            transition={{ duration: 0.3 }}
            className="rounded-2xl rounded-br-md bg-[#032B44] px-3 py-1.5 text-xs !text-white"
          >
            Can you bring a ladder?
          </motion.p>
        </div>
        <div className="relative h-7">
          <AnimatePresence>
            {step === 2 && (
              <motion.div
                key="typing"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute left-0 top-0 flex h-7 items-center rounded-2xl rounded-bl-md bg-[#EEF3F7] px-3 dark:bg-gray-700"
              >
                <TypingDots />
              </motion.div>
            )}
            {step === 3 && (
              <motion.p
                key="reply"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute left-0 top-0 rounded-2xl rounded-bl-md bg-[#EEF3F7] px-3 py-1.5 text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-100"
              >
                Yes, see you at 11!
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Secure payments: the total counts up, then a PAID stamp lands on the receipt
// ---------------------------------------------------------------------------

// The line items always stay visible, so the receipt is never empty between loops
const QUOTE_STORY = [900, 1100, 2800, 500];
const QUOTE_TOTAL = 1150;

const QuotePreview = () => {
  const { ref, step, reduceMotion } = useStoryLoop(QUOTE_STORY);
  const total = useMotionValue(0);
  const totalText = useTransform(total, (value) => (value < 1 ? "₹ —" : `₹${Math.round(value).toLocaleString("en-IN")}`));

  useEffect(() => {
    if (reduceMotion) {
      total.set(QUOTE_TOTAL);
      return;
    }
    if (step === 1) {
      const controls = animate(total, QUOTE_TOTAL, { duration: 0.9, ease: "easeOut" });
      return () => controls.stop();
    }
    if (step === 0) total.set(0);
  }, [step, reduceMotion, total]);

  const stamped = step === 2;

  return (
    <div ref={ref} className="relative w-full rounded-xl bg-white p-4 text-sm shadow-sm dark:bg-gray-900/40" aria-hidden="true">
      <div className="flex justify-between text-gray-600 dark:text-gray-400">
        <span>Labour</span>
        <span>₹800</span>
      </div>
      <div className="mt-1.5 flex justify-between text-gray-600 dark:text-gray-400">
        <span>Materials</span>
        <span>₹350</span>
      </div>
      <div className="mt-3 flex justify-between border-t border-dashed border-gray-300 pt-3 font-semibold text-gray-900 dark:border-gray-600 dark:text-gray-100">
        <span>Total</span>
        <motion.span className="tabular-nums">{totalText}</motion.span>
      </div>

      {/* Circular rubber stamp over the receipt's empty middle, so it adds no height */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-1/2 grid h-[4.75rem] w-[4.75rem] place-items-center rounded-full border-[3px] border-emerald-500 bg-white/80 text-emerald-600 dark:bg-gray-900/80 dark:text-emerald-400"
        style={{ x: "-50%", y: "-50%" }}
        initial={false}
        animate={stamped ? { opacity: 1, scale: 1, rotate: -14 } : { opacity: 0, scale: 1.8, rotate: -24 }}
        transition={stamped ? { type: "spring", stiffness: 520, damping: 20 } : { duration: 0.25 }}
      >
        <div className="grid h-[3.875rem] w-[3.875rem] place-items-center rounded-full border border-dashed border-emerald-500/70 text-center leading-none">
          <span>
            <span className="block text-base font-extrabold tracking-widest">PAID</span>
            <span className="mt-0.5 block text-[0.5625rem] font-semibold uppercase tracking-wide">via Stripe</span>
          </span>
        </div>
      </motion.div>
    </div>
  );
};

const smallFeatures: Array<{ icon: LucideIcon; title: string; description: string; preview: ReactNode; wide?: boolean }> = [
  {
    icon: UserCheck,
    title: "Verified pros",
    description: "Every professional is reviewed and approved by our team before they can take bookings.",
    preview: <VerifiedPreview />,
  },
  {
    icon: MessageCircle,
    title: "Real-time chat",
    description: "Message your pro directly to share details before they arrive.",
    preview: <ChatPreview />,
  },
  {
    icon: ShieldCheck,
    title: "Secure payments",
    description: "Pay your pro's itemised quote online through Stripe. Nothing is charged when you book.",
    preview: <QuotePreview />,
    wide: true,
  },
];

const WhyFixeify = () => {
  return (
    <section id="why-fixeify" className="scroll-mt-20 container mx-auto px-4 md:px-6 py-12 md:py-16">
      <div className="text-center mb-8 md:mb-10">
        <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-gray-900 dark:!text-white">
          Why people book with Fixeify
        </h2>
        <p className="mt-2 text-gray-600 dark:text-gray-400">Built for bookings you can rely on.</p>
      </div>

      {/* "user" skips the animations for visitors who prefer reduced motion */}
      <MotionConfig reducedMotion="user">
        <div className="grid gap-4 md:gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[auto_auto]">
          {/* Featured: the slot locking that prevents double-booking */}
          <motion.div
            {...reveal(0)}
            className={`sm:col-span-2 lg:col-span-1 lg:row-span-2 flex flex-col justify-between gap-8 rounded-2xl bg-[#032B44] p-7 md:p-8 ring-1 ring-[#032B44] dark:bg-[#0b3550] dark:ring-sky-900 ${cardHover}`}
          >
            <div>
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/10 !text-white">
                <CalendarCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-5 text-xl font-semibold !text-white">No double-booking</h3>
              <p className="mt-2 text-sm leading-relaxed text-sky-100/80">
                Your time slot is locked the moment you book, so nobody else can take it.
              </p>
            </div>

            <SlotsPreview />
          </motion.div>

          {smallFeatures.map(({ icon: Icon, title, description, preview, wide }, index) => (
            <motion.div
              key={title}
              {...reveal(index + 1)}
              className={`group flex gap-6 rounded-2xl border border-transparent bg-[#EEF3F7] p-6 hover:border-[#D5E1EA] dark:bg-gray-800 dark:border-gray-700 dark:hover:border-gray-600 ${cardHover} ${
                wide ? "sm:col-span-2 flex-col md:flex-row md:items-start" : "flex-col"
              }`}
            >
              <div className={wide ? "md:flex-1" : ""}>
                {/* On hover the icon grows slightly */}
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-white text-[#032B44] shadow-sm dark:bg-sky-400/10 dark:text-sky-300">
                  <Icon className="h-5 w-5 transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-semibold text-gray-900 dark:!text-white">{title}</h3>
                <p className={`mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400 ${wide ? "max-w-sm" : ""}`}>{description}</p>
              </div>
              {/* The wide card's receipt sits vertically centred, with equal space above and below */}
              <div className={wide ? "md:w-72 shrink-0 md:self-center" : "mt-auto"}>{preview}</div>
            </motion.div>
          ))}
        </div>
      </MotionConfig>
    </section>
  );
};

export default WhyFixeify;
