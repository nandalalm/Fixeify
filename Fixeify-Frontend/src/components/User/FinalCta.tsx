import { Search } from "lucide-react";
import { getLenis } from "../../hooks/useSmoothScroll";

const focusHeroInput = () => document.getElementById("hero-service")?.focus({ preventScroll: true });

// Takes the visitor back up to the hero search instead of duplicating it
const focusHeroSearch = () => {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(0, { duration: 1.2, onComplete: focusHeroInput });
    return;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  // Focusing during the smooth scroll cancels it in some browsers, so wait for it to finish,
  // and jump the rest of the way if smooth scrolling didn't run (e.g. a background tab)
  window.setTimeout(() => {
    if (window.scrollY > 0) window.scrollTo({ top: 0 });
    focusHeroInput();
  }, 600);
};

// Closing band that reuses the hero photo, so the page ends the way it starts
const FinalCta = () => {
  return (
    <section className="container mx-auto px-4 md:px-6 pb-12 md:pb-16">
     <div className="relative overflow-hidden rounded-3xl bg-neutral-900">
      <img
        src="/images/hero-1280.webp"
        srcSet="/images/hero-768.webp 768w, /images/hero-1280.webp 1280w, /images/hero-1833.webp 1833w"
        sizes="100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/60" aria-hidden="true" />

      <div className="relative px-6 py-16 md:py-24 text-center">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight !text-white">Ready to get it fixed?</h2>
        <p className="mt-3 text-gray-200">Tell us what you need and see verified pros near you.</p>
        <button
          type="button"
          onClick={focusHeroSearch}
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-medium text-[#032B44] shadow-lg hover:bg-gray-100 transition-colors"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Find a professional
        </button>
      </div>
     </div>
    </section>
  );
};

export default FinalCta;
