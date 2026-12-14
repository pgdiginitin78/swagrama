import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { History as HistoryIcon } from "@mui/icons-material";
import { ArrowUpRight, LayoutGrid, List, Search, X } from "lucide-react";
import ActivityCard from "./ActivityCard";
import GroupedPersonCard from "./GroupedPersonCard";
import PersonBookingsModal from "./PersonBookingsModal";
import {
  ActivityGridSkeleton,
  ActivityTimelineSkeleton,
  GroupedPersonSkeleton,
  ShimmerBlock,
} from "./DashboardSkeletons";

const groupBookingsByPerson = (list = [], sectionType = "") => {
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
        type: item.type || sectionType || "Consultation",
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

const GenericSection = ({
  title,
  icon,
  data = [],
  setSelectedItem,
  filterType,
  onFilterChange,
  loading = false,
}) => {
  const navigate = useNavigate();
  const [selectedPersonGroup, setSelectedPersonGroup] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid");

  const filteredData = useMemo(() => {
    const safeData = Array.isArray(data) ? data : [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return safeData;
    return safeData.filter((item) => {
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
  }, [data, searchQuery]);

  const processedData = useMemo(() => {
    if (filterType !== "previous") {
      return { isGrouped: false, items: filteredData };
    }
    const grouped = groupBookingsByPerson(filteredData, title);
    return { isGrouped: true, items: grouped, totalRecords: filteredData.length };
  }, [filteredData, filterType, title]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="bg-white border border-[#dce6d5] rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-3 bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21] rounded-2xl shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight truncate">
                  {title}
                </h2>
                {loading ? (
                  <ShimmerBlock className="h-5 w-20 rounded-full" />
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21] text-[11px] font-extrabold">
                    {filteredData.length}{" "}
                    {filterType ? `${filterType}` : "records"}
                  </span>
                )}
                {!loading &&
                  filterType === "previous" &&
                  processedData.isGrouped &&
                  processedData.items.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold">
                      {processedData.items.length}{" "}
                      {processedData.items.length === 1 ? "person" : "persons"}
                    </span>
                  )}
              </div>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Select any booking to inspect details, view slots, or reschedule.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onFilterChange && (
              <div className="inline-flex items-center p-1 bg-[#eff4eb] rounded-[6px] border border-[#d6e2cd] shrink-0">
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
                          layoutId={`genericFilter-${title}`}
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

            {filterType !== "previous" && (data.length > 0 || loading) && (
              <div className="hidden sm:inline-flex items-center p-1 bg-[#eff4eb] rounded-[6px] border border-[#d6e2cd]">
                {[
                  { id: "grid", icon: LayoutGrid, title: "Grid view" },
                  { id: "timeline", icon: List, title: "Timeline view" },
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
                          layoutId={`genericView-${title}`}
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

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("/healing")}
              className="group inline-flex items-center gap-1.5 h-9 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold tracking-[0.01em] shadow-[0_2px_6px_rgba(38,61,33,0.18),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all shrink-0"
            >
              <span>Book New</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </motion.button>
          </div>
        </div>

        {data.length > 0 && (
          <div className="relative max-w-md">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${title.toLowerCase()}...`}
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
        )}
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key={`generic-skel-${filterType}-${viewMode}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {filterType === "previous" ? (
              <GroupedPersonSkeleton count={6} />
            ) : viewMode === "timeline" ? (
              <ActivityTimelineSkeleton count={4} />
            ) : (
              <ActivityGridSkeleton count={6} />
            )}
          </motion.div>
        ) : filteredData.length === 0 ? (
          <motion.div
            key={`generic-empty-${filterType}-${searchQuery ? "q" : "all"}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center justify-center py-14 px-4 bg-white rounded-3xl border border-dashed border-[#cddbc5] text-center"
          >
            <div className="p-3.5 bg-[#f0fdf4] text-[#4a7c2c] rounded-2xl mb-3">
              <HistoryIcon sx={{ fontSize: 26 }} />
            </div>
            <p className="text-sm font-extrabold text-gray-800">
              {searchQuery
                ? `No matching ${title.toLowerCase()} found`
                : `No ${filterType === "today" ? "today's" : filterType || ""} ${title.toLowerCase()} found`}
            </p>
            <p className="text-xs text-gray-500 mt-1 max-w-xs">
              {searchQuery
                ? "Try a different patient name, service, or clear your search filter."
                : filterType === "today"
                  ? `You don't have any ${title.toLowerCase()} scheduled for today.`
                  : filterType === "previous"
                    ? `You don't have any previous ${title.toLowerCase()} recorded yet.`
                    : `You don't have any upcoming ${title.toLowerCase()} scheduled.`}
            </p>
            {searchQuery ? (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setSearchQuery("")}
                className="mt-4 h-9 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold shadow-xs transition-all"
              >
                Clear Search
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate("/healing")}
                className="group mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold shadow-xs transition-all"
              >
                <span>Explore Services</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </motion.button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key={`generic-list-${filterType}-${viewMode}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="max-h-[680px] overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-[#4a7c2c]"
          >
            {processedData.isGrouped ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-6 items-stretch">
                {processedData.items.map((group, idx) => (
                  <GroupedPersonCard
                    key={group.key}
                    group={group}
                    index={idx}
                    onOpenModal={setSelectedPersonGroup}
                  />
                ))}
              </div>
            ) : viewMode === "timeline" ? (
              <div className="space-y-3 pb-6">
                {filteredData.map((item, i) => (
                  <ActivityCard
                    key={item.bookingId || item.id || i}
                    data={item}
                    index={i}
                    onClick={setSelectedItem}
                    variant="timeline"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-6 items-stretch">
                {filteredData.map((item, i) => (
                  <ActivityCard
                    key={item.bookingId || item.id || i}
                    data={item}
                    index={i}
                    onClick={setSelectedItem}
                    variant="grid"
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <PersonBookingsModal
        open={Boolean(selectedPersonGroup)}
        onClose={() => setSelectedPersonGroup(null)}
        groupData={selectedPersonGroup}
        onSelectBooking={(booking) => {
          if (setSelectedItem) setSelectedItem(booking);
        }}
      />
    </motion.div>
  );
};

export default GenericSection;
