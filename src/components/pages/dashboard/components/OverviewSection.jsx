import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowForward as ArrowForwardIcon,
  AutoAwesome as SparkleIcon,
  CheckCircle as CheckCircleIcon,
  History as HistoryIcon,
} from "@mui/icons-material";
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  LayoutGrid,
  List,
  Search,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import ActivityCard from "./ActivityCard";
import MembershipIcon from "../../../../assets/membershipIcon.svg";
import GroupedPersonCard from "./GroupedPersonCard";
import PersonBookingsModal from "./PersonBookingsModal";
import {
  ActivityGridSkeleton,
  ActivityTimelineSkeleton,
  GroupedPersonSkeleton,
  OverviewDashboardSkeleton,
  ShimmerBlock,
  SpotlightSidebarSkeleton,
} from "./DashboardSkeletons";

const groupBookingsByPerson = (list = [], defaultType = "Activity") => {
  const groupsMap = new Map();
  const safeList = Array.isArray(list) ? list : [];

  safeList.forEach((item) => {
    const rawName = item.userName || item.name || item.patientName || "User";
    const key = (
      item.userId ||
      item.patientId ||
      item.userName ||
      item.name ||
      "unknown"
    )
      .toString()
      .trim()
      .toLowerCase();

    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        key,
        userName: rawName,
        gender: item.gender || item.userGender || "male",
        department: item.department || item.Department || item.type,
        type: item.type || defaultType,
        items: [],
      });
    }

    groupsMap.get(key).items.push(item);
  });

  const groups = Array.from(groupsMap.values());
  groups.forEach((group) => {
    group.items.sort((a, b) => {
      const da = new Date(a.date || a.Date || a.appointmentDate || 0).getTime();
      const db = new Date(b.date || b.Date || b.appointmentDate || 0).getTime();
      return db - da;
    });
  });

  return groups;
};

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function formatSpotlightDate(dateStr) {
  if (!dateStr) return "Upcoming";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatSpotlightTime(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return "";
  const clean = timeStr.trim();
  if (/am|pm/i.test(clean)) return clean;
  if (clean.includes(":")) {
    const [hStr, mStr] = clean.split(":");
    let h = parseInt(hStr, 10);
    if (!isNaN(h)) {
      const ampm = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      return `${h}:${(mStr || "00").slice(0, 2)} ${ampm}`;
    }
  }
  return clean;
}

function getRelativeDayLabel(dateStr) {
  if (!dateStr) return "Scheduled";
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return "Scheduled";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayStart = new Date(target);
  dayStart.setHours(0, 0, 0, 0);
  const diffDays = Math.round((dayStart - today) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1) return `In ${diffDays} days`;
  return "Scheduled";
}

const OverviewSection = ({
  user,
  userDashboardCount,
  upcomingActivities = [],
  filterType = "upcoming",
  onFilterChange,
  loading = false,
  loadingActivities = false,
  setActiveTab,
  setSelectedItem,
}) => {
  const navigate = useNavigate();
  const [selectedPersonGroup, setSelectedPersonGroup] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [viewMode, setViewMode] = useState("timeline");

  const upcomingCount = userDashboardCount?.upcomingCount || 0;
  const completedCount = userDashboardCount?.completedCount || 0;
  const orderCount = userDashboardCount?.orderCount || 0;
  const totalSessions = upcomingCount + completedCount;
  const completionPct =
    totalSessions > 0 ? Math.round((completedCount / totalSessions) * 100) : 0;

  const nextSpotlight = useMemo(() => {
    if (!upcomingActivities.length || filterType === "previous") return null;
    const sorted = [...upcomingActivities].sort((a, b) => {
      const da = new Date(a.date || a.appointmentDate || 0).getTime();
      const db = new Date(b.date || b.appointmentDate || 0).getTime();
      return da - db;
    });
    return sorted[0] || null;
  }, [upcomingActivities, filterType]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upcomingActivities.filter((item) => {
      const lowerType = String(item.type || "").toLowerCase();
      if (categoryFilter === "therapies" && !lowerType.includes("therapy")) {
        return false;
      }
      if (categoryFilter === "opd" && lowerType !== "opd") {
        return false;
      }
      if (!q) return true;
      const searchable = [
        item.userName,
        item.patientName,
        item.therapyName,
        item.title,
        item.doctorName,
        item.department,
        item.therapyType,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [upcomingActivities, searchQuery, categoryFilter]);

  const processedActivities = useMemo(() => {
    if (filterType !== "previous") {
      return { isGrouped: false, items: filteredActivities };
    }
    const grouped = groupBookingsByPerson(filteredActivities, "Activity");
    return { isGrouped: true, items: grouped };
  }, [filteredActivities, filterType]);

  const membershipPerks = user?.membershipPerks || [
    "15% Store Discount",
    "Unlimited Yoga Access",
    "Priority OPD Support",
    "Full Health Records",
  ];

  if (loading) {
    return <OverviewDashboardSkeleton />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Top Split Architecture: Integrated Welcome/Metrics Canvas + Digital Membership Pass */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] p-5 sm:p-7 text-white shadow-xl shadow-emerald-950/15 flex flex-col justify-between"
        >
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.08, 1], opacity: [0.28, 0.42, 0.28] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#4a7c2c]/35 blur-3xl"
          />
          <div className="pointer-events-none absolute bottom-0 left-1/4 w-56 h-56 rounded-full bg-[#a3e635]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#bef264]">
                <SparkleIcon sx={{ color: "#a3e635", fontSize: 13 }} />
                <span>{getTimeGreeting()} · Swagrama Wellness Hub</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                नमस्ते,{" "}
                <span className="text-[#a3e635]">
                  {user?.firstName || "Guest"}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-white/75 font-medium max-w-lg leading-relaxed">
                Your holistic care timeline, active therapies, and Ayurveda consultations organized cleanly in one view.
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate("/healing")}
                className="group inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[6px] bg-gradient-to-b from-[#bef264] to-[#a3e635] hover:from-[#d9f99d] hover:to-[#bef264] border border-[#ecfccb]/70 text-[#0f1f0f] text-xs font-extrabold tracking-[0.01em] shadow-[0_4px_14px_rgba(163,230,53,0.25),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all"
              >
                <span>Book New Session</span>
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab("therapies")}
                className="group inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[6px] bg-white/[0.09] hover:bg-white/[0.17] border border-white/25 hover:border-white/40 backdrop-blur-md text-white text-xs font-bold tracking-[0.01em] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-all"
              >
                <span>All Therapies</span>
                <ArrowForwardIcon
                  sx={{ fontSize: 14 }}
                  className="group-hover:translate-x-0.5 transition-transform"
                />
              </motion.button>
            </div>
          </div>

          {/* Embedded 4-Tile Glass Metric Matrix */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/15">
            {[
              {
                label: "Upcoming",
                value: upcomingCount,
                sub: "Scheduled",
                icon: CalendarClock,
                tab: "therapies",
              },
              {
                label: "Completed",
                value: completedCount,
                sub: "Total visits",
                icon: CheckCircle2,
                tab: "appointments",
              },
              {
                label: "Completion",
                value: `${completionPct}%`,
                sub: "Care progress",
                icon: Sparkles,
                tab: "overview",
              },
              {
                label: "Orders",
                value: orderCount,
                sub: "E-Shop items",
                icon: ShoppingBag,
                tab: "shop",
              },
            ].map((metric, idx) => {
              const IconComp = metric.icon;
              const isInteractive = metric.tab !== "overview";
              return (
                <motion.div
                  key={metric.label}
                  role={isInteractive ? "button" : undefined}
                  tabIndex={isInteractive ? 0 : undefined}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: 0.1 + idx * 0.045,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={isInteractive ? { y: -2, scale: 1.01 } : undefined}
                  whileTap={isInteractive ? { scale: 0.985 } : undefined}
                  onClick={() => isInteractive && setActiveTab(metric.tab)}
                  onKeyDown={(e) => {
                    if (
                      isInteractive &&
                      (e.key === "Enter" || e.key === " ")
                    ) {
                      e.preventDefault();
                      setActiveTab(metric.tab);
                    }
                  }}
                  className={`text-left p-3.5 rounded-2xl bg-white/10 border border-white/15 transition-colors group ${
                    isInteractive
                      ? "cursor-pointer hover:bg-white/15 hover:border-white/30"
                      : "cursor-default"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-white/75">
                      {metric.label}
                    </span>
                    <IconComp className="w-4 h-4 text-[#a3e635] shrink-0" />
                  </div>
                  <p className="text-xl sm:text-2xl font-black text-white mt-1.5 leading-none">
                    {metric.value}
                  </p>
                  <p className="text-[10px] text-[#bef264]/80 font-medium mt-1 truncate">
                    {metric.sub}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Digital Privilege Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-4 rounded-3xl bg-gradient-to-br from-[#0f1f0f] via-[#1b361a] to-[#345c26] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 flex flex-col justify-between relative overflow-hidden border border-[#4a7c2c]/35"
        >
          <div className="pointer-events-none absolute -right-8 -bottom-10 w-36 h-36 rounded-full bg-[#a3e635]/15 blur-2xl" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-black uppercase tracking-widest text-[#bef264]">
                Privilege Pass
              </span>
              <div className="p-2 rounded-xl bg-white/10 border border-white/15">
                <img src={MembershipIcon} alt="Membership" className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-4">
              <p className="text-2xl font-black tracking-tight text-white">
                {user?.membershipRank || "Silver Plus"}
              </p>
              <p className="text-xs text-white/70 font-medium mt-0.5">
                {user?.firstName} {user?.lastName} · Since{" "}
                {user?.membershipSince || "Jan 2026"}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
              {membershipPerks.slice(0, 4).map((perk, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/10"
                >
                  <CheckCircleIcon
                    sx={{ color: "#a3e635", fontSize: 13, flexShrink: 0 }}
                  />
                  <span className="text-[11px] font-semibold text-white/90 truncate">
                    {perk}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab("membership")}
            className="group relative z-10 mt-5 w-full h-10 px-4 rounded-[6px] bg-white hover:bg-[#ecfccb] border border-white/90 text-[#0f1f0f] text-xs font-extrabold tracking-[0.01em] shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-all flex items-center justify-center gap-1.5"
          >
            <span>Explore & Upgrade Tiers</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </motion.button>
        </motion.div>
      </div>

      {/* Main Content Workspace: Schedule Stream + Spotlight & Shortcuts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Activity Timeline Panel */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="xl:col-span-8 bg-white border border-[#dce6d5] rounded-3xl p-4 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
                {filterType === "today"
                  ? "Today's Care Schedule"
                  : filterType === "upcoming"
                    ? "Upcoming Care Schedule"
                    : "Past Care History"}
              </h2>
              {loadingActivities ? (
                <ShimmerBlock className="h-5 w-9 rounded-full" />
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21] text-[11px] font-extrabold">
                  {filteredActivities.length}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onFilterChange && (
                <div className="inline-flex items-center p-1 bg-[#eff4eb] rounded-[6px] border border-[#d6e2cd]">
                  {[
                    {
                      id: "upcoming",
                      label: "Upcoming",
                      dotClass: "bg-[#4a7c2c] animate-pulse",
                      activeText: "text-[#263d21]",
                    },
                    {
                      id: "today",
                      label: "Today's",
                      dotClass: "bg-emerald-500 animate-ping",
                      activeText: "text-emerald-700",
                    },
                    {
                      id: "previous",
                      label: "Previous",
                      isHistory: true,
                      activeText: "text-gray-900",
                    },
                  ].map((tab) => {
                    const isActive = filterType === tab.id;
                    return (
                      <motion.button
                        key={tab.id}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onFilterChange(tab.id)}
                        className={`relative inline-flex items-center gap-1.5 h-7 px-3 rounded-[6px] text-xs font-bold transition-colors ${
                          isActive
                            ? `${tab.activeText} font-extrabold`
                            : "text-gray-500 hover:text-gray-900"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="overviewTimeFilter"
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 34,
                            }}
                            className="absolute inset-0 rounded-[6px] bg-white border border-[#cfe0c4] shadow-xs"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {tab.isHistory ? (
                            <HistoryIcon sx={{ fontSize: 13 }} />
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isActive ? tab.dotClass : "bg-gray-400"
                              }`}
                            />
                          )}
                          {tab.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {filterType !== "previous" && (
                <div className="hidden sm:inline-flex items-center p-1 bg-[#eff4eb] rounded-[6px] border border-[#d6e2cd]">
                  {[
                    { id: "timeline", icon: List, title: "Timeline view" },
                    { id: "grid", icon: LayoutGrid, title: "Grid view" },
                  ].map((mode) => {
                    const isActive = viewMode === mode.id;
                    const ModeIcon = mode.icon;
                    return (
                      <motion.button
                        key={mode.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setViewMode(mode.id)}
                        title={mode.title}
                        className={`relative h-7 w-7 rounded-[6px] flex items-center justify-center transition-colors ${
                          isActive
                            ? "text-[#263d21]"
                            : "text-gray-400 hover:text-gray-700"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="overviewViewMode"
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 34,
                            }}
                            className="absolute inset-0 rounded-[6px] bg-white border border-[#cfe0c4] shadow-xs"
                          />
                        )}
                        <ModeIcon className="relative z-10 w-3.5 h-3.5" />
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {upcomingActivities.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search therapy, patient, or doctor..."
                  className="w-full h-9 pl-8 pr-8 rounded-[6px] bg-[#f8faf6] border border-[#dce6d5] text-xs font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#4a7c2c] focus:bg-white transition-all"
                />
                {searchQuery && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-[6px] flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </motion.button>
                )}
              </div>

              <div className="inline-flex items-center p-1 bg-[#eff4eb] border border-[#d6e2cd] rounded-[6px]">
                {[
                  { id: "all", label: "All" },
                  { id: "therapies", label: "Therapies" },
                  { id: "opd", label: "Consultations" },
                ].map((cat) => {
                  const isActive = categoryFilter === cat.id;
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`relative h-7 px-3 rounded-[6px] text-[11px] font-bold transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-gray-600 hover:text-[#263d21]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="overviewCategoryFilter"
                          transition={{
                            type: "spring",
                            stiffness: 450,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {loadingActivities ? (
              <motion.div
                key={`skeleton-${filterType}-${viewMode}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="pt-2"
              >
                {filterType === "previous" ? (
                  <GroupedPersonSkeleton
                    count={4}
                    colsClass="grid-cols-1 md:grid-cols-2"
                  />
                ) : viewMode === "grid" ? (
                  <ActivityGridSkeleton
                    count={4}
                    colsClass="grid-cols-1 md:grid-cols-2"
                  />
                ) : (
                  <ActivityTimelineSkeleton count={4} />
                )}
              </motion.div>
            ) : filteredActivities.length === 0 ? (
              <motion.div
                key={`empty-${filterType}-${categoryFilter}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center justify-center py-12 px-4 bg-[#f8faf6] rounded-2xl border border-dashed border-[#cddbc5] text-center mt-2"
              >
                <div className="p-3 bg-white border border-[#dce6d5] text-[#4a7c2c] rounded-2xl mb-3 shadow-sm">
                  <HistoryIcon sx={{ fontSize: 24 }} />
                </div>
                <p className="text-sm font-extrabold text-gray-800">
                  {searchQuery || categoryFilter !== "all"
                    ? "No matching activities found"
                    : `No ${
                        filterType === "today" ? "today's" : filterType
                      } activities found`}
                </p>
                <p className="text-xs text-gray-500 mt-1 max-w-xs">
                  {searchQuery || categoryFilter !== "all"
                    ? "Try clearing your search or changing the category filter."
                    : filterType === "today"
                      ? "You don't have any activities scheduled for today."
                      : filterType === "previous"
                        ? "You don't have any past activities recorded yet."
                        : "You don't have any upcoming activities scheduled."}
                </p>
                {(searchQuery || categoryFilter !== "all") && (
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setSearchQuery("");
                      setCategoryFilter("all");
                    }}
                    className="mt-4 h-9 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold shadow-xs transition-all"
                  >
                    Reset Filters
                  </motion.button>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={`list-${filterType}-${viewMode}-${categoryFilter}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="max-h-[560px] overflow-y-auto pr-1 pt-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-[#4a7c2c]"
              >
                {processedActivities.isGrouped ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pb-2 items-stretch">
                    {processedActivities.items.map((group, idx) => (
                      <GroupedPersonCard
                        key={group.key}
                        group={group}
                        index={idx}
                        onOpenModal={setSelectedPersonGroup}
                      />
                    ))}
                  </div>
                ) : viewMode === "timeline" ? (
                  <div className="space-y-3 pb-2">
                    {filteredActivities.map((activity, idx) => (
                      <ActivityCard
                        key={activity.bookingId || activity.id || idx}
                        data={activity}
                        index={idx}
                        onClick={setSelectedItem}
                        variant="timeline"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pb-2 items-stretch">
                    {filteredActivities.map((activity, idx) => (
                      <ActivityCard
                        key={activity.bookingId || activity.id || idx}
                        data={activity}
                        index={idx}
                        onClick={setSelectedItem}
                        variant="grid"
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <PersonBookingsModal
          open={Boolean(selectedPersonGroup)}
          onClose={() => setSelectedPersonGroup(null)}
          groupData={selectedPersonGroup}
          onSelectBooking={(booking) => {
            if (setSelectedItem) setSelectedItem(booking);
          }}
        />

        {/* Right Utility Stack: Spotlight + 2x2 Quick Care Tiles */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="xl:col-span-4 space-y-5"
        >
          <AnimatePresence mode="wait">
            {loadingActivities ? (
              <motion.div
                key="spotlight-skeleton"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <SpotlightSidebarSkeleton />
              </motion.div>
            ) : nextSpotlight ? (
              <motion.div
                key="spotlight-card"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-3xl bg-gradient-to-br from-[#f0fdf4] to-[#e7f6ea] border border-[#bbf7d0] p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#263d21]">
                    <CalendarClock className="w-4 h-4 text-[#4a7c2c]" />
                    Next Up
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#263d21] text-[#a3e635] text-[10px] font-black">
                    {getRelativeDayLabel(nextSpotlight.date)}
                  </span>
                </div>

                <h3 className="text-base font-black text-gray-900 leading-snug">
                  {nextSpotlight.therapyName ||
                    nextSpotlight.title ||
                    (nextSpotlight.doctorName
                      ? `Dr. ${nextSpotlight.doctorName}`
                      : nextSpotlight.department) ||
                    "Scheduled Session"}
                </h3>
                <p className="text-xs text-gray-600 font-semibold mt-1">
                  Patient: {nextSpotlight.userName || user?.firstName}
                </p>

                <div className="mt-3 p-3 rounded-2xl bg-white/80 border border-[#dcfce7] flex items-center justify-between text-xs font-bold text-gray-800">
                  <span>{formatSpotlightDate(nextSpotlight.date)}</span>
                  <span className="text-[#4a7c2c]">
                    {formatSpotlightTime(nextSpotlight.startTime) || "Scheduled"}
                  </span>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() =>
                    setSelectedItem && setSelectedItem(nextSpotlight)
                  }
                  className="group mt-4 w-full h-10 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold tracking-[0.01em] shadow-[0_2px_6px_rgba(38,61,33,0.18),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Inspect & Manage</span>
                  <ArrowForwardIcon
                    sx={{ fontSize: 14 }}
                    className="text-[#a3e635] group-hover:translate-x-0.5 transition-transform"
                  />
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="spotlight-fallback"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-3xl bg-gradient-to-br from-[#f0fdf4] to-[#faf8f3] border border-[#dcfce7] p-5 shadow-sm"
              >
                <p className="text-xs font-black uppercase tracking-wider text-[#4a7c2c]">
                  Holistic Check-in
                </p>
                <p className="text-base font-black text-gray-900 mt-1">
                  Ready for your next therapy?
                </p>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                  Reserve detox, mud bath, yoga sessions, or book an Ayurveda doctor consultation.
                </p>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate("/healing")}
                  className="group mt-4 w-full h-10 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold tracking-[0.01em] shadow-[0_2px_6px_rgba(38,61,33,0.18),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Browse Services</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="rounded-3xl bg-white border border-[#dce6d5] p-5 shadow-sm">
            <p className="text-xs font-black text-gray-900 uppercase tracking-wider mb-3">
              Explore Swagrama
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  title: "Therapies",
                  sub: "Book slots",
                  icon: Sparkles,
                  path: "/healing",
                  accent: "bg-emerald-50 text-[#4a7c2c]",
                },
                {
                  title: "OPD Clinic",
                  sub: "Consultations",
                  icon: Stethoscope,
                  action: () => setActiveTab("appointments"),
                  accent: "bg-[#f0fdf4] text-[#263d21]",
                },
                {
                  title: "E-Shop",
                  sub: "Herbal care",
                  icon: ShoppingBag,
                  path: "/eShop",
                  accent: "bg-amber-50 text-amber-700",
                },
                {
                  title: "Community",
                  sub: "Events & yoga",
                  icon: HeartHandshake,
                  path: "/community-activities",
                  accent: "bg-lime-50 text-[#3f6b24]",
                },
              ].map((tile, idx) => {
                const TileIcon = tile.icon;
                const handleActivate = () =>
                  tile.action ? tile.action() : navigate(tile.path);
                return (
                  <motion.div
                    key={tile.title}
                    role="button"
                    tabIndex={0}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: 0.16 + idx * 0.04,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleActivate}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleActivate();
                      }
                    }}
                    className="p-3 rounded-2xl bg-[#f8faf6] hover:bg-[#f0fdf4] border border-[#e5ebe0] hover:border-[#4a7c2c]/45 text-left transition-colors cursor-pointer group"
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${tile.accent}`}
                    >
                      <TileIcon className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-extrabold text-gray-900 flex items-center justify-between">
                      <span>{tile.title}</span>
                      <ArrowUpRight className="w-3 h-3 text-gray-400 group-hover:text-[#4a7c2c] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </p>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      {tile.sub}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default OverviewSection;
