import React from "react";
import { motion } from "framer-motion";

export const ShimmerBlock = ({ className = "", dark = false }) => (
  <div
    className={`relative overflow-hidden ${
      dark ? "bg-white/15" : "bg-[#e5ede0]"
    } ${className}`}
  >
    <motion.div
      aria-hidden="true"
      initial={{ x: "-100%" }}
      animate={{ x: "100%" }}
      transition={{
        repeat: Infinity,
        duration: 1.45,
        ease: "easeInOut",
      }}
      className={`absolute inset-0 bg-gradient-to-r from-transparent ${
        dark ? "via-white/25" : "via-white/75"
      } to-transparent`}
    />
  </div>
);

export const ActivityTimelineSkeleton = ({ count = 4 }) => (
  <div className="space-y-3 pb-2">
    {Array.from({ length: count }).map((_, idx) => (
      <motion.div
        key={idx}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: idx * 0.05 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-3.5 sm:p-4 bg-white border border-[#dce6d5] rounded-2xl"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <ShimmerBlock className="w-12 h-12 rounded-2xl shrink-0" />
          <ShimmerBlock className="w-10 h-10 rounded-xl shrink-0" />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5">
              <ShimmerBlock className="h-4 w-20 rounded-[6px]" />
              <ShimmerBlock className="h-4 w-14 rounded-[6px]" />
            </div>
            <ShimmerBlock className="h-4 w-3/5 rounded-[6px]" />
            <div className="flex items-center gap-3">
              <ShimmerBlock className="h-3 w-24 rounded-[6px]" />
              <ShimmerBlock className="h-3 w-28 rounded-[6px]" />
            </div>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
          <div className="flex items-center gap-2">
            <ShimmerBlock className="h-5 w-14 rounded-[6px]" />
            <ShimmerBlock className="h-6 w-20 rounded-full" />
          </div>
          <ShimmerBlock className="h-7 w-24 rounded-[6px]" />
        </div>
      </motion.div>
    ))}
  </div>
);

export const ActivityGridSkeleton = ({
  count = 6,
  colsClass = "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
}) => (
  <div className={`grid ${colsClass} gap-4 pb-4`}>
    {Array.from({ length: count }).map((_, idx) => (
      <motion.div
        key={idx}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: idx * 0.04 }}
        className="flex flex-col justify-between p-4 bg-white border border-[#dce6d5] border-t-4 border-t-[#cddbc5] rounded-2xl space-y-4"
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2.5">
              <ShimmerBlock className="w-10 h-10 rounded-xl shrink-0" />
              <div className="space-y-1.5">
                <ShimmerBlock className="h-4 w-20 rounded-[6px]" />
                <ShimmerBlock className="h-3.5 w-14 rounded-[6px]" />
              </div>
            </div>
            <ShimmerBlock className="h-6 w-20 rounded-full shrink-0" />
          </div>

          <div className="space-y-2 mb-3">
            <ShimmerBlock className="h-4 w-4/5 rounded-[6px]" />
            <div className="flex items-center justify-between gap-2">
              <ShimmerBlock className="h-3.5 w-28 rounded-[6px]" />
              <ShimmerBlock className="h-5 w-14 rounded-[6px]" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-100 gap-2">
          <div className="flex items-center gap-2.5">
            <ShimmerBlock className="h-3.5 w-20 rounded-[6px]" />
            <ShimmerBlock className="h-3.5 w-20 rounded-[6px]" />
          </div>
          <ShimmerBlock className="h-7 w-16 rounded-[6px]" />
        </div>
      </motion.div>
    ))}
  </div>
);

export const GroupedPersonSkeleton = ({
  count = 4,
  colsClass = "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
}) => (
  <div className={`grid ${colsClass} gap-4 pb-4`}>
    {Array.from({ length: count }).map((_, idx) => (
      <motion.div
        key={idx}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: idx * 0.04 }}
        className="flex flex-col justify-between p-4 bg-white border border-[#dce6d5] rounded-2xl space-y-4"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2.5">
              <ShimmerBlock className="w-11 h-11 rounded-xl shrink-0" />
              <ShimmerBlock className="h-5 w-20 rounded-[6px]" />
            </div>
            <ShimmerBlock className="h-6 w-20 rounded-full shrink-0" />
          </div>
          <div className="space-y-2">
            <ShimmerBlock className="h-4 w-3/5 rounded-[6px]" />
            <ShimmerBlock className="h-3 w-4/5 rounded-[6px]" />
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between gap-2">
            <ShimmerBlock className="h-3.5 w-24 rounded-[6px]" />
            <ShimmerBlock className="h-3.5 w-16 rounded-[6px]" />
          </div>
          <ShimmerBlock className="h-9 w-full rounded-[6px]" />
        </div>
      </motion.div>
    ))}
  </div>
);

