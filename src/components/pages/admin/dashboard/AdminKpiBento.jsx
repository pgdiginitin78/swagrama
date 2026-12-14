import React, { useMemo } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  Hotel,
  IndianRupee,
  Stethoscope,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

const formatCurrency = (val) => {
  const num = Number(val || 0);
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
  return `₹${num.toLocaleString("en-IN")}`;
};

const SparkTooltip = ({ active, payload, dataKey }) => {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0];
  const val = Number(pt?.value || 0);
  const label = pt?.payload?.day;
  const isCount = dataKey === "bookings";

  return (
    <div className="bg-[#0f1f0f] text-white border border-[#4a7c2c]/60 rounded-md px-2 py-1 shadow-md text-[9.5px] font-bold leading-tight whitespace-nowrap pointer-events-none">
      {label ? <span className="text-[#bef264] mr-1.5">{label}:</span> : null}
      <span>{isCount ? val.toLocaleString("en-IN") : `₹${val.toLocaleString("en-IN")}`}</span>
    </div>
  );
};

const AdminKpiBento = ({
  kpi,
  revenueTrends = [],
  activeCategory,
  onSelectCategory,
}) => {
  const sparkData = useMemo(() => {
    const rawSpark = Array.isArray(kpi?.sparklines) ? kpi.sparklines : [];
    const sparkHasSignal = rawSpark.some(
      (d) =>
        Number(d?.revenue || 0) > 0 ||
        Number(d?.bookings || 0) > 0 ||
        Number(d?.therapy || 0) > 0 ||
        Number(d?.opd || 0) > 0 ||
        Number(d?.stay || 0) > 0
    );

    const kpiHasSignal =
      Number(kpi?.totalRevenue || 0) > 0 || Number(kpi?.totalBookings || 0) > 0;

    let baseSeries = rawSpark;
    if (!sparkHasSignal && kpiHasSignal && Array.isArray(revenueTrends) && revenueTrends.length > 0) {
      baseSeries = revenueTrends.map((t) => ({
        day: t.label || t.fullDate || "",
        revenue: Number(t.amount || 0),
        bookings: Number(t.bookings || 0),
        therapy: Number(t.therapyAmount || 0),
        opd: Number(t.opdAmount || 0),
        stay: Number(t.stayAmount || 0),
      }));
    }

    const normalized = baseSeries.map((pt, idx) => ({
      day: pt?.day || `${idx + 1}`,
      revenue: Number(pt?.revenue || 0),
      bookings: Number(pt?.bookings || 0),
      therapy: Number(pt?.therapy || 0),
      opd: Number(pt?.opd || 0),
      stay: Number(pt?.stay || 0),
    }));

    if (normalized.length === 0) {
      return [
        { day: "Start", revenue: 0, bookings: 0, therapy: 0, opd: 0, stay: 0 },
        { day: "End", revenue: 0, bookings: 0, therapy: 0, opd: 0, stay: 0 },
      ];
    }

    if (normalized.length === 1) {
      return [
        { day: "", revenue: 0, bookings: 0, therapy: 0, opd: 0, stay: 0 },
        normalized[0],
      ];
    }

    return normalized;
  }, [kpi, revenueTrends]);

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

  const renderSparkline = (card) => (
    <ResponsiveContainer width="100%" height="100%" debounce={180}>
      <AreaChart data={sparkData} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
        <defs>
          <linearGradient id={card.gradId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor={card.stroke}
              stopOpacity={card.featured ? 0.45 : 0.3}
            />
            <stop offset="95%" stopColor={card.stroke} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <XAxis dataKey="day" hide />
        <YAxis
          hide
          domain={[0, (dataMax) => (dataMax > 0 ? Math.ceil(dataMax * 1.18) : 10)]}
        />
        <RechartsTooltip
          content={<SparkTooltip dataKey={card.dataKey} />}
          cursor={{ stroke: card.stroke, strokeOpacity: 0.35, strokeWidth: 1 }}
        />
        <Area
          type="monotone"
          dataKey={card.dataKey}
          stroke={card.stroke}
          strokeWidth={1.75}
          fill={`url(#${card.gradId})`}
          baseValue={0}
          dot={(dotProps) => {
            const val = Number(dotProps?.payload?.[card.dataKey] || 0);
            if (val <= 0) return null;
            return (
              <circle
                key={`dot-${card.id}-${dotProps.index}`}
                cx={dotProps.cx}
                cy={dotProps.cy}
                r={2.4}
                fill={card.stroke}
                stroke={card.featured ? "#0f1f0f" : "#ffffff"}
                strokeWidth={1}
              />
            );
          }}
          activeDot={{
            r: 3.5,
            fill: card.stroke,
            stroke: card.featured ? "#0f1f0f" : "#ffffff",
            strokeWidth: 1.5,
          }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );

  return (
    <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
      {cards.map((card) => {
        const IconComp = card.icon;
        const isSelected =
          card.filterCat &&
          card.filterCat !== "all" &&
          activeCategory === card.filterCat;

        if (card.featured) {
          return (
            <div
              key={card.id}
              onClick={() => onSelectCategory && onSelectCategory("all")}
              className="col-span-2 sm:col-span-1 relative overflow-hidden rounded-xl bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] p-2.5 sm:p-3 text-white shadow-md shadow-emerald-950/15 cursor-pointer flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="relative z-10 flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-white/85 min-w-0">
                  <span className="p-1 rounded-[5px] bg-white/10 border border-white/15 text-[#a3e635] shrink-0">
                    <IconComp className="w-3 h-3" />
                  </span>
                  <span className="truncate">{card.title}</span>
                </span>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#a3e635] text-[#0f1f0f] text-[9px] font-black shrink-0">
                  {card.positive ? (
                    <ArrowUpRight className="w-2.5 h-2.5" />
                  ) : (
                    <ArrowDownRight className="w-2.5 h-2.5" />
                  )}
                  {card.delta}
                </span>
              </div>

              <div className="relative z-10 mt-1.5">
                <p className="text-lg sm:text-xl xl:text-[22px] font-black tracking-tight leading-none text-white">
                  {card.value}
                </p>
                <p className="text-[9.5px] text-[#bef264]/85 font-medium mt-0.5 truncate">
                  {card.sub}
                </p>
              </div>

              <div className="relative z-10 h-10 w-full mt-1.5">
                {renderSparkline(card)}
              </div>
            </div>
          );
        }

        return (
          <div
            key={card.id}
            onClick={() =>
              card.filterCat &&
              onSelectCategory &&
              onSelectCategory(
                activeCategory === card.filterCat ? "all" : card.filterCat
              )
            }
            className={`relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between shadow-xs ${
              isSelected
                ? "border-[#4a7c2c] ring-2 ring-[#4a7c2c]/20"
                : "border-[#dce6d5] hover:border-[#4a7c2c]/55 hover:shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-gray-700 min-w-0">
                <span className="p-1 rounded-[5px] bg-[#f4f7f1] border border-[#dce6d5] text-[#263d21] shrink-0">
                  <IconComp className="w-3 h-3" />
                </span>
                <span className="truncate">{card.title}</span>
              </span>
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${
                  card.positive
                    ? "bg-[#f0fdf4] text-[#263d21] border border-[#bbf7d0]"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {card.delta}
              </span>
            </div>

            <div className="mt-1.5">
              <p className="text-lg sm:text-xl xl:text-[22px] font-black text-[#0f1f0f] tracking-tight leading-none">
                {card.value}
              </p>
              <p className="text-[9.5px] text-gray-500 font-medium mt-0.5 truncate">
                {card.sub}
              </p>
            </div>

            <div className="h-9 sm:h-10 w-full mt-1.5">
              {renderSparkline(card)}
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default React.memo(AdminKpiBento);
