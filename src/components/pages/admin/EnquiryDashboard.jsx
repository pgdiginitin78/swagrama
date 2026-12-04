import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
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
  Search,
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
import DatePickerField from "../../common/formFields/DatePickerField";
import DropdownField from "../../common/formFields/DropdownField";
import InputField from "../../common/formFields/InputField";
import CommonPaginationTable from "../../common/table/CommonPaginationTable";
import { errorAlert, successAlert } from "../../common/toast/CustomToast";
import { AdminShimmer } from "./dashboard/AdminDashboardSkeleton";
import EnquiryDetailDrawer from "./enquiries/EnquiryDetailDrawer";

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

const DEFAULT_STATUS_LIST = ["New", "Interested", "Pending", "Converted", "Lost"];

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
  const [statusList, setStatusList] = useState(DEFAULT_STATUS_LIST);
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
      search: "",
      enquiryByType: findOpt(originOptions, "all"),
      serviceType: findOpt(serviceOptions, "all"),
      city: findOpt(cityOptions, "all"),
      status: findOpt(statusOptions, "all"),
      fromDate: null,
      toDate: null,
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
      search: vals.search ?? "",
      enquiryByType: vals.enquiryByType?.value ?? "all",
      serviceType: vals.serviceType?.value ?? "all",
      city: vals.city?.value ?? "all",
      status: vals.status?.value ?? "all",
      datePreset: fromChanged || toChanged ? "all" : base.datePreset,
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
      const next = buildNextFiltersFromValues(vals ?? getValues());
      emittedRef.current = next;
      setPage(0);
      setFilters(next);
    },
    [buildNextFiltersFromValues, getValues],
  );

  useEffect(() => {
    const subscription = watch((vals, { name }) => {
      if (isSyncingRef.current) return;
      const base = latestFiltersRef.current;
      const next = buildNextFiltersFromValues(vals);
      const changed =
        String(next.search || "") !== String(base.search || "") ||
        String(next.enquiryByType) !== String(base.enquiryByType) ||
        String(next.serviceType) !== String(base.serviceType) ||
        String(next.city) !== String(base.city) ||
        String(next.status) !== String(base.status) ||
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
  }, [watch, buildNextFiltersFromValues]);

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

    if (
      (isExternalSearch ||
        isExternalFrom ||
        isExternalTo ||
        isExternalOrigin ||
        isExternalService ||
        isExternalCity ||
        isExternalStatus) &&
      debounceTimerRef.current
    ) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    isSyncingRef.current = true;
    try {
      if (isExternalSearch) setValue("search", filters.search || "");
      if (isExternalFrom) setValue("fromDate", filters.fromDate || null);
      if (isExternalTo) setValue("toDate", filters.toDate || null);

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
          setStatusList(mergeUniqueStrings(DEFAULT_STATUS_LIST, fo.statuses));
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
    <div className="min-h-full bg-[#f4f7f1] pb-10">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 pt-4 space-y-5">
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white px-5 py-4 shadow-md"
        >
          <div className="pointer-events-none absolute -top-12 right-12 w-40 h-40 rounded-full bg-[#a3e635]/10 blur-3xl" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-[6px] bg-[#a3e635]/15 border border-[#a3e635]/30 flex items-center justify-center shrink-0">
                <MessageSquareText className="w-5 h-5 text-[#a3e635]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                    Swagrama Enquiry Desk
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-[#d9f99d]">
                    {count.toLocaleString("en-IN")} Enquiries
                  </span>
                </div>
                <p className="text-xs text-white/75 mt-0.5 font-medium">
                  Lead triage, multi-facet filtering, instant contact inspection
                  &amp; CSV reporting
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPage(0);
                  fetchEnquiries(false, filters);
                }}
                disabled={loading}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-colors disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[6px] bg-[#a3e635] hover:bg-[#bef264] text-[#0f1f0f] text-xs font-black transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exporting ? "Exporting..." : "Export CSV"}</span>
              </button>
            </div>
          </div>
        </motion.header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {kpiCards.map((card, idx) => {
            const IconComp = card.icon;
            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                whileHover={{ y: -2 }}
                onClick={card.onClick}
                className={`rounded-2xl p-4 cursor-pointer transition-all flex items-center justify-between gap-3 ${
                  card.dark
                    ? "bg-gradient-to-br from-[#263d21] via-[#1b3117] to-[#0f1f0f] text-white shadow-lg shadow-emerald-950/15"
                    : "bg-white border border-[#dce6d5] hover:border-[#4a7c2c]/60 text-[#0f1f0f] shadow-xs"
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
                    {Number(card.value || 0).toLocaleString("en-IN")}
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
    
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#0f1f0f] mr-1">
                <SlidersHorizontal className="w-4 h-4 text-[#4a7c2c]" />
                <span>Origin Tabs</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPage(0);
                  setFilters((p) => ({ ...p, enquiryByType: "all" }));
                }}
                className={`h-8 px-3 rounded-[6px] text-xs font-bold transition-colors ${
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
                  className={`h-8 px-3 rounded-[6px] text-xs font-bold transition-colors ${
                    filters.enquiryByType === origin
                      ? "bg-[#263d21] text-white"
                      : "bg-[#f4f7f1] text-[#263d21] hover:bg-[#e5ede0]"
                  }`}
                >
                  {origin}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {DATE_PRESETS.map((preset) => (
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
                className={`h-8 px-2.5 rounded-[6px] text-[11px] font-bold transition-colors border ${
                  filters.datePreset === preset.id &&
                  !filters.fromDate &&
                  !filters.toDate
                    ? "bg-[#4a7c2c] text-white border-[#4a7c2c]"
                    : "bg-white text-gray-600 border-[#dce6d5] hover:bg-[#f4f7f1]"
                }`}
              >
                {preset.label}
              </button>
            ))}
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
                  label="Search Name, #ID, Phone, Email..."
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
                name="enquiryByType"
                placeholder="Origin"
                dataArray={originOptions}
              />
            </div>

            <div>
              <DropdownField
                control={control}
                name="serviceType"
                placeholder="Service Interest"
                dataArray={serviceOptions}
              />
            </div>

            <div>
              <DropdownField
                control={control}
                name="city"
                placeholder="City"
                dataArray={cityOptions}
              />
            </div>

            <div>
              <DropdownField
                control={control}
                name="status"
                placeholder="Lead Status"
                dataArray={statusOptions}
              />
            </div>

            <div>
              <DatePickerField
                control={control}
                name="fromDate"
                label="From Date"
                inputFormat="dd-MM-yyyy"
                disableFuture
              />
            </div>

              <div className="flex-1 min-w-0">
                <DatePickerField
                  control={control}
                  name="toDate"
                  label="To Date"
                  inputFormat="dd-MM-yyyy"
                  disableFuture
                />
              </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetAll}
                className="h-9 px-3 rounded-[6px] bg-[#faf8f3] hover:bg-rose-50 border border-[#dce6d5] hover:border-rose-200 text-gray-700 hover:text-rose-700 text-xs font-bold transition-colors shrink-0 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </form>
          {activeChips.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                Active Filters:
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearChip(chip.key)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#f0fdf4] border border-[#bbf7d0] text-[11px] font-bold text-[#263d21] hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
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
                key="enq-skeleton"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="space-y-3"
              >
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <AdminShimmer key={i} className="h-12 w-full rounded-xl" />
                ))}
              </motion.div>
            ) : enquiryList?.length > 0 ? (
              <motion.div
                key="enq-table"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <CommonPaginationTable
                  tableHeading="Enquiries Ledger"
                  dataResult={enquiryList}
                  page={page}
                  rowsPerPage={ROWS_PER_PAGE}
                  setPage={handleSetPage}
                  count={count}
                  tableClass="max-h-[540px] cursor-pointer"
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
              <motion.div
                key="enq-empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="py-16 text-center bg-[#f8faf6] rounded-2xl border border-dashed border-[#cddbc5]"
              >
                <Inbox className="w-10 h-10 text-[#4a7c2c]/50 mx-auto mb-2" />
                <p className="text-sm font-extrabold text-[#0f1f0f]">
                  No Enquiries Match Selected Filters
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Try clearing filters or widening the date range.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="enq-loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="space-y-3"
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <AdminShimmer key={i} className="h-12 w-full rounded-xl" />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </div>

      <EnquiryDetailDrawer
        enquiry={selectedEnquiry}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
};

export default EnquiryDashboard;
