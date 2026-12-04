import React from "react";
import { motion } from "framer-motion";

export const AdminShimmer = ({ className = "", dark = false }) => (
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
        dark ? "via-white/25" : "via-white/80"
      } to-transparent`}
    />
  </div>
);

export const AdminDashboardSkeleton = () => (
  <div className="space-y-5">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      <div className="rounded-2xl bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <AdminShimmer dark className="h-3.5 w-24 rounded-[6px]" />
          <AdminShimmer dark className="h-5 w-14 rounded-full" />
        </div>
        <AdminShimmer dark className="h-8 w-28 rounded-[6px]" />
        <AdminShimmer dark className="h-14 w-full rounded-xl" />
      </div>
      {[1, 2, 3, 4].map((n) => (
        <div
          key={n}
          className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <AdminShimmer className="h-3.5 w-24 rounded-[6px]" />
            <AdminShimmer className="h-5 w-12 rounded-full" />
          </div>
          <AdminShimmer className="h-7 w-24 rounded-[6px]" />
          <AdminShimmer className="h-12 w-full rounded-xl" />
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 bg-white border border-[#dce6d5] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <AdminShimmer className="h-5 w-48 rounded-[6px]" />
          <AdminShimmer className="h-8 w-44 rounded-[6px]" />
        </div>
        <AdminShimmer className="h-64 w-full rounded-2xl" />
      </div>
      <div className="xl:col-span-4 bg-white border border-[#dce6d5] rounded-2xl p-5 space-y-4">
        <AdminShimmer className="h-5 w-40 rounded-[6px]" />
        <AdminShimmer className="h-64 w-full rounded-2xl" />
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-3 bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-2.5">
        <AdminShimmer className="h-5 w-32 rounded-[6px]" />
        {[1, 2, 3, 4, 5].map((i) => (
          <AdminShimmer key={i} className="h-12 w-full rounded-xl" />
        ))}
      </div>
      <div className="lg:col-span-9 bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <AdminShimmer className="h-6 w-40 rounded-[6px]" />
          <AdminShimmer className="h-8 w-48 rounded-[6px]" />
        </div>
        <AdminShimmer className="h-80 w-full rounded-2xl" />
      </div>
    </div>
  </div>
);

export default AdminDashboardSkeleton;
