import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Drawer } from "@mui/material";
import { AnimatePresence, motion } from "framer-motion";
import { format, isValid } from "date-fns";
import {
  BedDouble,
  Clock,
  History,
  Hotel,
  IndianRupee,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  GetNext24HoursArrivals,
  GetUpcomingStays,
} from "../../../../services/adminDashboard/AdminDashboardServices";
import DatePickerField from "../../../common/formFields/DatePickerField";
import DropdownField from "../../../common/formFields/DropdownField";
import InputField from "../../../common/formFields/InputField";
import CommonPaginationTable from "../../../common/table/CommonPaginationTable";
import { errorAlert } from "../../../common/toast/CustomToast";
import {
  ActiveFilterChips,
  BookingPaymentBadge,
  BookingSourceBadge,
  BookingStatusBadge,
  BookingTableSkeleton,
} from "./BookingComponents";
import StayDetailView from "./StayDetailView";

const INITIAL_FILTERS = {
  search: "",
  dateFilter: "All",
  paymentStatus: "all",
  bookingStatus: "all",
  roomType: "all",
  occupancyType: "all",
  bookingSource: "all",
  fromDate: null,
  toDate: null,
  includePast: false,
};

const DATE_PRESETS = ["All", "Today", "Weekly", "Monthly", "Yearly"];

const DEFAULT_PAYMENT_LIST = ["Success", "Pending", "Failed"];
const DEFAULT_STATUS_LIST = [
  "Confirmed",
  "Pending",
  "Check-In",
  "Check-Out",
  "Canceled",
];
const DEFAULT_SOURCE_LIST = ["Swagrama Web", "App", "Aayurmitra"];
const DEFAULT_STAY_TYPES = ["Stay", "Detox"];

const ROWS_PER_PAGE = 10;

const toIsoDate = (val) => {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  if (!isValid(d)) return null;
  return format(d, "yyyy-MM-dd");
};

const dateKeyOf = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? String(d) : dt.toDateString();
};

const mergeUniqueStrings = (prevList, nextList) => {
  const seen = new Set();
  const merged = [];
  [...(prevList || []), ...(nextList || [])].forEach((raw) => {
    const val = String(raw ?? "").trim();
    if (val && !seen.has(val.toLowerCase())) {
      seen.add(val.toLowerCase());
      merged.push(val);
    }
  });
  return merged;
};

const findOpt = (list, val) => {
  const target = String(val ?? "").toLowerCase();
  return (
    list.find((o) => String(o.value ?? "").toLowerCase() === target) || list[0]
  );
};

