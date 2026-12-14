import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Printer,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  User,
  Users,
  XCircle,
} from "lucide-react";
import {
  bookAppointment,
  CheckPaymentStatus,
} from "../../../services/bookAppointment/BookAppointmentServices";
import {
  GetPreviousActivities,
  GetTodayActivities,
  GetUpcomingActivities,
} from "../../../services/userDashboardServices/UserDashboardServices";
import {
  clearPendingPaymentContext,
  getLastPendingPaymentTxnId,
  getPendingPaymentContext,
  updatePendingPaymentContext,
} from "../opdBooking/RedirectToSabPaisa";
import { errorAlert, successAlert } from "../../common/toast/CustomToast";
import { useAuth } from "../../../context/AuthContext";

const MAX_VERIFY_ATTEMPTS = 6;
const RETRY_DELAY_MS = 2000;

const SUCCESS_STATUSES = new Set(["success", "paid", "confirmed"]);
const FAILURE_STATUSES = new Set([
  "failed",
  "failure",
  "cancelled",
  "canceled",
  "rejected",
  "declined",
  "expired",
]);

const PAYMENT_FOR_LABELS = {
  OPD: "OPD Consultation",
  StayBooking: "Wellness Stay Booking",
  TherapyBooking: "Therapy Session Booking",
  CommunityVision: "Community Visit Booking",
  CommunityActivity: "Community Activity Booking",
  AnnualEvents: "Annual Event Booking",
  JointActivities: "Joint Activity Booking",
};

const extractPaymentStatus = (data) => {
  const candidates = [
    data?.paymentStatus,
    data?.data?.paymentStatus,
    data?.result?.paymentStatus,
    data?.transaction?.paymentStatus,
    data?.status,
    data?.data?.status,
  ];

  const found = candidates.find(
    (item) => typeof item === "string" && item.trim() !== "",
  );
  return found ? found.trim().toLowerCase() : "";
};

const getSafeReturnPath = (rawPath) => {
  if (
    typeof rawPath === "string" &&
    rawPath.startsWith("/") &&
    !rawPath.startsWith("//") &&
    !rawPath.startsWith("/payment-status")
  ) {
    return rawPath;
  }
  return "/";
};

const formatAmount = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return `₹${numeric.toLocaleString("en-IN", {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const parseDateSafe = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  if (!str) return null;

  // Avoid UTC timezone shift on YYYY-MM-DD date-only strings
  const dateOnlyMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDisplayDate = (value) => {
  const d = parseDateSafe(value);
  if (!d) return typeof value === "string" ? value.trim() : "";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDisplayDateTime = (value) => {
  const d = parseDateSafe(value);
  if (!d) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatSingleTime = (raw) => {
  if (!raw) return "";
  const str = String(raw).trim();
  if (!str || str.toUpperCase() === "N/A") return "";
  if (/[AP]M/i.test(str)) return str;

  const match = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return str;

  let hours = Number(match[1]);
  const minutes = match[2];
  const meridiem = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${meridiem}`;
};

const formatTimeRange = (start, end) => {
  const s = formatSingleTime(start);
  const e = formatSingleTime(end);
  if (s && e) return `${s} – ${e}`;
  return s || e || "";
};

const formatDisplayTimeString = (raw) => {
  if (!raw) return "";
  const str = String(raw).trim();
  if (!str) return "";
  if (str.includes(" - ")) {
    const [a, b] = str.split(" - ");
    return formatTimeRange(a, b);
  }
  if (str.includes(" – ")) {
    const [a, b] = str.split(" – ");
    return formatTimeRange(a, b);
  }
  return formatSingleTime(str);
};

const normalizeTypeKey = (raw) =>
  String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");

const doesActivityMatchBooking = (item, bookingId, paymentFor) => {
  if (!item || bookingId == null || bookingId === "") return false;
  const itemBookingId = item.bookingId ?? item.BookingId ?? item.id;
  if (String(itemBookingId) !== String(bookingId)) return false;

  if (!paymentFor) return true;
  const target = normalizeTypeKey(paymentFor);
  const itemType = normalizeTypeKey(item.type || item.Type);
  if (!itemType) return true;

  if (target.includes("therapy")) {
    return (
      itemType.includes("therapy") ||
      Boolean(item.therapyName || item.TherapyName)
    );
  }
  if (target.includes("stay")) {
    return itemType.includes("stay");
  }
  if (target === "opd") {
    return itemType === "opd";
  }
  return (
    itemType === target ||
    itemType.includes("community") ||
    itemType.includes("event")
  );
};

