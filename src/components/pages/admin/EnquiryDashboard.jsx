import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { format, isValid } from "date-fns";
import {
  CalendarDays,
  Download,
  Inbox,
  MapPin,
  MessageSquareText,
  Phone,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  ExportEnquiryReport,
  GetEnquiryByTypeDropdown,
  GetEnquiryList,
  GetServiceTypeDropdown,
} from "../../../services/adminDashboard/AdminDashboardServices";
import CommonButton from "../../common/button/CommonButton";
import DatePickerField from "../../common/formFields/DatePickerField";
import DropdownField from "../../common/formFields/DropdownField";
import SearchDropdown from "../../common/formFields/SearchDropdown";
import CommonPaginationTable from "../../common/table/CommonPaginationTable";
import { errorAlert, successAlert } from "../../common/toast/CustomToast";
import { AdminShimmer } from "./dashboard/AdminDashboardSkeleton";
import EnquiryDetailDrawer from "./enquiries/EnquiryDetailDrawer";
import {
  resolveSearchValue,
  toSearchOption,
  useAdminKeywordSearch,
} from "./hooks/useAdminKeywordSearch";

const INITIAL_FILTERS = {
  search: "",
  enquiryByType: "all",
  serviceType: "all",
  city: "all",
  status: "all",
  datePreset: "all",
  fromDate: null,
  toDate: null,
};

const DATE_PRESETS = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "weekly", label: "This Week" },
  { id: "monthly", label: "This Month" },
  { id: "yearly", label: "This Year" },
];

