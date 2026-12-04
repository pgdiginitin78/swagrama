import React from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  Hotel,
  IndianRupee,
  Stethoscope,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

const formatCurrency = (val) => {
  const num = Number(val || 0);
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
  return `₹${num.toLocaleString("en-IN")}`;
};

const AdminKpiBento = ({ kpi, activeCategory, onSelectCategory }) => {
  const sparkData = kpi?.sparklines || [];
  const revDelta = Number(kpi?.revenueDeltaPct ?? 0);
  const bookingsDelta = Number(kpi?.bookingsDeltaPct ?? 0);

  const cards = [
    {
      id: "all",
      title: "Total Revenue",
      value: formatCurrency(kpi?.totalRevenue),
      delta: `${revDelta >= 0 ? "+" : ""}${revDelta}%`,
      positive: revDelta >= 0,
      sub: `OPD + Therapy + Stay + Events`,
      icon: IndianRupee,
      dataKey: "revenue",
      stroke: "#a3e635",
      gradId: "adminSparkHero",
      featured: true,
    },
    {
      id: "bookings",
      title: "Total Bookings",
      value: (kpi?.totalBookings ?? 0).toLocaleString("en-IN"),
      delta: `${bookingsDelta >= 0 ? "+" : ""}${bookingsDelta}%`,
      positive: bookingsDelta >= 0,
      sub: `${kpi?.confirmationRatePct ?? 0}% confirmed rate`,
      icon: CalendarCheck2,
      dataKey: "bookings",
      stroke: "#263d21",
      gradId: "adminSparkBookings",
      filterCat: "all",
    },
    {
      id: "therapy",
      title: "Therapy Revenue",
      value: formatCurrency(kpi?.therapyRevenue),
      delta: `${kpi?.therapyCount ?? 0} sessions`,
      positive: true,
      sub: "Detox · Nature · Yoga · Beauty",
      icon: Activity,
      dataKey: "therapy",
      stroke: "#4a7c2c",
      gradId: "adminSparkTherapy",
      filterCat: "therapy",
    },
    {
      id: "opd",
      title: "OPD Clinic",
      value: formatCurrency(kpi?.opdRevenue),
      delta: `${kpi?.opdCount ?? 0} visits`,
      positive: true,
      sub: "Doctor consultations",
      icon: Stethoscope,
      dataKey: "opd",
      stroke: "#0f766e",
      gradId: "adminSparkOpd",
      filterCat: "opd",
    },
    {
      id: "stay",
      title: "Wellness Stay",
      value: formatCurrency(kpi?.stayRevenue),
      delta: `${kpi?.stayOccupancyPct ?? 0}% occ.`,
      positive: true,
      sub: `${kpi?.stayCount ?? 0} active check-ins`,
      icon: Hotel,
      dataKey: "stay",
      stroke: "#d97706",
      gradId: "adminSparkStay",
      filterCat: "stay",
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {cards.map((card, idx) => {
        const IconComp = card.icon;
        const isSelected =
          card.filterCat &&
          card.filterCat !== "all" &&
          activeCategory === card.filterCat;

        if (card.featured) {
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.05 }}
              whileHover={{ y: -3 }}
              onClick={() => onSelectCategory && onSelectCategory("all")}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] p-4 text-white shadow-lg shadow-emerald-950/15 cursor-pointer flex flex-col justify-between"
            >
              <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#a3e635]/15 blur-2xl" />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white/80">
                  <span className="p-1.5 rounded-[6px] bg-white/10 border border-white/15 text-[#a3e635]">
                    <IconComp className="w-3.5 h-3.5" />
                  </span>
                  {card.title}
                </span>
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#a3e635] text-[#0f1f0f] text-[10px] font-black">
                  {card.positive ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  {card.delta}
                </span>
              </div>

              <div className="relative z-10 mt-2.5">
                <p className="text-2xl sm:text-[26px] font-black tracking-tight leading-none text-white">
                  {card.value}
                </p>
                <p className="text-[10px] text-[#bef264]/80 font-medium mt-1 truncate">
                  {card.sub}
                </p>
              </div>

              <div className="relative z-10 h-14 w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData}>
                    <defs>
                      <linearGradient id={card.gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a3e635" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#a3e635" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey={card.dataKey}
                      stroke={card.stroke}
                      strokeWidth={2}
                      fill={`url(#${card.gradId})`}
                      dot={false}
                      isAnimationActive={true}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          );
        }

        return (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.05 }}
            whileHover={{ y: -3 }}
            onClick={() =>
              card.filterCat &&
              onSelectCategory &&
              onSelectCategory(
                activeCategory === card.filterCat ? "all" : card.filterCat
              )
            }
            className={`relative overflow-hidden rounded-2xl bg-white p-4 border transition-all cursor-pointer flex flex-col justify-between shadow-sm ${
              isSelected
                ? "border-[#4a7c2c] ring-2 ring-[#4a7c2c]/20"
                : "border-[#dce6d5] hover:border-[#4a7c2c]/55 hover:shadow-md"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-600 truncate">
                <span className="p-1.5 rounded-[6px] bg-[#f4f7f1] border border-[#dce6d5] text-[#263d21] shrink-0">
                  <IconComp className="w-3.5 h-3.5" />
                </span>
                <span className="truncate">{card.title}</span>
              </span>
              <span
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                  card.positive
                    ? "bg-[#f0fdf4] text-[#263d21] border border-[#bbf7d0]"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {card.delta}
              </span>
            </div>

            <div className="mt-2.5">
              <p className="text-xl sm:text-2xl font-black text-[#0f1f0f] tracking-tight leading-none">
                {card.value}
              </p>
              <p className="text-[10px] text-gray-500 font-medium mt-1 truncate">
                {card.sub}
              </p>
            </div>

            <div className="h-12 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparkData}>
                  <defs>
                    <linearGradient id={card.gradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={card.stroke} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={card.stroke} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey={card.dataKey}
                    stroke={card.stroke}
                    strokeWidth={2}
                    fill={`url(#${card.gradId})`}
                    dot={false}
                    isAnimationActive={true}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        );
      })}
    </section>
  );
};

export default AdminKpiBento;
