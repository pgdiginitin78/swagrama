import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Drawer } from "@mui/material";
import { motion } from "framer-motion";
import { format, isValid } from "date-fns";
import {
  BedDouble,
  Clock,
  History,
  Hotel,
  IndianRupee,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  GetNext24HoursArrivals,
  GetUpcomingStays,
} from "../../../../services/adminDashboard/AdminDashboardServices";
import CommonButton from "../../../common/button/CommonButton";
import DatePickerField from "../../../common/formFields/DatePickerField";
import DropdownField from "../../../common/formFields/DropdownField";
import SearchDropdown from "../../../common/formFields/SearchDropdown";
import CommonPaginationTable from "../../../common/table/CommonPaginationTable";
import { errorAlert } from "../../../common/toast/CustomToast";
import {
  resolveSearchValue,
  toSearchOption,
  useAdminKeywordSearch,
} from "../hooks/useAdminKeywordSearch";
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

const WellnessStayBookings = ({ refreshTrigger }) => {
  const [next24HoursArrivals, setNext24HoursArrivals] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [upcomingStays, setUpcomingStays] = useState([]);
  const [filterMeta, setFilterMeta] = useState({
    roomTypes: [],
    stayTypes: [],
    occupancyTypes: [],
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
    const base = [{ id: "all", value: "all", label: "All Occupancy" }];
    const seen = new Set(["all"]);
    (filterMeta.occupancyTypes || []).forEach((item) => {
      const val = String(item?.value ?? item ?? "").trim();
      const lbl = String(item?.label ?? val).trim();
      if (val && !seen.has(val.toLowerCase())) {
        seen.add(val.toLowerCase());
        base.push({ id: val, value: val, label: lbl });
      }
    });
    (filterMeta.stayTypes || []).forEach((st) => {
      const val = String(st ?? "").trim();
      if (val && !seen.has(val.toLowerCase())) {
        seen.add(val.toLowerCase());
        base.push({ id: val, value: val, label: `${val} Stay` });
      }
    });
    return base;
  }, [filterMeta.occupancyTypes, filterMeta.stayTypes]);

  const paymentOptions = useMemo(() => {
    const items = filterMeta.paymentStatuses || [];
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
    const items = filterMeta.bookingStatuses || [];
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
    const items = filterMeta.sources || [];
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
      search: null,
      paymentStatus: paymentOptions[0],
      bookingStatus: statusOptions[0],
      roomType: findOpt(roomOptions, "all"),
      occupancyType: occupancyOptions[0],
      bookingSource: sourceOptions[0],
      fromDate: null,
      toDate: null,
    },
  });

  const {
    searchOptions,
    searching,
    typedSearchRef,
    noOptionsMessage,
    handleSearchInputChange,
    cancelPendingSearch,
    clearSearchOptions,
  } = useAdminKeywordSearch({
    scope: "stay",
    subjectPlural: "guests",
    emptyHint: "Type guest name or mobile...",
  });

  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;
  const emittedRef = useRef(filters);
  const isSyncingRef = useRef(false);

  const buildNextFilters = useCallback(
    (vals) => {
      const base = latestFiltersRef.current;
      const nextFrom = vals.fromDate || null;
      const nextTo = vals.toDate || null;
      const fromChanged = dateKeyOf(nextFrom) !== dateKeyOf(base.fromDate);
      const toChanged = dateKeyOf(nextTo) !== dateKeyOf(base.toDate);
      return {
        ...base,
        search: resolveSearchValue(vals.search, typedSearchRef.current),
        paymentStatus: vals.paymentStatus?.value ?? "all",
        bookingStatus: vals.bookingStatus?.value ?? "all",
        roomType: vals.roomType?.value ?? "all",
        occupancyType: vals.occupancyType?.value ?? "all",
        bookingSource: vals.bookingSource?.value ?? "all",
        dateFilter: fromChanged || toChanged ? "All" : base.dateFilter,
        fromDate: nextFrom,
        toDate: nextTo,
      };
    },
    [typedSearchRef]
  );

  const flushFormFilters = useCallback(
    (vals) => {
      const currentVals = vals ?? getValues();
      const next = buildNextFilters(currentVals);
      const formSearchVal = String(
        currentVals.search?.value ?? currentVals.search ?? ""
      ).trim();
      if (next.search && formSearchVal !== next.search) {
        isSyncingRef.current = true;
        try {
          setValue("search", toSearchOption(next.search));
        } finally {
          isSyncingRef.current = false;
        }
      }
      typedSearchRef.current = "";
      cancelPendingSearch();
      emittedRef.current = next;
      setPage(0);
      setFilters(next);
    },
    [buildNextFilters, cancelPendingSearch, getValues, setValue, typedSearchRef]
  );

  useEffect(() => {
    const subscription = watch((vals, { name }) => {
      if (isSyncingRef.current) return;
      if (name === "search" && !vals.search) {
        clearSearchOptions();
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, clearSearchOptions]);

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

    isSyncingRef.current = true;
    try {
      if (extSearch) {
        clearSearchOptions();
        setValue("search", toSearchOption(filters.search));
      }
      if (extFrom) setValue("fromDate", filters.fromDate || null);
      if (extTo) setValue("toDate", filters.toDate || null);

      const syncSelect = (field, list, val, force) => {
        if (!force) return;
        const matched = findOpt(list, val);
        const cur = getValues(field);
        if (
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
    clearSearchOptions,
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
            occupancyTypes: fo?.occupancyTypes?.length
              ? fo.occupancyTypes
              : prev.occupancyTypes,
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
    isSyncingRef.current = true;
    try {
      clearSearchOptions();
      setValue("search", null);
      setValue("fromDate", null);
      setValue("toDate", null);
      setValue("roomType", roomOptions[0]);
      setValue("occupancyType", occupancyOptions[0]);
      setValue("bookingStatus", statusOptions[0]);
      setValue("paymentStatus", paymentOptions[0]);
      setValue("bookingSource", sourceOptions[0]);
    } finally {
      isSyncingRef.current = false;
    }
    emittedRef.current = INITIAL_FILTERS;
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
    <div className="space-y-3">
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        {kpiCards.map((card) => {
          const IconComp = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-xl p-2.5 sm:p-3 flex items-center justify-between gap-2 ${
                card.dark
                  ? "bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] text-white shadow-md shadow-emerald-950/15"
                  : "bg-white border border-[#dce6d5] text-[#0f1f0f] shadow-xs"
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider truncate ${
                    card.dark ? "text-[#bef264]" : "text-gray-400"
                  }`}
                >
                  {card.label}
                </p>
                <p className="text-lg sm:text-xl font-black tracking-tight mt-0.5 leading-none">
                  {typeof card.value === "number"
                    ? card.value.toLocaleString("en-IN")
                    : card.value}
                </p>
                <p
                  className={`text-[9.5px] font-semibold mt-0.5 truncate ${
                    card.dark ? "text-white/70" : "text-gray-500"
                  }`}
                >
                  {card.sub}
                </p>
              </div>
              <div
                className={`w-8 h-8 rounded-[5px] flex items-center justify-center shrink-0 ${
                  card.dark
                    ? "bg-[#a3e635]/15 border border-[#a3e635]/30 text-[#a3e635]"
                    : "bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]"
                }`}
              >
                <IconComp className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </section>

      <section className="bg-white border border-[#dce6d5] rounded-xl p-2.5 sm:p-3.5 shadow-sm space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            flushFormFilters();
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 items-center">
            <div className="xl:col-span-2 flex items-center">
              <SearchDropdown
                control={control}
                name="search"
                placeholder="Search guest name or mobile..."
                searchIcon={true}
                isClearable={true}
                isLoading={searching}
                noOptionsMessage={noOptionsMessage}
                dataArray={searchOptions}
                handleInputChange={handleSearchInputChange}
              />
            </div>

            <div className="w-full">
              <DatePickerField
                control={control}
                name="fromDate"
                label="From Date"
                inputFormat="dd-MM-yyyy"
              />
            </div>

            <div className="w-full">
              <DatePickerField
                control={control}
                name="toDate"
                label="To Date"
                inputFormat="dd-MM-yyyy"
              />
            </div>

            <div className="w-full">
              <DropdownField
                control={control}
                name="roomType"
                placeholder="Room Type"
                dataArray={roomOptions}
                isSearchable
              />
            </div>

            <div className="w-full">
              <DropdownField
                control={control}
                name="occupancyType"
                placeholder="Occupancy"
                dataArray={occupancyOptions}
                isSearchable
              />
            </div>

            <div className="w-full">
              <DropdownField
                control={control}
                name="bookingStatus"
                placeholder="Booking Status"
                dataArray={statusOptions}
                isSearchable
              />
            </div>

            <div className="w-full">
              <DropdownField
                control={control}
                name="paymentStatus"
                placeholder="Payment Status"
                dataArray={paymentOptions}
                isSearchable
              />
            </div>

            <div className="w-full">
              <DropdownField
                control={control}
                name="bookingSource"
                placeholder="Source"
                dataArray={sourceOptions}
                isSearchable
              />
            </div>

            <div className="flex items-center">
              <CommonButton
                type="submit"
                searchIcon={true}
                className="h-[36px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 shadow-xs transition-all"
              />
            </div>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#edf3e8]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex items-center gap-1 text-[11px] font-black text-[#0f1f0f] mr-0.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#4a7c2c]" />
            </div>
            <div className="inline-flex items-center p-0.5 bg-[#eff4eb] border border-[#d6e2cd] rounded-[5px] flex-wrap">
              {DATE_PRESETS.map((preset) => {
                const isActive = filters.dateFilter === preset;
                return (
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
                    className={`relative h-7 px-2.5 rounded-[5px] text-[11px] font-bold transition-colors duration-150 active:scale-[0.97] ${
                      isActive
                        ? "bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white shadow-xs"
                        : "text-gray-600 hover:text-[#263d21]"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPage(0);
              setFilters((p) => ({ ...p, includePast: !p.includePast }));
            }}
            className={`h-8 px-2.5 rounded-[5px] text-[11px] font-bold border inline-flex items-center gap-1 transition-all duration-150 active:scale-[0.97] ${
              filters.includePast
                ? "bg-[#4a7c2c] text-white border-[#4a7c2c]"
                : "bg-[#f4f8f1] text-[#263d21] border-[#cfe0c4] hover:bg-[#e6f0df]"
            }`}
          >
            <History className="w-3 h-3" />
            <span>{filters.includePast ? "Past Stays Shown" : "Include Past Stays"}</span>
          </button>

          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[5px] bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-[11px] font-bold transition-all duration-150 active:scale-[0.97]"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>

        <ActiveFilterChips chips={activeChips} onRemove={clearChip} />
      </section>

      <section className="bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm">
        {loading && !hasLoadedRef.current ? (
          <BookingTableSkeleton />
        ) : upcomingStays?.length > 0 ? (
          <motion.div
            key="stay-table"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            <CommonPaginationTable
              tableHeading="Wellness Stay Reservations — click any row to manage check-in/out or refund"
              dataResult={upcomingStays}
              page={page}
              rowsPerPage={ROWS_PER_PAGE}
              setPage={handleSetPage}
              count={count}
              tableClass="max-h-[400px] cursor-pointer no-scrollbar"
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
          <div className="py-12 text-center bg-[#f8faf6] rounded-xl border border-dashed border-[#cddbc5]">
            <Hotel className="w-8 h-8 text-[#4a7c2c]/50 mx-auto mb-2" />
            <p className="text-xs font-extrabold text-[#0f1f0f]">
              No Wellness Stay Bookings Found
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Try changing room type, occupancy, date filter, or include past stays.
            </p>
          </div>
        ) : (
          <BookingTableSkeleton />
        )}
      </section>

      <Drawer
        anchor="right"
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        PaperProps={{
          sx: {
            width: "100%",
            maxWidth: { xs: "100%", sm: 400 },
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
};

export default React.memo(WellnessStayBookings);
