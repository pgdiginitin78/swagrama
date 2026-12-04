import React from "react";
import { motion } from "framer-motion";
import {
  AccessTime as TimeIcon,
  LocalShipping as ShippingIcon,
} from "@mui/icons-material";
import { ArrowRight, CalendarDays, Users, UserRound } from "lucide-react";
import TherapyIcon from "../../../../assets/TherapyIcon.svg";
import MaleIcon from "../../../../assets/3d_male_avatar.webp";
import FemaleIcon from "../../../../assets/3d_female_avatar.webp";
import BedRoomIcon from "../../../assets/bedRoomIcon.svg";
import {
  formatPersonCountLabel,
  getNatureOrYogaPersonCount,
} from "../utils/therapyDisplayUtils";

export const StatusBadge = ({ status }) => {
  const normalized = String(status || "").toLowerCase();
  const isActive =
    normalized === "upcoming" ||
    normalized === "in transit" ||
    normalized === "today";
  const isCompleted = normalized === "completed";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
        isActive
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
          : isCompleted
            ? "bg-stone-100 text-stone-700 border border-stone-200"
            : "bg-gray-100 text-gray-500 border border-gray-200"
      }`}
    >
      {isActive && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
      )}
      {status}
    </span>
  );
};

const formatTime = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return timeStr || "";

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

const parseDateParts = (rawDate) => {
  if (!rawDate) {
    return { formatted: "—", month: "—", day: "--" };
  }
  try {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      return {
        formatted: d.toLocaleDateString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        }),
        month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
        day: String(d.getDate()).padStart(2, "0"),
      };
    }
  } catch {
    // fallback
  }
  return { formatted: String(rawDate), month: "DATE", day: "--" };
};

const formatCategoryLabel = (type, department) => {
  const lower = String(type || "").toLowerCase();
  if (lower.includes("therapy")) return "Therapy";
  if (lower === "opd") {
    return department ? `OPD · ${department}` : "OPD Consultation";
  }
  if (lower === "stay") return "Wellness Stay";
  if (lower === "order") return "E-Shop Order";
  return type || "Activity";
};

const getActivityDisplayData = (data) => {
  if (!data) return null;

  const lowerType = data.type?.toLowerCase() || "";
  const isTherapy = lowerType.includes("therapy");
  const isOpd = lowerType === "opd";

  const patientName =
    data.userName || data.patientName || data.name || "Member";

  const headline = isTherapy
    ? data.therapyName || data.title || patientName
    : isOpd
      ? data.doctorName
        ? `Dr. ${data.doctorName}`
        : data.title || data.department || patientName
      : data.title || data.name || data.doctorName || patientName;

  const startTime = formatTime(data.startTime || data.time || data.total);
  const endTime = formatTime(data.endTime);
  const amountNum = Number(data.amount ?? data.totalAmount ?? 0);
  const dateParts = parseDateParts(data.date);

  return {
    id: data.bookingId || data.id || "N/A",
    headline: String(headline).trim(),
    patientName: String(patientName).trim(),
    categoryLabel: formatCategoryLabel(data.type, data.department),
    therapyType: data.therapyType || data.TherapyType || null,
    date: dateParts.formatted,
    month: dateParts.month,
    day: dateParts.day,
    timeRange:
      startTime && endTime
        ? `${startTime} – ${endTime}`
        : startTime || "Scheduled",
    type: lowerType,
    status: data.status,
    gender: data.gender || data.userGender || "male",
    amount: Number.isFinite(amountNum) && amountNum > 0 ? amountNum : null,
    noOfPersons: getNatureOrYogaPersonCount(data),
  };
};

const ActivityVisual = ({ displayData }) => {
  const iconStyle = displayData.type.includes("therapy")
    ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
    : displayData.type === "order"
      ? "bg-amber-50 text-amber-700 border-amber-200/80"
      : displayData.type === "stay"
        ? "bg-lime-50 text-[#3f6b24] border-lime-200/80"
        : "bg-[#f0fdf4] border-[#dcfce7]";

  return (
    <div
      className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center overflow-hidden border ${iconStyle}`}
    >
      {displayData.type.includes("therapy") ? (
        <img src={TherapyIcon} alt="Therapy" className="w-6 h-6" />
      ) : displayData.type === "order" ? (
        <ShippingIcon sx={{ fontSize: 18 }} />
      ) : displayData.type === "stay" ? (
        <img src={BedRoomIcon} alt="Stay" className="w-6 h-6" />
      ) : (
        <img
          src={
            displayData.gender?.toLowerCase() === "female"
              ? FemaleIcon
              : MaleIcon
          }
          alt={displayData.patientName}
          className="w-8 h-8 object-cover rounded-full"
        />
      )}
    </div>
  );
};

