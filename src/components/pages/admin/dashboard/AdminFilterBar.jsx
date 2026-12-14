import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useForm } from "react-hook-form";
import {
  CalendarRange,
  Download,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import DatePickerField from "../../../common/formFields/DatePickerField";
import DropdownField from "../../../common/formFields/DropdownField";
import SearchDropdown from "../../../common/formFields/SearchDropdown";
import CommonButton from "../../../common/button/CommonButton";
import {
  resolveSearchValue,
  toSearchOption,
  useAdminKeywordSearch,
} from "../hooks/useAdminKeywordSearch";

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
  const {
    searchOptions: patientOptions,
    searching: searchingPatients,
    typedSearchRef,
    noOptionsMessage,
    handleSearchInputChange,
    cancelPendingSearch: cancelPendingPatientSearch,
    clearSearchOptions: clearPatientOptions,
  } = useAdminKeywordSearch({
    scope: "dashboard",
    subjectPlural: "patients",
    emptyHint: "Type patient name or mobile...",
  });
  const categoryOptions = useMemo(() => {
    const out = [{ id: "all", value: "all", label: "All Categories" }];
    const seen = new Set(["all"]);
    const dyn = filterOptions?.categories;
    if (Array.isArray(dyn)) {
      dyn.forEach((c) => {
        const key = String(c?.key ?? c ?? "").trim();
        const label = String(c?.label ?? key).trim();
        if (key && !seen.has(key.toLowerCase())) {
          seen.add(key.toLowerCase());
          out.push({ id: key, value: key, label });
        }
      });
    }
    return out;
  }, [filterOptions]);

  const bookingStatusOptions = useMemo(() => {
    const out = [{ id: "all", value: "all", label: "All Booking Status" }];
    const seen = new Set(["all"]);
    const dyn = filterOptions?.bookingStatuses;
    if (Array.isArray(dyn)) {
      dyn.forEach((st) => {
        const val = String(st ?? "").trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          out.push({ id: val.toLowerCase(), value: val, label: val });
        }
      });
    }
    return out;
  }, [filterOptions]);

  const paymentStatusOptions = useMemo(() => {
    const out = [{ id: "all", value: "all", label: "All Payment Status" }];
    const seen = new Set(["all"]);
    const dyn = filterOptions?.paymentStatuses;
    if (Array.isArray(dyn)) {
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
    }
    return out;
  }, [filterOptions]);

  const sourceOptions = useMemo(() => {
    const dyn =
      Array.isArray(filterOptions?.sources) && filterOptions.sources.length > 0
        ? filterOptions.sources
        : availableSources;
    const seen = new Set(["all"]);
    const out = [{ id: "all", value: "all", label: "All Sources" }];
    if (Array.isArray(dyn)) {
      dyn.forEach((src) => {
        const val = String(src ?? "").trim();
        if (val && !seen.has(val.toLowerCase())) {
          seen.add(val.toLowerCase());
          out.push({ id: val, value: val, label: val });
        }
      });
    }
    return out;
  }, [filterOptions, availableSources]);

  const doctorOptions = useMemo(() => {
    const base = [{ id: 0, value: 0, label: "All Doctors" }];
    (Array.isArray(doctors) ? doctors : []).forEach((doc) => {
      if (!doc) return;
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
      search: toSearchOption(filters.search),
    },
  });

  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;
  const emittedRef = useRef(filters);
  const isSyncingRef = useRef(false);

  const buildNextFiltersFromValues = useCallback((vals) => {
    const base = latestFiltersRef.current;
    const nextFrom = vals.fromDate || null;
    const nextTo = vals.toDate || null;
    const fromChanged = dateKeyOf(nextFrom) !== dateKeyOf(base.fromDate);
    const toChanged = dateKeyOf(nextTo) !== dateKeyOf(base.toDate);
    const resolvedSearch = resolveSearchValue(
      vals.search,
      typedSearchRef.current,
    );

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
      search: resolvedSearch,
    };
  }, [typedSearchRef]);

  const handleResetClick = useCallback(() => {
    isSyncingRef.current = true;
    try {
      clearPatientOptions();
      setValue("search", null);
      setValue("fromDate", null);
      setValue("toDate", null);
      setValue("category", categoryOptions[0]);
      setValue("bookingStatus", bookingStatusOptions[0]);
      setValue("paymentStatus", paymentStatusOptions[0]);
      setValue("bookingSource", sourceOptions[0]);
      setValue("doctorId", doctorOptions[0]);
    } finally {
      isSyncingRef.current = false;
    }
    emittedRef.current = {
      ...filters,
      period: "monthly",
      fromDate: null,
      toDate: null,
      category: "all",
      bookingStatus: "all",
      paymentStatus: "all",
      bookingSource: "all",
      doctorId: 0,
      search: "",
    };
    onResetFilters();
  }, [
    bookingStatusOptions,
    clearPatientOptions,
    categoryOptions,
    doctorOptions,
    filters,
    onResetFilters,
    paymentStatusOptions,
    setValue,
    sourceOptions,
  ]);

  const flushFormFilters = useCallback(
    (vals) => {
      const currentVals = vals ?? getValues();
      const next = buildNextFiltersFromValues(currentVals);
      const formSearchVal = String(
        currentVals.search?.value ?? currentVals.search ?? "",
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
      cancelPendingPatientSearch();
      emittedRef.current = next;
      onApplyFilters(next);
    },
    [
      buildNextFiltersFromValues,
      cancelPendingPatientSearch,
      getValues,
      onApplyFilters,
      setValue,
      typedSearchRef,
    ],
  );

  useEffect(() => {
    const subscription = watch((vals, { name }) => {
      if (isSyncingRef.current) return;
      if (name === "search" && !vals.search) {
        clearPatientOptions();
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, clearPatientOptions]);

  useEffect(() => {
    const prev = emittedRef.current;
    const isExternalSearch =
      String(filters.search || "") !== String(prev.search || "");
    const isExternalFrom =
      dateKeyOf(filters.fromDate) !== dateKeyOf(prev.fromDate);
    const isExternalTo = dateKeyOf(filters.toDate) !== dateKeyOf(prev.toDate);
    const isExternalCat = String(filters.category) !== String(prev.category);
    const isExternalBStatus =
      String(filters.bookingStatus) !== String(prev.bookingStatus);
    const isExternalPStatus =
      String(filters.paymentStatus) !== String(prev.paymentStatus);
    const isExternalSource =
      String(filters.bookingSource) !== String(prev.bookingSource);
    const isExternalDoctor =
      Number(filters.doctorId || 0) !== Number(prev.doctorId || 0);

    isSyncingRef.current = true;
    try {
      if (isExternalSearch) {
        clearPatientOptions();
        setValue("search", toSearchOption(filters.search));
      }
      if (isExternalFrom) {
        setValue("fromDate", filters.fromDate || null);
      }
      if (isExternalTo) {
        setValue("toDate", filters.toDate || null);
      }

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

      syncSelect("category", categoryOptions, filters.category, isExternalCat);
      syncSelect(
        "bookingStatus",
        bookingStatusOptions,
        filters.bookingStatus,
        isExternalBStatus,
      );
      syncSelect(
        "paymentStatus",
        paymentStatusOptions,
        filters.paymentStatus,
        isExternalPStatus,
      );
      syncSelect(
        "bookingSource",
        sourceOptions,
        filters.bookingSource,
        isExternalSource,
      );
      syncSelect(
        "doctorId",
        doctorOptions,
        filters.doctorId || 0,
        isExternalDoctor,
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
    clearPatientOptions,
    setValue,
    getValues,
  ]);

  return (
    <section className="bg-white border border-[#dce6d5] rounded-xl p-2.5 sm:p-3.5 shadow-sm space-y-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-end gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            {activeRange?.fromDate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f6f9f3] border border-[#dce6d5] text-[10px] font-bold text-[#3a4a30]">
                <CalendarRange className="w-2.5 h-2.5 text-[#4a7c2c]" />
                {activeRange.fromDate} → {activeRange.toDate}
              </span>
            )}
          </div>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          flushFormFilters();
        }}
        className="pt-2.5 border-t border-[#edf3e8]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 items-center">
          <div className="xl:col-span-2 flex items-center">
            <SearchDropdown
              control={control}
              name="search"
              placeholder="Search patient name or mobile..."
              searchIcon={true}
              isClearable={true}
              isLoading={searchingPatients}
              noOptionsMessage={noOptionsMessage}
              dataArray={patientOptions}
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
          <div className="flex items-center">
            <CommonButton
              type="submit"
              searchIcon={true}
              className="h-[36px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 shadow-xs transition-all"
            />
          </div>
        </div>
      </form>
      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center p-0.5 bg-[#eff4eb] border border-[#d6e2cd] rounded-[5px]">
            {PERIOD_ITEMS.map((item) => {
              const isActive = filters.period === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onApplyFilters({
                      ...filters,
                      period: item.id,
                      fromDate: item.id === "custom" ? filters.fromDate : null,
                      toDate: item.id === "custom" ? filters.toDate : null,
                    })
                  }
                  className={`relative h-7 px-2.5 rounded-[5px] text-[11px] font-bold transition-colors duration-150 active:scale-[0.97] ${
                    isActive
                      ? "bg-gradient-to-b from-[#2f4d28] to-[#20351a] text-white shadow-xs"
                      : "text-gray-600 hover:text-[#263d21]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[5px] bg-[#f4f8f1] hover:bg-[#e6f0df] border border-[#cfe0c4] text-[#263d21] text-[11px] font-bold transition-all duration-150 active:scale-[0.97] disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleResetClick}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[5px] bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-[11px] font-bold transition-all duration-150 active:scale-[0.97]"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={onExportReport}
            disabled={exporting}
            className="group inline-flex items-center gap-1 h-8 px-3 rounded-[5px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-[11px] font-bold shadow-[0_2px_8px_rgba(38,61,33,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-150 active:scale-[0.97] disabled:opacity-60"
          >
            <Download
              className={`w-3 h-3 text-[#a3e635] ${exporting ? "animate-bounce" : ""}`}
            />
            <span>{exporting ? "Exporting..." : "Download CSV Report"}</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default React.memo(AdminFilterBar);
