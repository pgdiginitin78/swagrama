import React from "react";
import { motion } from "framer-motion";
import { AccessTime as TimeIcon } from "@mui/icons-material";
import { ArrowRight, CalendarDays } from "lucide-react";
import MaleIcon from "../../../../assets/3d_male_avatar.webp";
import FemaleIcon from "../../../../assets/3d_female_avatar.webp";
import { StatusBadge } from "./ActivityCard";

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

const formatDate = (dateStr) => {
  if (!dateStr) return "";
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
  return String(dateStr);
};

const GroupedPersonCard = ({ group, onOpenModal, index = 0 }) => {
  const { userName, gender, department, type, items = [] } = group;
  const isFemale = String(gender || "").toLowerCase().startsWith("f");
  const avatar = isFemale ? FemaleIcon : MaleIcon;
  const count = items.length;

  const latestItem = items[0] || {};
  const latestHeadline =
    latestItem.therapyName ||
    latestItem.title ||
    (latestItem.doctorName ? `Dr. ${latestItem.doctorName}` : null) ||
    department ||
    type ||
    "Wellness Session";
  const latestDate = formatDate(
    latestItem.date || latestItem.Date || latestItem.appointmentDate
  );
  const latestTime = formatTime(
    latestItem.startTime ||
      latestItem.StartTime ||
      latestItem.time ||
      latestItem.total
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onOpenModal && onOpenModal(group)}
      className="flex flex-col justify-between h-full p-4 bg-white border border-gray-200/80 hover:border-[#4a7c2c]/55 hover:shadow-lg hover:shadow-emerald-950/5 rounded-2xl cursor-pointer transition-all duration-200 min-w-0 group"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-xl shrink-0 flex items-center justify-center bg-[#f0fdf4] border border-[#dcfce7]">
              <img
                src={avatar}
                alt={userName}
                className="w-8 h-8 object-cover rounded-full"
              />
            </div>
            <span className="px-2 py-0.5 rounded-[6px] bg-stone-100 text-stone-700 text-[10px] font-bold whitespace-nowrap">
              {count} {count === 1 ? "Session" : "Sessions"}
            </span>
          </div>

          <StatusBadge status="Completed" />
        </div>

        <div className="mb-3 min-w-0 space-y-1">
          <p className="text-sm font-extrabold text-gray-900 leading-tight truncate group-hover:text-[#263d21] transition-colors">
            {userName}
          </p>
          <p className="text-[11px] text-gray-500 font-medium truncate">
            Latest: {String(latestHeadline).trim()}
          </p>
        </div>
      </div>

      <div className="space-y-3 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-gray-500 gap-2">
          <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-gray-600">
            <CalendarDays className="w-3.5 h-3.5 text-[#4a7c2c] shrink-0" />
            <span className="truncate">{latestDate || "—"}</span>
          </span>
          {latestTime && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 shrink-0">
              <TimeIcon sx={{ fontSize: 13, color: "#4a7c2c" }} />
              {latestTime}
            </span>
          )}
        </div>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={(e) => {
            e.stopPropagation();
            if (onOpenModal) onOpenModal(group);
          }}
          className="w-full h-9 px-3.5 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold tracking-[0.01em] shadow-[0_2px_6px_rgba(38,61,33,0.18),inset_0_1px_0_rgba(255,255,255,0.14)] inline-flex items-center justify-center gap-1.5 transition-all"
        >
          <span>View History ({count})</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 transition-transform" />
        </motion.button>
      </div>
    </motion.div>
  );
};

export default GroupedPersonCard;