const ORIGIN_PILL_MAP = {
  Membership: "bg-lime-100 text-[#263d21] border-lime-300",
  CommunityActivity: "bg-teal-100 text-teal-800 border-teal-300",
  CommunityVision: "bg-emerald-100 text-emerald-800 border-emerald-300",
  AnnualEvents: "bg-amber-100 text-amber-800 border-amber-300",
  WeddingCeremony: "bg-rose-100 text-rose-800 border-rose-300",
  Commune: "bg-sky-100 text-sky-800 border-sky-300",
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

const findOpt = (opts, val) => {
  const target = String(val ?? "").toLowerCase();
  return (
    opts.find((o) => String(o.value ?? "").toLowerCase() === target) || opts[0]
  );
};

const EnquiryDashboard = () => {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [enquiryList, setEnquiryList] = useState([]);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [summary, setSummary] = useState(null);
  const [originList, setOriginList] = useState([]);
  const [serviceList, setServiceList] = useState([]);
  const [cityList, setCityList] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hasLoadedRef = useRef(false);
  const pageRef = useRef(0);

  const handleSetPage = useCallback((nextPage) => {
    pageRef.current = nextPage;
    setPage(nextPage);
  }, []);

  const originOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Enquiry Origins" },
      ...originList.map((o) => ({ id: o, value: o, label: o })),
    ],
    [originList],
  );

  const serviceOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Service Types" },
      ...serviceList.map((s) => ({ id: s, value: s, label: s })),
    ],
    [serviceList],
  );

  const cityOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Cities" },
      ...cityList.map((c) => ({ id: c, value: c, label: c })),
    ],
    [cityList],
  );

  const statusOptions = useMemo(
    () => [
      { id: "all", value: "all", label: "All Status" },
      ...statusList.map((s) => ({ id: s, value: s, label: s })),
    ],
    [statusList],
  );

  const { control, watch, setValue, getValues } = useForm({
    defaultValues: {
      search: null,
      enquiryByType: findOpt(originOptions, "all"),
      serviceType: findOpt(serviceOptions, "all"),
      city: findOpt(cityOptions, "all"),
      status: findOpt(statusOptions, "all"),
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
    scope: "enquiry",
    subjectPlural: "applicants",
    emptyHint: "Type applicant name or mobile...",
  });

  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;
  const emittedRef = useRef(filters);
  const isSyncingRef = useRef(false);

  const buildNextFiltersFromValues = useCallback(
    (vals) => {
      const base = latestFiltersRef.current;
      const nextFrom = vals.fromDate || null;
      const nextTo = vals.toDate || null;
      const fromChanged = dateKeyOf(nextFrom) !== dateKeyOf(base.fromDate);
      const toChanged = dateKeyOf(nextTo) !== dateKeyOf(base.toDate);
      return {
        ...base,
        search: resolveSearchValue(vals.search, typedSearchRef.current),
        enquiryByType: vals.enquiryByType?.value ?? "all",
        serviceType: vals.serviceType?.value ?? "all",
        city: vals.city?.value ?? "all",
        status: vals.status?.value ?? "all",
        datePreset: fromChanged || toChanged ? "all" : base.datePreset,
        fromDate: nextFrom,
        toDate: nextTo,
      };
    },
    [typedSearchRef],
  );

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
      cancelPendingSearch();
      emittedRef.current = next;
      setPage(0);
      setFilters(next);
    },
    [
      buildNextFiltersFromValues,
      cancelPendingSearch,
      getValues,
      setValue,
      typedSearchRef,
    ],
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
    const isExternalSearch =
      String(filters.search || "") !== String(prev.search || "");
    const isExternalFrom =
      dateKeyOf(filters.fromDate) !== dateKeyOf(prev.fromDate);
    const isExternalTo = dateKeyOf(filters.toDate) !== dateKeyOf(prev.toDate);
    const isExternalOrigin =
      String(filters.enquiryByType) !== String(prev.enquiryByType);
    const isExternalService =
      String(filters.serviceType) !== String(prev.serviceType);
    const isExternalCity = String(filters.city) !== String(prev.city);
    const isExternalStatus = String(filters.status) !== String(prev.status);

    isSyncingRef.current = true;
    try {
      if (isExternalSearch) {
        clearSearchOptions();
        setValue("search", toSearchOption(filters.search));
      }
      if (isExternalFrom) setValue("fromDate", filters.fromDate || null);
      if (isExternalTo) setValue("toDate", filters.toDate || null);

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

      syncSelect("enquiryByType", originOptions, filters.enquiryByType, isExternalOrigin);
      syncSelect("serviceType", serviceOptions, filters.serviceType, isExternalService);
      syncSelect("city", cityOptions, filters.city, isExternalCity);
      syncSelect("status", statusOptions, filters.status, isExternalStatus);

      emittedRef.current = filters;
    } finally {
      isSyncingRef.current = false;
    }
  }, [
    filters,
    originOptions,
    serviceOptions,
    cityOptions,
    statusOptions,
    clearSearchOptions,
    setValue,
    getValues,
  ]);

  const buildPayload = useCallback(
    (targetPageOneBased, activeFilters = filters) => ({
      Page: targetPageOneBased,
      PageSize: ROWS_PER_PAGE,
      Search: activeFilters.search?.trim() || null,
      EnquiryByType:
        activeFilters.enquiryByType !== "all"
          ? activeFilters.enquiryByType
          : null,
      ServiceType:
        activeFilters.serviceType !== "all" ? activeFilters.serviceType : null,
      City: activeFilters.city !== "all" ? activeFilters.city : null,
      Status: activeFilters.status !== "all" ? activeFilters.status : null,
      DatePreset:
        activeFilters.datePreset !== "all" ? activeFilters.datePreset : null,
      FromDate: toIsoDate(activeFilters.fromDate),
      ToDate: toIsoDate(activeFilters.toDate),
    }),
    [filters],
  );

  const fetchEnquiries = useCallback(
    async (forPagination = false, overrideFilters = null) => {
      const effectiveFilters = overrideFilters || filters;
      const targetPage = forPagination === true ? pageRef.current + 1 : 1;
      if (forPagination !== true) {
        setLoading(true);
      }

      try {
        const res = await GetEnquiryList(
          buildPayload(targetPage, effectiveFilters),
        );
        const resData = res?.data?.data;
        const rows = resData?.data || [];
        if (forPagination === true) {
          setEnquiryList((prev) => [...prev, ...rows]);
        } else {
          setEnquiryList(rows);
        }
        setCount(resData?.totalRecords || 0);
        if (resData?.summary) setSummary(resData.summary);
        const fo = resData?.filterOptions;
        if (Array.isArray(fo?.origins) && fo.origins.length > 0) {
          setOriginList((prev) => mergeUniqueStrings(prev, fo.origins));
        }
        if (Array.isArray(fo?.services) && fo.services.length > 0) {
          setServiceList((prev) => mergeUniqueStrings(prev, fo.services));
        }
        if (Array.isArray(fo?.cities) && fo.cities.length > 0) {
          setCityList((prev) => mergeUniqueStrings(prev, fo.cities));
        } else if (Array.isArray(resData?.cities)) {
          setCityList((prev) => mergeUniqueStrings(prev, resData.cities));
        }
        if (Array.isArray(fo?.statuses) && fo.statuses.length > 0) {
          setStatusList((prev) => mergeUniqueStrings(prev, fo.statuses));
        }
        hasLoadedRef.current = true;
      } catch (err) {
        errorAlert("Unable to load enquiries.");
      } finally {
        setLoading(false);
      }
    },
    [buildPayload, filters],
  );

  useEffect(() => {
    GetEnquiryByTypeDropdown()
      .then((res) => {
        if (res?.data?.statusCode === 200 && Array.isArray(res.data.data)) {
          setOriginList((prev) => mergeUniqueStrings(prev, res.data.data));
        }
      })
      .catch(() => {});

    GetServiceTypeDropdown()
      .then((res) => {
        if (res?.data?.statusCode === 200 && Array.isArray(res.data.data)) {
          setServiceList((prev) => mergeUniqueStrings(prev, res.data.data));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    handleSetPage(0);
    fetchEnquiries(false, filters);
  }, [filters, fetchEnquiries, handleSetPage]);

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const res = await ExportEnquiryReport(buildPayload(1, filters));
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Swagrama_Enquiries_${format(new Date(), "yyyyMMdd")}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      successAlert("Enquiries CSV report downloaded.");
    } catch (err) {
      errorAlert("Failed to export enquiries report.");
    } finally {
      setExporting(false);
    }
  };

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.enquiryByType !== "all") {
      chips.push({
        key: "enquiryByType",
        label: `Origin: ${filters.enquiryByType}`,
      });
    }
    if (filters.serviceType !== "all") {
      chips.push({
        key: "serviceType",
        label: `Service: ${filters.serviceType}`,
      });
    }
    if (filters.city !== "all") {
      chips.push({ key: "city", label: `City: ${filters.city}` });
    }
    if (filters.status !== "all") {
      chips.push({ key: "status", label: `Status: ${filters.status}` });
    }
    if (filters.datePreset !== "all") {
      chips.push({ key: "datePreset", label: `Period: ${filters.datePreset}` });
    }
    if (filters.fromDate || filters.toDate) {
      chips.push({
        key: "dateRange",
        label: `Dates: ${toIsoDate(filters.fromDate) || "…"} → ${toIsoDate(filters.toDate) || "…"}`,
      });
    }
    if (filters.search.trim()) {
      chips.push({
        key: "search",
        label: `Search: "${filters.search.trim()}"`,
      });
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
      setValue("enquiryByType", originOptions[0]);
      setValue("serviceType", serviceOptions[0]);
      setValue("city", cityOptions[0]);
      setValue("status", statusOptions[0]);
    } finally {
      isSyncingRef.current = false;
    }
    emittedRef.current = INITIAL_FILTERS;
    setPage(0);
    setFilters(INITIAL_FILTERS);
  };

  const renderInput = (row, _idx, header) => {
    if (header === "id") {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#f4f8f1] border border-[#dce6d5] text-[11px] font-black text-[#263d21]">
          #{row.id || "—"}
        </span>
      );
    }
    if (header === "origin") {
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wide ${
            ORIGIN_PILL_MAP[row.origin] ||
            "bg-stone-100 text-stone-700 border-stone-200"
          }`}
        >
          {row.origin || "General"}
        </span>
      );
    }
    if (header === "applicant") {
      const initials = String(row.applicant || "A")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0] || "")
        .join("")
        .toUpperCase();
      return (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#263d21] to-[#4a7c2c] text-white flex items-center justify-center text-[11px] font-black shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0f1f0f] truncate">
              {row.applicant || "Unknown"}
            </p>
            <p className="text-[10px] text-gray-500 font-medium truncate max-w-[190px]">
              {row.message || "Click to inspect enquiry"}
            </p>
          </div>
        </div>
      );
    }
    if (header === "service") {
      return (
        <span className="text-xs font-bold text-[#263d21]">
          {row.service || "—"}
        </span>
      );
    }
    if (header === "city") {
      return row.city ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-stone-50 border border-stone-200 text-[11px] font-semibold text-stone-700">
          <MapPin className="w-3 h-3 text-[#4a7c2c]" />
          {row.city}
        </span>
      ) : (
        "—"
      );
    }
    if (header === "mobile") {
      return row.mobile ? (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700">
          <Phone className="w-3 h-3 text-[#4a7c2c]" />
          {row.mobile}
        </span>
      ) : (
        "—"
      );
    }
    if (header === "created_Date") {
      if (!row.created_Date) return "—";
      const d = new Date(row.created_Date);
      return isValid(d) ? format(d, "dd MMM yyyy") : row.created_Date;
    }
    return row[header];
  };

  const kpiCards = [
    {
      id: "all",
      label: "Total Enquiries",
      value: summary?.totalCount ?? count,
      sub: "Filtered lead volume",
      icon: Inbox,
      dark: true,
      onClick: resetAll,
    },
    {
      id: "today",
      label: "Today's Leads",
      value: summary?.todayCount ?? 0,
      sub: "Received today",
      icon: CalendarDays,
      onClick: () => {
        setPage(0);
        setFilters((p) => ({
          ...p,
          datePreset: p.datePreset === "today" ? "all" : "today",
          fromDate: null,
          toDate: null,
        }));
      },
    },
    {
      id: "membership",
      label: "Membership Leads",
      value: summary?.membershipCount ?? 0,
      sub: "Click to isolate Membership",
      icon: Sparkles,
      onClick: () => {
        setPage(0);
        setFilters((p) => ({
          ...p,
          enquiryByType:
            p.enquiryByType === "Membership" ? "all" : "Membership",
        }));
      },
    },
    {
      id: "community",
      label: "Community & Events",
      value: summary?.communityCount ?? 0,
      sub: "Programs, Vision & Visits",
      icon: Users,
      onClick: () => {
        setPage(0);
        setFilters((p) => ({
          ...p,
          enquiryByType:
            p.enquiryByType === "CommunityActivity"
              ? "all"
              : "CommunityActivity",
        }));
      },
    },
  ];

  return (
    <div className="min-h-full bg-[#f4f7f1] pb-6">
      <div className="max-w-[1600px] mx-auto px-2.5 sm:px-3.5 lg:px-4 pt-2.5 sm:pt-3 space-y-3">
        <header className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-sm">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[5px] bg-[#a3e635]/15 border border-[#a3e635]/30 flex items-center justify-center shrink-0">
                <MessageSquareText className="w-4 h-4 text-[#a3e635]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                    Swagrama Enquiry Desk
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold text-[#d9f99d]">
                    {count.toLocaleString("en-IN")} Enquiries
                  </span>
                </div>
                <p className="text-[11px] text-white/75 mt-0.5 font-medium">
                  Lead triage, multi-facet filtering, instant contact inspection
                  &amp; CSV reporting
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPage(0);
                  fetchEnquiries(false, filters);
                }}
                disabled={loading}
                className="inline-flex items-center gap-1 h-7 sm:h-8 px-2.5 rounded-[5px] bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white transition-colors disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={exporting}
                className="inline-flex items-center gap-1 h-7 sm:h-8 px-2.5 sm:px-3 rounded-[5px] bg-[#a3e635] hover:bg-[#bef264] text-[#0f1f0f] text-[11px] font-black transition-colors disabled:opacity-60"
              >
                <Download className="w-3 h-3" />
                <span>{exporting ? "Exporting..." : "Export CSV"}</span>
              </button>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
          {kpiCards.map((card) => {
            const IconComp = card.icon;
            return (
              <div
                key={card.id}
                onClick={card.onClick}
                className={`rounded-xl p-2.5 sm:p-3 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 flex items-center justify-between gap-2 ${
                  card.dark
                    ? "bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] text-white shadow-md shadow-emerald-950/15"
                    : "bg-white border border-[#dce6d5] hover:border-[#4a7c2c]/60 text-[#0f1f0f] shadow-xs"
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
                    {Number(card.value || 0).toLocaleString("en-IN")}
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
                  placeholder="Search applicant name or mobile..."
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
                  disableFuture
                />
              </div>

              <div className="w-full">
                <DatePickerField
                  control={control}
                  name="toDate"
                  label="To Date"
                  inputFormat="dd-MM-yyyy"
                  disableFuture
                />
              </div>

              <div className="w-full">
                <DropdownField
                  control={control}
                  name="enquiryByType"
                  placeholder="Origin"
                  dataArray={originOptions}
                  isSearchable
                />
              </div>

              <div className="w-full">
                <DropdownField
                  control={control}
                  name="serviceType"
                  placeholder="Service Interest"
                  dataArray={serviceOptions}
                  isSearchable
                />
              </div>

              <div className="w-full">
                <DropdownField
                  control={control}
                  name="city"
                  placeholder="City"
                  dataArray={cityOptions}
                  isSearchable
                />
              </div>

              <div className="w-full">
                <DropdownField
                  control={control}
                  name="status"
                  placeholder="Lead Status"
                  dataArray={statusOptions}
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
            <div className="inline-flex items-center p-0.5 bg-[#eff4eb] border border-[#d6e2cd] rounded-[5px]">
              {DATE_PRESETS.map((preset) => {
                const isActive =
                  filters.datePreset === preset.id &&
                  !filters.fromDate &&
                  !filters.toDate;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setPage(0);
                      setFilters((p) => ({
                        ...p,
                        datePreset: preset.id,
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
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <div className="inline-flex items-center gap-1 text-[10.5px] font-black text-[#0f1f0f] mr-0.5">
                <SlidersHorizontal className="w-3 h-3 text-[#4a7c2c]" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setPage(0);
                  setFilters((p) => ({ ...p, enquiryByType: "all" }));
                }}
                className={`h-7 px-2.5 rounded-[5px] text-[11px] font-bold transition-colors ${
                  filters.enquiryByType === "all"
                    ? "bg-[#263d21] text-white"
                    : "bg-[#f4f7f1] text-[#263d21] hover:bg-[#e5ede0]"
                }`}
              >
                All Origins
              </button>
              {originList.map((origin) => (
                <button
                  key={origin}
                  type="button"
                  onClick={() => {
                    setPage(0);
                    setFilters((p) => ({
                      ...p,
                      enquiryByType:
                        p.enquiryByType === origin ? "all" : origin,
                    }));
                  }}
                  className={`h-7 px-2.5 rounded-[5px] text-[11px] font-bold transition-colors ${
                    filters.enquiryByType === origin
                      ? "bg-[#263d21] text-white"
                      : "bg-[#f4f7f1] text-[#263d21] hover:bg-[#e5ede0]"
                  }`}
                >
                  {origin}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[5px] bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-[11px] font-bold transition-all duration-150 active:scale-[0.97]"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
          {activeChips.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-gray-400">
                Active Filters:
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearChip(chip.key)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[10.5px] font-bold text-[#263d21] hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-2.5 h-2.5" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm">
          {loading && !hasLoadedRef.current ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <AdminShimmer key={i} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          ) : enquiryList?.length > 0 ? (
            <motion.div
              key="enq-table"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              <CommonPaginationTable
                tableHeading="Enquiries Ledger"
                dataResult={enquiryList}
                page={page}
                rowsPerPage={ROWS_PER_PAGE}
                setPage={handleSetPage}
                count={count}
                tableClass="max-h-[400px] cursor-pointer no-scrollbar"
                populateTable={(forPagination) =>
                  fetchEnquiries(forPagination === true, filters)
                }
                handleSelectedRow={(row) => {
                  setSelectedEnquiry(row);
                  setDrawerOpen(true);
                }}
                customRowBgColor="#e7f5e1"
                renderInput={renderInput}
                editableColumns={[
                  "id",
                  "origin",
                  "applicant",
                  "service",
                  "city",
                  "mobile",
                  "created_Date",
                ]}
                removeHeaders={[
                  "message",
                  "enquiryDuration",
                  "createdBy",
                  "createdName",
                  "email",
                  "contactMode",
                  "status",
                ]}
              />
            </motion.div>
          ) : !loading ? (
            <div className="py-12 text-center bg-[#f8faf6] rounded-xl border border-dashed border-[#cddbc5]">
              <Inbox className="w-8 h-8 text-[#4a7c2c]/50 mx-auto mb-2" />
              <p className="text-xs font-extrabold text-[#0f1f0f]">
                No Enquiries Match Selected Filters
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Try clearing filters or widening the date range.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <AdminShimmer key={i} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          )}
        </section>
      </div>

      <EnquiryDetailDrawer
        enquiry={selectedEnquiry}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
};

export default React.memo(EnquiryDashboard);