const mapDashboardActivityToDetails = (item) => {
  if (!item) return null;
  const startRaw = item.startTime || item.StartTime || item.time || "";
  const endRaw = item.endTime || item.EndTime || "";
  const dateRaw = item.date || item.Date || item.visitDate || "";
  const checkOutRaw = item.checkoutdate || item.checkOutDate || "";
  const isStay = normalizeTypeKey(item.type).includes("stay");

  return {
    title:
      item.therapyName ||
      item.TherapyName ||
      item.serviceName ||
      item.title ||
      item.name ||
      "",
    category: item.therapyType || item.TherapyType || item.type || "",
    patientName: item.userName || item.patientName || item.createdByName || "",
    doctorName: item.doctorName || "",
    bookingStatus: item.status || "",
    bookingDate: dateRaw,
    fromDate: dateRaw,
    toDate: checkOutRaw || dateRaw,
    checkInDate: isStay ? dateRaw : "",
    checkOutDate: isStay ? checkOutRaw : "",
    checkInTime: isStay ? startRaw : "",
    checkOutTime: isStay ? endRaw : "",
    bookingTime: formatTimeRange(startRaw, endRaw),
    slots:
      !isStay && (dateRaw || startRaw || endRaw)
        ? [{ date: dateRaw, startTime: startRaw, endTime: endRaw }]
        : [],
    guests:
      item.noOfPersons ??
      item.no_Of_Person ??
      item.personCount ??
      item.guests ??
      null,
  };
};

const mergeBookingInfo = (...sources) => {
  const validSources = sources.filter((src) => src && typeof src === "object");

  const pick = (getter) => {
    for (const src of validSources) {
      const val = getter(src);
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        return val;
      }
    }
    return "";
  };

  const pickNumber = (getter) => {
    for (const src of validSources) {
      const val = getter(src);
      if (
        val !== undefined &&
        val !== null &&
        val !== "" &&
        Number.isFinite(Number(val))
      ) {
        return Number(val);
      }
    }
    return null;
  };

  let rawSlots = [];
  for (const src of validSources) {
    if (Array.isArray(src.slots) && src.slots.length > 0) {
      rawSlots = src.slots;
      break;
    }
  }

  const mergedSlots = rawSlots
    .filter(
      (slot) =>
        slot && (slot.date || slot.startTime || slot.endTime || slot.time),
    )
    .map((slot) => ({
      date: formatDisplayDate(slot.date),
      time: slot.time
        ? formatDisplayTimeString(slot.time)
        : formatTimeRange(slot.startTime, slot.endTime),
    }));

  const bookingDateRaw = pick((s) => s.bookingDate || s.fromDate || s.date);
  const fromDateRaw = pick((s) => s.fromDate);
  const toDateRaw = pick((s) => s.toDate);
  const checkInDateRaw = pick((s) => s.checkInDate);
  const checkOutDateRaw = pick((s) => s.checkOutDate);

  const bookingTimeRaw =
    pick((s) => s.bookingTime || s.slot) ||
    (mergedSlots.length === 1 ? mergedSlots[0].time : "");

  return {
    title: pick((s) => s.title),
    category: pick((s) => s.category),
    patientName: pick((s) => s.patientName),
    mobile: pick((s) => s.mobile),
    email: pick((s) => s.email),
    doctorName: pick((s) => s.doctorName),
    roomName: pick((s) => s.roomName),
    bookingStatus: pick((s) => s.bookingStatus),
    bookingDate: formatDisplayDate(bookingDateRaw),
    fromDate: formatDisplayDate(fromDateRaw),
    toDate: formatDisplayDate(toDateRaw),
    checkInDate: formatDisplayDate(checkInDateRaw),
    checkOutDate: formatDisplayDate(checkOutDateRaw),
    checkInTime: formatDisplayTimeString(pick((s) => s.checkInTime)),
    checkOutTime: formatDisplayTimeString(pick((s) => s.checkOutTime)),
    bookingTime: formatDisplayTimeString(bookingTimeRaw),
    slots: mergedSlots,
    guests: pickNumber((s) => s.guests),
    children: pickNumber((s) => s.children),
    numberOfSessions: pickNumber((s) => s.numberOfSessions),
    duration: pick((s) => s.duration),
    frequency: pick((s) => s.frequency),
    preferredTherapist: pick((s) => s.preferredTherapist),
    city: pick((s) => s.city),
    createdDate: formatDisplayDateTime(pick((s) => s.createdDate)),
  };
};

