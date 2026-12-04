import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  Stethoscope,
  UserRound,
  Users,
} from "lucide-react";

const CATEGORY_PILL_STYLES = {
  OPD: "bg-[#263d21] text-white border-[#263d21]",
  Therapy: "bg-[#4a7c2c] text-white border-[#4a7c2c]",
  "Wellness Stay": "bg-amber-600 text-white border-amber-700",
  Community: "bg-teal-700 text-white border-teal-800",
};

const CATEGORY_SOFT_BADGE = {
  OPD: "bg-[#f0fdf4] text-[#263d21] border-[#bbf7d0]",
  Therapy: "bg-lime-50 text-[#3f6b24] border-lime-200",
  "Wellness Stay": "bg-amber-50 text-amber-800 border-amber-200",
  Community: "bg-teal-50 text-teal-800 border-teal-200",
};

const STATUS_BADGE = {
  Confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Completed: "bg-stone-100 text-stone-700 border-stone-200",
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

const AdminScheduleCalendar = ({
  todaySummary,
  doctors = [],
  calendarEvents = [],
  selectedDoctorId = 0,
  onSelectDoctor,
  calendarYear,
  calendarMonth,
  onCalendarMonthChange,
  onSelectEvent,
}) => {
  const [viewMode, setViewMode] = useState("month");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [doctorSearch, setDoctorSearch] = useState("");
  const [showAllDoctors, setShowAllDoctors] = useState(false);

  const currentMonthDate = useMemo(
    () => new Date(calendarYear, calendarMonth - 1, 1),
    [calendarYear, calendarMonth]
  );

  const today = useMemo(() => new Date(), []);

  const eventsByDateKey = useMemo(() => {
    const map = new Map();
    calendarEvents.forEach((ev) => {
      const key = ev.dateKey;
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(ev);
    });
    return map;
  }, [calendarEvents]);

  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonthDate);
    const monthEnd = endOfMonth(monthStart);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

    const days = [];
    let cursor = gridStart;
    while (cursor <= gridEnd) {
      days.push(cursor);
      cursor = addDays(cursor, 1);
    }
    return days;
  }, [currentMonthDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(selectedDate, { weekStartsOn: 0 });
    return Array.from({ length: 7 }).map((_, i) => addDays(start, i));
  }, [selectedDate]);

  const selectedDateKey = format(selectedDate, "yyyy-MM-dd");
  const selectedDayEvents = eventsByDateKey.get(selectedDateKey) || [];

  const filteredDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase();
    const list = doctors.filter(
      (d) =>
        !q ||
        (d.doctorName || "").toLowerCase().includes(q) ||
        (d.departmentName || "").toLowerCase().includes(q)
    );
    return showAllDoctors ? list : list.slice(0, 8);
  }, [doctors, doctorSearch, showAllDoctors]);

  const doctorEventCounts = useMemo(() => {
    const map = new Map();
    calendarEvents.forEach((ev) => {
      if (ev.doctorId) {
        map.set(ev.doctorId, (map.get(ev.doctorId) || 0) + 1);
      }
    });
    return map;
  }, [calendarEvents]);

  const syncMonthFromDate = (dateObj) => {
    const y = dateObj.getFullYear();
    const m = dateObj.getMonth() + 1;
    if (y !== calendarYear || m !== calendarMonth) {
      onCalendarMonthChange(y, m);
    }
  };

  const handleNavigatePrev = () => {
    if (viewMode === "month") {
      const prev = subMonths(currentMonthDate, 1);
      onCalendarMonthChange(prev.getFullYear(), prev.getMonth() + 1);
      setSelectedDate(prev);
      return;
    }
    const stepDays = viewMode === "week" ? -7 : -1;
    const nextDate = addDays(selectedDate, stepDays);
    setSelectedDate(nextDate);
    syncMonthFromDate(nextDate);
  };

  const handleNavigateNext = () => {
    if (viewMode === "month") {
      const next = addMonths(currentMonthDate, 1);
      onCalendarMonthChange(next.getFullYear(), next.getMonth() + 1);
      setSelectedDate(next);
      return;
    }
    const stepDays = viewMode === "week" ? 7 : 1;
    const nextDate = addDays(selectedDate, stepDays);
    setSelectedDate(nextDate);
    syncMonthFromDate(nextDate);
  };

  const handleJumpToday = () => {
    const now = new Date();
    setSelectedDate(now);
    onCalendarMonthChange(now.getFullYear(), now.getMonth() + 1);
  };

  const summaryTiles = [
    {
      label: "Today Scheduled",
      value: todaySummary?.scheduled ?? 0,
      accent: "border-t-[#263d21]",
      valueClass: "text-[#263d21]",
      dotClass: "bg-[#263d21]",
    },
    {
      label: "Confirmed",
      value: todaySummary?.confirmed ?? 0,
      accent: "border-t-[#4a7c2c]",
      valueClass: "text-[#4a7c2c]",
      dotClass: "bg-[#4a7c2c]",
    },
    {
      label: "Pending",
      value: todaySummary?.pending ?? 0,
      accent: "border-t-amber-500",
      valueClass: "text-amber-600",
      dotClass: "bg-amber-500",
    },
    {
      label: "Completed / Closed",
      value: todaySummary?.completed ?? 0,
      accent: "border-t-[#84cc16]",
      valueClass: "text-[#3f6b24]",
      dotClass: "bg-[#84cc16]",
    },
  ];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {summaryTiles.map((tile, idx) => (
          <motion.div
            key={tile.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.04 }}
            className={`relative bg-white border border-[#dce6d5] border-t-4 ${tile.accent} rounded-2xl px-5 py-4 shadow-xs text-center`}
          >
            <span
              className={`absolute top-3 right-3 w-2 h-2 rounded-full ${tile.dotClass}`}
            />
            <p className={`text-2xl sm:text-3xl font-black leading-none ${tile.valueClass}`}>
              {tile.value}
            </p>
            <p className="text-[10px] font-black uppercase tracking-wider text-gray-500 mt-1.5">
              {tile.label}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-3 bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-[#4a7c2c]" />
                <h3 className="text-xs font-black uppercase tracking-wider text-[#263d21]">
                  All Doctors
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] font-extrabold text-[#263d21]">
                {doctors.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={doctorSearch}
                onChange={(e) => setDoctorSearch(e.target.value)}
                placeholder="Filter doctors..."
                className="w-full h-8 pl-8 pr-3 rounded-[6px] bg-[#f8faf6] border border-[#dce6d5] text-xs font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#4a7c2c] focus:bg-white transition-all"
              />
            </div>

            <div className="space-y-1.5 max-h-[430px] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => onSelectDoctor && onSelectDoctor(0)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] border text-left transition-all ${
                  !selectedDoctorId || Number(selectedDoctorId) === 0
                    ? "bg-[#263d21] border-[#263d21] text-white shadow-xs"
                    : "bg-[#f8faf6] hover:bg-[#eff6ea] border-[#e2ebdc] text-[#1a2a0f]"
                }`}
              >
                <span className="text-xs font-bold truncate">
                  All Doctors &amp; Services
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    !selectedDoctorId || Number(selectedDoctorId) === 0
                      ? "bg-[#a3e635] text-[#0f1f0f]"
                      : "bg-white border border-[#dce6d5] text-[#263d21]"
                  }`}
                >
                  {calendarEvents.length}
                </span>
              </button>

              {filteredDoctors.map((doc) => {
                const isSelected = Number(selectedDoctorId) === doc.doctorId;
                const count = doctorEventCounts.get(doc.doctorId) || doc.bookedCount || 0;
                const initial = (doc.doctorName || "D")
                  .replace(/^Dr\.\s*/i, "")
                  .trim()
                  .charAt(0)
                  .toUpperCase();
                const isAvail = doc.availability === "Available";

                return (
                  <button
                    key={doc.doctorId}
                    type="button"
                    onClick={() =>
                      onSelectDoctor &&
                      onSelectDoctor(isSelected ? 0 : doc.doctorId)
                    }
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[6px] border text-left transition-all ${
                      isSelected
                        ? "bg-[#f0fdf4] border-[#4a7c2c] shadow-xs"
                        : "bg-white hover:bg-[#f8faf6] border-[#edf2e8]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-[#263d21] to-[#4a7c2c] text-white flex items-center justify-center text-xs font-black shrink-0">
                        {initial}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                            isAvail ? "bg-[#84cc16]" : "bg-stone-300"
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#1a2a0f] truncate">
                          {doc.doctorName}
                        </p>
                        <p className="text-[10px] text-gray-500 font-medium truncate">
                          {doc.departmentName || "Ayurveda"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        isSelected
                          ? "bg-[#263d21] text-white"
                          : "bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {doctors.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAllDoctors((prev) => !prev)}
              className="w-full h-8 px-3 rounded-[6px] bg-[#f4f8f1] hover:bg-[#e5efe0] border border-[#d6e2cd] text-[#263d21] text-[11px] font-extrabold uppercase tracking-wider transition-colors"
            >
              {showAllDoctors ? "Show Less" : `View All (${doctors.length})`}
            </button>
          )}
        </div>

        <div className="lg:col-span-9 bg-white border border-[#dce6d5] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#eff4eb]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleNavigatePrev}
                  aria-label="Previous period"
                  className="h-8 w-8 rounded-[6px] bg-[#f4f8f1] hover:bg-[#e5efe0] border border-[#d6e2cd] text-[#263d21] flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-3 h-8 rounded-[6px] bg-[#f8faf6] border border-[#dce6d5] inline-flex items-center gap-2 text-xs sm:text-sm font-black text-[#0f1f0f] uppercase tracking-wide">
                  <CalendarDays className="w-3.5 h-3.5 text-[#4a7c2c]" />
                  <span>
                    {viewMode === "month"
                      ? format(currentMonthDate, "MMMM yyyy")
                      : viewMode === "week"
                        ? `${format(weekDays[0], "dd MMM")} – ${format(weekDays[6], "dd MMM yyyy")}`
                        : format(selectedDate, "EEE, dd MMM yyyy")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleNavigateNext}
                  aria-label="Next period"
                  className="h-8 w-8 rounded-[6px] bg-[#f4f8f1] hover:bg-[#e5efe0] border border-[#d6e2cd] text-[#263d21] flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleJumpToday}
                className="h-8 px-3 rounded-[6px] bg-[#f0fdf4] hover:bg-[#dcfce7] border border-[#bbf7d0] text-[#263d21] text-xs font-bold transition-colors"
              >
                Today
              </button>

              <div className="hidden xl:flex items-center gap-2.5 pl-2">
                {[
                  { label: "OPD", dot: "bg-[#263d21]" },
                  { label: "Therapy", dot: "bg-[#4a7c2c]" },
                  { label: "Stay", dot: "bg-amber-600" },
                  { label: "Community", dot: "bg-teal-700" },
                ].map((leg) => (
                  <span
                    key={leg.label}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-600"
                  >
                    <span className={`w-2 h-2 rounded-full ${leg.dot}`} />
                    {leg.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center p-1 bg-[#eff4eb] border border-[#d6e2cd] rounded-[6px] self-start md:self-auto">
              {[
                { id: "month", label: "Month" },
                { id: "week", label: "Week" },
                { id: "day", label: "Day" },
              ].map((m) => {
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`relative h-7 px-3 rounded-[6px] text-xs font-bold uppercase tracking-wider transition-colors ${
                      active ? "text-white" : "text-gray-600 hover:text-[#263d21]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="adminCalendarViewMode"
                        transition={{ type: "spring", stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-[6px] bg-[#263d21] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {viewMode === "month" ? (
              <motion.div
                key={`month-${calendarYear}-${calendarMonth}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
                    <div
                      key={d}
                      className="text-[10px] font-black tracking-wider text-gray-400 py-1"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {monthDays.map((dayObj) => {
                    const key = format(dayObj, "yyyy-MM-dd");
                    const dayEvents = eventsByDateKey.get(key) || [];
                    const isCurrentMonth = isSameMonth(dayObj, currentMonthDate);
                    const isToday = isSameDay(dayObj, today);
                    const isSelected = isSameDay(dayObj, selectedDate);

                    return (
                      <div
                        key={key}
                        onClick={() => setSelectedDate(dayObj)}
                        className={`min-h-[88px] sm:min-h-[104px] p-1.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? "bg-[#f4fbf1] border-[#4a7c2c] ring-1 ring-[#4a7c2c]/40"
                            : isToday
                              ? "bg-[#f8faf6] border-[#263d21]"
                              : isCurrentMonth
                                ? "bg-white border-[#edf2e8] hover:border-[#cddbc5]"
                                : "bg-[#fafbf9] border-[#f2f4ef] opacity-55"
                        }`}
                      >
                        <div className="space-y-1 overflow-hidden">
                          {dayEvents.slice(0, 2).map((ev) => (
                            <button
                              key={ev.recordKey}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(dayObj);
                                onSelectEvent && onSelectEvent(ev);
                              }}
                              title={`${ev.startTime} · ${ev.patientName} (${ev.serviceName})`}
                              className={`w-full text-left px-1.5 py-0.5 rounded-[6px] border text-[9px] sm:text-[10px] font-bold truncate transition-transform hover:scale-[1.02] ${
                                CATEGORY_PILL_STYLES[ev.category] ||
                                "bg-[#263d21] text-white border-[#263d21]"
                              }`}
                            >
                              {ev.startTime !== "—" ? `${ev.startTime} ` : ""}
                              {ev.patientName}
                            </button>
                          ))}

                          {dayEvents.length > 2 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(dayObj);
                                setViewMode("day");
                              }}
                              className="w-full text-left px-1.5 py-0.5 rounded-[6px] bg-[#edf5e8] hover:bg-[#dcebd3] text-[#263d21] text-[9px] font-extrabold transition-colors"
                            >
                              +{dayEvents.length - 2} more
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[9px] font-bold text-[#4a7c2c]">
                            {dayEvents.length > 0 ? `${dayEvents.length}x` : ""}
                          </span>
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded-[6px] ${
                              isToday
                                ? "bg-[#263d21] text-[#a3e635]"
                                : isSelected
                                  ? "bg-[#4a7c2c] text-white"
                                  : isCurrentMonth
                                    ? "text-gray-700"
                                    : "text-gray-400"
                            }`}
                          >
                            {format(dayObj, "dd")}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : viewMode === "week" ? (
              <motion.div
                key={`week-${selectedDateKey}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2"
              >
                {weekDays.map((dayObj) => {
                  const key = format(dayObj, "yyyy-MM-dd");
                  const list = eventsByDateKey.get(key) || [];
                  const isToday = isSameDay(dayObj, today);
                  const isSelected = isSameDay(dayObj, selectedDate);
                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedDate(dayObj)}
                      className={`min-h-[300px] p-2.5 rounded-xl border flex flex-col cursor-pointer transition-all ${
                        isSelected
                          ? "bg-[#f4fbf1] border-[#4a7c2c]"
                          : isToday
                            ? "bg-[#f8faf6] border-[#263d21]"
                            : "bg-[#fafbf9] border-[#e6ede0]"
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#e5ede0]">
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase">
                            {format(dayObj, "EEE")}
                          </p>
                          <p className="text-sm font-black text-[#0f1f0f]">
                            {format(dayObj, "dd MMM")}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#dce6d5] text-[10px] font-extrabold text-[#263d21]">
                          {list.length}
                        </span>
                      </div>

                      <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[280px] pr-0.5">
                        {list.length === 0 ? (
                          <p className="text-[10px] text-gray-400 italic pt-4 text-center">
                            No bookings
                          </p>
                        ) : (
                          list.map((ev) => (
                            <button
                              key={ev.recordKey}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectEvent && onSelectEvent(ev);
                              }}
                              className="w-full text-left p-2 rounded-[6px] bg-white border border-[#dce6d5] hover:border-[#4a7c2c] shadow-2xs space-y-1 transition-all"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`px-1.5 py-0.5 rounded-[4px] border text-[9px] font-extrabold ${
                                    CATEGORY_SOFT_BADGE[ev.category] ||
                                    "bg-gray-100 text-gray-700 border-gray-200"
                                  }`}
                                >
                                  {ev.category}
                                </span>
                                <span className="text-[9px] font-bold text-[#4a7c2c]">
                                  {ev.startTime}
                                </span>
                              </div>
                              <p className="text-[11px] font-extrabold text-[#1a2a0f] truncate">
                                {ev.patientName}
                              </p>
                              <p className="text-[10px] text-gray-500 truncate">
                                {ev.serviceName}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key={`day-${selectedDateKey}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1"
              >
                {selectedDayEvents.length === 0 ? (
                  <div className="py-12 text-center bg-[#f8faf6] rounded-2xl border border-dashed border-[#cddbc5]">
                    <p className="text-sm font-extrabold text-gray-700">
                      No sessions scheduled for {format(selectedDate, "dd MMM yyyy")}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Select another date on Month view or adjust active filters.
                    </p>
                  </div>
                ) : (
                  selectedDayEvents.map((ev) => (
                    <div
                      key={ev.recordKey}
                      onClick={() => onSelectEvent && onSelectEvent(ev)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#f8faf6] hover:bg-[#f0fdf4] border border-[#dce6d5] hover:border-[#4a7c2c] cursor-pointer transition-all"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="px-2.5 py-2 rounded-[6px] bg-white border border-[#dce6d5] text-center shrink-0 min-w-[78px]">
                          <Clock className="w-3.5 h-3.5 text-[#4a7c2c] mx-auto mb-0.5" />
                          <span className="text-[11px] font-black text-[#263d21] block">
                            {ev.startTime}
                          </span>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-[6px] border text-[10px] font-extrabold ${
                                CATEGORY_SOFT_BADGE[ev.category] || ""
                              }`}
                            >
                              {ev.category}
                            </span>
                            <span className="text-[10px] font-bold text-gray-400">
                              #{ev.bookingId}
                            </span>
                            {ev.noOfPersons != null && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                                <Users className="w-2.5 h-2.5" />
                                {ev.noOfPersons} {ev.noOfPersons === 1 ? "Person" : "Persons"}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-extrabold text-[#0f1f0f] truncate">
                            {ev.serviceName}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-gray-600 font-medium">
                            <span className="inline-flex items-center gap-1">
                              <UserRound className="w-3 h-3 text-[#4a7c2c]" />
                              {ev.patientName}
                            </span>
                            <span>{ev.doctorName}</span>
                            {ev.facilityOrRoom && <span>· {ev.facilityOrRoom}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-[6px] bg-white border border-[#dce6d5] text-xs font-black text-[#263d21]">
                            ₹{Number(ev.amount || 0).toLocaleString("en-IN")}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                              STATUS_BADGE[ev.bookingStatus] ||
                              "bg-gray-100 text-gray-600 border-gray-200"
                            }`}
                          >
                            {ev.bookingStatus}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-gray-500">
                          {ev.bookingSource} · Pay: {ev.paymentStatus}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {viewMode === "month" && (
            <div className="pt-3 border-t border-[#eff4eb] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1a2a0f]">
                <CalendarDays className="w-4 h-4 text-[#4a7c2c]" />
                <span>
                  {format(selectedDate, "EEEE, dd MMM yyyy")}:{" "}
                  <span className="text-[#4a7c2c]">
                    {selectedDayEvents.length}{" "}
                    {selectedDayEvents.length === 1 ? "booking" : "bookings"}
                  </span>
                </span>
              </div>

              {selectedDayEvents.length > 0 && (
                <button
                  type="button"
                  onClick={() => setViewMode("day")}
                  className="h-8 px-3 rounded-[6px] bg-[#263d21] hover:bg-[#4a7c2c] text-white text-xs font-bold transition-colors self-start sm:self-auto"
                >
                  Inspect {format(selectedDate, "dd MMM")} Schedule →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default AdminScheduleCalendar;
