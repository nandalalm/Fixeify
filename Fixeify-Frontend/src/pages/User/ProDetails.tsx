import { useLocation, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Phone,
  Clock,
  Calendar,
  CalendarDays,
  User as UserIcon,
} from "lucide-react";
import { IApprovedPro, ILocation } from "../../interfaces/adminInterface";
import Navbar from "../../components/User/Navbar";
import Footer from "../../components/User/Footer";
import { JSX, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store/store";
import { fetchReviewsByPro, clearReviews } from "@/store/ratingReviewSlice";
import { Star } from "lucide-react";
import { getProAvailability } from "../../api/proApi";
import { cloudinaryResize } from "../../utils/cloudinary";

// Review author avatar, defined outside ProDetails so it isn't recreated (and the photo
// re-downloaded) on every render. Uses a small resized copy and falls back to an icon.
const Avatar: React.FC<{ src?: string | null; alt: string; className?: string }> = ({ src, alt, className }) => {
  const placeholder = "/placeholder-user.jpg";
  const [displayedSrc, setDisplayedSrc] = useState<string>(placeholder);

  useEffect(() => {
    const url = (src || "").trim();
    if (!url) {
      setDisplayedSrc(placeholder);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => { if (!cancelled) setDisplayedSrc(cloudinaryResize(url, 96)); };
    img.onerror = () => { if (!cancelled) setDisplayedSrc(placeholder); };
    img.src = cloudinaryResize(url, 96);
    return () => { cancelled = true; };
  }, [src]);

  if (displayedSrc === placeholder) {
    return (
      <div
        aria-label={alt}
        className={(className || "w-10 h-10 rounded-full") + " bg-gray-200 dark:bg-gray-600 border flex items-center justify-center text-gray-500 dark:text-gray-300"}
      >
        <UserIcon className="w-5 h-5" />
      </div>
    );
  }
  return <img src={displayedSrc} alt={alt} className={className || "w-10 h-10 rounded-full object-cover"} />;
};

const ProDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const proFromState = location.state?.pro as IApprovedPro | undefined;
  const categoryId = location.state?.categoryId as string | undefined;
  const selectedLocation = location.state?.location as ILocation | undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [pro, setPro] = useState<IApprovedPro | undefined>(proFromState);
  const dispatch = useDispatch<AppDispatch>();
  const { items: reviews, loading, total, page } = useSelector((state: RootState) => state.ratingReview);

  useEffect(() => {
    // Clear stale reviews from a previous pro immediately to prevent flash, then fetch fresh ones
    dispatch(clearReviews());
    if (proFromState?._id) {
      dispatch(fetchReviewsByPro({ proId: proFromState._id, page: 1, limit: 3, append: false }));
    }
  }, [dispatch, proFromState?._id]);

  const handleLoadMore = () => {
    if (!proFromState?._id) return;
    if (loading) return;
    if (reviews.length < total) {
      dispatch(fetchReviewsByPro({ proId: proFromState._id, page: (page || 1) + 1, limit: 3, append: true }));
    }
  };

  const formatTimeTo12Hour = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const adjustedHour = hour % 12 || 12;
    return `${adjustedHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  const formatAvailability = (availability: IApprovedPro["availability"]) => {
    const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
    const availableDays = days
      .filter((day) => availability[day as keyof typeof availability]?.length)
      .map((day) => {
        const slots = availability[day as keyof typeof availability]!;
        const formattedSlots = slots.map((slot) => ({
          startTime: formatTimeTo12Hour(slot.startTime),
          endTime: formatTimeTo12Hour(slot.endTime),
          booked: slot.booked,
        }));
        return { day: day.charAt(0).toUpperCase() + day.slice(1), slots: formattedSlots };
      });
    return availableDays;
  };

  const dayIcons: { [key: string]: JSX.Element } = {
    Monday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
    Tuesday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
    Wednesday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
    Thursday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
    Friday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
    Saturday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
    Sunday: <CalendarDays className="w-5 h-5 text-gray-600 dark:text-gray-300" />,
  };

  useEffect(() => {
    const fetchLatestAvailability = async () => {
      if (proFromState?._id) {
        try {
          const response = await getProAvailability(proFromState._id);
          setPro((prev) => ({ ...prev, ...response } as IApprovedPro));
        } catch (error) {
          console.error("Failed to fetch latest availability:", error);
        }
      }
    };
    fetchLatestAvailability();
  }, [proFromState?._id]);

  if (!pro) {
    return (
      <div className="flex flex-col min-h-screen dark:bg-gray-900">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-8">
          <p className="text-red-500 dark:text-red-400">Professional data not found.</p>
        </main>
        <Footer />
      </div>
    );
  }

  const availableDays = formatAvailability(pro.availability);

  return (
    <div className="flex flex-col min-h-screen dark:bg-gray-900">
      <Navbar />
      <main className="flex-1 py-8">
        <section className="container mx-auto px-4 max-w-6xl">
          <button
            onClick={() =>
              navigate(`/nearby-pros?categoryId=${categoryId || ""}`, {
                state: { location: selectedLocation },
                replace: true,
              })
            }
            className="inline-block p-1 rounded-full border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors mb-4"
          >
            <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-200" />
          </button>

          <div className="relative h-48 mb-16">
            <div className="h-48 bg-gray-200">
              <img
                src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&q=65&w=1400&h=400"
                srcSet="https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&q=65&w=800&h=240 800w, https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&q=65&w=1400&h=400 1400w"
                sizes="(min-width: 1024px) 1100px, 100vw"
                fetchPriority="high"
                alt="Banner"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute left-1/2 transform -translate-x-1/2 -translate-y-1/2 top-[100%] w-32 h-32 rounded-full overflow-hidden border-4 border-white dark:border-gray-800 z-10">
              <img
                src={cloudinaryResize(pro.profilePhoto || "/placeholder.svg", 320)}
                alt={`${pro.firstName} ${pro.lastName}`}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col items-center mb-8">
            <h1 className="text-4xl font-bold text-center mb-2 dark:text-gray-200">
              {pro.firstName} {pro.lastName}
            </h1>
            <a href={`mailto:${pro.email}`} className="text-gray-600 dark:text-gray-400 text-base">
              {pro.email}
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_300px] gap-6">
            <div>
              <div className="w-full space-y-6 mb-8">
                <div className="flex items-start pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
                    <Briefcase className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-gray-600 dark:text-gray-400">Service Type</h3>
                    <p className="text-base text-gray-900 dark:text-gray-200">{pro.category.name}</p>
                  </div>
                </div>

                <div className="flex items-start pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
                    <MapPin className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-gray-600 dark:text-gray-400">Location</h3>
                    <p className="text-base text-gray-900 dark:text-gray-200">{pro.location.address}</p>
                  </div>
                </div>

                <div className="flex items-start pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
                    <Phone className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-gray-600 dark:text-gray-400">Phone</h3>
                    <p className="text-base text-gray-900 dark:text-gray-200">{pro.phoneNumber}</p>
                  </div>
                </div>

                <div className="flex items-start pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
                    <Calendar className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  </div>
                  <div className="w-full">
                    <h3 className="text-base font-medium text-gray-600 dark:text-gray-400">Availability</h3>
                    {availableDays.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                        {availableDays.map((day) => (
                          <div
                            key={day.day}
                            className="bg-gray-100 dark:bg-gray-700 p-4 rounded-md"
                          >
                            <div className="flex items-center gap-2 mb-2">
                              {dayIcons[day.day]}
                              <p className="text-base text-gray-900 dark:text-gray-200">{day.day}</p>
                            </div>
                            <ul className="ml-4">
                              {day.slots.map((slot, index) => (
                                <li
                                  key={index}
                                  className={`flex items-center gap-2 text-base ${
                                    slot.booked
                                      ? "text-gray-400 dark:text-gray-500 opacity-50"
                                      : "text-gray-900 dark:text-gray-200"
                                  }`}
                                >
                                  <Clock className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                  {slot.startTime} - {slot.endTime}
                                  {slot.booked && <span className="ml-2 text-red-500 text-xs">Booked</span>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-base text-gray-900 dark:text-gray-200">Not available</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-xl font-medium mb-3 text-gray-900 dark:text-gray-200">Reviews</h2>
                  {loading ? (
                    <p className="text-base text-gray-900 dark:text-gray-300">Loading reviews...</p>
                  ) : reviews.length === 0 ? (
                    <p className="text-base text-gray-900 dark:text-gray-300">No reviews yet.</p>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {reviews.map((review, index) => (
                        <div key={index} className="bg-gray-50 dark:bg-gray-800/60 rounded-md p-4 shadow-sm">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden">
                              <Avatar src={review.user.photo} alt={review.user.name} className="w-full h-full rounded-full object-cover" />
                            </div>
                            <div>
                              <div className="font-medium text-base text-gray-900 dark:text-gray-200">{review.user.name}</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</div>
                            </div>
                          </div>
                          <div className="flex mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${i < review.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}`}
                              />
                            ))}
                          </div>
                          <p className="text-base text-gray-900 dark:text-gray-300">{review.review}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {reviews.length < total && (
                    <button
                      onClick={handleLoadMore}
                      className="mt-4 w-full bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 py-2 px-4 rounded-md font-medium hover:bg-gray-200 dark:hover:bg-gray-600 text-sm text-center"
                    >
                      Load More
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-xl font-medium mb-3 text-gray-900 dark:text-gray-200">About Me</h2>
                  <p className="text-base text-gray-900 dark:text-gray-300 whitespace-pre-line">
                    {`Hi, I am ${pro.firstName} ${pro.lastName}, I specialize in ${pro.category.name} works. If you have any questions, feel free to message me.`}
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <h2 className="text-base font-medium text-gray-600 dark:text-gray-400">
                    {pro.category.name} Expert
                  </h2>
                  <Link
                    to={`/book/${pro._id}`}
                    state={{ pro, categoryId, location: selectedLocation }}
                    className="w-full bg-[#032B44] text-white py-2 px-4 rounded-md font-medium hover:bg-[#054869] dark:bg-gray-300 dark:text-gray-800 dark:hover:bg-gray-500 dark:hover:!text-white text-center text-sm"
                  >
                    Book Now
                  </Link>
                  <Link
                    to={`/chat/${pro._id}`}
                    state={{ pro, categoryId, location: selectedLocation }}
                    className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 py-2 px-4 rounded-md font-medium hover:bg-gray-300 dark:hover:bg-gray-600 text-center text-sm"
                  >
                    Chat Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ProDetails;