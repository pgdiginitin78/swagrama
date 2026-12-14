import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Drawer } from "@mui/material";
import { motion } from "framer-motion";
import { format, isValid } from "date-fns";
import {
  CheckCircle2,
  IndianRupee,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { GetTherapyBookingList } from "../../../../services/adminDashboard/AdminDashboardServices";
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
  formatPersonCountLabel,
  getNatureOrYogaPersonCount,
} from "../../dashboard/utils/therapyDisplayUtils";
import {
  ActiveFilterChips,
  BookingPaymentBadge,
  BookingSourceBadge,
  BookingStatusBadge,
  BookingTableSkeleton,
} from "./BookingComponents";
import TherapyAdminBooking from "./TherapyAdminBooking";
import TherapyDetailView from "./TherapyDetailView";

const INITIAL_FILTERS = {
  search: "",
  paymentStatus: "all",
  bookingStatus: "all",
  therapyType: "all",
  bookingSource: "all",
  doctorName: "all",
  fromDate: null,
  toDate: null,
};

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

const TherapyBookings = ({ refreshTrigger }) => {
  const [openTherapyBookingModal, setOpenTherapyBookingModal] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [therapyList, setTherapyList] = useState([]);
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [summary, setSummary] = useState(null);
  const [filterMeta, setFilterMeta] = useState({
    therapyTypes: [],
    doctors: [],
    bookingStatuses: [],
    paymentStatuses: [],
    sources: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedRow, setSelectedRow] = useState(null);
  const hasLoadedRef = useRef(false);
  const pageRef = useRef(0);

  const handleSetPage = useCallback((nextPage) => {
    pageRef.current = nextPage;
    setPage(nextPage);
  }, []);

  const dynamicTherapyList = useMemo(
    () => filterMeta.therapyTypes || [],
    [filterMeta.therapyTypes]
  );

  const therapyTypeOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Therapy Types" },
      ...dynamicTherapyList.map((t) => ({
        id: t,
        value: t,
        label: t,
      })),
    ],
    [dynamicTherapyList]
  );

  const doctorOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Doctors" },
      ...(filterMeta.doctors || []).map((d) => ({
        id: d,
        value: d,
        label: String(d).toLowerCase().startsWith("dr") ? d : `Dr. ${d}`,
      })),
    ],
    [filterMeta.doctors]
  );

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
      { id: "all", value: "all", label: "All Status" },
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
      therapyType: findOpt(therapyTypeOptions, "all"),
      bookingSource: sourceOptions[0],
      doctorName: findOpt(doctorOptions, "all"),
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
    scope: "therapy",
    subjectPlural: "patients",
    emptyHint: "Type patient name or mobile...",
  });

  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;
  const emittedRef = useRef(filters);
  const isSyncingRef = useRef(false);

  const buildNextFilters = useCallback(
    (vals) => {
      const base = latestFiltersRef.current;
      return {
        ...base,
        search: resolveSearchValue(vals.search, typedSearchRef.current),
        paymentStatus: vals.paymentStatus?.value ?? "all",
        bookingStatus: vals.bookingStatus?.value ?? "all",
        therapyType: vals.therapyType?.value ?? "all",
        bookingSource: vals.bookingSource?.value ?? "all",
        doctorName: vals.doctorName?.value ?? "all",
        fromDate: vals.fromDate || null,
        toDate: vals.toDate || null,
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
    const extType = String(filters.therapyType) !== String(prev.therapyType);
    const extSource = String(filters.bookingSource) !== String(prev.bookingSource);
    const extDoc = String(filters.doctorName) !== String(prev.doctorName);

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
      syncSelect("therapyType", therapyTypeOptions, filters.therapyType, extType);
      syncSelect("bookingSource", sourceOptions, filters.bookingSource, extSource);
      syncSelect("doctorName", doctorOptions, filters.doctorName, extDoc);

      emittedRef.current = filters;
    } finally {
      isSyncingRef.current = false;
    }
  }, [
    filters,
    paymentOptions,
    statusOptions,
    therapyTypeOptions,
    sourceOptions,
    doctorOptions,
    clearSearchOptions,
    setValue,
    getValues,
  ]);

  const fetchTherapy = useCallback(
    async (forPagination = false, overrideFilters = null) => {
      const f = overrideFilters || filters;
      const targetPage = forPagination === true ? pageRef.current + 1 : 1;
      if (forPagination !== true) {
        setLoading(true);
      }

      try {
        const res = await GetTherapyBookingList(5, targetPage, ROWS_PER_PAGE, {
          ...f,
          fromDate: toIsoDate(f.fromDate),
          toDate: toIsoDate(f.toDate),
        });
        const dataNode = res?.data?.data;
        const rows = dataNode?.data || [];
        if (forPagination === true) {
          setTherapyList((prev) => [...prev, ...rows]);
        } else {
          setTherapyList(rows);
        }
        setTotalCount(dataNode?.totalRecords || 0);
        if (dataNode?.summary) setSummary(dataNode.summary);
        if (dataNode?.filterOptions) {
          const fo = dataNode.filterOptions;
          setFilterMeta((prev) => ({
            therapyTypes: fo.therapyTypes?.length
              ? mergeUniqueStrings(prev.therapyTypes, fo.therapyTypes)
              : prev.therapyTypes,
            doctors: fo.doctors?.length
              ? mergeUniqueStrings(prev.doctors, fo.doctors)
              : prev.doctors,
            bookingStatuses: fo.bookingStatuses?.length
              ? mergeUniqueStrings(prev.bookingStatuses, fo.bookingStatuses)
              : prev.bookingStatuses,
            paymentStatuses: fo.paymentStatuses?.length
              ? mergeUniqueStrings(prev.paymentStatuses, fo.paymentStatuses)
              : prev.paymentStatuses,
            sources: fo.sources?.length
              ? mergeUniqueStrings(prev.sources, fo.sources)
              : prev.sources,
          }));
        }
        hasLoadedRef.current = true;
      } catch (err) {
        errorAlert("Unable to load therapy bookings.");
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    handleSetPage(0);
    fetchTherapy(false, filters);
  }, [filters, refreshTrigger, fetchTherapy, handleSetPage]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.therapyType !== "all") {
      chips.push({ key: "therapyType", label: `Type: ${filters.therapyType}` });
    }
    if (filters.paymentStatus !== "all") {
      chips.push({ key: "paymentStatus", label: `Payment: ${filters.paymentStatus}` });
    }
    if (filters.bookingStatus !== "all") {
      chips.push({ key: "bookingStatus", label: `Status: ${filters.bookingStatus}` });
    }
    if (filters.bookingSource !== "all") {
      chips.push({ key: "bookingSource", label: `Source: ${filters.bookingSource}` });
    }
    if (filters.doctorName !== "all") {
      chips.push({ key: "doctorName", label: `Doctor: Dr. ${filters.doctorName}` });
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
    if (key === "dateRange") {
      setFilters((p) => ({ ...p, fromDate: null, toDate: null }));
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
      setValue("therapyType", therapyTypeOptions[0]);
      setValue("bookingStatus", statusOptions[0]);
      setValue("paymentStatus", paymentOptions[0]);
      setValue("bookingSource", sourceOptions[0]);
      setValue("doctorName", doctorOptions[0]);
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
    if (header === "paymentStatus") {
      return <BookingPaymentBadge status={row.paymentStatus} />;
    }
    if (header === "bookingsource") {
      return <BookingSourceBadge source={row.bookingsource} />;
    }
    if (header === "patientName") {
      const initials = String(row.patientName || "P")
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
              {row.patientName || "Patient"}
            </p>
            <p className="text-[10px] text-gray-500 font-medium truncate">
              {row.therapyType || row.serviceGroupName || "Therapy"}
            </p>
          </div>
        </div>
      );
    }
    if (header === "fromDate") {
      if (!row.fromDate) return "—";
      const d = new Date(row.fromDate);
      return isValid(d) ? format(d, "dd MMM yyyy") : row.fromDate;
    }
    if (header === "noOfPersons") {
      const count = getNatureOrYogaPersonCount(row);
      return count != null ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] font-extrabold text-[#263d21]">
          {formatPersonCountLabel(count)}
        </span>
      ) : (
        "—"
      );
    }
    if (header === "totalAmount") {
      return (
        <span className="text-xs font-black text-[#0f1f0f]">
          ₹{Number(row.totalAmount ?? 0).toLocaleString("en-IN")}
        </span>
      );
    }
    return row[header];
  };

  const kpiCards = [
    {
      label: "Therapy Bookings",
      value: summary?.totalCount ?? totalCount,
      sub: "Matching filter scope",
      icon: Sparkles,
      dark: true,
    },
    {
      label: "Confirmed Sessions",
      value: summary?.confirmedCount ?? 0,
      sub: `${summary?.paidCount ?? 0} paid bookings`,
      icon: CheckCircle2,
    },
    {
      label: "Nature & Yoga Group",
      value: summary?.natureOrYogaCount ?? 0,
      sub: "Multi-person group slots",
      icon: Users,
    },
    {
      label: "Therapy Revenue",
      value: `₹${Number(summary?.totalAmount ?? 0).toLocaleString("en-IN")}`,
      sub: "Paid non-cancelled total",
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
                placeholder="Search patient name or mobile..."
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
                name="therapyType"
                placeholder="Therapy Type"
                dataArray={therapyTypeOptions}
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

            <div className="w-full">
              <DropdownField
                control={control}
                name="doctorName"
                placeholder="Filter by Doctor"
                dataArray={doctorOptions}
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
              <button
                type="button"
                onClick={() => {
                  setPage(0);
                  setFilters((p) => ({ ...p, therapyType: "all" }));
                }}
                className={`relative h-7 px-2.5 rounded-[5px] text-[11px] font-bold transition-colors duration-150 active:scale-[0.97] ${
                  filters.therapyType === "all"
                    ? "bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white shadow-xs"
                    : "text-gray-600 hover:text-[#263d21]"
                }`}
              >
                All Types
              </button>
              {dynamicTherapyList.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setPage(0);
                    setFilters((p) => ({
                      ...p,
                      therapyType: p.therapyType === t ? "all" : t,
                    }));
                  }}
                  className={`relative h-7 px-2.5 rounded-[5px] text-[11px] font-bold transition-colors duration-150 active:scale-[0.97] ${
                    filters.therapyType === t
                      ? "bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white shadow-xs"
                      : "text-gray-600 hover:text-[#263d21]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpenTherapyBookingModal(true)}
            className="h-8 px-2.5 rounded-[5px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-[11px] font-bold transition-all duration-150 active:scale-[0.97] inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3 text-[#a3e635]" />
            <span>Book Therapy</span>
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
        ) : therapyList?.length > 0 ? (
          <motion.div
            key="therapy-table"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            <CommonPaginationTable
              tableHeading="Therapy Bookings Ledger — click any row to inspect slots, reschedule, or refund"
              dataResult={therapyList}
              page={page}
              rowsPerPage={ROWS_PER_PAGE}
              setPage={handleSetPage}
              count={totalCount}
              tableClass="max-h-[400px] cursor-pointer no-scrollbar"
              populateTable={(forPagination) =>
                fetchTherapy(forPagination === true, filters)
              }
              renderInput={renderInput}
              editableColumns={[
                "bookingStatus",
                "paymentStatus",
                "bookingsource",
                "patientName",
                "fromDate",
                "noOfPersons",
                "totalAmount",
              ]}
              handleSelectedRow={(row) => setSelectedRow(row)}
              customRowBgColor="#e7f5e1"
              removeHeaders={[
                "bookingId",
                "userId",
                "serviceGroupName",
                "doctorName",
                "roomName",
                "toDate",
                "duration",
                "amount",
                "charges",
                "image",
                "patientId",
                "paymentFor",
                "slots",
                "slotDetails",
                "serviceFid",
                "isCancelBooking",
                "isRefund",
                "therapyType",
                "serviceCategory",
                "serviceDuration",
                "description",
                "createdDate",
              ]}
            />
          </motion.div>
        ) : !loading ? (
          <div className="py-12 text-center bg-[#f8faf6] rounded-xl border border-dashed border-[#cddbc5]">
            <Sparkles className="w-8 h-8 text-[#4a7c2c]/50 mx-auto mb-2" />
            <p className="text-xs font-extrabold text-[#0f1f0f]">
              No Therapy Bookings Found
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Try modifying therapy type, payment status, or search keywords.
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
        <TherapyDetailView
          selectedBooking={selectedRow}
          onClose={() => setSelectedRow(null)}
          populateTable={() => {
            setSelectedRow(null);
            setPage(0);
            fetchTherapy(false, filters);
          }}
        />
      </Drawer>

      {openTherapyBookingModal && (
        <TherapyAdminBooking
          open={openTherapyBookingModal}
          handleClose={() => {
            setOpenTherapyBookingModal(false);
            setPage(0);
            fetchTherapy(false, filters);
          }}
        />
      )}
    </div>
  );
};

export default React.memo(TherapyBookings);
