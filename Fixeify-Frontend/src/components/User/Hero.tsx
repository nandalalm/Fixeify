import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Search, MapPin, ShieldCheck, Lock, CalendarX, Wrench } from "lucide-react";
import api from "../../api/axios";
import { updateUserProfile } from "../../api/userApi";
import { RootState } from "../../store/store";
import { updateUser } from "../../store/authSlice";
import { ILocation } from "../../interfaces/adminInterface";
import ChangeLocationModal from "./ChangeLocationModal";
import { motion, MotionConfig, type Variants } from "framer-motion";

// Each hero line fades up into place; the parent staggers them about 0.1s apart
const heroItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

interface Category {
  id: string;
  name: string;
  image?: string;
}

interface CategoriesResponse {
  categories?: Category[];
  data?: Category[];
}

type ApiResponse = Category[] | CategoriesResponse;

let mapsScriptPromise: Promise<void> | null = null;

// Load the Google Maps script only when the user starts typing a location,
// so the home page doesn't pay for it on every visit
const loadGoogleMaps = (): Promise<void> => {
  if (window.google?.maps?.places) return Promise.resolve();
  if (mapsScriptPromise) return mapsScriptPromise;
  mapsScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      mapsScriptPromise = null;
      reject(new Error("Failed to load Google Maps"));
    };
    document.head.appendChild(script);
  });
  return mapsScriptPromise;
};

const toLocation = (place: google.maps.places.PlaceResult): ILocation | null => {
  if (!place.formatted_address || !place.geometry?.location) return null;
  let city = "";
  let state = "";
  place.address_components?.forEach((component) => {
    if (component.types.includes("locality")) city = component.long_name;
    if (component.types.includes("administrative_area_level_1")) state = component.long_name;
  });
  if (!city || !state) return null;
  return {
    address: place.formatted_address,
    city,
    state,
    coordinates: {
      type: "Point",
      coordinates: [place.geometry.location.lng(), place.geometry.location.lat()],
    },
  };
};

const trustPoints = [
  { icon: ShieldCheck, label: "Verified pros" },
  { icon: Lock, label: "Secure Stripe payments" },
  { icon: CalendarX, label: "Free cancellation until accepted" },
];

