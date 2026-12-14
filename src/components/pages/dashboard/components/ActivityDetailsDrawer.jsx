import {
  EventNote as BookingIcon,
  LocalShipping as ShippingIcon,
  Spa as SpaIcon,
  Hotel as StayIcon,
} from "@mui/icons-material";
import { Drawer, Step, StepLabel, Stepper } from "@mui/material";
import { motion } from "framer-motion";
import React from "react";
import {
  CalendarDays,
  CalendarClock,
  Clock,
  Info,
  Sparkles,
  Stethoscope,
  Users,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import PaymentRefundDialog from "./PaymentRefundDialog";
import RescheduleAppointments from "../RescheduleAppointments";
import RescheduleTherapy from "../RescheduleTherapy";
import {
  formatPersonCountLabel,
  getNatureOrYogaPersonCount,
} from "../utils/therapyDisplayUtils";

const formatTime = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return timeStr || null;

  const trimmed = timeStr.trim();
  const ampmMatch = trimmed.match(/(AM|PM)/i);

  if (ampmMatch) {
    const period = ampmMatch[1].toUpperCase();
    const cleanTime = trimmed.replace(/\s*(AM|PM)\s*/gi, "").trim();
    if (cleanTime.includes(":")) {
      const [hours, minutes] = cleanTime.split(":");
      const h = parseInt(hours, 10);
      const m = (minutes || "00").substring(0, 2);
      if (!isNaN(h)) {
        return `${h}:${m} ${period}`;
      }
    }
    return trimmed;
  }

  if (trimmed.includes(":") && trimmed.split(":").length >= 2) {
    const [hours, minutes] = trimmed.split(":");
    let h = parseInt(hours, 10);
    if (!isNaN(h)) {
      const ampm = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      const m = (minutes || "00").substring(0, 2);
      return `${h}:${m} ${ampm}`;
    }
  }
  return timeStr;
};

const formatDate = (dateStr) => {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });
    }
  } catch {
    // fallback
  }
  return typeof dateStr === "string" ? dateStr : null;
};

const formatAmount = (amount) => {
  if (amount == null || amount === "") return null;
  const num = Number(amount);
  return !isNaN(num) ? `₹${num.toLocaleString("en-IN")}` : `₹${amount}`;
};

const getActivityDisplayData = (data) => {
  if (!data) return null;
  const rawType = data.type || "";
  const type = typeof rawType === "string" ? rawType.toLowerCase() : "";
  const isStay =
    rawType === "StayBooking" || type === "stay" || type === "staybooking";
  const isOPD = rawType === "OPD" || type === "opd";

  const isTherapy =
    rawType === "TherapyBooking" ||
    type === "therapy" ||
    type === "therapybooking" ||
    type.includes("therapy") ||
    Boolean(data.therapyName || data.TherapyName);

  const therapyName =
    (typeof data.therapyName === "string" && data.therapyName.trim()) ||
    (typeof data.TherapyName === "string" && data.TherapyName.trim()) ||
    (typeof data.serviceName === "string" && data.serviceName.trim()) ||
    (isTherapy && typeof data.title === "string" && data.title.trim()) ||
    (isTherapy && typeof data.name === "string" && data.name.trim()) ||
    null;

  const rawImage = data.images || data.image || null;
  const image = Array.isArray(rawImage)
    ? rawImage[0]
    : typeof rawImage === "string"
      ? rawImage
      : null;

  return {
    id: data.bookingId || data.id || "N/A",
    name:
      therapyName ||
      (typeof data.title === "string" && data.title.trim()) ||
      (typeof data.name === "string" && data.name.trim()) ||
      data.doctorName ||
      "Activity",
    therapyName,
    therapyType: data.therapyType || data.TherapyType || null,
    isTherapy,
    expert: isStay
      ? "Wellness Stay"
      : isTherapy
        ? therapyName || "Therapy Session"
        : data.expert || (data.doctorName ? data.department : rawType),
    date: formatDate(data.date),
    time: formatTime(data.startTime || data.time),
    endTime: formatTime(data.endTime),
    amount: formatAmount(data.amount),
    type: type || "activity",
    rawType,
    status: data.status,
    prep:
      typeof data.note === "string"
        ? data.note
        : typeof data.prep === "string"
          ? data.prep
          : "",
    step: typeof data.step === "number" ? data.step : 0,
    image,
    doctorName: data.doctorName || null,
    department: data.department || null,
    userName: data.userName || data.patientName || data.createdByName || null,
    bookingSource: data.bookingSource || data.bookingsource || null,
    isStay,
    isOPD,
    noOfPersons: getNatureOrYogaPersonCount(data),
    checkoutdate: data.checkoutdate ? formatDate(data.checkoutdate) : null,
  };
};

