import React from "react";
import { motion } from "framer-motion";
import { CalendarClock, CheckCircle2, ShoppingBag } from "lucide-react";

const PROGRESS_WIDTH_CLASSES = [
  { min: 92, cls: "w-full" },
  { min: 80, cls: "w-10/12" },
  { min: 65, cls: "w-8/12" },
  { min: 50, cls: "w-6/12" },
  { min: 35, cls: "w-4/12" },
  { min: 15, cls: "w-2/12" },
  { min: 1, cls: "w-1/12" },
];

function getProgressWidthClass(pct) {
  if (!pct || pct <= 0) return "w-0";
  const match = PROGRESS_WIDTH_CLASSES.find((step) => pct >= step.min);
  return match ? match.cls : "w-1/12";
}

const StatsBar = ({ userDashboardCount, onSelectTab }) => {
  const upcoming = userDashboardCount?.upcomingCount || 0;
  const completed = userDashboardCount?.completedCount || 0;
  const orders = userDashboardCount?.orderCount || 0;
  const totalSessions = upcoming + completed;
  const completionPct =
    totalSessions > 0 ? Math.round((completed / totalSessions) * 100) : 0;
  const upcomingPct =
    totalSessions > 0 ? Math.round((upcoming / totalSessions) * 100) : 0;

  const stats = [
    {
      label: "Upcoming Sessions",
      value: upcoming,
      sub: upcoming > 0 ? "Scheduled therapies & OPD" : "No upcoming bookings",
      badge: "Active",
      widthClass: getProgressWidthClass(upcomingPct),
      icon: CalendarClock,
      iconWrap: "bg-emerald-50 text-[#4a7c2c] border-emerald-200/80",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      barClass: "bg-gradient-to-r from-[#4a7c2c] to-[#84cc16]",
      targetTab: "therapies",
    },
    {
      label: "Completed Visits",
      value: completed,
      sub:
        totalSessions > 0
          ? `${completionPct}% of total visits`
          : "Lifetime wellness visits",
      badge: "Wellness Log",
      widthClass: getProgressWidthClass(completionPct),
      icon: CheckCircle2,
      iconWrap: "bg-[#f0fdf4] text-[#263d21] border-[#dcfce7]",
      badgeClass: "bg-[#f0fdf4] text-[#263d21] border-[#dcfce7]",
      barClass: "bg-gradient-to-r from-[#263d21] to-[#4a7c2c]",
      targetTab: "appointments",
    },
    {
      label: "Shop Orders",
      value: orders,
      sub: orders > 0 ? "Active shipments & history" : "Ayurveda store orders",
      badge: "E-Shop",
      widthClass: getProgressWidthClass(orders > 0 ? 100 : 0),
      icon: ShoppingBag,
      iconWrap: "bg-amber-50 text-amber-700 border-amber-200/80",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      barClass: "bg-gradient-to-r from-amber-500 to-orange-400",
      targetTab: "shop",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      {stats.map((s, i) => {
        const IconComponent = s.icon;
        return (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.05 }}
            onClick={() => onSelectTab && onSelectTab(s.targetTab)}
            className={`group relative overflow-hidden bg-white border border-gray-200/75 rounded-2xl p-4 sm:p-5 shadow-sm transition-all duration-200 ${
              onSelectTab
                ? "cursor-pointer hover:border-[#4a7c2c]/45 hover:shadow-md hover:-translate-y-0.5"
                : ""
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className={`p-2.5 rounded-xl border shrink-0 ${s.iconWrap}`}>
                <IconComponent className="w-5 h-5" />
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wide ${s.badgeClass}`}
              >
                {s.badge}
              </span>
            </div>

            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight leading-none">
                {s.value}
              </p>
              <p className="text-xs font-extrabold text-gray-800 mt-1.5">
                {s.label}
              </p>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5 truncate">
                {s.sub}
              </p>
            </div>

            <div className="mt-3.5 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${s.barClass} ${s.widthClass}`}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default StatsBar;
