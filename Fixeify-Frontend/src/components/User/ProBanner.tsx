import { useNavigate } from "react-router-dom";
import { ArrowRight, Wrench } from "lucide-react";

// Light on purpose: it sits between the dark photo band and the navy footer,
// so a navy banner here would stack too many dark blocks in a row
const ProBanner = () => {
  const navigate = useNavigate();
  return (
    <section className="container mx-auto px-4 md:px-6 pb-12 md:pb-16">
      <div className="relative overflow-hidden rounded-3xl bg-[#EEF3F7] px-6 py-10 md:px-12 md:py-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6 dark:bg-gray-800 dark:ring-1 dark:ring-gray-700">
        {/* Soft decorative circles and a large faint tool icon on the right */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#032B44]/[0.04] dark:bg-white/[0.03]" aria-hidden="true" />
        <div className="pointer-events-none absolute right-24 -bottom-20 h-48 w-48 rounded-full bg-[#032B44]/[0.04] dark:bg-white/[0.03]" aria-hidden="true" />
        <Wrench
          className="pointer-events-none absolute right-6 top-1/2 hidden h-40 w-40 -translate-y-1/2 -rotate-12 text-[#032B44]/[0.06] md:block dark:text-white/[0.05]"
          aria-hidden="true"
        />

        <div className="relative max-w-xl">
          <p className="text-sm font-medium text-[#054569] dark:text-sky-300">For professionals</p>
          <h2 className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight text-[#032B44] dark:!text-white">
            Are you a professional?
          </h2>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            Get bookings from customers near you, set your own availability, and get paid straight to your Fixeify wallet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/become-pro")}
          className="relative inline-flex items-center justify-center gap-2 self-start md:self-auto shrink-0 rounded-xl bg-[#032B44] px-6 py-3 font-medium !text-white shadow-sm hover:bg-[#054569] transition-colors md:mr-28 dark:bg-gray-300 dark:!text-gray-800 dark:hover:bg-gray-500 dark:hover:!text-white"
        >
          Become a provider
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};

export default ProBanner;
