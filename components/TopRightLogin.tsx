"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GoogleLoginCard } from "@/components/auth/GoogleLoginCard";

export function TopRightLogin() {
  const pathname = usePathname();
  const { user, isLoading, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [dismissedOnHome, setDismissedOnHome] = useState(false);

  const isModalOpen =
    !user && (open || (pathname === "/" && !isLoading && !dismissedOnHome));

  const closeModal = () => {
    setOpen(false);
    if (pathname === "/") {
      setDismissedOnHome(true);
    }
  };

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        if (pathname === "/") {
          setDismissedOnHome(true);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, pathname]);

  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : null;
  const displayName =
    (typeof user?.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    (typeof user?.user_metadata?.name === "string" &&
      user.user_metadata.name) ||
    user?.email ||
    "사용자";

  return (
    <>
      <div className="flex justify-end px-4 pt-4 sm:px-6 lg:px-10">
        {isLoading ? (
          <div className="h-9 w-20 animate-pulse rounded-full bg-slate-200/70" />
        ) : user ? (
          <div className="group relative">
            <button
              type="button"
              aria-label="사용자 프로필"
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1 pr-3 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#161726] text-xs font-bold text-[#d4f068]">
                  {displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="max-w-28 truncate text-xs font-semibold text-[#161726]">
                {displayName}
              </span>
            </button>

            <div className="invisible absolute right-0 top-full z-40 pt-1.5 opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              <div className="w-36 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="flex w-full items-center justify-center rounded-xl px-3 py-2 text-xs font-bold text-[#161726] transition-colors hover:bg-[#f5f6fa] focus-visible:outline-2 focus-visible:outline-[#161726]"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        ) : (
          <a
            href="#login"
            onClick={(e) => {
              e.preventDefault();
              setOpen(true);
            }}
            className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#161726] shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
          >
            로그인
          </a>
        )}
      </div>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="로그인 팝업"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={closeModal}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm">
            <GoogleLoginCard onClose={closeModal} />
          </div>
        </div>
      )}
    </>
  );
}
