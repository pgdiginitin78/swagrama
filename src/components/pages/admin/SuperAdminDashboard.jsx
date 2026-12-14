import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { format, isValid } from "date-fns";
import {
  Activity,
  ArrowUpRight,
  CalendarRange,
  RefreshCw,
} from "lucide-react";
import {
  ExportAdminReport,
  GetAdminAnalyticsOverview,
  GetUpcomingStays,
} from "../../../services/adminDashboard/AdminDashboardServices";
import {
  errorAlert,
  successAlert,
} from "../../common/toast/CustomToast";
import AdminDashboardSkeleton from "./dashboard/AdminDashboardSkeleton";
import AdminFilterBar from "./dashboard/AdminFilterBar";
import AdminKpiBento from "./dashboard/AdminKpiBento";
import AdminChartsGrid from "./dashboard/AdminChartsGrid";
import AdminScheduleCalendar from "./dashboard/AdminScheduleCalendar";
import AdminOperationsHub from "./dashboard/AdminOperationsHub";
import AdminDetailDrawer from "./dashboard/AdminDetailDrawer";

const INITIAL_FILTERS = {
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

const ROWS_PER_PAGE = 10;

const toIsoDateOnly = (value) => {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  if (!isValid(parsed)) return null;
  return format(parsed, "yyyy-MM-dd");
};

const extractFilenameFromHeaders = (headers) => {
  const disposition =
    headers?.["content-disposition"] || headers?.["Content-Disposition"] || "";
  const match = /filename\*?=(?:UTF-8'')?["']?([^;"'\n]+)["']?/i.exec(
    disposition
  );
  if (match && match[1]) {
    return decodeURIComponent(match[1].trim());
  }
  return `Swagrama_Admin_Report_${format(new Date(), "yyyyMMdd")}.csv`;
};

const SuperAdminDashboard = ({ onNavigate }) => {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [calendarYear, setCalendarYear] = useState(() =>
    new Date().getFullYear()
  );
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date().getMonth() + 1
  );
  const [page, setPage] = useState(0);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [upcomingStays, setUpcomingStays] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hasLoadedRef = useRef(false);

  const buildPayload = useCallback(
    () => ({
      clinicId: 5,
      period: filters.period || "monthly",
      fromDate:
        filters.period === "custom" ? toIsoDateOnly(filters.fromDate) : null,
      toDate:
        filters.period === "custom" ? toIsoDateOnly(filters.toDate) : null,
      category: filters.category || "all",
      bookingStatus: filters.bookingStatus || "all",
      paymentStatus: filters.paymentStatus || "all",
      bookingSource: filters.bookingSource || "all",
      doctorId: Number(filters.doctorId) > 0 ? Number(filters.doctorId) : null,
      search: filters.search?.trim() || null,
      calendarYear,
      calendarMonth,
      page: page + 1,
      pageSize: ROWS_PER_PAGE,
    }),
    [filters, calendarYear, calendarMonth, page]
  );

  const fetchAnalytics = useCallback(async () => {
    const isFirstLoad = !hasLoadedRef.current;
    if (isFirstLoad) {
      setInitialLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const res = await GetAdminAnalyticsOverview(buildPayload());
      const data = res?.data?.data;
      if (data) {
        setAnalyticsData(data);
      }
      hasLoadedRef.current = true;
    } catch (err) {
      errorAlert("Unable to load admin analytics overview.");
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [buildPayload]);

  useEffect(() => {
    let active = true;
    const loadStays = async () => {
      try {
        const res = await GetUpcomingStays(5, { type: "confirm" });
        const list = res?.data?.data?.data;
        if (active && Array.isArray(list)) {
          setUpcomingStays(list);
        }
      } catch (err) {
        if (active) setUpcomingStays([]);
      }
    };
    loadStays();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleApplyFilters = useCallback((nextFilters) => {
    setPage(0);
    setFilters(nextFilters);
  }, []);

  const handleResetFilters = useCallback(() => {
    setPage(0);
    setFilters(INITIAL_FILTERS);
    const now = new Date();
    setCalendarYear(now.getFullYear());
    setCalendarMonth(now.getMonth() + 1);
  }, []);

  const handleSelectCategory = useCallback((nextCat) => {
    setPage(0);
    setFilters((prev) => ({
      ...prev,
      category:
        !nextCat || nextCat === "all"
          ? "all"
          : prev.category === nextCat
            ? "all"
            : nextCat,
    }));
  }, []);

  const handleSelectDoctor = useCallback((docId) => {
    const normalized = Number(docId || 0);
    setPage(0);
    setFilters((prev) => ({
      ...prev,
      doctorId: normalized,
    }));
  }, []);

  const handleCalendarMonthChange = useCallback((nextYear, nextMonth) => {
    setCalendarYear(nextYear);
    setCalendarMonth(nextMonth);
  }, []);

  const handleSelectRecord = useCallback((record) => {
    if (!record) return;
    setSelectedRecord(record);
    setDrawerOpen(true);
  }, []);

  const handleNavigateBookings = useCallback(
    (tabIndex) => {
      setDrawerOpen(false);
      if (onNavigate) {
        onNavigate("bookings", tabIndex);
      }
    },
    [onNavigate]
  );

  const handleExportReport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const response = await ExportAdminReport(buildPayload());
      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        extractFilenameFromHeaders(response.headers)
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      successAlert("Admin analytics CSV report downloaded.");
    } catch (err) {
      errorAlert("Failed to export report. Please try again.");
    } finally {
      setExporting(false);
    }
  }, [buildPayload, exporting]);

  const activeRange = analyticsData?.range || null;

  return (
    <div className="min-h-full bg-[#f4f7f1] pb-6">
      <div className="max-w-[1600px] mx-auto px-2.5 sm:px-3.5 lg:px-4 pt-2.5 sm:pt-3 space-y-3">
        <header className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-sm">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-end gap-2">
           

            <div className="flex flex-wrap items-center gap-1.5">
              {activeRange && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-white/10 border border-white/15 text-[11px] font-bold text-[#ecfccb]">
                  <CalendarRange className="w-3 h-3 text-[#a3e635]" />
                  <span>
                    {activeRange.fromDate} → {activeRange.toDate}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => fetchAnalytics()}
                disabled={refreshing}
                className="inline-flex items-center gap-1 h-7 sm:h-8 px-2.5 rounded-[5px] bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white transition-colors disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`}
                />
                <span>Sync Now</span>
              </button>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("bookings", 0)}
                  className="inline-flex items-center gap-1 h-7 sm:h-8 px-2.5 sm:px-3 rounded-[5px] bg-[#a3e635] hover:bg-[#bef264] text-[#0f1f0f] text-[11px] font-black transition-colors"
                >
                  <span>Bookings</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </header>

        <AdminFilterBar
          filters={filters}
          onApplyFilters={handleApplyFilters}
          onResetFilters={handleResetFilters}
          onRefresh={() => fetchAnalytics()}
          onExportReport={handleExportReport}
          exporting={exporting}
          loading={refreshing}
          doctors={analyticsData?.doctors || []}
          availableSources={analyticsData?.availableSources || []}
          filterOptions={analyticsData?.filterOptions || null}
          activeRange={activeRange}
        />

        {initialLoading && !analyticsData ? (
          <AdminDashboardSkeleton />
        ) : (
          <motion.div
            key="dashboard-content"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="space-y-3"
          >
            <AdminKpiBento
              kpi={analyticsData?.kpi}
              revenueTrends={analyticsData?.revenueTrends || []}
              activeCategory={filters.category}
              onSelectCategory={handleSelectCategory}
            />

            <AdminChartsGrid
              revenueTrends={analyticsData?.revenueTrends || []}
              sourceBreakdown={analyticsData?.sourceBreakdown || []}
              therapySplit={analyticsData?.therapySplit || []}
              categoryBreakdown={analyticsData?.categoryBreakdown || []}
              kpi={analyticsData?.kpi}
              onExportReport={handleExportReport}
              exporting={exporting}
              onSelectCategory={handleSelectCategory}
            />

            <AdminScheduleCalendar
              todaySummary={analyticsData?.todaySummary}
              doctors={analyticsData?.doctors || []}
              calendarEvents={analyticsData?.calendarEvents || []}
              selectedDoctorId={filters.doctorId}
              onSelectDoctor={handleSelectDoctor}
              calendarYear={calendarYear}
              calendarMonth={calendarMonth}
              onCalendarMonthChange={handleCalendarMonthChange}
              onSelectEvent={handleSelectRecord}
            />

            <AdminOperationsHub
              tableData={analyticsData?.tableData}
              page={page}
              setPage={setPage}
              rowsPerPage={ROWS_PER_PAGE}
              doctors={analyticsData?.doctors || []}
              upcomingStays={upcomingStays}
              selectedDoctorId={filters.doctorId}
              onSelectDoctor={handleSelectDoctor}
              onSelectRecord={handleSelectRecord}
              onExportReport={handleExportReport}
              exporting={exporting}
              onNavigate={onNavigate}
            />
          </motion.div>
        )}
      </div>

      <AdminDetailDrawer
        record={selectedRecord}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigateBookings={handleNavigateBookings}
      />
    </div>
  );
};

export default React.memo(SuperAdminDashboard);
