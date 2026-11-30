import { ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import api from "../../api/axios";
import { fetchNearbyCategoryCounts } from "../../api/proApi";
import { RootState } from "../../store/store";
import { cloudinaryUrl } from "../../utils/cloudinary";
import ChangeLocationModal from "./ChangeLocationModal";

interface Category {
  id: string;
  name: string;
  image: string;
}

type CategoriesResponse = Category[] | { categories?: Category[]; data?: Category[] };

const toCategories = (data: CategoriesResponse): Category[] => {
  if (Array.isArray(data)) return data;
  return data.categories ?? data.data ?? [];
};

const proCountLabel = (count: number) => (count === 1 ? "1 pro nearby" : `${count} pros nearby`);

interface ServiceCardProps {
  category: Category;
  // undefined = no location set (or counts still loading), so no count line is shown
  count?: number;
  countsLoading: boolean;
  onSelect: (category: Category) => void;
}

const ServiceCard = ({ category, count, countsLoading, onSelect }: ServiceCardProps) => {
  const unavailable = count === 0;
  const src = category.image || "/placeholder.svg";
  return (
    <button
      type="button"
      onClick={() => onSelect(category)}
      className="group w-full text-left rounded-2xl bg-white border border-gray-200 overflow-hidden transition-[scale,box-shadow,border-color] duration-300 ease-out hover:scale-[1.02] hover:shadow-lg hover:border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#032B44] dark:bg-gray-800 dark:border-gray-700 dark:hover:border-gray-600"
    >
      <div className="aspect-square overflow-hidden bg-gray-100 dark:bg-gray-700">
        <img
          src={cloudinaryUrl(src, 400, 400)}
          srcSet={`${cloudinaryUrl(src, 240, 240)} 240w, ${cloudinaryUrl(src, 480, 480)} 480w`}
          sizes="(min-width: 1024px) 240px, 208px"
          alt=""
          width={400}
          height={400}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
            unavailable ? "grayscale" : ""
          }`}
        />
      </div>
      <div className="px-4 py-3">
        <h3 className={`font-semibold ${unavailable ? "text-gray-500 dark:text-gray-400" : "text-gray-900 dark:!text-white"}`}>
          {category.name}
        </h3>
        {countsLoading ? (
          <div className="mt-1.5 h-4 w-24 rounded bg-gray-100 animate-pulse dark:bg-gray-700" />
        ) : count !== undefined ? (
          <p className={`mt-0.5 text-sm ${unavailable ? "text-gray-400 dark:text-gray-500" : "text-emerald-700 dark:text-emerald-400"}`}>
            {unavailable ? "No pros nearby yet" : proCountLabel(count)}
          </p>
        ) : null}
      </div>
    </button>
  );
};

const slideClass = "w-44 sm:w-52 lg:w-60 shrink-0 snap-start";

// One horizontally scrolling row that snaps card by card. Uses native scrolling only
// (touch, trackpad, Shift+wheel), plus arrow buttons on wider screens that hide at either end.
const Carousel = ({ children, orderKey }: { children: ReactNode; orderKey?: string }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  // When the cards are re-sorted (e.g. services with pros nearby move to the front once the
  // counts load), scroll snapping would follow the previously snapped card to its new spot.
  // Jump back to the start instead, so the first cards are what you see.
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: 0, behavior: "instant" });
    updateArrows();
  }, [orderKey, updateArrows]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateArrows();
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateArrows, children]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  // One card's width plus the gap, for keyboard steps
  const scrollByCard = useCallback((direction: 1 | -1) => {
    const el = trackRef.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: "smooth" });
  }, []);

  // ←/→ move the row while it's focused (or a card in it is) or the mouse is over it,
  // so the arrow keys don't take over the whole page, and never while typing in a field
  const hovered = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const el = trackRef.current;
      if (!el) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (!hovered.current && !el.contains(document.activeElement)) return;
      e.preventDefault();
      scrollByCard(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scrollByCard]);

  // Click-and-drag with a mouse, like swiping on a phone (touch already scrolls natively).
  // Snapping and smooth scrolling are paused while dragging so the row follows the cursor
  // exactly; on release it glides on with the flick's speed and snaps to the nearest card.
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0, moved: false });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { startX: e.clientX, startScroll: el.scrollLeft, lastX: e.clientX, lastTime: performance.now(), velocity: 0, moved: false };

    const onMove = (ev: PointerEvent) => {
      const d = drag.current;
      const dx = ev.clientX - d.startX;
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true;
        setDragging(true);
      }
      if (!d.moved) return;
      el.scrollLeft = d.startScroll - dx;
      const now = performance.now();
      d.velocity = (ev.clientX - d.lastX) / Math.max(now - d.lastTime, 1);
      d.lastX = ev.clientX;
      d.lastTime = now;
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!drag.current.moved) return;
      setDragging(false);
      const glide = -drag.current.velocity * 220;
      requestAnimationFrame(() => el.scrollBy({ left: glide, behavior: "smooth" }));
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // A drag shouldn't also count as a click on the card it started on
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const arrowClass =
    "hidden md:grid absolute top-1/2 -translate-y-1/2 z-10 h-11 w-11 place-items-center rounded-full bg-white border border-gray-200 text-[#032B44] shadow-md transition-[opacity,background-color] duration-200 hover:bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700";

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={updateArrows}
        onPointerDown={onPointerDown}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        onMouseEnter={() => (hovered.current = true)}
        onMouseLeave={() => (hovered.current = false)}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Services. Use the left and right arrow keys to scroll."
        className={`flex gap-4 md:gap-6 overflow-x-auto px-1 py-3 select-none rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#032B44] dark:focus-visible:ring-sky-400 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          dragging ? "cursor-grabbing snap-none" : "md:cursor-grab snap-x snap-mandatory scroll-smooth"
        }`}
        style={{
          // Fade the edges that have more cards beyond them
          maskImage: `linear-gradient(to right, ${canScrollLeft ? "transparent" : "black"}, black 48px, black calc(100% - 48px), ${canScrollRight ? "transparent" : "black"})`,
        }}
      >
        {children}
      </div>
      <button
        type="button"
        aria-label="Scroll services left"
        onClick={() => scrollByPage(-1)}
        className={`${arrowClass} -left-3 ${canScrollLeft ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Scroll services right"
        onClick={() => scrollByPage(1)}
        className={`${arrowClass} -right-3 ${canScrollRight ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
};

const ServiceCategories = () => {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state.auth.user);
  const savedLocation = user?.address?.coordinates?.coordinates ? user.address : null;
  const [lng, lat] = savedLocation?.coordinates.coordinates ?? [];

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [countsLoading, setCountsLoading] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(false);
        const response = await api.get<CategoriesResponse>("/pro/fetchCategories");
        if (!cancelled) setCategories(toCategories(response.data));
      } catch (err) {
        console.error("Error fetching categories:", err);
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Counts only make sense for a known location; refetch when the user changes it
  useEffect(() => {
    if (lng === undefined || lat === undefined) {
      setCounts(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setCountsLoading(true);
        const result = await fetchNearbyCategoryCounts(lng, lat);
        if (!cancelled) setCounts(result);
      } catch (err) {
        // Counts are a nice-to-have; fall back to plain cards
        console.error("Error fetching nearby counts:", err);
        if (!cancelled) setCounts(null);
      } finally {
        if (!cancelled) setCountsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lng, lat]);

  const countFor = (id: string) => (counts ? counts[id] ?? 0 : undefined);

  // Categories with pros nearby first; otherwise keep the original order
  const sorted = useMemo(() => {
    if (!counts) return categories;
    return [...categories].sort((a, b) => Number((counts[b.id] ?? 0) > 0) - Number((counts[a.id] ?? 0) > 0));
  }, [categories, counts]);

  const noneNearby = !!counts && categories.length > 0 && categories.every((c) => (counts[c.id] ?? 0) === 0);

  const handleSelect = (category: Category) => {
    if (savedLocation) {
      navigate(`/nearby-pros?categoryId=${category.id}`, { state: { location: savedLocation } });
    } else {
      navigate(`/location?categoryId=${category.id}`);
    }
  };

  // The location dialog saves to the profile, so guests sign in first
  const openLocationPicker = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setIsLocationModalOpen(true);
  };

  return (
    <section id="services" className="scroll-mt-20 container mx-auto px-4 md:px-6 py-12 md:py-16">
      <div className="text-center mb-8 md:mb-10">
        <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-gray-900 dark:!text-white">
          What can we help with?
        </h2>
        {savedLocation ? (
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Showing pros near {savedLocation.city} ·{" "}
            <button type="button" onClick={openLocationPicker} className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-gray-200">
              Change
            </button>
          </p>
        ) : (
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Pick a service to get started, or{" "}
            <button type="button" onClick={openLocationPicker} className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-gray-200">
              set your location
            </button>{" "}
            to see pros near you.
          </p>
        )}
      </div>

      {noneNearby && savedLocation && (
        <div className="max-w-2xl mx-auto mb-8 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <MapPin className="mx-auto h-6 w-6 text-gray-400" aria-hidden="true" />
          <h3 className="mt-2 font-semibold text-gray-900 dark:!text-white">We're not in {savedLocation.city} yet</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            There are no pros within 10 km of your location. Try a nearby area.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openLocationPicker}
              className="px-4 py-2 rounded-lg bg-[#032B44] hover:bg-[#054569] !text-white text-sm font-medium transition-colors"
            >
              Change location
            </button>
            <button
              type="button"
              onClick={() => navigate("/become-pro")}
              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              Become a provider
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <Carousel>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={`${slideClass} rounded-2xl border border-gray-200 overflow-hidden dark:border-gray-700`}>
              <div className="aspect-square bg-gray-100 animate-pulse dark:bg-gray-700" />
              <div className="px-4 py-3">
                <div className="h-5 w-2/3 rounded bg-gray-100 animate-pulse dark:bg-gray-700" />
              </div>
            </div>
          ))}
        </Carousel>
      ) : error ? (
        <div className="text-center text-gray-600 dark:text-gray-400">
          <p>Couldn't load services.</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-3 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
          >
            Try again
          </button>
        </div>
      ) : categories.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">No services available yet.</p>
      ) : (
        <Carousel orderKey={sorted.map((c) => c.id).join(",")}>
          {sorted.map((category) => (
            <div key={category.id} className={slideClass}>
              <ServiceCard
                category={category}
                count={countFor(category.id)}
                countsLoading={countsLoading}
                onSelect={handleSelect}
              />
            </div>
          ))}
        </Carousel>
      )}

      <ChangeLocationModal isOpen={isLocationModalOpen} onClose={() => setIsLocationModalOpen(false)} />
    </section>
  );
};

export default ServiceCategories;
