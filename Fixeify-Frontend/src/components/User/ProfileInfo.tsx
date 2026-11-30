"use client";

import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../../store/store";
import { useNavigate } from "react-router-dom";
import { User, Mail, Phone, Home, Edit, Lock, User as UserIcon } from "lucide-react";
import { getUserProfile } from "@/api/userApi";
import { updateUser } from "@/store/authSlice";
import { SkeletonLine } from "@/components/Reuseable/Skeleton";
import { UserProfile } from "@/interfaces/userInterface";
import { cloudinaryResize } from "@/utils/cloudinary";

interface ProfileInfoProps {
  onEdit: () => void;
  onChangePassword: () => void;
}

// Defined outside ProfileInfo so it isn't recreated (and the image re-downloaded) on every render.
// Shows an icon until the photo has loaded, and if it fails.
const Avatar = ({ src, alt, className }: { src?: string | null; alt: string; className?: string }) => {
  const url = (src || "").trim();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [url]);

  const showImage = url && !failed;
  return (
    <div className="relative w-full h-full">
      {(!showImage || !loaded) && (
        <div
          aria-label={alt}
          className={(className || "w-full h-full rounded-full") + " absolute inset-0 bg-gray-200 dark:bg-gray-700 border flex items-center justify-center text-gray-500 dark:text-gray-300"}
        >
          <UserIcon className="w-10 h-10" />
        </div>
      )}
      {showImage && (
        <img
          src={cloudinaryResize(url, 320)}
          alt={alt}
          width={128}
          height={128}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={className || "w-full h-full rounded-full object-cover"}
        />
      )}
    </div>
  );
};

const ProfileInfo = ({ onEdit, onChangePassword }: ProfileInfoProps) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // The logged-in user (name, photo, ...) is already in the store, so only show the skeleton
  // if it's missing; the refresh below then updates the page quietly in the background
  const [initialLoading, setInitialLoading] = useState<boolean>(!user?.name);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // Fetch latest profile details (e.g., updated Google photo) on mount and when user.id changes
  useEffect(() => {
    const syncLatestProfile = async () => {
      try {
        if (!user?.id) return;
        const latest = await getUserProfile(user.id);
        // Merge conservatively to preserve auth-critical fields
        dispatch(
          updateUser({
            ...user,
            name: (latest as UserProfile)?.name ?? user.name,
            email: (latest as UserProfile)?.email ?? user.email,
            phoneNo: (latest as UserProfile)?.phoneNo ?? user.phoneNo,
            address: (latest as UserProfile)?.address ?? user.address,
            photo: (latest as UserProfile)?.photo ?? user.photo,
            isBanned: user.isBanned, // UserProfile doesn't have isBanned, keep original
          })
        );
      } catch (e) {
        // Non-blocking: fail silently to avoid disrupting profile view
        console.warn("Failed to refresh latest user profile", e);
      } finally {
        setInitialLoading(false);
      }
    };
    // If user exists but we don't need a network fetch (no id), stop loading
    if (!user?.id) {
      setInitialLoading(false);
    } else {
      syncLatestProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user) {
    navigate("/login");
    return null;
  }


  if (initialLoading) {
    return (
      <div className="flex-1 p-6 md:p-10 mb-[70px] mt-5">
        <h2 className="text-2xl font-bold mb-8 text-center dark:text-gray-200">Profile Info</h2>
        <div className="flex flex-col items-center">
          {/* Avatar skeleton */}
          <div className="w-32 h-32 rounded-full overflow-hidden mb-8">
            <div className="bg-gray-200 dark:bg-gray-700 rounded-full w-full h-full animate-pulse" />
          </div>
          <div className="w-full max-w-md space-y-6">
            {/* Name */}
            <div className="flex items-start gap-4">
              <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md" />
              <div className="flex-1">
                <SkeletonLine width="w-24" height="h-4" className="mb-2" />
                <SkeletonLine width="w-40" height="h-5" />
              </div>
            </div>
            {/* Email */}
            <div className="flex items-start gap-4">
              <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md" />
              <div className="flex-1">
                <SkeletonLine width="w-20" height="h-4" className="mb-2" />
                <SkeletonLine width="w-56" height="h-5" />
              </div>
            </div>
            {/* Phone */}
            <div className="flex items-start gap-4">
              <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md" />
              <div className="flex-1">
                <SkeletonLine width="w-28" height="h-4" className="mb-2" />
                <SkeletonLine width="w-40" height="h-5" />
              </div>
            </div>
            {/* Address */}
            <div className="flex items-start gap-4">
              <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md" />
              <div className="flex-1">
                <SkeletonLine width="w-40" height="h-4" className="mb-2" />
                <SkeletonLine width="w-64" height="h-5" />
              </div>
            </div>
            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              <SkeletonLine width="w-full" height="h-12" />
              <SkeletonLine width="w-full" height="h-12" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-10 mb-[70px] mt-5">
      <h1 className="text-3xl font-bold mb-8 text-center dark:text-gray-200">Profile Info</h1>

      <div className="flex flex-col items-center">
        {/* Profile Image */}
        <div className="w-32 h-32 rounded-full overflow-hidden mb-8">
          <Avatar src={user.photo} alt="Profile" className="w-full h-full rounded-full object-cover" />
        </div>

        {/* Profile Information */}
        <div className="w-full max-w-md space-y-6">
          {/* Full Name */}
          <div className="flex items-start">
            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
              <User className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</h3>
              <p className="text-gray-900 dark:text-gray-200">{user.name || "John Doe"}</p>
            </div>
          </div>

          {/* Email */}
          <div className="flex items-start">
            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
              <Mail className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</h3>
              <p className="text-gray-900 dark:text-gray-200">{user.email || "johndoe@gmail.com"}</p>
            </div>
          </div>

          {/* Mobile Phone */}
          <div className="flex items-start">
            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
              <Phone className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Mobile Phone</h3>
              <p className="text-gray-900 dark:text-gray-200">{user.phoneNo || "Update your phone no."}</p>
            </div>
          </div>

          {/* Location & Address */}
          <div className="flex items-start">
            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-md mr-4">
              <Home className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Location & Address</h3>
              <p className="text-gray-900 dark:text-gray-200">{user.address?.address || "Update your address"}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-8">
            <button
              onClick={async () => {
                try {
                  setIsEditing(true);
                  await Promise.resolve(onEdit());
                } finally {
                  // Usually navigates away; if not, re-enable after a short delay for UX
                  setTimeout(() => setIsEditing(false), 800);
                }
              }}
              disabled={isEditing}
              className={`flex-1 py-3 px-6 rounded-md transition-colors flex items-center justify-center gap-2 ${isEditing ? "bg-[#054869] cursor-not-allowed" : "bg-[#032B44] hover:bg-[#054869]"} text-white dark:bg-gray-300 dark:text-gray-800 dark:hover:bg-gray-500 dark:hover:!text-white`}
            >
              {isEditing ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-b-transparent rounded-full animate-spin" aria-label="loading" />
              ) : (
                <Edit className="w-4 h-4" />
              )}
              {isEditing ? "Processing..." : "Edit Profile"}
            </button>
            <button
              onClick={onChangePassword}
              className="flex-1 bg-white dark:bg-gray-800 border border-[#032B44] text-[#032B44] hover:bg-[#032B44] hover:text-white hover:border-white dark:text-gray-200 dark:border-gray-600 py-3 px-6 rounded-md dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4 hover:text-white" />
              Change Password
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileInfo;