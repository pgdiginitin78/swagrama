import React from "react";

export const AdminShimmer = ({ className = "", dark = false }) => (
  <div
    className={`animate-pulse ${
      dark ? "bg-white/15" : "bg-[#e5ede0]"
    } ${className}`}
  />
);

export const AdminDashboardSkeleton = () => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
      <div className="col-span-2 sm:col-span-1 rounded-xl bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <AdminShimmer dark className="h-3 w-20 rounded-[5px]" />
          <AdminShimmer dark className="h-4 w-12 rounded-full" />
        </div>
        <AdminShimmer dark className="h-6 w-24 rounded-[5px]" />
        <AdminShimmer dark className="h-9 w-full rounded-lg" />
      </div>
      {[1, 2, 3, 4].map((n) => (
        <div
          key={n}
          className="bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2"
        >
          <div className="flex items-center justify-between">
            <AdminShimmer className="h-3 w-20 rounded-[5px]" />
            <AdminShimmer className="h-4 w-10 rounded-full" />
          </div>
          <AdminShimmer className="h-6 w-20 rounded-[5px]" />
          <AdminShimmer className="h-9 w-full rounded-lg" />
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
      <div className="xl:col-span-8 bg-white border border-[#dce6d5] rounded-xl p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <AdminShimmer className="h-4 w-44 rounded-[5px]" />
          <AdminShimmer className="h-7 w-40 rounded-[5px]" />
        </div>
        <AdminShimmer className="h-48 w-full rounded-xl" />
      </div>
      <div className="xl:col-span-4 bg-white border border-[#dce6d5] rounded-xl p-3.5 space-y-3">
        <AdminShimmer className="h-4 w-36 rounded-[5px]" />
        <AdminShimmer className="h-48 w-full rounded-xl" />
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-3 bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2">
        <AdminShimmer className="h-4 w-28 rounded-[5px]" />
        {[1, 2, 3, 4, 5].map((i) => (
          <AdminShimmer key={i} className="h-9 w-full rounded-lg" />
        ))}
      </div>
      <div className="lg:col-span-9 bg-white border border-[#dce6d5] rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between">
          <AdminShimmer className="h-5 w-36 rounded-[5px]" />
          <AdminShimmer className="h-7 w-40 rounded-[5px]" />
        </div>
        <AdminShimmer className="h-56 w-full rounded-xl" />
      </div>
    </div>
  </div>
);

export default AdminDashboardSkeleton;