const Hero = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const savedLocation = user?.address?.coordinates?.coordinates ? user.address : null;

  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [suggestions, setSuggestions] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [locationText, setLocationText] = useState(savedLocation?.address ?? "");
  const [selectedLocation, setSelectedLocation] = useState<ILocation | null>(savedLocation);
  const [formError, setFormError] = useState<string | null>(null);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const heroImgRef = useRef<HTMLImageElement | null>(null);

  // If the photo was already cached (e.g. preloaded from index.html) it may finish before React
  // attaches onLoad, so check once on mount too
  useEffect(() => {
    if (heroImgRef.current?.complete) setHeroLoaded(true);
  }, []);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Pick up a location saved elsewhere (the phone location dialog or the navbar's)
  useEffect(() => {
    if (!savedLocation) return;
    setSelectedLocation(savedLocation);
    setLocationText(savedLocation.address);
  }, [savedLocation]);

  // Phones use the location dialog, which saves to the profile, so it needs a logged-in user
  const openLocationPicker = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setIsLocationModalOpen(true);
  };

  const boxRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const locationInputRef = useRef<HTMLInputElement | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  // Debounce query
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Server-side suggestions on debounced query
  useEffect(() => {
    abortRef.current?.abort();
    if (!debounced) {
      setSuggestions([]);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get<ApiResponse>(
          "/pro/fetchCategories",
          { params: { q: debounced }, signal: controller.signal }
        );
        let fetched: Category[] = [];
        if (Array.isArray(res.data)) {
          fetched = res.data;
        } else if ((res.data as CategoriesResponse).categories) {
          fetched = (res.data as CategoriesResponse).categories!;
        } else if ((res.data as CategoriesResponse).data) {
          fetched = (res.data as CategoriesResponse).data!;
        }
        // Fallback client-side filter to ensure correctness if backend doesn't filter by q yet
        const q = debounced.toLowerCase();
        const filtered = q ? fetched.filter(c => c.name?.toLowerCase().includes(q)) : fetched;
        setSuggestions(filtered.slice(0, 8));
      } catch (e: unknown) {
        if ((e as Error)?.name === "CanceledError") return;
        setError("Couldn't load services. Try again.");
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [debounced]);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!boxRef.current) return;
      if (!boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const initLocationAutocomplete = async () => {
    if (autocompleteRef.current || !locationInputRef.current) return;
    try {
      await loadGoogleMaps();
    } catch {
      setFormError("Couldn't load location search. You can pick a location on the next step.");
      return;
    }
    if (!locationInputRef.current || autocompleteRef.current) return;
    autocompleteRef.current = new google.maps.places.Autocomplete(locationInputRef.current, {
      types: ["geocode"],
      fields: ["formatted_address", "geometry", "address_components"],
    });
    autocompleteRef.current.addListener("place_changed", () => {
      const place = autocompleteRef.current?.getPlace();
      const loc = place ? toLocation(place) : null;
      if (!loc) {
        setSelectedLocation(null);
        setFormError("Choose a location with a city and state.");
        return;
      }
      setSelectedLocation(loc);
      setLocationText(loc.address);
      setFormError(null);
    });
  };

  const selectCategory = (cat: Category) => {
    setSelectedCategory(cat);
    setQuery(cat.name);
    setOpen(false);
    setFormError(null);
    if (!selectedLocation) locationInputRef.current?.focus();
  };

  const resolveCategory = (): Category | null => {
    if (selectedCategory && selectedCategory.name === query) return selectedCategory;
    const exact = suggestions.find((c) => c.name.toLowerCase() === query.trim().toLowerCase());
    return exact ?? (suggestions.length === 1 ? suggestions[0] : null);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const category = resolveCategory();
    if (!category) {
      setFormError(query.trim() ? "Pick a service from the list." : "Enter a service to search for.");
      setOpen(true);
      return;
    }

    if (!selectedLocation) {
      navigate(`/location?categoryId=${encodeURIComponent(category.id)}`);
      return;
    }

    const isNewLocation = selectedLocation.address !== savedLocation?.address;
    if (user && isNewLocation) {
      try {
        await updateUserProfile(user.id, { address: selectedLocation });
        dispatch(updateUser({ ...user, address: selectedLocation }));
      } catch (err) {
        console.error("Failed to save user location, proceeding anyway:", err);
      }
    }
    navigate(`/nearby-pros?categoryId=${encodeURIComponent(category.id)}`, {
      state: { location: selectedLocation },
    });
  };

  return (
    // Fill the screen below the 64px navbar so no white strip shows under the hero
    <MotionConfig reducedMotion="user">
    <section className="relative min-h-[calc(100svh-64px)] flex items-center bg-neutral-900 overflow-hidden">
      {/* The photo fades in once it has loaded, settling from a slight zoom */}
      <motion.img
        src="/images/hero-1280.webp"
        srcSet="/images/hero-768.webp 768w, /images/hero-1280.webp 1280w, /images/hero-1833.webp 1833w"
        sizes="100vw"
        alt=""
        fetchPriority="high"
        decoding="async"
        ref={heroImgRef}
        onLoad={() => setHeroLoaded(true)}
        onError={() => setHeroLoaded(true)}
        initial={{ opacity: 0, scale: 1.08 }}
        animate={heroLoaded ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.08 }}
        transition={{ opacity: { duration: 0.7, ease: "easeOut" }, scale: { duration: 1.6, ease: [0.22, 1, 0.36, 1] } }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/25" aria-hidden="true" />

      {/* Headline, subtitle, search and trust row rise into place one after another */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } }}
        className="relative z-10 w-full max-w-3xl mx-auto px-4 py-16 text-center [text-shadow:0_2px_16px_rgba(0,0,0,0.55)]"
      >
        <motion.h1 variants={heroItem} className="text-3xl md:text-[3.25rem] font-semibold text-white dark:!text-white leading-[1.1] tracking-[-0.02em] text-balance mb-4">
          Trusted professionals, booked in minutes
        </motion.h1>
        <motion.p variants={heroItem} className="text-base md:text-lg text-gray-200 max-w-xl mx-auto mb-8">
          Electricians, plumbers, cleaners and more, at a time that suits you.
        </motion.p>

        <motion.form variants={heroItem} onSubmit={handleSearch} noValidate className="max-w-2xl mx-auto">
          {/* Phones: a search pill with a round button, and location as a lighter pill below.
              Desktop: one white bar (service | location | Search); the pill wrapper becomes `contents`
              so its children join that row and `order` places location between them. */}
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-0 sm:bg-white sm:rounded-full sm:shadow-xl sm:dark:bg-gray-900 sm:dark:ring-1 sm:dark:ring-gray-700">
           <div className="flex items-center bg-white rounded-full shadow-xl dark:bg-gray-900 dark:ring-1 dark:ring-gray-700 sm:contents">
            <div ref={boxRef} className="relative flex-1 min-w-0 flex items-center sm:order-1 sm:flex-[1.3] sm:border-r border-gray-200 dark:border-gray-700">
              <Wrench className="h-5 w-5 text-gray-400 ml-4 sm:ml-6 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedCategory(null);
                  setOpen(true);
                  setFormError(null);
                }}
                onFocus={() => setOpen(true)}
                placeholder="What do you need?"
                className="w-full py-3.5 sm:py-4 px-3 bg-transparent text-gray-900 placeholder-gray-500 dark:text-gray-100 dark:placeholder-gray-400 focus:outline-none"
                id="hero-service"
                aria-label="Service"
                autoComplete="off"
              />
              {open && query && (
                <div className="absolute left-0 right-0 top-full mt-2 z-20 bg-white rounded-xl shadow-xl border border-gray-200 dark:bg-gray-900 dark:border-gray-700 overflow-hidden text-left">
                  {loading ? (
                    <div className="p-3">
                      <div className="h-9 bg-gray-100 animate-pulse dark:bg-gray-800 rounded" />
                    </div>
                  ) : error ? (
                    <div className="p-3 text-sm text-red-600 dark:text-red-400">{error}</div>
                  ) : suggestions.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">No services match "{query}"</div>
                  ) : (
                    <ul className="max-h-72 overflow-auto">
                      {suggestions.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => selectCategory(c)}
                            className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-3"
                          >
                            {c.image && (
                              <img src={c.image} alt="" className="w-7 h-7 rounded object-cover" />
                            )}
                            <span className="text-sm text-gray-800 dark:text-gray-100">{c.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openLocationPicker}
              aria-label={selectedLocation ? `Change location (${selectedLocation.city})` : "Set your location"}
              className={`sm:hidden h-11 w-11 shrink-0 grid place-items-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${
                selectedLocation ? "text-[#032B44] dark:text-sky-300" : "text-gray-400"
              }`}
            >
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="submit"
              aria-label="Search"
              className="m-1.5 h-11 w-11 shrink-0 grid place-items-center rounded-full bg-[#032B44] hover:bg-[#054569] !text-white dark:bg-gray-200 dark:hover:bg-white dark:!text-gray-900 font-medium transition-colors sm:order-3 sm:m-2 sm:h-12 sm:w-12"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
           </div>

            <div className="hidden sm:flex sm:order-2 sm:flex-1 items-center">
              <MapPin className="h-5 w-5 text-gray-400 ml-4 shrink-0" aria-hidden="true" />
              <input
                ref={locationInputRef}
                type="text"
                value={locationText}
                onChange={(e) => {
                  setLocationText(e.target.value);
                  setSelectedLocation(null);
                  setFormError(null);
                }}
                onFocus={initLocationAutocomplete}
                placeholder="Your location"
                className="w-full py-4 px-3 bg-transparent text-gray-900 placeholder-gray-500 dark:text-gray-100 dark:placeholder-gray-400 focus:outline-none truncate"
                aria-label="Location"
                autoComplete="off"
              />
            </div>
          </div>
          {selectedLocation && (
            <p className="sm:hidden mt-3 text-sm text-gray-200">
              Near {selectedLocation.city} ·{" "}
              <button type="button" onClick={openLocationPicker} className="underline underline-offset-2 text-gray-50">
                Change
              </button>
            </p>
          )}
          {formError && (
            <p className="mt-3 text-sm text-red-200" role="alert">{formError}</p>
          )}
        </motion.form>

        <motion.ul variants={heroItem} className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-gray-200">
          {trustPoints.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-1.5">
              <Icon className="h-4 w-4 !text-white" aria-hidden="true" />
              {label}
            </li>
          ))}
        </motion.ul>
      </motion.div>

      <ChangeLocationModal isOpen={isLocationModalOpen} onClose={() => setIsLocationModalOpen(false)} />
    </section>
    </MotionConfig>
  );
};

export default Hero;