export const SpotlightSidebarSkeleton = () => (
  <div className="rounded-3xl bg-gradient-to-br from-[#f0fdf4] to-[#e7f6ea] border border-[#bbf7d0] p-5 shadow-sm space-y-3">
    <div className="flex items-center justify-between gap-2">
      <ShimmerBlock className="h-4 w-20 rounded-[6px]" />
      <ShimmerBlock className="h-5 w-16 rounded-full" />
    </div>
    <ShimmerBlock className="h-5 w-4/5 rounded-[6px]" />
    <ShimmerBlock className="h-3.5 w-1/2 rounded-[6px]" />
    <div className="p-3 rounded-2xl bg-white/80 border border-[#dcfce7] flex items-center justify-between">
      <ShimmerBlock className="h-3.5 w-24 rounded-[6px]" />
      <ShimmerBlock className="h-3.5 w-16 rounded-[6px]" />
    </div>
    <ShimmerBlock className="h-10 w-full rounded-[6px] mt-1" />
  </div>
);

export const OverviewDashboardSkeleton = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="space-y-6"
  >
    {/* Top Split Architecture Skeleton */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] p-5 sm:p-7 shadow-xl shadow-emerald-950/15 flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-3 flex-1">
            <ShimmerBlock dark className="h-6 w-52 rounded-full" />
            <ShimmerBlock dark className="h-9 w-64 rounded-[6px]" />
            <div className="space-y-1.5 max-w-md">
              <ShimmerBlock dark className="h-3.5 w-full rounded-[6px]" />
              <ShimmerBlock dark className="h-3.5 w-3/4 rounded-[6px]" />
            </div>
          </div>
          <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
            <ShimmerBlock dark className="h-10 w-40 rounded-[6px]" />
            <ShimmerBlock dark className="h-9 w-40 rounded-[6px]" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/15">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <ShimmerBlock dark className="h-3 w-16 rounded-[6px]" />
                <ShimmerBlock dark className="w-4 h-4 rounded-[6px]" />
              </div>
              <ShimmerBlock dark className="h-7 w-12 rounded-[6px]" />
              <ShimmerBlock dark className="h-2.5 w-20 rounded-[6px]" />
            </div>
          ))}
        </div>
      </div>

      {/* Digital Privilege Pass Skeleton */}
      <div className="lg:col-span-4 rounded-3xl bg-gradient-to-br from-[#0f1f0f] via-[#1b361a] to-[#345c26] p-5 sm:p-6 shadow-xl shadow-emerald-950/15 flex flex-col justify-between border border-[#4a7c2c]/35 space-y-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <ShimmerBlock dark className="h-6 w-28 rounded-full" />
            <ShimmerBlock dark className="w-9 h-9 rounded-xl" />
          </div>
          <div className="space-y-2">
            <ShimmerBlock dark className="h-7 w-36 rounded-[6px]" />
            <ShimmerBlock dark className="h-3.5 w-44 rounded-[6px]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((n) => (
              <ShimmerBlock dark key={n} className="h-8 rounded-xl" />
            ))}
          </div>
        </div>
        <ShimmerBlock dark className="h-10 w-full rounded-[6px]" />
      </div>
    </div>

    {/* Main Content Workspace Skeleton */}
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-8 bg-white border border-[#dce6d5] rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <ShimmerBlock className="h-6 w-48 rounded-[6px]" />
            <ShimmerBlock className="h-5 w-9 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <ShimmerBlock className="h-9 w-60 rounded-[6px]" />
            <ShimmerBlock className="hidden sm:block h-9 w-20 rounded-[6px]" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-1">
          <ShimmerBlock className="h-9 w-full max-w-sm rounded-[6px]" />
          <div className="flex items-center gap-1.5">
            <ShimmerBlock className="h-8 w-14 rounded-[6px]" />
            <ShimmerBlock className="h-8 w-20 rounded-[6px]" />
            <ShimmerBlock className="h-8 w-24 rounded-[6px]" />
          </div>
        </div>

        <ActivityTimelineSkeleton count={4} />
      </div>

      {/* Right Utility Stack Skeleton */}
      <div className="xl:col-span-4 space-y-5">
        <SpotlightSidebarSkeleton />

        <div className="rounded-3xl bg-white border border-[#dce6d5] p-5 shadow-sm space-y-3">
          <ShimmerBlock className="h-4 w-32 rounded-[6px]" />
          <div className="grid grid-cols-2 gap-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="p-3 rounded-2xl bg-[#f8faf6] border border-[#e5ebe0] space-y-2"
              >
                <ShimmerBlock className="w-8 h-8 rounded-xl" />
                <ShimmerBlock className="h-3.5 w-20 rounded-[6px]" />
                <ShimmerBlock className="h-2.5 w-16 rounded-[6px]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </motion.div>
);

export const SlotChipSkeletonGrid = ({ count = 6 }) => (
  <div className="grid grid-cols-2 gap-2 py-1">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[6px] border border-slate-200 bg-white"
      >
        <ShimmerBlock className="h-3.5 w-24 rounded-[6px]" />
        <ShimmerBlock className="h-5 w-6 rounded-[6px]" />
      </div>
    ))}
  </div>
);
