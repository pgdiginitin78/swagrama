import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import {
  CalendarRange,
  Download,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import DatePickerField from "../../../common/formFields/DatePickerField";
import DropdownField from "../../../common/formFields/DropdownField";
import InputField from "../../../common/formFields/InputField";

const DEFAULT_CATEGORIES = [
  { id: "all", value: "all", label: "All Categories" },
  { id: "opd", value: "opd", label: "OPD Clinic" },
  { id: "therapy", value: "therapy", label: "Therapies" },
  { id: "stay", value: "stay", label: "Wellness Stay" },
  { id: "community", value: "community", label: "Community & Events" },
];

const DEFAULT_BOOKING_STATUSES = [
  { id: "all", value: "all", label: "All Booking Status" },
  { id: "confirmed", value: "Confirmed", label: "Confirmed" },
  { id: "pending", value: "Pending", label: "Pending" },
  { id: "completed", value: "Completed", label: "Completed" },
  { id: "cancelled", value: "Cancelled", label: "Cancelled" },
];

const DEFAULT_PAYMENT_STATUSES = [
  { id: "all", value: "all", label: "All Payment Status" },
  { id: "success", value: "Success", label: "Success / Paid" },
  { id: "pending", value: "Pending", label: "Pending" },
  { id: "failed", value: "Failed", label: "Failed" },
];

const PERIOD_ITEMS = [
  { id: "today", label: "Today" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
  { id: "custom", label: "Custom" },
];

const dateKeyOf = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? String(d) : dt.toDateString();
};

const findOpt = (list, val, fallbackFirst = true) => {
  const target = String(val ?? "").toLowerCase();
  return (
    list.find((o) => String(o.value ?? "").toLowerCase() === target) ||
    (fallbackFirst ? list[0] : null)
  );
};

const AdminFilterBar = ({
  filters,
  onApplyFilters,
  onResetFilters,
  onRefresh,
  onExportReport,
  exporting = false,
  loading = false,
  doctors = [],
  availableSources = [],
  filterOptions = null,
  activeRange,
}) => {
  const categoryOptions = useMemo(() => {
    const dyn = filterOptions?.categories;
    if (Array.isArray(dyn) && dyn.length > 0) {
      const seen = new Set(["all"]);
      const out = [{ id: "all", value: "all", label: "All Categories" }];
      dyn.forEach((c) => {
        const key = String(c?.key ?? c ?? "").trim();
        const label = String(c?.label ?? key).trim();
        if (key && !seen.has(key.toLowerCase())) {
          seen.add(key.toLowerCase());
          out.push({ id: key, value: key, label });
        }
      });
      return out;
    }
    return DEFAULT_CATEGORIES;
  }, [filterOptions]);

  const bookingStatusOptions = useMemo(() => {
    const dyn = filterOptions?.bookingStatuses;
    if (Array.isArray(dyn) && dyn.length > 0) {
      const seen = new Set(["all"]);
      const out = [{ id: "all", value: "all", label: "All Booking Status" }];
      dyn.forEach((st) => {
        const val = String(st ?? "").trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          out.push({ id: val.toLowerCase(), value: val, label: val });
        }
      });
      return out;
    }
    return DEFAULT_BOOKING_STATUSES;
  }, [filterOptions]);

  const paymentStatusOptions = useMemo(() => {
    const dyn = filterOptions?.paymentStatuses;
    if (Array.isArray(dyn) && dyn.length > 0) {
      const seen = new Set(["all"]);
      const out = [{ id: "all", value: "all", label: "All Payment Status" }];
      dyn.forEach((st) => {
        const val = String(st ?? "").trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          out.push({
            id: val.toLowerCase(),
            value: val,
            label: val.toLowerCase() === "success" ? "Success / Paid" : val,
          });
        }
      });
      return out;
    }
    return DEFAULT_PAYMENT_STATUSES;
  }, [filterOptions]);

  const sourceOptions = useMemo(() => {
    const dyn =
      Array.isArray(filterOptions?.sources) && filterOptions.sources.length > 0
        ? filterOptions.sources
        : availableSources;
    const seen = new Set(["all"]);
    const out = [{ id: "all", value: "all", label: "All Sources" }];
    if (Array.isArray(dyn) && dyn.length > 0) {
      dyn.forEach((src) => {
        const val = String(src ?? "").trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          out.push({ id: val, value: val, label: val });
        }
      });
      return out;
    }
    return [
      { id: "all", value: "all", label: "All Sources" },
      { id: "Swagrama Web", value: "Swagrama Web", label: "Swagrama Web" },
      { id: "App", value: "App", label: "App" },
      { id: "Aayurmitra", value: "Aayurmitra", label: "Aayurmitra" },
    ];
  }, [filterOptions, availableSources]);

  const doctorOptions = useMemo(() => {
    const base = [{ id: 0, value: 0, label: "All Doctors" }];
    doctors.forEach((doc) => {
      base.push({
        id: doc.doctorId,
        value: doc.doctorId,
        label: doc.doctorName,
      });
    });
    return base;
  }, [doctors]);

  const { control, watch, setValue, getValues } = useForm({
    defaultValues: {
      fromDate: filters.fromDate || null,
      toDate: filters.toDate || null,
      category: findOpt(categoryOptions, filters.category),
      bookingStatus: findOpt(bookingStatusOptions, filters.bookingStatus),
      paymentStatus: findOpt(paymentStatusOptions, filters.paymentStatus),
      bookingSource: findOpt(sourceOptions, filters.bookingSource),
      doctorId: findOpt(doctorOptions, filters.doctorId || 0),
      search: filters.search || "",
    },
  });

  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;
  const emittedRef = useRef(filters);
  const isSyncingRef = useRef(false);
  const debounceTimerRef = useRef(null);

  const buildNextFiltersFromValues = useCallback((vals) => {
    const base = latestFiltersRef.current;
    const nextFrom = vals.fromDate || null;
    const nextTo = vals.toDate || null;
    const fromChanged = dateKeyOf(nextFrom) !== dateKeyOf(base.fromDate);
    const toChanged = dateKeyOf(nextTo) !== dateKeyOf(base.toDate);
    return {
      ...base,
      period: fromChanged || toChanged ? "custom" : base.period,
      fromDate: nextFrom,
      toDate: nextTo,
      category: vals.category?.value ?? "all",
      bookingStatus: vals.bookingStatus?.value ?? "all",
      paymentStatus: vals.paymentStatus?.value ?? "all",
      bookingSource: vals.bookingSource?.value ?? "all",
      doctorId: Number(vals.doctorId?.value ?? 0),
      search: vals.search ?? "",
    };
  }, []);

  const flushFormFilters = useCallback(
    (vals) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      const next = buildNextFiltersFromValues(vals ?? getValues());
      emittedRef.current = next;
      onApplyFilters(next);
    },
    [buildNextFiltersFromValues, getValues, onApplyFilters]
  );

  useEffect(() => {
    const subscription = watch((vals, { name }) => {
      if (isSyncingRef.current) return;
      const base = latestFiltersRef.current;
      const next = buildNextFiltersFromValues(vals);
      const changed =
        String(next.category) !== String(base.category) ||
        String(next.bookingStatus) !== String(base.bookingStatus) ||
        String(next.paymentStatus) !== String(base.paymentStatus) ||
        String(next.bookingSource) !== String(base.bookingSource) ||
        Number(next.doctorId) !== Number(base.doctorId || 0) ||
        String(next.search || "") !== String(base.search || "") ||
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
        onApplyFilters(next);
      }, delayMs);
    });
    return () => {
      subscription.unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [watch, buildNextFiltersFromValues, onApplyFilters]);

  useEffect(() => {
    const prev = emittedRef.current;
    const isExternalSearch =
      String(filters.search || "") !== String(prev.search || "");
    const isExternalFrom =
      dateKeyOf(filters.fromDate) !== dateKeyOf(prev.fromDate);
    const isExternalTo = dateKeyOf(filters.toDate) !== dateKeyOf(prev.toDate);
    const isExternalCat =
      String(filters.category) !== String(prev.category);
    const isExternalBStatus =
      String(filters.bookingStatus) !== String(prev.bookingStatus);
    const isExternalPStatus =
      String(filters.paymentStatus) !== String(prev.paymentStatus);
    const isExternalSource =
      String(filters.bookingSource) !== String(prev.bookingSource);
    const isExternalDoctor =
      Number(filters.doctorId || 0) !== Number(prev.doctorId || 0);

    const anyExternal =
      isExternalSearch ||
      isExternalFrom ||
      isExternalTo ||
      isExternalCat ||
      isExternalBStatus ||
      isExternalPStatus ||
      isExternalSource ||
      isExternalDoctor;

    if (anyExternal && debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    isSyncingRef.current = true;
    try {
      if (isExternalSearch) {
        setValue("search", filters.search || "");
      }
      if (isExternalFrom) {
        setValue("fromDate", filters.fromDate || null);
      }
      if (isExternalTo) {
        setValue("toDate", filters.toDate || null);
      }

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

      syncSelect("category", categoryOptions, filters.category, isExternalCat);
      syncSelect(
        "bookingStatus",
        bookingStatusOptions,
        filters.bookingStatus,
        isExternalBStatus
      );
      syncSelect(
        "paymentStatus",
        paymentStatusOptions,
        filters.paymentStatus,
        isExternalPStatus
      );
      syncSelect(
        "bookingSource",
        sourceOptions,
        filters.bookingSource,
        isExternalSource
      );
      syncSelect(
        "doctorId",
        doctorOptions,
        filters.doctorId || 0,
        isExternalDoctor
      );

      emittedRef.current = filters;
    } finally {
      isSyncingRef.current = false;
    }
  }, [
    filters,
    categoryOptions,
    bookingStatusOptions,
    paymentStatusOptions,
    sourceOptions,
    doctorOptions,
    setValue,
    getValues,
  ]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.category && filters.category !== "all") {
      chips.push({
        key: "category",
        label: `Category: ${findOpt(categoryOptions, filters.category)?.label}`,
      });
    }
    if (filters.bookingStatus && filters.bookingStatus !== "all") {
      chips.push({
        key: "bookingStatus",
        label: `Status: ${findOpt(bookingStatusOptions, filters.bookingStatus)?.label}`,
      });
    }
    if (filters.paymentStatus && filters.paymentStatus !== "all") {
      chips.push({
        key: "paymentStatus",
        label: `Payment: ${findOpt(paymentStatusOptions, filters.paymentStatus)?.label}`,
      });
    }
    if (filters.bookingSource && filters.bookingSource !== "all") {
      chips.push({
        key: "bookingSource",
        label: `Source: ${findOpt(sourceOptions, filters.bookingSource)?.label}`,
      });
    }
    if (filters.doctorId && Number(filters.doctorId) > 0) {
      chips.push({
        key: "doctorId",
        label: `Doctor: ${findOpt(doctorOptions, filters.doctorId)?.label}`,
      });
    }
    if (filters.search && filters.search.trim()) {
      chips.push({
        key: "search",
        label: `Search: "${filters.search.trim()}"`,
      });
    }
    if (filters.period === "custom" && (filters.fromDate || filters.toDate)) {
      chips.push({
        key: "dates",
        label: `Range: ${activeRange?.fromDate || "—"} to ${activeRange?.toDate || "—"}`,
      });
    }
    return chips;
  }, [
    filters,
    categoryOptions,
    bookingStatusOptions,
    paymentStatusOptions,
    sourceOptions,
    doctorOptions,
    activeRange,
  ]);

  const clearSingleChip = (key) => {
    if (key === "dates") {
      onApplyFilters({
        ...filters,
        period: "monthly",
        fromDate: null,
        toDate: null,
      });
      return;
    }
    if (key === "doctorId") {
      onApplyFilters({ ...filters, doctorId: 0 });
      return;
    }
    if (key === "search") {
      onApplyFilters({ ...filters, search: "" });
      return;
    }
    onApplyFilters({ ...filters, [key]: "all" });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white border border-[#dce6d5] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
          
            {activeRange?.fromDate && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f6f9f3] border border-[#dce6d5] text-[11px] font-bold text-[#3a4a30]">
                <CalendarRange className="w-3 h-3 text-[#4a7c2c]" />
                {activeRange.fromDate} → {activeRange.toDate}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#0f1f0f] tracking-tight">
            Admin
          </h1>
          <p className="text-xs text-gray-500 font-medium">
            Monitor live clinic revenue, Recharts analytics, interactive
            schedules, filters, and downloadable reports.
          </p>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          flushFormFilters();
        }}
        className="pt-3.5 border-t border-[#edf3e8]"
      >
        <div className="flex items-center gap-2 mb-3 text-[11px] font-black uppercase tracking-wider text-[#4a7c2c]">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Smart Filters &amp; Search</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-5 items-center">
          <div className="xl:col-span-2 flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <InputField
                control={control}
                name="search"
                label="Search patient, ID, therapy..."
                dontCapitalize
                shrink
              />
            </div>
            <button
              type="submit"
              title="Apply search"
              className="h-[38px] w-[38px] shrink-0 inline-flex items-center justify-center rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 shadow-xs transition-all"
            >
              <Search className="w-4 h-4" />
            </button>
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
              name="category"
              placeholder="Category"
              dataArray={categoryOptions}
              isSearchable
            />
          </div>

          <div className="w-full">
            <DropdownField
              control={control}
              name="bookingStatus"
              placeholder="Booking Status"
              dataArray={bookingStatusOptions}
              isSearchable
            />
          </div>

          <div className="w-full">
            <DropdownField
              control={control}
              name="paymentStatus"
              placeholder="Payment Status"
              dataArray={paymentStatusOptions}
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
              name="doctorId"
              placeholder="Filter by Doctor"
              dataArray={doctorOptions}
              isSearchable
            />
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
          {activeChips.length > 0 && (
            <div className="sm:col-span-1 lg:col-span-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 mr-1">
                <Filter className="w-3 h-3" />
                Active :
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearSingleChip(chip.key)}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#f0fdf4] hover:bg-[#dcfce7] border border-[#bbf7d0] text-[11px] font-bold text-[#263d21] transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3 text-[#4a7c2c]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </form>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-[#eff4eb] border border-[#d6e2cd] rounded-[6px]">
            {PERIOD_ITEMS.map((item) => {
              const isActive = filters.period === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() =>
                    onApplyFilters({
                      ...filters,
                      period: item.id,
                      fromDate: item.id === "custom" ? filters.fromDate : null,
                      toDate: item.id === "custom" ? filters.toDate : null,
                    })
                  }
                  className={`relative h-8 px-3 rounded-[6px] text-xs font-bold transition-colors ${
                    isActive
                      ? "text-white"
                      : "text-gray-600 hover:text-[#263d21]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="adminPeriodSwitch"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] bg-[#f4f8f1] hover:bg-[#e6f0df] border border-[#cfe0c4] text-[#263d21] text-xs font-bold transition-colors disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span className="hidden sm:inline">Refresh</span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-bold transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={onExportReport}
          disabled={exporting}
          className="group inline-flex items-center gap-1.5 h-9 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold shadow-[0_2px_8px_rgba(38,61,33,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all disabled:opacity-60"
        >
          <Download
            className={`w-3.5 h-3.5 text-[#a3e635] ${exporting ? "animate-bounce" : ""}`}
          />
          <span>{exporting ? "Exporting..." : "Download CSV Report"}</span>
        </motion.button>
        </div>

      </div>


    </motion.section>
  );
};

export default AdminFilterBar;
