import React, { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Download,
  PieChart as PieIcon,
  Radar as RadarIcon,
  TrendingUp,
} from "lucide-react";

const CHART_PALETTE = ["#263d21", "#4a7c2c", "#84cc16", "#d97706", "#0f766e", "#65a30d"];

const ChartTooltipCard = ({ active, payload, label }) => {
  if (!active || !Array.isArray(payload) || !payload.length) return null;
  const fullDate = payload[0]?.payload?.fullDate;

  return (
    <div className="bg-[#0f1f0f] text-white border border-[#4a7c2c]/60 rounded-xl px-3.5 py-2.5 shadow-xl space-y-1">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#bef264]">
        {fullDate || label || payload[0]?.name}
      </p>
      {payload.map((entry, idx) => {
        const isMoney =
          String(entry.dataKey || "").toLowerCase().includes("amount") ||
          String(entry.name || "").includes("₹");
        const valNum = Number(entry.value || 0);
        return (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 text-xs font-bold"
          >
            <span className="text-white/75">{entry.name}:</span>
            <span className="text-white font-black">
              {isMoney ? `₹${valNum.toLocaleString("en-IN")}` : valNum.toLocaleString("en-IN")}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const MiniRingStat = ({ title, subtitle, valuePct, color }) => {
  const ringData = [
    { name: "track", value: 100, fill: "#edf3e8" },
    { name: title, value: Math.min(100, Math.max(0, Number(valuePct || 0))), fill: color },
  ];

  return (
    <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#f8faf6] border border-[#e3ecdd]">
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold text-[#1a2a0f] truncate">{title}</p>
        <p className="text-[9.5px] text-gray-500 font-medium truncate">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div className="w-9 h-9">
          <ResponsiveContainer width="100%" height="100%" debounce={180}>
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="68%"
              outerRadius="100%"
              barSize={5}
              data={ringData}
              startAngle={90}
              endAngle={-270}
            >
              <RadialBar dataKey="value" cornerRadius={5} isAnimationActive={false} />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
        <span className="text-sm font-black text-[#0f1f0f] min-w-[34px] text-right">
          {valuePct}%
        </span>
      </div>
    </div>
  );
};

const AdminChartsGrid = ({
  revenueTrends = [],
  sourceBreakdown = [],
  therapySplit = [],
  categoryBreakdown = [],
  kpi,
  onExportReport,
  exporting = false,
  onSelectCategory,
}) => {
  const [trendMode, setTrendMode] = useState("area");
  const [trendMetric, setTrendMetric] = useState("amount");

  const safeTrends = revenueTrends.length > 0 ? revenueTrends : [{ label: "—", amount: 0, bookings: 0 }];
  const safeSources =
    sourceBreakdown.length > 0
      ? sourceBreakdown
      : [
          { source: "Web Portal", bookings: 0, revenue: 0 },
          { source: "App", bookings: 0, revenue: 0 },
          { source: "Aayurmitra", bookings: 0, revenue: 0 },
        ];
  const safeCategory =
    categoryBreakdown.length > 0
      ? categoryBreakdown
      : [
          { category: "OPD Clinic", amount: 0, count: 0 },
          { category: "Therapies", amount: 0, count: 0 },
          { category: "Wellness Stay", amount: 0, count: 0 },
          { category: "Community", amount: 0, count: 0 },
        ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]">
                <TrendingUp className="w-3.5 h-3.5 text-[#4a7c2c]" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Revenue &amp; Sessions Overview
                </h2>
                <p className="text-[10px] text-gray-500 font-medium">
                  Real-time trend across selected filters &amp; date range
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center p-0.5 bg-[#eff4eb] border border-[#d6e2cd] rounded-[5px]">
                {[
                  { id: "amount", label: "Revenue (₹)" },
                  { id: "bookings", label: "Bookings" },
                  { id: "stacked", label: "Dept Split" },
                ].map((m) => {
                  const active = trendMetric === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTrendMetric(m.id)}
                      className={`h-6 px-2 rounded-[4px] text-[10px] font-bold transition-colors ${
                        active
                          ? "bg-white text-[#263d21] shadow-xs"
                          : "text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center p-0.5 bg-[#eff4eb] border border-[#d6e2cd] rounded-[5px]">
                {[
                  { id: "area", label: "Area" },
                  { id: "bar", label: "Bar" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTrendMode(t.id)}
                    className={`h-6 px-2 rounded-[4px] text-[10px] font-bold transition-colors ${
                      trendMode === t.id
                        ? "bg-[#263d21] text-white shadow-xs"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onExportReport}
                disabled={exporting}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[5px] bg-[#0f1f0f] hover:bg-[#263d21] text-white text-[10px] font-bold transition-colors disabled:opacity-60"
              >
                <Download className="w-3 h-3 text-[#a3e635]" />
                <span>Download CSV</span>
              </button>
            </div>
          </div>

          <div className="h-[190px] sm:h-[210px] w-full pt-2.5">
            <ResponsiveContainer width="100%" height="100%" debounce={180}>
              {trendMode === "bar" ? (
                <BarChart data={safeTrends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2e8" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: "#6b7280" }}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: "#6b7280" }}
                    width={48}
                    tickFormatter={(v) =>
                      trendMetric === "bookings"
                        ? v
                        : v >= 1000
                          ? `₹${(v / 1000).toFixed(0)}k`
                          : `₹${v}`
                    }
                  />
                  <RechartsTooltip content={<ChartTooltipCard />} />
                  {trendMetric === "stacked" ? (
                    <>
                      <Bar dataKey="opdAmount" name="OPD (₹)" stackId="rev" fill="#263d21" radius={[0, 0, 0, 0]} maxBarSize={24} animationDuration={250} />
                      <Bar dataKey="therapyAmount" name="Therapy (₹)" stackId="rev" fill="#4a7c2c" maxBarSize={24} animationDuration={250} />
                      <Bar dataKey="stayAmount" name="Stay (₹)" stackId="rev" fill="#d97706" maxBarSize={24} animationDuration={250} />
                      <Bar dataKey="communityAmount" name="Community (₹)" stackId="rev" fill="#0f766e" radius={[5, 5, 0, 0]} maxBarSize={24} animationDuration={250} />
                    </>
                  ) : (
                    <Bar
                      dataKey={trendMetric === "bookings" ? "bookings" : "amount"}
                      name={trendMetric === "bookings" ? "Bookings" : "Revenue (₹)"}
                      fill="#263d21"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={26}
                      animationDuration={250}
                    />
                  )}
                </BarChart>
              ) : (
                <AreaChart data={safeTrends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminMainArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4a7c2c" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#4a7c2c" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="adminOpdArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#263d21" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#263d21" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="adminStayArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d97706" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2e8" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: "#6b7280" }}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: "#6b7280" }}
                    width={48}
                    tickFormatter={(v) =>
                      trendMetric === "bookings"
                        ? v
                        : v >= 1000
                          ? `₹${(v / 1000).toFixed(0)}k`
                          : `₹${v}`
                    }
                  />
                  <RechartsTooltip content={<ChartTooltipCard />} />
                  {trendMetric === "stacked" ? (
                    <>
                      <Area type="monotone" dataKey="therapyAmount" name="Therapy (₹)" stroke="#4a7c2c" strokeWidth={2} fill="url(#adminMainArea)" animationDuration={250} />
                      <Area type="monotone" dataKey="opdAmount" name="OPD (₹)" stroke="#263d21" strokeWidth={2} fill="url(#adminOpdArea)" animationDuration={250} />
                      <Area type="monotone" dataKey="stayAmount" name="Stay (₹)" stroke="#d97706" strokeWidth={2} fill="url(#adminStayArea)" animationDuration={250} />
                    </>
                  ) : (
                    <Area
                      type="monotone"
                      dataKey={trendMetric === "bookings" ? "bookings" : "amount"}
                      name={trendMetric === "bookings" ? "Bookings" : "Revenue (₹)"}
                      stroke="#263d21"
                      strokeWidth={2.5}
                      fill="url(#adminMainArea)"
                      activeDot={{ r: 5, fill: "#4a7c2c", stroke: "#ffffff", strokeWidth: 2 }}
                      animationDuration={250}
                    />
                  )}
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]">
                <RadarIcon className="w-3.5 h-3.5 text-[#4a7c2c]" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Channel Mix &amp; Health
                </h2>
                <p className="text-[10px] text-gray-500 font-medium">
                  Source radar &amp; conversion gauges
                </p>
              </div>
            </div>
          </div>

          <div className="h-[135px] sm:h-[145px] w-full">
            <ResponsiveContainer width="100%" height="100%" debounce={180}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={safeSources}>
                <PolarGrid stroke="#e2ebdc" />
                <PolarAngleAxis
                  dataKey="source"
                  tick={{ fontSize: 10, fontWeight: 700, fill: "#3a4a30" }}
                />
                <PolarRadiusAxis tick={false} axisLine={false} />
                <RechartsTooltip content={<ChartTooltipCard />} />
                <Radar
                  name="Bookings"
                  dataKey="bookings"
                  stroke="#4a7c2c"
                  strokeWidth={2}
                  fill="#4a7c2c"
                  fillOpacity={0.28}
                  isAnimationActive={false}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5">
            <MiniRingStat
              title="Payment Success"
              subtitle="Completed digital/clinic receipts"
              valuePct={kpi?.paymentSuccessRatePct ?? 0}
              color="#4a7c2c"
            />
            <MiniRingStat
              title="Booking Confirmation"
              subtitle="Non-cancelled active visits"
              valuePct={kpi?.confirmationRatePct ?? 0}
              color="#263d21"
            />
            <MiniRingStat
              title="Stay Occupancy"
              subtitle="Confirmed room utilization"
              valuePct={kpi?.stayOccupancyPct ?? 0}
              color="#d97706"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]">
                <PieIcon className="w-3.5 h-3.5 text-[#4a7c2c]" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Therapy Type Distribution
                </h2>
                <p className="text-[10px] text-gray-500 font-medium">
                  Breakdown by holistic therapy stream
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[9.5px] font-extrabold text-[#263d21]">
              {kpi?.therapyCount ?? 0} total
            </span>
          </div>

          {therapySplit.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center pt-2 flex-1">
              <div className="relative h-[165px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%" debounce={180}>
                  <PieChart>
                    <Pie
                      data={therapySplit}
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={66}
                      paddingAngle={4}
                      dataKey="count"
                      nameKey="therapyName"
                      isAnimationActive={false}
                    >
                      {therapySplit.map((entry, idx) => (
                        <Cell
                          key={entry.therapyName || idx}
                          fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<ChartTooltipCard />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-black text-[#0f1f0f] leading-none">
                    {kpi?.therapyCount ?? 0}
                  </span>
                  <span className="text-[8.5px] font-bold uppercase tracking-wider text-gray-400 mt-0.5">
                    Therapies
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 max-h-[165px] overflow-y-auto no-scrollbar">
                {therapySplit.map((t, idx) => (
                  <div
                    key={t.therapyName}
                    className="flex items-center justify-between gap-1.5 p-1.5 rounded-lg bg-[#f8faf6] border border-[#e3ecdd]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          idx === 0
                            ? "bg-[#263d21]"
                            : idx === 1
                              ? "bg-[#4a7c2c]"
                              : idx === 2
                                ? "bg-[#84cc16]"
                                : idx === 3
                                  ? "bg-[#d97706]"
                                  : "bg-[#0f766e]"
                        }`}
                      />
                      <span className="text-[11px] font-bold text-[#1a2a0f] truncate">
                        {t.therapyName}
                      </span>
                    </div>
                    <span className="text-[10px] font-black text-[#263d21] shrink-0">
                      {t.percentage}% ({t.count})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[165px] flex flex-col items-center justify-center text-center bg-[#f8faf6] rounded-xl border border-dashed border-[#cddbc5] mt-2">
              <p className="text-xs font-extrabold text-gray-700">
                No therapy bookings in this range
              </p>
              <p className="text-[10.5px] text-gray-500 mt-0.5">
                Adjust period or status filters to view distribution
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]">
                <BarChart3 className="w-3.5 h-3.5 text-[#4a7c2c]" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Department Revenue &amp; Volume
                </h2>
                <p className="text-[10px] text-gray-500 font-medium">
                  Click any bar or chip to filter dashboard data
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {safeCategory.map((c) => (
                <button
                  key={c.category}
                  type="button"
                  onClick={() =>
                    c.key && onSelectCategory && onSelectCategory(c.key)
                  }
                  className="px-2 py-0.5 rounded-[5px] bg-[#f4f8f1] hover:bg-[#263d21] hover:text-white border border-[#d6e2cd] text-[9.5px] font-bold text-[#263d21] transition-colors"
                >
                  {c.category}: {c.count}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[175px] w-full pt-2.5">
            <ResponsiveContainer width="100%" height="100%" debounce={180}>
              <BarChart
                data={safeCategory}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf2e8" />
                <XAxis
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fontWeight: 700, fill: "#3a4a30" }}
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fontWeight: 600, fill: "#6b7280" }}
                  width={48}
                  tickFormatter={(v) =>
                    v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
                  }
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fontWeight: 600, fill: "#4a7c2c" }}
                  width={32}
                />
                <RechartsTooltip content={<ChartTooltipCard />} />
                <Bar
                  yAxisId="left"
                  dataKey="amount"
                  name="Revenue (₹)"
                  fill="#263d21"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  animationDuration={250}
                />
                <Bar
                  yAxisId="right"
                  dataKey="count"
                  name="Bookings"
                  fill="#84cc16"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                  animationDuration={250}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(AdminChartsGrid);