export default function PaymentStatusPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const urlTxnId = (searchParams.get("clientTxnId") || "").trim();
  const urlClinicIdRaw = searchParams.get("clinicId");
  const urlPaymentFor = (searchParams.get("paymentFor") || "").trim();
  const urlBookingIdRaw = searchParams.get("bookingId");
  const urlStatusHint = (searchParams.get("status") || "").trim().toLowerCase();

  const resolvedTxnId = urlTxnId || getLastPendingPaymentTxnId();
  const storedContext = resolvedTxnId
    ? getPendingPaymentContext(resolvedTxnId)
    : null;

  const resolvedClinicId =
    urlClinicIdRaw !== null && urlClinicIdRaw !== ""
      ? Number(urlClinicIdRaw)
      : storedContext?.clinicId != null
        ? Number(storedContext.clinicId)
        : 0;

  const [viewState, setViewState] = useState("verifying");
  const [statusMessage, setStatusMessage] = useState(
    "Confirming your transaction with our payment server...",
  );
  const [details, setDetails] = useState(() => ({
    clientTxnId: resolvedTxnId,
    clinicId: resolvedClinicId,
    paymentFor: urlPaymentFor || storedContext?.paymentFor || "",
    bookingId:
      urlBookingIdRaw ||
      storedContext?.appointmentId ||
      storedContext?.bookingId ||
      null,
    amount: storedContext?.amount ?? null,
    paymentMode: "",
    bankName: "",
    bankTxnId: "",
    sabPaisaTxnId: "",
    paymentDate: "",
    returnPath: getSafeReturnPath(storedContext?.returnPath),
    bookingInfo: mergeBookingInfo(storedContext?.bookingSummary),
  }));
  const [verifyCycle, setVerifyCycle] = useState(0);
  const [showAllSlots, setShowAllSlots] = useState(false);

  const opdBookingLockRef = useRef(false);
  const toastShownRef = useRef(false);
  const dashboardFallbackFetchedRef = useRef("");

  // Fallback enrichment from UserDashboard APIs if backend CheckPaymentStatus did not include bookingDate/time yet
  const enrichFromUserDashboard = useCallback(
    async (bookingId, paymentFor) => {
      if (!user?.userId || !bookingId) return;
      const cacheKey = `${user.userId}_${bookingId}_${paymentFor || ""}`;
      if (dashboardFallbackFetchedRef.current === cacheKey) return;
      dashboardFallbackFetchedRef.current = cacheKey;

      try {
        const results = await Promise.allSettled([
          GetTodayActivities(user.userId),
          GetUpcomingActivities(user.userId),
          GetPreviousActivities(user.userId),
        ]);

        const allItems = results.flatMap((res) => {
          if (res.status !== "fulfilled") return [];
          const list = res.value?.data?.data;
          return Array.isArray(list) ? list : [];
        });

        const matched = allItems.find((item) =>
          doesActivityMatchBooking(item, bookingId, paymentFor),
        );

        if (!matched) return;

        const mapped = mapDashboardActivityToDetails(matched);
        if (!mapped) return;

        setDetails((prev) => ({
          ...prev,
          bookingInfo: mergeBookingInfo(prev.bookingInfo, mapped),
        }));
      } catch (err) {
        console.warn("Fallback booking enrichment skipped:", err);
      }
    },
    [user?.userId],
  );

  const finalizeOpdBooking = useCallback(
    async (txnId, backendData, latestContext) => {
      if (latestContext?.opdCompleted) {
        setDetails((prev) => ({
          ...prev,
          bookingId:
            latestContext.appointmentId ||
            backendData?.bookingId ||
            prev.bookingId,
          amount: backendData?.amount ?? prev.amount,
          paymentMode: backendData?.paymentMode || prev.paymentMode,
          paymentDate:
            formatDisplayDateTime(backendData?.paymentDate) || prev.paymentDate,
          bookingInfo: mergeBookingInfo(
            backendData?.bookingDetails,
            latestContext?.bookingSummary,
            prev.bookingInfo,
          ),
        }));
        setStatusMessage(
          latestContext.confirmedMessage ||
            "Your payment is verified and your OPD appointment is confirmed.",
        );
        setViewState("success");
        return;
      }

      if (!latestContext?.opdBookingPayload) {
        setDetails((prev) => ({
          ...prev,
          bookingId: backendData?.bookingId || prev.bookingId,
          amount: backendData?.amount ?? prev.amount,
          paymentMode: backendData?.paymentMode || prev.paymentMode,
          paymentDate:
            formatDisplayDateTime(backendData?.paymentDate) || prev.paymentDate,
          bookingInfo: mergeBookingInfo(
            backendData?.bookingDetails,
            prev.bookingInfo,
          ),
        }));
        setStatusMessage(
          "Your payment was confirmed successfully. You can check your appointment in My Bookings.",
        );
        setViewState("success");
        return;
      }

      if (opdBookingLockRef.current) return;
      opdBookingLockRef.current = true;

      setStatusMessage(
        "Payment confirmed! Finalizing your OPD appointment booking...",
      );

      try {
        const res = await bookAppointment(
          latestContext.opdBookingPayload,
          latestContext.opdUserId ?? user?.userId,
        );
        const resData = res?.data || {};
        const isBooked =
          resData.status === 200 ||
          resData.statusCode === 201 ||
          Boolean(resData.appointmentId);

        if (isBooked) {
          const successMsg =
            resData.message || "Appointment booked successfully!";

          updatePendingPaymentContext(txnId, {
            opdCompleted: true,
            opdBookingPayload: null,
            appointmentId: resData.appointmentId ?? null,
            confirmedMessage: successMsg,
          });

          setDetails((prev) => ({
            ...prev,
            bookingId: resData.appointmentId || prev.bookingId,
            amount: backendData?.amount ?? prev.amount,
            paymentMode: backendData?.paymentMode || prev.paymentMode,
            paymentDate:
              formatDisplayDateTime(backendData?.paymentDate) ||
              prev.paymentDate,
            bookingInfo: mergeBookingInfo(
              backendData?.bookingDetails,
              latestContext?.bookingSummary,
              prev.bookingInfo,
            ),
          }));
          setStatusMessage(successMsg);
          setViewState("success");

          if (!toastShownRef.current) {
            toastShownRef.current = true;
            successAlert(successMsg);
          }
        } else {
          const failMsg =
            resData.message ||
            "Payment succeeded, but appointment confirmation did not complete.";
          setStatusMessage(failMsg);
          setViewState("booking_failed");

          if (!toastShownRef.current) {
            toastShownRef.current = true;
            errorAlert(failMsg);
          }
        }
      } catch (error) {
        const backendErrMsg =
          error?.response?.data?.message ||
          error?.message ||
          "Payment succeeded, but booking confirmation failed. If an automatic refund was initiated, it will reflect in 5–7 business days.";

        setStatusMessage(backendErrMsg);
        setViewState("booking_failed");

        if (!toastShownRef.current) {
          toastShownRef.current = true;
          errorAlert(backendErrMsg);
        }
      } finally {
        opdBookingLockRef.current = false;
      }
    },
    [user?.userId],
  );

  useEffect(() => {
    let isCancelled = false;
    let retryTimer = null;

    if (!resolvedTxnId) {
      setViewState(urlStatusHint === "failed" ? "failed" : "missing");
      setStatusMessage(
        urlStatusHint === "failed"
          ? "Payment could not be completed or was cancelled."
          : "No transaction reference was found. Please check My Bookings to verify your reservation.",
      );
      return undefined;
    }

    setViewState("verifying");
    setStatusMessage("Confirming your transaction with our payment server...");

    const verifyPayment = async (attempt) => {
      if (isCancelled) return;

      try {
        const response = await CheckPaymentStatus(
          Number.isFinite(resolvedClinicId) ? resolvedClinicId : 0,
          resolvedTxnId,
        );
        if (isCancelled) return;

        const data = response?.data ?? response ?? {};
        const paymentStatus = extractPaymentStatus(data);
        const latestContext = getPendingPaymentContext(resolvedTxnId);

        const effectivePaymentFor =
          data?.paymentFor || urlPaymentFor || latestContext?.paymentFor || "";

        const effectiveBookingId =
          data?.bookingId ||
          urlBookingIdRaw ||
          latestContext?.appointmentId ||
          latestContext?.bookingId ||
          null;

        const mergedBooking = mergeBookingInfo(
          data?.bookingDetails,
          latestContext?.bookingSummary,
        );

        setDetails((prev) => ({
          ...prev,
          clientTxnId: resolvedTxnId,
          paymentFor: effectivePaymentFor || prev.paymentFor,
          bookingId: effectiveBookingId || prev.bookingId,
          amount: data?.amount ?? prev.amount,
          paymentMode: data?.paymentMode || prev.paymentMode,
          bankName: data?.bankName || prev.bankName,
          bankTxnId: data?.bankTxnId || prev.bankTxnId,
          sabPaisaTxnId: data?.sabPaisaTxnId || prev.sabPaisaTxnId,
          paymentDate:
            formatDisplayDateTime(data?.paymentDate) || prev.paymentDate,
          returnPath: getSafeReturnPath(
            latestContext?.returnPath || prev.returnPath,
          ),
          bookingInfo: mergeBookingInfo(mergedBooking, prev.bookingInfo),
        }));

        if (SUCCESS_STATUSES.has(paymentStatus)) {
          if (
            effectivePaymentFor.toUpperCase() === "OPD" &&
            (latestContext?.opdBookingPayload || latestContext?.opdCompleted)
          ) {
            await finalizeOpdBooking(resolvedTxnId, data, latestContext);
            if (!mergedBooking.bookingDate || !mergedBooking.bookingTime) {
              void enrichFromUserDashboard(
                effectiveBookingId,
                effectivePaymentFor,
              );
            }
            return;
          }

          const successMsg =
            latestContext?.successMessage ||
            "Your payment was successful and your booking is confirmed!";

          updatePendingPaymentContext(resolvedTxnId, {
            opdCompleted: true,
            opdBookingPayload: null,
            confirmedMessage: successMsg,
          });

          setStatusMessage(successMsg);
          setViewState("success");

          if (!mergedBooking.bookingDate || !mergedBooking.bookingTime) {
            void enrichFromUserDashboard(
              effectiveBookingId,
              effectivePaymentFor,
            );
          }

          if (!toastShownRef.current) {
            toastShownRef.current = true;
            successAlert(successMsg);
          }
          return;
        }

        if (FAILURE_STATUSES.has(paymentStatus)) {
          clearPendingPaymentContext(resolvedTxnId);
          const failMsg =
            "Your payment was not completed or was cancelled. No booking has been confirmed.";
          setStatusMessage(failMsg);
          setViewState("failed");

          if (!toastShownRef.current) {
            toastShownRef.current = true;
            errorAlert(failMsg);
          }
          return;
        }

        if (attempt < MAX_VERIFY_ATTEMPTS) {
          retryTimer = setTimeout(() => {
            void verifyPayment(attempt + 1);
          }, RETRY_DELAY_MS);
          return;
        }

        if (urlStatusHint === "failed") {
          clearPendingPaymentContext(resolvedTxnId);
          setStatusMessage(
            "Your payment could not be verified and appears to have been cancelled or failed.",
          );
          setViewState("failed");
        } else {
          setStatusMessage(
            "Your payment status is still being confirmed. Please click Check Status Again in a moment or inspect My Bookings.",
          );
          setViewState("pending");
        }
      } catch (error) {
        if (isCancelled) return;
        console.warn("Payment status verification error:", error);

        if (attempt < MAX_VERIFY_ATTEMPTS) {
          retryTimer = setTimeout(() => {
            void verifyPayment(attempt + 1);
          }, RETRY_DELAY_MS);
          return;
        }

        setStatusMessage(
          "We could not reach the server to verify your payment right now. If money was deducted, please check status again before retrying.",
        );
        setViewState("pending");
      }
    };

    void verifyPayment(1);

    return () => {
      isCancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [
    enrichFromUserDashboard,
    finalizeOpdBooking,
    resolvedClinicId,
    resolvedTxnId,
    urlBookingIdRaw,
    urlPaymentFor,
    urlStatusHint,
    verifyCycle,
  ]);

  const info = details.bookingInfo || {};
  const paymentTypeLabel =
    info.title ||
    PAYMENT_FOR_LABELS[details.paymentFor] ||
    details.paymentFor ||
    "SwaGrama Booking";

  const formattedAmount = formatAmount(details.amount);
  const isStayBooking =
    details.paymentFor === "StayBooking" ||
    Boolean(info.checkInDate && info.checkOutDate);

  const dateRangeDisplay =
    info.fromDate && info.toDate && info.fromDate !== info.toDate
      ? `${info.fromDate} – ${info.toDate}`
      : info.bookingDate || info.fromDate || "";

  const safeSlots = Array.isArray(info.slots) ? info.slots : [];
  const groupedSlots = (() => {
    const map = new Map();
    safeSlots.forEach((slot, idx) => {
      if (!slot || typeof slot !== "object") return;
      const dateKey = slot.date || `Session ${idx + 1}`;
      if (!map.has(dateKey)) map.set(dateKey, []);
      if (slot.time && !map.get(dateKey).includes(slot.time)) {
        map.get(dateKey).push(slot.time);
      }
    });
    return Array.from(map.entries()).map(([date, times]) => ({
      date,
      times,
    }));
  })();

  const hasMultipleSlots = safeSlots.length > 1;
  const singleSlotTime =
    info.bookingTime ||
    (safeSlots.length === 1 ? safeSlots[0].time : "") ||
    (info.checkInTime && info.checkOutTime
      ? `${info.checkInTime} – ${info.checkOutTime}`
      : info.checkInTime || info.checkOutTime || "");

  const hasScheduleInfo = Boolean(
    isStayBooking
      ? info.checkInDate || info.checkOutDate
      : dateRangeDisplay || singleSlotTime || hasMultipleSlots,
  );

  const patientDisplayName =
    info.patientName ||
    (user
      ? `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
        user.userName ||
        ""
      : "");
  const patientDisplayMobile = info.mobile || user?.mobileNo || "";
  const patientDisplayEmail = info.email || user?.emailId || "";

  const handleRecheck = () => {
    toastShownRef.current = false;
    dashboardFallbackFetchedRef.current = "";
    setVerifyCycle((prev) => prev + 1);
  };

  return (
    <div className="min-h-[78vh] w-full px-4 py-8 sm:py-12 flex items-center justify-center print:min-h-0 print:p-8 print:block print:bg-white">
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-stone-200/80 shadow-nature overflow-hidden print:max-w-none print:w-full print:rounded-lg print:border print:border-stone-300 print:shadow-none">
        {/* Official A4 Print-Only Letterhead */}
        <div className="hidden print:flex items-center justify-between gap-4 border-b-2 border-ayuDark px-6 py-4 bg-white">
          <div className="flex items-center gap-3">
            <img
              src={`${process.env.PUBLIC_URL || ""}/swagramaLogo.svg`}
              alt="SwaGrama"
              className="h-14 w-14 object-contain"
            />
            <div>
              <p className="text-lg font-bold tracking-wide text-ayuDark">
                SWAGRAMA
              </p>
              <p className="text-[11px] font-medium text-stone-600">
                Ayurveda • Yoga • Nisarga • Agro • Tourism
              </p>
              <p className="text-[10px] text-stone-500 mt-0.5">
                Official Booking &amp; Payment Confirmation Receipt
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Screen Header Banner (hidden on A4 print since letterhead replaces it) */}
        <div
          className={`px-6 py-5 sm:py-6 text-center border-b print:hidden ${
            viewState === "success"
              ? "bg-emerald-50/80 border-emerald-100"
              : viewState === "failed" || viewState === "booking_failed"
                ? "bg-red-50/80 border-red-100"
                : viewState === "pending" || viewState === "missing"
                  ? "bg-amber-50/80 border-amber-100"
                  : "bg-ayuHerbal/70 border-emerald-100"
          }`}
        >
          <div className="mx-auto mb-2.5 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5">
            {viewState === "verifying" && (
              <Loader2 className="h-7 w-7 text-ayuDark animate-spin" />
            )}
            {viewState === "success" && (
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            )}
            {viewState === "failed" && (
              <XCircle className="h-8 w-8 text-red-600" />
            )}
            {viewState === "booking_failed" && (
              <AlertTriangle className="h-8 w-8 text-red-600" />
            )}
            {(viewState === "pending" || viewState === "missing") && (
              <Clock className="h-8 w-8 text-amber-600" />
            )}
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ayuMid mb-1">
            SwaGrama Payments
          </p>

          <h1 className="text-xl sm:text-2xl font-bold text-ayuDark">
            {viewState === "verifying" && "Verifying Payment"}
            {viewState === "success" && "Booking Confirmed"}
            {viewState === "failed" && "Payment Not Completed"}
            {viewState === "booking_failed" && "Booking Confirmation Issue"}
            {viewState === "pending" && "Verification Pending"}
            {viewState === "missing" && "Transaction Not Found"}
          </h1>

          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
            {statusMessage}
          </p>
        </div>

        {/* Receipt Body (Cleanly structured for both Web & Single-Page A4 Print) */}
        <div className="p-5 sm:p-6 space-y-4 print:p-6 print:space-y-4">
          {/* Section 1: Booking Details & Schedule */}
          <div
            className={`rounded-xl bg-cream border border-stone-200/80 p-4 space-y-3 text-sm print:bg-white print:border-stone-300 print:p-4 ${
              groupedSlots.length > 4 ? "" : "break-inside-avoid"
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200/70 print:border-stone-300">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ayuDark/85">
                <CalendarDays className="h-4 w-4 text-ayuMid" />
                <span>Booking &amp; Schedule Details</span>
              </div>
              {info.category && info.category !== paymentTypeLabel && (
                <span className="rounded-full bg-ayuHerbal px-2.5 py-0.5 text-[11px] font-semibold text-ayuDark print:border print:border-stone-300 print:bg-white">
                  {info.category}
                </span>
              )}
            </div>

            {/* Highlighted Booking Date & Time Block */}
            {hasScheduleInfo && (
              <div className="rounded-lg bg-white border border-emerald-200/80 p-3 space-y-2.5 print:border-stone-300">
                {isStayBooking ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3">
                    {info.checkInDate && (
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                          Check-In Date &amp; Time
                        </p>
                        <p className="font-bold text-ayuDark text-sm">
                          {info.checkInDate}
                        </p>
                        {info.checkInTime && (
                          <p className="text-xs font-medium text-stone-700 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-ayuMid" />
                            <span>{info.checkInTime}</span>
                          </p>
                        )}
                      </div>
                    )}
                    {info.checkOutDate && (
                      <div className="space-y-0.5 sm:border-l sm:border-stone-200/80 sm:pl-3 print:border-l print:border-stone-300 print:pl-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                          Check-Out Date &amp; Time
                        </p>
                        <p className="font-bold text-ayuDark text-sm">
                          {info.checkOutDate}
                        </p>
                        {info.checkOutTime && (
                          <p className="text-xs font-medium text-stone-700 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-ayuMid" />
                            <span>{info.checkOutTime}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3">
                    {dateRangeDisplay && (
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                          {groupedSlots.length > 1
                            ? "Booking Dates"
                            : "Booking Date"}
                        </p>
                        <p className="font-bold text-ayuDark text-sm flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 text-ayuMid shrink-0" />
                          <span>{dateRangeDisplay}</span>
                        </p>
                      </div>
                    )}

                    {hasMultipleSlots ? (
                      <div className="space-y-0.5 sm:border-l sm:border-stone-200/80 sm:pl-3 print:border-l print:border-stone-300 print:pl-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                          Booked Slots
                        </p>
                        <p className="font-bold text-ayuDark text-sm flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-ayuMid shrink-0" />
                          <span>
                            {safeSlots.length} Slots
                            {groupedSlots.length > 1
                              ? ` • ${groupedSlots.length} Days`
                              : ""}
                          </span>
                        </p>
                      </div>
                    ) : (
                      singleSlotTime && (
                        <div className="space-y-0.5 sm:border-l sm:border-stone-200/80 sm:pl-3 print:border-l print:border-stone-300 print:pl-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                            Booking Time
                          </p>
                          <p className="font-bold text-ayuDark text-sm flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-ayuMid shrink-0" />
                            <span>{singleSlotTime}</span>
                          </p>
                        </div>
                      )
                    )}
                  </div>
                )}

                {hasMultipleSlots && (
                  <div className="pt-2 border-t border-stone-200/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        Booked Session Schedule ({safeSlots.length} Slots)
                      </p>
                      {groupedSlots.length > 4 && (
                        <button
                          type="button"
                          onClick={() => setShowAllSlots((prev) => !prev)}
                          className="text-[11px] font-semibold text-ayuMid hover:text-ayuDark transition-colors print:hidden"
                        >
                          {showAllSlots
                            ? "Show Compact"
                            : `Show All (${groupedSlots.length} Days)`}
                        </button>
                      )}
                    </div>
                    <div
                      className={`space-y-1.5 pr-1 print:space-y-0 print:pr-0 print:max-h-none print:overflow-visible print:grid print:grid-cols-2 print:gap-1.5 ${
                        showAllSlots
                          ? ""
                          : "max-h-48 overflow-y-auto slots-scroll"
                      }`}
                    >
                      {groupedSlots.map((group) => (
                        <div
                          key={group.date}
                          className="break-inside-avoid flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 rounded-md bg-cream/80 border border-stone-200/80 px-2.5 py-1.5 text-xs print:bg-white print:border-stone-300 print:px-2 print:py-1 print:text-[10px]"
                        >
                          <span className="font-semibold text-ayuDark shrink-0">
                            {group.date}
                          </span>
                          {group.times.length > 0 && (
                            <div className="flex flex-wrap gap-1 sm:justify-end">
                              {group.times.map((timeStr) => (
                                <span
                                  key={`${group.date}-${timeStr}`}
                                  className="inline-flex items-center rounded bg-white border border-stone-200 px-1.5 py-0.5 text-[11px] font-medium text-stone-700 print:border-stone-300 print:text-[10px]"
                                >
                                  {timeStr}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Detailed Booking Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-2.5 pt-0.5">
              <div className="flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                  Service
                </span>
                <span className="font-semibold text-stone-900">
                  {paymentTypeLabel}
                </span>
              </div>

              {details.bookingId && (
                <div className="flex flex-col print:hidden">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Booking Reference
                  </span>
                  <span className="font-semibold text-stone-900">
                    #{details.bookingId}
                  </span>
                </div>
              )}

              {patientDisplayName && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500 inline-flex items-center gap-1">
                    <User className="h-3 w-3 text-stone-400" />
                    <span>
                      {isStayBooking ? "Guest Name" : "Patient / Guest"}
                    </span>
                  </span>
                  <span className="font-semibold text-stone-900">
                    {patientDisplayName}
                  </span>
                </div>
              )}

              {(patientDisplayMobile || patientDisplayEmail) && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Contact Details
                  </span>
                  <span className="font-medium text-stone-800 text-xs sm:text-sm break-all">
                    {[patientDisplayMobile, patientDisplayEmail]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                </div>
              )}

              {info.doctorName && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500 inline-flex items-center gap-1">
                    <Stethoscope className="h-3 w-3 text-stone-400" />
                    <span>Doctor</span>
                  </span>
                  <span className="font-semibold text-stone-900">
                    {info.doctorName}
                  </span>
                </div>
              )}

              {info.roomName && info.roomName !== paymentTypeLabel && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Room / Unit
                  </span>
                  <span className="font-semibold text-stone-900">
                    {info.roomName}
                  </span>
                </div>
              )}

              {info.guests != null && Number(info.guests) > 0 && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500 inline-flex items-center gap-1">
                    <Users className="h-3 w-3 text-stone-400" />
                    <span>Guests</span>
                  </span>
                  <span className="font-semibold text-stone-900">
                    {info.guests}{" "}
                    {Number(info.guests) === 1 ? "Person" : "Persons"}
                    {info.children != null && Number(info.children) > 0
                      ? ` + ${info.children} ${
                          Number(info.children) === 1 ? "Child" : "Children"
                        }`
                      : ""}
                  </span>
                </div>
              )}

              {(info.numberOfSessions || info.duration || info.frequency) && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Session Plan
                  </span>
                  <span className="font-semibold text-stone-900">
                    {[
                      info.numberOfSessions
                        ? `${info.numberOfSessions} ${
                            Number(info.numberOfSessions) === 1
                              ? "Session"
                              : "Sessions"
                          }`
                        : null,
                      info.duration || null,
                      info.frequency || null,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                </div>
              )}

              {info.preferredTherapist && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Preferred Therapist
                  </span>
                  <span className="font-semibold text-stone-900">
                    {info.preferredTherapist}
                  </span>
                </div>
              )}

              {info.city && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    City
                  </span>
                  <span className="font-semibold text-stone-900">
                    {info.city}
                  </span>
                </div>
              )}

              {info.bookingStatus && (
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Booking Status
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {info.bookingStatus}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Payment Summary */}
          {(details.clientTxnId ||
            formattedAmount ||
            details.bookingId ||
            details.paymentMode ||
            details.paymentDate) && (
            <div className="rounded-xl bg-stone-50/80 border border-stone-200/80 p-4 space-y-2.5 text-sm break-inside-avoid print:bg-white print:border-stone-300 print:p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ayuDark/85 pb-2 border-b border-stone-200/70 print:border-stone-300">
                <Receipt className="h-4 w-4 text-ayuMid" />
                <span>Payment Summary</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-2.5">
                {formattedAmount && (
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                      Amount Paid
                    </span>
                    <span className="text-base font-bold text-ayuDark">
                      {formattedAmount}
                    </span>
                  </div>
                )}

                <div className="flex flex-col">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Payment Status
                  </span>
                  <span
                    className={`font-semibold ${
                      viewState === "success"
                        ? "text-emerald-700"
                        : viewState === "failed" ||
                            viewState === "booking_failed"
                          ? "text-red-700"
                          : "text-amber-700"
                    }`}
                  >
                    {viewState === "success"
                      ? "Success"
                      : viewState === "failed"
                        ? "Failed"
                        : viewState === "booking_failed"
                          ? "Paid (Booking Issue)"
                          : "Pending"}
                  </span>
                </div>

                {details.paymentDate && (
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                      Payment Date &amp; Time
                    </span>
                    <span className="font-semibold text-stone-900">
                      {details.paymentDate}
                    </span>
                  </div>
                )}

                {details.paymentMode && (
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                      Payment Mode
                    </span>
                    <span className="font-semibold text-stone-900">
                      {details.paymentMode}
                      {details.bankName ? ` (${details.bankName})` : ""}
                    </span>
                  </div>
                )}

                {details.clientTxnId && (
                  <div className="flex flex-col sm:col-span-2 print:hidden">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                      Transaction ID
                    </span>
                    <span className="font-mono text-xs font-medium text-stone-800 break-all">
                      {details.clientTxnId}
                    </span>
                  </div>
                )}

                {(details.sabPaisaTxnId || details.bankTxnId) && (
                  <div className="flex flex-col sm:col-span-2 print:hidden">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                      Gateway / Bank Reference
                    </span>
                    <span className="font-mono text-xs font-medium text-stone-800 break-all">
                      {details.sabPaisaTxnId || details.bankTxnId}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {(viewState === "failed" || viewState === "booking_failed") && (
            <div className="rounded-xl bg-stone-50 border border-stone-200 px-4 py-3 text-xs text-stone-600 leading-relaxed flex items-start gap-2.5 break-inside-avoid print:bg-white print:border-stone-300">
              <ShieldCheck className="h-4 w-4 text-ayuMid shrink-0 mt-0.5" />
              <span>
                If any amount was debited from your bank or UPI account, it is
                automatically reconciled or refunded to your original payment
                method within 5–7 business days. Please keep this receipt handy
                for support.
              </span>
            </div>
          )}

          {/* Print-Only Footer Notes */}
          <div className="hidden print:block border-t border-stone-300 pt-3 mt-2 text-[11px] text-stone-600 space-y-1.5">
            <p className="font-semibold text-stone-800">
              Important Instructions
            </p>
            <p>
              • Please present this confirmation receipt at the SwaGrama
              reception upon arrival.
            </p>
            <p>
              • Please arrive at least 15 minutes prior to your scheduled
              booking time. Please keep this receipt handy for any support or
              assistance.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-stone-200 text-[10px] text-stone-500">
              <span>SWAGRAMA AYURVEDA YOGA NISARGA AGRO TOURISM LLP</span>
              <span>Computer-generated receipt — no signature required</span>
            </div>
          </div>

          {/* Interactive Action Buttons (Hidden on Print) */}
          {viewState !== "verifying" && (
            <div className="space-y-2.5 pt-1 print:hidden">
              <div className="flex flex-col sm:flex-row gap-2.5">
                {viewState === "pending" && (
                  <button
                    type="button"
                    onClick={handleRecheck}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-ayuDark px-4 py-2.5 text-sm font-semibold text-white hover:bg-ayuMid transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Check Status Again</span>
                  </button>
                )}

                {viewState === "success" && user && (
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-ayuDark px-4 py-2.5 text-sm font-semibold text-white hover:bg-ayuMid transition-colors"
                  >
                    <CalendarCheck2 className="h-4 w-4" />
                    <span>View My Bookings</span>
                  </button>
                )}

                {(viewState === "failed" || viewState === "booking_failed") && (
                  <button
                    type="button"
                    onClick={() => navigate(details.returnPath || "/")}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-ayuDark px-4 py-2.5 text-sm font-semibold text-white hover:bg-ayuMid transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Return &amp; Try Again</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      viewState === "success" ? details.returnPath || "/" : "/",
                    )
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>
                    {viewState === "success" && details.returnPath !== "/"
                      ? "Back to Previous Page"
                      : "Back to Home"}
                  </span>
                </button>
              </div>

              {viewState === "success" && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 hover:text-ayuDark transition-colors"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Receipt</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