const TYPE_STYLES = {
  therapy: {
    bg: "bg-emerald-50 border border-emerald-200",
    icon: <SpaIcon sx={{ fontSize: 20 }} className="text-[#263d21]" />,
    label: "Therapy Booking",
  },
  therapybooking: {
    bg: "bg-emerald-50 border border-emerald-200",
    icon: <SpaIcon sx={{ fontSize: 20 }} className="text-[#263d21]" />,
    label: "Therapy Booking",
  },
  order: {
    bg: "bg-amber-50 border border-amber-200",
    icon: <ShippingIcon sx={{ fontSize: 20 }} className="text-amber-700" />,
    label: "Shop Order",
  },
  stay: {
    bg: "bg-lime-50 border border-lime-200",
    icon: <BookingIcon sx={{ fontSize: 20 }} className="text-[#263d21]" />,
    label: "Stay Booking",
  },
  staybooking: {
    bg: "bg-lime-50 border border-lime-200",
    icon: <StayIcon sx={{ fontSize: 20 }} className="text-[#263d21]" />,
    label: "Stay Booking",
  },
};

const SHIP_STEPS = ["Packed", "Picked", "In Transit", "Delivered"];

const StatusPill = ({ status }) => {
  const norm = String(status || "").toLowerCase();
  const isActive =
    norm === "upcoming" || norm === "today" || norm === "in transit";
  const isCancelled = norm === "cancelled";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md ${
        isActive
          ? "bg-[#a3e635] text-[#0f1f0f]"
          : isCancelled
            ? "bg-red-500/90 text-white"
            : "bg-white/90 text-[#263d21]"
      }`}
    >
      {isActive && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#0f1f0f] animate-pulse" />
      )}
      {status}
    </span>
  );
};

const ActivityDetailsDrawer = ({
  item,
  open,
  onClose,
  onRescheduleSuccess,
}) => {
  const [refundDialogOpen, setRefundDialogOpen] = React.useState(false);
  const [rescheduleOpen, setRescheduleOpen] = React.useState(false);

  if (!item) return null;
  const d = getActivityDisplayData(item);
  if (!d) return null;

  const typeStyle = TYPE_STYLES[d.type] ||
    (d.isTherapy ? TYPE_STYLES.therapy : null) || {
      bg: "bg-emerald-50 border border-emerald-200",
      icon: <BookingIcon sx={{ fontSize: 20 }} className="text-[#263d21]" />,
      label: d.isOPD ? "OPD Consultation" : "Activity",
    };

  const categoryBadgeText = d.isOPD
    ? "OPD Consultation"
    : d.isStay
      ? "Wellness Stay"
      : d.isTherapy
        ? d.therapyType || "Therapy Booking"
        : typeStyle.label;

  const isSourceLocked =
    (item?.bookingSource || item?.bookingsource) === "Aayurmitra" ||
    (item?.bookingSource || item?.bookingsource) === "App";

  const isCancelled =
    item?.bookingStatus === "Cancelled" || item?.status === "Cancelled";

  const isCompleted =
    String(item?.bookingStatus || item?.status || "").toLowerCase() ===
    "completed";

  const isWithinCutoff =
    !isCancelled &&
    !isCompleted &&
    (item?.isCancelBooking === false || item?.isCancelBooking === null);

  const cancelDisabled =
    item?.isCancelBooking === false ||
    item?.isCancelBooking === null ||
    isSourceLocked ||
    isCancelled;

  const rescheduleDisabled =
    item?.isCancelBooking === false ||
    item?.isCancelBooking === null ||
    !d.isStay ||
    isSourceLocked ||
    isCancelled;

  const getCancelReason = () => {
    if (isCancelled) return "This booking is already cancelled.";
    if (isCompleted) return "Completed bookings cannot be cancelled.";
    if (isSourceLocked) {
      const srcLabel =
        d.bookingSource === "App" ? "the mobile app" : d.bookingSource;
      return `Booked via ${d.bookingSource} — please cancel through ${srcLabel} or contact reception.`;
    }
    if (isWithinCutoff) {
      return "Cancellation is only allowed at least 24 hours before the session start time.";
    }
    return "";
  };

  const getRescheduleReason = () => {
    if (isCancelled) return "This booking is already cancelled.";
    if (isCompleted) return "Completed bookings cannot be rescheduled.";
    if (isSourceLocked) {
      const srcLabel =
        d.bookingSource === "App" ? "the mobile app" : d.bookingSource;
      return `Booked via ${d.bookingSource} — please reschedule through ${srcLabel} or contact reception.`;
    }
    if (isWithinCutoff) {
      return "Rescheduling is only allowed at least 24 hours before the session start time.";
    }
    if (!d.isStay) {
      return "Self-service rescheduling is currently unavailable for Therapy/OPD bookings — please contact admin or reception to reschedule.";
    }
    return "";
  };

  const restrictionMessage = (() => {
    if (isCancelled) {
      return "This booking is already cancelled and cannot be cancelled or rescheduled.";
    }
    if (isCompleted) {
      return "Completed sessions cannot be cancelled or rescheduled.";
    }
    if (isSourceLocked) {
      const srcLabel =
        d.bookingSource === "App"
          ? "the mobile app"
          : `the ${d.bookingSource} app`;
      return `Cannot cancel or reschedule here because this booking was made via ${d.bookingSource}. Please use ${srcLabel} or contact clinic reception.`;
    }
    if (isWithinCutoff) {
      return "Cannot cancel or reschedule within 24 hours of the scheduled session start time.";
    }
    if (rescheduleDisabled && !cancelDisabled) {
      return "You can cancel this booking online (>24 hrs before start), while rescheduling is handled by clinic admin or reception.";
    }
    return null;
  })();

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: "100%",
          maxWidth: { xs: "100%", sm: 440, md: 460 },
          backgroundColor: "#f4f7f1",
        },
      }}
    >
      <div className="flex flex-col h-full bg-[#f4f7f1]">
        {/* Hero Header Zone */}
        {d.image ? (
          <div className="relative h-56 sm:h-64 shrink-0 overflow-hidden bg-[#0f1f0f]">
            <img
              src={d.image}
              alt={d.name}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-[#0f1f0f]/95" />

            {/* Top Overlay Controls */}
            <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white truncate">
                  {categoryBadgeText}
                </span>
                {d.id !== "N/A" && (
                  <span className="px-2 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[10px] font-bold text-[#bef264]">
                    #{d.id}
                  </span>
                )}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={onClose}
                aria-label="Close details"
                className="w-8 h-8 rounded-[6px] bg-white/95 hover:bg-white border border-white/80 text-gray-900 flex items-center justify-center shadow-lg transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {/* Bottom Hero Identity */}
            <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 text-white">
              <div className="flex items-center justify-between gap-2 mb-2">
                {d.status && <StatusPill status={d.status} />}
                {d.noOfPersons != null && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white">
                    <Users className="w-3 h-3 text-[#a3e635]" />
                    {formatPersonCountLabel(d.noOfPersons)}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black leading-snug tracking-tight text-white line-clamp-2">
                {d.name}
              </h2>
            </div>
          </div>
        ) : (
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0f1f0f] via-[#1b361a] to-[#263d21] p-5 text-white">
            <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#a3e635]/15 blur-2xl" />
            <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-[#bef264] truncate">
                  {categoryBadgeText}
                </span>
                {d.id !== "N/A" && (
                  <span className="px-2 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-white/90">
                    #{d.id}
                  </span>
                )}
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={onClose}
                aria-label="Close details"
                className="w-8 h-8 rounded-[6px] bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="relative z-10 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                {d.status && <StatusPill status={d.status} />}
                {d.noOfPersons != null && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-white">
                    <Users className="w-3 h-3 text-[#a3e635]" />
                    {formatPersonCountLabel(d.noOfPersons)}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black leading-snug tracking-tight text-white">
                {d.doctorName ? `Dr. ${d.doctorName}` : d.name}
              </h2>
              {d.department && (
                <p className="text-xs text-white/75 font-medium">
                  Department: {d.department}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-[#4a7c2c]">
          {/* Patient + Fee Summary Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center ${typeStyle.bg}`}
              >
                {typeStyle.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {d.isOPD ? "Patient" : "Booked For"}
                </p>
                <p className="text-sm font-black text-gray-900 truncate">
                  {d.userName || d.name}
                </p>
                {d.bookingSource && (
                  <span className="inline-flex items-center mt-0.5 text-[10px] font-bold text-[#4a7c2c]">
                    Source: {d.bookingSource}
                  </span>
                )}
              </div>
            </div>

            {d.amount != null && (
              <div className="text-right shrink-0 px-3 py-2 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0]">
                <p className="text-[9px] font-black uppercase tracking-wider text-[#4a7c2c]">
                  Amount
                </p>
                <p className="text-base font-black text-[#263d21] leading-tight mt-0.5">
                  {d.amount}
                </p>
              </div>
            )}
          </motion.div>

          {/* Schedule Boarding-Pass Ticket */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#f4f7f1] text-[#263d21]">
                  <CalendarDays className="w-4 h-4 text-[#4a7c2c]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    {d.isStay ? "Check-in Date" : "Session Date"}
                  </p>
                  <p className="text-sm font-black text-gray-900">
                    {d.date || "—"}
                  </p>
                </div>
              </div>

              {d.checkoutdate ? (
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Check-out
                  </p>
                  <p className="text-sm font-black text-gray-900">
                    {d.checkoutdate}
                  </p>
                </div>
              ) : (
                d.noOfPersons != null && (
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                      No. of Persons
                    </p>
                    <p className="text-xs font-black text-emerald-900">
                      {formatPersonCountLabel(d.noOfPersons)}
                    </p>
                  </div>
                )
              )}
            </div>

            <div className="relative -mx-4 my-3.5 border-t border-dashed border-[#cddbc5]">
              <span className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#f4f7f1] border border-[#dce6d5]" />
              <span className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#f4f7f1] border border-[#dce6d5]" />
            </div>

            <div className="grid grid-cols-5 items-center gap-2">
              <div className="col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {d.isStay
                    ? "Check-in Time"
                    : d.isOPD
                      ? "Start Time"
                      : "Start Time"}
                </p>
                <p className="text-base font-black text-[#263d21] mt-0.5">
                  {d.time || "—"}
                </p>
              </div>

              <div className="col-span-1 flex flex-col items-center justify-center text-[#4a7c2c]">
                <div className="w-7 h-7 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="col-span-2 text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {d.isStay ? "Check-out Time" : "End Time"}
                </p>
                <p className="text-base font-black text-[#263d21] mt-0.5">
                  {d.endTime || "—"}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Therapy / Doctor / Stay Metadata */}
          {(d.therapyName || d.isTherapy) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm flex items-start gap-3"
            >
              <div className="p-2 rounded-xl bg-[#f0fdf4] text-[#4a7c2c] shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Therapy Details
                </p>
                <p className="text-sm font-extrabold text-gray-900 mt-0.5 leading-snug">
                  {d.therapyName || "—"}
                </p>
                {d.therapyType && (
                  <p className="text-xs font-semibold text-[#4a7c2c] mt-1">
                    {d.therapyType}
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {d.doctorName && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm flex items-start gap-3"
            >
              <div className="p-2 rounded-xl bg-[#f0fdf4] text-[#263d21] shrink-0">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Consulting Doctor
                </p>
                <p className="text-sm font-extrabold text-gray-900 mt-0.5">
                  Dr. {d.doctorName}
                </p>
                {d.department && (
                  <p className="text-xs font-medium text-gray-500 mt-0.5">
                    {d.department}
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {d.isStay && d.expert && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Room Type
              </p>
              <p className="text-sm font-extrabold text-gray-900 mt-0.5">
                {d.expert}
              </p>
            </motion.div>
          )}

          {d.prep && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="bg-[#faf8f3] border border-[#e7dec9] rounded-2xl p-4"
            >
              <p className="text-[10px] font-black uppercase tracking-wider text-[#8b4513] mb-1">
                Preparation Note
              </p>
              <p className="text-xs font-medium text-gray-700 leading-relaxed italic">
                "{d.prep}"
              </p>
            </motion.div>
          )}

          {d.type === "order" && (
            <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase tracking-wider text-gray-500 mb-3">
                Shipping Progress
              </p>
              <Stepper activeStep={d.step} alternativeLabel>
                {SHIP_STEPS.map((label) => (
                  <Step key={label}>
                    <StepLabel>
                      <span className="text-[9px] font-bold uppercase text-[#263d21] tracking-wider">
                        {label}
                      </span>
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>
            </div>
          )}

          {Array.isArray(item?.familyMembers) && item.familyMembers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm space-y-2.5"
            >
              <p className="text-[10px] font-black uppercase tracking-wider text-[#4a7c2c]">
                Family Members ({item.familyMembers.length})
              </p>
              <div className="divide-y divide-gray-100">
                {item.familyMembers.map((member, idx) => (
                  <div
                    key={member?.familyMemberId || member?.id || idx}
                    className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-[#f0fdf4] border border-[#dcfce7] flex items-center justify-center shrink-0">
                        <UserRound className="w-3.5 h-3.5 text-[#4a7c2c]" />
                      </div>
                      <span className="text-xs font-bold text-gray-900 truncate">
                        {`${member?.firstName || ""} ${member?.lastName || ""}`.trim() ||
                          "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold text-gray-500">
                      {member?.age != null && <span>{member.age} yrs</span>}
                      {member?.gender && (
                        <span className="capitalize">{member.gender}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="shrink-0 bg-white/95 backdrop-blur-md border-t border-[#dce6d5] p-4 space-y-2.5">
          {restrictionMessage && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 text-[11px] font-medium text-amber-900 bg-amber-50/90 border border-amber-200/90 rounded-[6px] px-3 py-2 leading-snug"
            >
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{restrictionMessage}</span>
            </motion.div>
          )}

          <div className="flex gap-2.5">
            <motion.button
              type="button"
              disabled={cancelDisabled}
              whileHover={!cancelDisabled ? { y: -1 } : undefined}
              whileTap={!cancelDisabled ? { scale: 0.97 } : undefined}
              title={cancelDisabled ? getCancelReason() : undefined}
              onClick={() => setRefundDialogOpen(true)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-[6px] text-xs font-bold tracking-[0.01em] border transition-all ${
                cancelDisabled
                  ? "bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed"
                  : "bg-white hover:bg-rose-600 text-rose-700 hover:text-white border-rose-300 hover:border-rose-600 shadow-xs"
              }`}
            >
              <XCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Cancel Booking</span>
            </motion.button>

            <motion.button
              type="button"
              disabled={rescheduleDisabled}
              whileHover={!rescheduleDisabled ? { y: -1 } : undefined}
              whileTap={!rescheduleDisabled ? { scale: 0.97 } : undefined}
              title={rescheduleDisabled ? getRescheduleReason() : undefined}
              onClick={() => setRescheduleOpen(true)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-[6px] text-xs font-bold tracking-[0.01em] border transition-all ${
                rescheduleDisabled
                  ? "bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed"
                  : "bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border-[#4a7c2c]/60 text-white shadow-[0_2px_6px_rgba(38,61,33,0.22),inset_0_1px_0_rgba(255,255,255,0.14)]"
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
              <span>Reschedule Booking</span>
            </motion.button>
          </div>
        </div>
      </div>

      {refundDialogOpen && (
        <PaymentRefundDialog
          open={refundDialogOpen}
          onClose={() => setRefundDialogOpen(false)}
          onConfirm={() => {
            setRefundDialogOpen(false);
            onRescheduleSuccess?.();
            onClose?.();
          }}
          bookingData={item}
        />
      )}

      {rescheduleOpen &&
        (d.isOPD === true ? (
          <RescheduleAppointments
            open={rescheduleOpen}
            onClose={() => setRescheduleOpen(false)}
            bookingData={item}
            onSuccess={() => {
              setRescheduleOpen(false);
              onRescheduleSuccess?.();
              onClose?.();
            }}
            onRescheduleSuccess={() => {
              setRescheduleOpen(false);
              onRescheduleSuccess?.();
              onClose?.();
            }}
          />
        ) : (
          <RescheduleTherapy
            open={rescheduleOpen}
            onClose={() => setRescheduleOpen(false)}
            bookingData={item}
            onSuccess={() => {
              setRescheduleOpen(false);
              onRescheduleSuccess?.();
              onClose?.();
            }}
            onRescheduleSuccess={() => {
              setRescheduleOpen(false);
              onRescheduleSuccess?.();
              onClose?.();
            }}
          />
        ))}
    </Drawer>
  );
};

export default ActivityDetailsDrawer;