export default function WellnessStayBookings({ refreshTrigger }) {
  const [next24HoursArrivals, setNext24HoursArrivals] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [upcomingStays, setUpcomingStays] = useState([]);
  const [filterMeta, setFilterMeta] = useState({
    roomTypes: [],
    stayTypes: [],
    bookingStatuses: [],
    paymentStatuses: [],
    sources: [],
  });
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRow, setSelectedRow] = useState(null);
  const hasLoadedRef = useRef(false);
  const pageRef = useRef(0);

  const handleSetPage = useCallback((nextPage) => {
    pageRef.current = nextPage;
    setPage(nextPage);
  }, []);

  const roomOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Room Types" },
      ...(filterMeta.roomTypes || []).map((r) => ({ id: r, value: r, label: r })),
    ],
    [filterMeta.roomTypes]
  );

  const occupancyOptions = useMemo(() => {
    const stayList =
      filterMeta.stayTypes?.length > 0
        ? filterMeta.stayTypes
        : DEFAULT_STAY_TYPES;
    const base = [
      { id: "all", value: "all", label: "All Occupancy" },
      { id: "Seperate", value: "Seperate", label: "Single Room" },
      { id: "Double", value: "Double", label: "Double / Twin Sharing" },
    ];
    const seen = new Set(["all", "seperate", "single", "double", "twin"]);
    stayList.forEach((st) => {
      const val = String(st ?? "").trim();
      if (val && !seen.has(val.toLowerCase())) {
        seen.add(val.toLowerCase());
        base.push({ id: val, value: val, label: `${val} Stay` });
      }
    });
    return base;
  }, [filterMeta.stayTypes]);

  const paymentOptions = useMemo(() => {
    const items =
      filterMeta.paymentStatuses?.length > 0
        ? filterMeta.paymentStatuses
        : DEFAULT_PAYMENT_LIST;
    return [
      { id: "all", value: "all", label: "All Payments" },
      ...items.map((p) => ({
        id: p.toLowerCase(),
        value: p,
        label: p.toLowerCase() === "success" ? "Success / Paid" : p,
      })),
    ];
  }, [filterMeta.paymentStatuses]);

  const statusOptions = useMemo(() => {
    const items =
      filterMeta.bookingStatuses?.length > 0
        ? filterMeta.bookingStatuses
        : DEFAULT_STATUS_LIST;
    return [
      { id: "all", value: "all", label: "All Booking Status" },
      ...items.map((s) => ({
        id: s.toLowerCase(),
        value: s,
        label: s,
      })),
    ];
  }, [filterMeta.bookingStatuses]);

  const sourceOptions = useMemo(() => {
    const items =
      filterMeta.sources?.length > 0
        ? filterMeta.sources
        : DEFAULT_SOURCE_LIST;
    return [
      { id: "all", value: "all", label: "All Sources" },
      ...items.map((s) => ({
        id: s,
        value: s,
        label: s,
      })),
    ];
  }, [filterMeta.sources]);

  const { control, watch, setValue, getValues } = useForm({
    defaultValues: {
      search: "",
      paymentStatus: paymentOptions[0],
      bookingStatus: statusOptions[0],
      roomType: findOpt(roomOptions, "all"),
      occupancyType: occupancyOptions[0],
      bookingSource: sourceOptions[0],
      fromDate: null,
      toDate: null,
    },
  });

  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;
  const emittedRef = useRef(filters);
  const isSyncingRef = useRef(false);
  const debounceTimerRef = useRef(null);

  const buildNextFilters = useCallback((vals) => {
    const base = latestFiltersRef.current;
    const nextFrom = vals.fromDate || null;
    const nextTo = vals.toDate || null;
    const fromChanged = dateKeyOf(nextFrom) !== dateKeyOf(base.fromDate);
    const toChanged = dateKeyOf(nextTo) !== dateKeyOf(base.toDate);
    return {
      ...base,
      search: vals.search ?? "",
      paymentStatus: vals.paymentStatus?.value ?? "all",
      bookingStatus: vals.bookingStatus?.value ?? "all",
      roomType: vals.roomType?.value ?? "all",
      occupancyType: vals.occupancyType?.value ?? "all",
      bookingSource: vals.bookingSource?.value ?? "all",
      dateFilter: fromChanged || toChanged ? "All" : base.dateFilter,
      fromDate: nextFrom,
      toDate: nextTo,
    };
  }, []);

  const flushFormFilters = useCallback(
    (vals) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      const next = buildNextFilters(vals ?? getValues());
      emittedRef.current = next;
      setPage(0);
      setFilters(next);
    },
    [buildNextFilters, getValues]
  );

  useEffect(() => {
    const subscription = watch((vals, { name }) => {
      if (isSyncingRef.current) return;
      const base = latestFiltersRef.current;
      const next = buildNextFilters(vals);
      const changed =
        String(next.search || "") !== String(base.search || "") ||
        String(next.paymentStatus) !== String(base.paymentStatus) ||
        String(next.bookingStatus) !== String(base.bookingStatus) ||
        String(next.roomType) !== String(base.roomType) ||
        String(next.occupancyType) !== String(base.occupancyType) ||
        String(next.bookingSource) !== String(base.bookingSource) ||
        dateKeyOf(next.fromDate) !== dateKeyOf(base.fromDate) ||
        dateKeyOf(next.toDate) !== dateKeyOf(base.toDate);

      if (!changed) return;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      const delayMs = name === "search" ? 320 : 120;
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        emittedRef.current = next;
        setPage(0);
        setFilters(next);
      }, delayMs);
    });
    return () => {
      subscription.unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [watch, buildNextFilters]);

  useEffect(() => {
    const prev = emittedRef.current;
    const extSearch = String(filters.search || "") !== String(prev.search || "");
    const extFrom = dateKeyOf(filters.fromDate) !== dateKeyOf(prev.fromDate);
    const extTo = dateKeyOf(filters.toDate) !== dateKeyOf(prev.toDate);
    const extPay = String(filters.paymentStatus) !== String(prev.paymentStatus);
    const extStatus = String(filters.bookingStatus) !== String(prev.bookingStatus);
    const extRoom = String(filters.roomType) !== String(prev.roomType);
    const extOcc = String(filters.occupancyType) !== String(prev.occupancyType);
    const extSource = String(filters.bookingSource) !== String(prev.bookingSource);

    if (
      (extSearch ||
        extFrom ||
        extTo ||
        extPay ||
        extStatus ||
        extRoom ||
        extOcc ||
        extSource) &&
      debounceTimerRef.current
    ) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    isSyncingRef.current = true;
    try {
      if (extSearch) setValue("search", filters.search || "");
      if (extFrom) setValue("fromDate", filters.fromDate || null);
      if (extTo) setValue("toDate", filters.toDate || null);

      const syncSelect = (field, list, val, force) => {
        const matched = findOpt(list, val);
        const cur = getValues(field);
        if (
          force ||
          String(cur?.value ?? "").toLowerCase() !==
            String(matched?.value ?? "").toLowerCase() ||
          cur?.label !== matched?.label
        ) {
          setValue(field, matched);
        }
      };

      syncSelect("paymentStatus", paymentOptions, filters.paymentStatus, extPay);
      syncSelect("bookingStatus", statusOptions, filters.bookingStatus, extStatus);
      syncSelect("roomType", roomOptions, filters.roomType, extRoom);
      syncSelect("occupancyType", occupancyOptions, filters.occupancyType, extOcc);
      syncSelect("bookingSource", sourceOptions, filters.bookingSource, extSource);

      emittedRef.current = filters;
    } finally {
      isSyncingRef.current = false;
    }
  }, [
    filters,
    paymentOptions,
    statusOptions,
    roomOptions,
    occupancyOptions,
    sourceOptions,
    setValue,
    getValues,
  ]);

  const fetchStays = useCallback(
    async (forPagination = false, overrideFilters = null) => {
      const f = overrideFilters || filters;
      const targetPage = forPagination === true ? pageRef.current + 1 : 1;
      if (forPagination !== true) {
        setLoading(true);
      }

      try {
        const payload = {
          page: targetPage,
          pageSize: ROWS_PER_PAGE,
          clinicId: 5,
          type: "all",
          dateFilter: f.dateFilter,
          paymentStatus: f.paymentStatus,
          bookingStatus: f.bookingStatus,
          roomType: f.roomType,
          occupancyType: f.occupancyType,
          bookingSource: f.bookingSource,
          fromDate: toIsoDate(f.fromDate),
          toDate: toIsoDate(f.toDate),
          includePast: f.includePast,
          search: f.search?.trim() || null,
        };
        const res = await GetUpcomingStays(5, payload);
        const dataNode = res?.data?.data;
        const rows = dataNode?.data || [];
        if (forPagination === true) {
          setUpcomingStays((prev) => [...prev, ...rows]);
        } else {
          setUpcomingStays(rows);
        }
        setCount(dataNode?.totalRecords || 0);
        if (dataNode?.summary) setSummary(dataNode.summary);
        const fo = dataNode?.filterOptions;
        const nextRooms = fo?.roomTypes || dataNode?.roomTypes;
        if (fo || nextRooms) {
          setFilterMeta((prev) => ({
            roomTypes: nextRooms?.length
              ? mergeUniqueStrings(prev.roomTypes, nextRooms)
              : prev.roomTypes,
            stayTypes: fo?.stayTypes?.length
              ? mergeUniqueStrings(prev.stayTypes, fo.stayTypes)
              : prev.stayTypes,
            bookingStatuses: fo?.bookingStatuses?.length
              ? mergeUniqueStrings(prev.bookingStatuses, fo.bookingStatuses)
              : prev.bookingStatuses,
            paymentStatuses: fo?.paymentStatuses?.length
              ? mergeUniqueStrings(prev.paymentStatuses, fo.paymentStatuses)
              : prev.paymentStatuses,
            sources: fo?.sources?.length
              ? mergeUniqueStrings(prev.sources, fo.sources)
              : prev.sources,
          }));
        }
        hasLoadedRef.current = true;
      } catch (err) {
        errorAlert("Unable to load wellness stay bookings.");
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    GetNext24HoursArrivals(5)
      .then((res) => setNext24HoursArrivals(res?.data?.data))
      .catch(() => {});
  }, [refreshTrigger]);

  useEffect(() => {
    handleSetPage(0);
    fetchStays(false, filters);
  }, [filters, refreshTrigger, fetchStays, handleSetPage]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.dateFilter !== "All") {
      chips.push({ key: "dateFilter", label: `Period: ${filters.dateFilter}` });
    }
    if (filters.paymentStatus !== "all") {
      chips.push({ key: "paymentStatus", label: `Payment: ${filters.paymentStatus}` });
    }
    if (filters.bookingStatus !== "all") {
      chips.push({ key: "bookingStatus", label: `Status: ${filters.bookingStatus}` });
    }
    if (filters.roomType !== "all") {
      chips.push({ key: "roomType", label: `Room: ${filters.roomType}` });
    }
    if (filters.occupancyType !== "all") {
      chips.push({ key: "occupancyType", label: `Occupancy: ${filters.occupancyType}` });
    }
    if (filters.bookingSource !== "all") {
      chips.push({ key: "bookingSource", label: `Source: ${filters.bookingSource}` });
    }
    if (filters.includePast) {
      chips.push({ key: "includePast", label: "History: Past Included" });
    }
    if (filters.fromDate || filters.toDate) {
      chips.push({
        key: "dateRange",
        label: `Dates: ${toIsoDate(filters.fromDate) || "…"} → ${toIsoDate(filters.toDate) || "…"}`,
      });
    }
    if (filters.search.trim()) {
      chips.push({ key: "search", label: `Search: "${filters.search.trim()}"` });
    }
    return chips;
  }, [filters]);

  const clearChip = (key) => {
    setPage(0);
    if (key === "dateFilter") {
      setFilters((p) => ({ ...p, dateFilter: "All" }));
    } else if (key === "dateRange") {
      setFilters((p) => ({ ...p, fromDate: null, toDate: null }));
    } else if (key === "includePast") {
      setFilters((p) => ({ ...p, includePast: false }));
    } else if (key === "search") {
      setFilters((p) => ({ ...p, search: "" }));
    } else {
      setFilters((p) => ({ ...p, [key]: "all" }));
    }
  };

  const resetAll = () => {
    setPage(0);
    setFilters(INITIAL_FILTERS);
  };

  const renderInput = (row, _idx, header) => {
    if (header === "bookingStatus") {
      return <BookingStatusBadge status={row.bookingStatus} />;
    }
    if (header === "financials") {
      return <BookingPaymentBadge status={row.financials} />;
    }
    if (header === "bookingSource") {
      return <BookingSourceBadge source={row.bookingSource} />;
    }
    if (header === "customer") {
      const initials = String(row.customer || "G")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0] || "")
        .join("")
        .toUpperCase();
      return (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#263d21] to-[#4a7c2c] text-white flex items-center justify-center text-[11px] font-black shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0f1f0f] truncate">
              {row.customer || "Guest"}
            </p>
            <p className="text-[10px] text-gray-500 font-medium truncate">
              {row.stayDetails || "Stay Reservation"}
            </p>
          </div>
        </div>
      );
    }
    if (header === "checkInDate" || header === "checkOutDate") {
      if (!row[header]) return "—";
      const d = new Date(row[header]);
      return isValid(d) ? format(d, "dd MMM yyyy") : row[header];
    }
    return row[header];
  };

  const occPct = Number(summary?.occupancyPct ?? 0);
  const kpiCards = [
    {
      label: "Upcoming Arrivals (24h)",
      value: next24HoursArrivals?.next24HoursArrivalCount || 0,
      sub: "Confirmed check-ins next 24 hrs",
      icon: Clock,
      dark: true,
    },
    {
      label: "Room Occupancy",
      value: `${occPct}%`,
      sub: `${summary?.confirmedCount ?? 0} of ${summary?.totalRooms ?? 0} active room types`,
      icon: BedDouble,
    },
    {
      label: "Confirmed & Checked-In",
      value: summary?.confirmedCount ?? 0,
      sub: `${summary?.pendingCount ?? 0} pending approvals`,
      icon: Hotel,
    },
    {
      label: "Stay Revenue Value",
      value: `₹${Number(summary?.totalRevenue ?? 0).toLocaleString("en-IN")}`,
      sub: "Paid stays across active filter",
      icon: IndianRupee,
    },
  ];

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card, idx) => {
          const IconComp = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              className={`rounded-2xl p-4 flex items-center justify-between gap-3 ${
                card.dark
                  ? "bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] text-white shadow-lg shadow-emerald-950/15"
                  : "bg-white border border-[#dce6d5] text-[#0f1f0f] shadow-xs"
              }`}
            >
              <div>
                <p
                  className={`text-[11px] font-bold uppercase tracking-wider ${
                    card.dark ? "text-[#bef264]" : "text-gray-400"
                  }`}
                >
                  {card.label}
                </p>
                <p className="text-2xl font-black tracking-tight mt-1">
                  {typeof card.value === "number"
                    ? card.value.toLocaleString("en-IN")
                    : card.value}
                </p>
                <p
                  className={`text-[10px] font-semibold mt-0.5 ${
                    card.dark ? "text-white/70" : "text-gray-500"
                  }`}
                >
                  {card.sub}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-[6px] flex items-center justify-center shrink-0 ${
                  card.dark
                    ? "bg-[#a3e635]/15 border border-[#a3e635]/30 text-[#a3e635]"
                    : "bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]"
                }`}
              >
                <IconComp className="w-5 h-5" />
              </div>
            </motion.div>
          );
        })}
      </section>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white border border-[#dce6d5] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#eff4eb]">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#0f1f0f] mr-1">
              <SlidersHorizontal className="w-4 h-4 text-[#4a7c2c]" />
              <span>Stay Booking</span>
            </div>
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setPage(0);
                  setFilters((p) => ({
                    ...p,
                    dateFilter: preset,
                    fromDate: null,
                    toDate: null,
                  }));
                }}
                className={`h-8 px-3 rounded-[6px] text-xs font-bold transition-colors ${
                  filters.dateFilter === preset
                    ? "bg-[#263d21] text-white"
                    : "bg-[#f4f7f1] text-[#263d21] hover:bg-[#e5ede0]"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setPage(0);
                setFilters((p) => ({ ...p, includePast: !p.includePast }));
              }}
              className={`h-8 px-3 rounded-[6px] text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
                filters.includePast
                  ? "bg-[#4a7c2c] text-white border-[#4a7c2c]"
                  : "bg-white text-[#263d21] border-[#dce6d5] hover:bg-[#f4f7f1]"
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{filters.includePast ? "Past Stays Shown" : "Include Past Stays"}</span>
            </button>

            <button
              type="button"
              onClick={resetAll}
              className="h-8 px-3 rounded-[6px] bg-[#faf8f3] hover:bg-rose-50 border border-[#dce6d5] hover:border-rose-200 text-gray-700 hover:text-rose-700 text-xs font-bold transition-colors inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            flushFormFilters();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-2.5 items-center"
        >
          <div className="xl:col-span-2 flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <InputField
                control={control}
                name="search"
                label="Search Guest, #ID, Room, Mobile..."
                dontCapitalize
              />
            </div>
            <button
              type="submit"
              title="Apply search"
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] text-white transition-all"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
          <div>
            <DropdownField
              control={control}
              name="roomType"
              placeholder="Room Type"
              dataArray={roomOptions}
            />
          </div>
          <div>
            <DropdownField
              control={control}
              name="occupancyType"
              placeholder="Occupancy"
              dataArray={occupancyOptions}
            />
          </div>
          <div>
            <DropdownField
              control={control}
              name="paymentStatus"
              placeholder="Payment"
              dataArray={paymentOptions}
            />
          </div>
          <div>
            <DropdownField
              control={control}
              name="bookingStatus"
              placeholder="Status"
              dataArray={statusOptions}
            />
          </div>
          <div>
            <DropdownField
              control={control}
              name="bookingSource"
              placeholder="Source"
              dataArray={sourceOptions}
            />
          </div>
          <div>
            <DatePickerField
              control={control}
              name="fromDate"
              label="From"
              inputFormat="dd-MM-yyyy"
            />
          </div>
          <div>
            <DatePickerField
              control={control}
              name="toDate"
              label="To"
              inputFormat="dd-MM-yyyy"
            />
          </div>
        </form>

        <ActiveFilterChips chips={activeChips} onRemove={clearChip} />
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white border border-[#dce6d5] rounded-2xl p-4 sm:p-5 shadow-sm"
      >
        <AnimatePresence mode="wait" initial={false}>
          {loading && !hasLoadedRef.current ? (
            <motion.div
              key="stay-skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <BookingTableSkeleton />
            </motion.div>
          ) : upcomingStays?.length > 0 ? (
            <motion.div
              key="stay-table"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <CommonPaginationTable
                tableHeading="Wellness Stay Reservations — click any row to manage check-in/out or refund"
                dataResult={upcomingStays}
                page={page}
                rowsPerPage={ROWS_PER_PAGE}
                setPage={handleSetPage}
                count={count}
                tableClass="max-h-[540px] cursor-pointer"
                populateTable={(forPagination) =>
                  fetchStays(forPagination === true, filters)
                }
                renderInput={renderInput}
                editableColumns={[
                  "bookingStatus",
                  "financials",
                  "bookingSource",
                  "customer",
                  "checkInDate",
                  "checkOutDate",
                ]}
                handleSelectedRow={(row) => setSelectedRow(row)}
                customRowBgColor="#e7f5e1"
                removeHeaders={[
                  "bookingId",
                  "patientId",
                  "doctor",
                  "twinsharing",
                  "petFriendly",
                  "daysRemaining",
                  "images",
                  "amount",
                  "isRefund",
                  "paymentFor",
                  "familyMembers",
                  "own",
                  "stayDetails",
                ]}
              />
            </motion.div>
          ) : !loading ? (
            <motion.div
              key="stay-empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="py-16 text-center bg-[#f8faf6] rounded-2xl border border-dashed border-[#cddbc5]"
            >
              <Hotel className="w-10 h-10 text-[#4a7c2c]/50 mx-auto mb-2" />
              <p className="text-sm font-extrabold text-[#0f1f0f]">
                No Wellness Stay Bookings Found
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Try changing room type, occupancy, date filter, or include past stays.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="stay-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <BookingTableSkeleton />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <Drawer
        anchor="right"
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        PaperProps={{
          sx: {
            width: "100%",
            maxWidth: { xs: "100%", sm: 460 },
            backgroundColor: "#f4f7f1",
          },
        }}
      >
        <StayDetailView
          selectedBooking={selectedRow}
          onClose={() => setSelectedRow(null)}
          onSuccess={() => {
            setSelectedRow(null);
            setPage(0);
            fetchStays(false, filters);
          }}
        />
      </Drawer>
    </div>
  );
}
