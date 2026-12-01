import { useLayoutEffect, useRef, useState } from "react";
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform } from "framer-motion";

// Each step gets its own tint so the timeline reads as a progression, ending on green
const steps = [
  {
    image: "/images/steps/search.svg",
    title: "Search",
    description: "Tell us the service you need and where you are. We'll show verified pros within 10 km, each one reviewed by our team before they can take bookings.",
    panel: "bg-sky-50 dark:bg-sky-400/10",
    badge: "bg-sky-600",
  },
  {
    image: "/images/steps/choose.svg",
    title: "Choose a pro",
    description: "Compare pros by rating, reviews and distance. Have a question first? Chat with them in real time before you decide who to book.",
    panel: "bg-violet-50 dark:bg-violet-400/10",
    badge: "bg-violet-600",
  },
  {
    image: "/images/steps/book.svg",
    title: "Book a slot",
    description: "Pick a time slot that suits you, and it's locked so nobody else can take it. No upfront payment, and you can cancel free until the pro accepts.",
    panel: "bg-amber-50 dark:bg-amber-400/10",
    badge: "bg-amber-600",
  },
  {
    image: "/images/steps/pay.svg",
    title: "Pay the quote",
    description: "Your pro sends an itemised quote for the job, so you know exactly what you're paying for. Pay it securely online with Stripe, then rate their work.",
    panel: "bg-emerald-50 dark:bg-emerald-400/10",
    badge: "bg-emerald-600",
  },
];

// Match md:gap-12 and md:max-w-[30rem] on the step rows, so connectors start and end at the
// illustration centres. In rem because the whole UI scales up on very wide screens.
const COLUMN_GAP_REM = 3;
const IMAGE_MAX_REM = 30;

// Faint dot grid so the tinted panels have some texture
const dotTexture = {
  backgroundImage: "radial-gradient(rgba(3, 43, 68, 0.09) 1px, transparent 1px)",
  backgroundSize: "14px 14px",
};

// Curved dashed line from one step's illustration to the next, which fills in solid as the
// visitor scrolls past it (straight and vertical on phones). Drawn in real pixels, not a
// stretched viewBox, so the fill animation stays one continuous line.
const Connector = ({ fromLeft }: { fromLeft: boolean }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0, rem: 16, lg: false });
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const pathLength = reduceMotion ? 1 : scrollYProgress;
  const endDot = useTransform(scrollYProgress, [0.92, 1], [0, 1]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setSize({
        width: el.clientWidth,
        height: el.clientHeight,
        rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
        lg: window.matchMedia("(min-width: 64rem)").matches,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { width: w, height: h, rem, lg } = size;
  // Illustrations sit against the outer edges, so the line spans the full width between them
  // From lg up the illustration column is a fixed 30rem; below that it is half the row, capped
  const imageWidth = lg ? IMAGE_MAX_REM * rem : Math.min((w - COLUMN_GAP_REM * rem) / 2, IMAGE_MAX_REM * rem);
  const leftCentre = imageWidth / 2;
  const rightCentre = w - imageWidth / 2;
  const from = fromLeft ? leftCentre : rightCentre;
  const to = fromLeft ? rightCentre : leftCentre;

  const curve = `M ${from} 0 C ${from} ${h * 0.7}, ${to} ${h * 0.3}, ${to} ${h}`;
  const straight = `M ${w / 2} 0 L ${w / 2} ${h}`;

  const background = "stroke-gray-300 dark:stroke-gray-600";
  const fill = "stroke-[#032B44] dark:stroke-sky-400";

  return (
    <div ref={ref} className="relative h-14 md:h-28" aria-hidden="true">
      {w > 0 && (
        <>
          <svg className="absolute inset-0 md:hidden" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
            <path d={straight} className={background} strokeWidth="2" strokeDasharray="4 7" strokeLinecap="round" fill="none" />
            <motion.path d={straight} className={fill} strokeWidth="3" strokeLinecap="round" fill="none" style={{ pathLength }} />
          </svg>
          <svg className="absolute inset-0 hidden md:block" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
            <path d={curve} className={background} strokeWidth="2" strokeDasharray="4 7" strokeLinecap="round" fill="none" />
            <motion.path d={curve} className={fill} strokeWidth="3" strokeLinecap="round" fill="none" style={{ pathLength }} />
          </svg>
          <motion.span
            className="absolute bottom-0 hidden h-3.5 w-3.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#032B44] ring-4 ring-gray-50 md:block dark:bg-sky-400 dark:ring-gray-900"
            style={{ left: to, opacity: reduceMotion ? 1 : endDot }}
          />
        </>
      )}
    </div>
  );
};

const HowItWorks = () => {
  return (
    // overflow-x-clip: rows start slightly off to the side before sliding in
    <section id="how-it-works" className="scroll-mt-20 overflow-x-clip bg-gray-50 dark:bg-gray-800/40">
      <div className="container mx-auto px-4 md:px-6 pt-8 pb-12 md:pt-10 md:pb-16">
        <div className="text-center mb-8 md:mb-10">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-gray-900 dark:!text-white">How it works</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Four steps, no surprises.</p>
        </div>

        {/* "user" skips the slide-ins for visitors who prefer reduced motion */}
        <MotionConfig reducedMotion="user">
          {/* Same width as the other home sections. On large screens the illustration keeps a fixed
              width at the outer edge and the text sits right beside it, so descriptions fit on one line */}
          <ol>
            {steps.map(({ image, title, description, panel, badge }, index) => {
              const imageOnLeft = index % 2 === 0;
              return (
                <li key={title}>
                  <div className={`grid items-center gap-6 md:grid-cols-2 md:gap-12 lg:gap-16 ${imageOnLeft ? "lg:grid-cols-[30rem_1fr]" : "lg:grid-cols-[1fr_30rem]"}`}>
                    <motion.div
                      initial={{ opacity: 0, x: imageOnLeft ? -32 : 32 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className={`w-full md:max-w-[30rem] ${imageOnLeft ? "md:justify-self-start" : "md:order-2 md:justify-self-end"}`}
                    >
                      <div
                        className={`relative overflow-hidden rounded-2xl border border-gray-200/70 shadow-sm transition-[scale,box-shadow] duration-300 ease-out hover:scale-[1.02] hover:shadow-lg dark:border-gray-700 ${panel}`}
                        style={dotTexture}
                      >
                        <img
                          src={image}
                          alt=""
                          width={320}
                          height={200}
                          loading="lazy"
                          decoding="async"
                          className="w-full aspect-[16/10] object-contain p-4 md:p-6"
                        />
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: imageOnLeft ? 32 : -32 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
                      className={`text-center md:w-full md:max-w-md md:justify-self-center lg:max-w-none ${imageOnLeft ? "md:text-left" : "md:order-1 md:text-right"}`}
                    >
                      <span className={`inline-grid h-9 w-9 place-items-center rounded-full text-sm font-semibold !text-white shadow ${badge}`}>
                        {index + 1}
                      </span>
                      <h3 className="mt-3 text-xl md:text-2xl font-semibold tracking-tight text-gray-900 dark:!text-white">{title}</h3>
                      <p className={`mt-2 max-w-md lg:max-w-xl text-gray-600 dark:text-gray-400 mx-auto md:mx-0 ${imageOnLeft ? "" : "md:ml-auto"}`}>
                        {description}
                      </p>
                    </motion.div>
                  </div>

                  {index < steps.length - 1 && <Connector fromLeft={imageOnLeft} />}
                </li>
              );
            })}
          </ol>
        </MotionConfig>
      </div>
    </section>
  );
};

export default HowItWorks;