const ActivityCard = ({ data, onClick, variant = "grid", index = 0 }) => {
  const displayData = getActivityDisplayData(data);
  if (!displayData) return null;

  const enterDelay = Math.min(index * 0.04, 0.24);
  const topAccent = displayData.type.includes("therapy")
    ? "border-t-[#4a7c2c]"
    : displayData.type === "opd"
      ? "border-t-[#263d21]"
      : "border-t-amber-500";

  if (variant === "timeline") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.26,
          delay: enterDelay,
          ease: [0.22, 1, 0.36, 1],
        }}
        whileHover={{ x: 3 }}
        whileTap={{ scale: 0.992 }}
        onClick={() => onClick(data)}
        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-3.5 sm:p-4 bg-white border border-gray-200/85 hover:border-[#4a7c2c]/60 hover:shadow-md hover:shadow-emerald-950/5 rounded-2xl cursor-pointer transition-all duration-200"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f7f1] border border-[#dce6d5] flex flex-col items-center justify-center shrink-0 group-hover:bg-[#edf5e8] transition-colors">
            <span className="text-[9px] font-black tracking-wider text-[#4a7c2c] leading-none">
              {displayData.month}
            </span>
            <span className="text-base font-black text-[#263d21] leading-tight mt-0.5">
              {displayData.day}
            </span>
          </div>

          <ActivityVisual displayData={displayData} />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-[6px] bg-stone-100 text-stone-700 text-[10px] font-bold">
                {displayData.categoryLabel}
              </span>
              {displayData.noOfPersons != null && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  <Users className="w-2.5 h-2.5" />
                  {formatPersonCountLabel(displayData.noOfPersons)}
                </span>
              )}
            </div>

            <h3 className="text-sm font-extrabold text-gray-900 truncate group-hover:text-[#263d21] transition-colors">
              {displayData.headline}
            </h3>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 font-medium">
              <span className="inline-flex items-center gap-1 text-gray-700 font-semibold">
                <UserRound className="w-3 h-3 text-[#4a7c2c]" />
                {displayData.patientName}
              </span>
              <span className="inline-flex items-center gap-1">
                <TimeIcon sx={{ fontSize: 13, color: "#4a7c2c" }} />
                {displayData.timeRange}
              </span>
            </div>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
          <div className="flex items-center gap-2">
            {displayData.amount != null && (
              <span className="font-extrabold text-[#263d21] bg-[#f0fdf4] border border-[#dcfce7] px-2.5 py-0.5 rounded-[6px] text-xs">
                ₹{displayData.amount.toLocaleString("en-IN")}
              </span>
            )}
            <StatusBadge status={displayData.status} />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClick(data);
            }}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#f4f8f1] border border-[#d6e4cc] text-[11px] font-bold text-[#263d21] group-hover:bg-[#263d21] group-hover:text-white group-hover:border-[#263d21] shadow-xs transition-all"
          >
            <span>Open Details</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: enterDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onClick(data)}
      className={`group relative flex flex-col justify-between p-4 bg-white border border-gray-200/80 border-t-4 ${topAccent} hover:border-[#4a7c2c]/55 hover:shadow-lg hover:shadow-emerald-950/5 rounded-2xl cursor-pointer transition-all duration-200 min-w-0`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ActivityVisual displayData={displayData} />
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-stone-100 text-stone-700 text-[10px] font-bold truncate max-w-[140px]">
                {displayData.categoryLabel}
              </span>
              {displayData.noOfPersons != null && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  <Users className="w-2.5 h-2.5" />
                  {formatPersonCountLabel(displayData.noOfPersons)}
                </span>
              )}
            </div>
          </div>

          <StatusBadge status={displayData.status} />
        </div>

        <div className="space-y-1.5 mb-3">
          <h3 className="text-sm font-extrabold text-gray-900 leading-snug line-clamp-2 group-hover:text-[#263d21] transition-colors">
            {displayData.headline}
          </h3>

          <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate font-medium">
              <UserRound className="w-3.5 h-3.5 text-[#4a7c2c] shrink-0" />
              <span className="truncate">{displayData.patientName}</span>
            </span>
            {displayData.amount != null && (
              <span className="shrink-0 font-extrabold text-[#263d21] bg-[#f0fdf4] border border-[#dcfce7] px-2 py-0.5 rounded-[6px] text-[11px]">
                ₹{displayData.amount.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-100 gap-2">
        <div className="flex items-center gap-3 text-gray-500 min-w-0">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-700 shrink-0">
            <CalendarDays className="w-3.5 h-3.5 text-[#4a7c2c]" />
            {displayData.date}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 truncate">
            <TimeIcon sx={{ fontSize: 13, color: "#4a7c2c", flexShrink: 0 }} />
            <span className="truncate">{displayData.timeRange}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick(data);
          }}
          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[6px] bg-[#f4f8f1] border border-[#d6e4cc] text-[11px] font-bold text-[#263d21] group-hover:bg-[#263d21] group-hover:text-white group-hover:border-[#263d21] shadow-xs transition-all shrink-0"
        >
          <span>View</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </motion.div>
  );
};

export default ActivityCard;
