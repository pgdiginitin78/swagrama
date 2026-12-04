import React from "react";
import { Laptop, Smartphone, Globe, X } from "lucide-react";
import { AdminShimmer } from "../dashboard/AdminDashboardSkeleton";

export const BookingStatusBadge = ({ status }) => {
  const raw = String(status || "Pending").trim();
  const key = raw.toLowerCase();

  const cls =
    key === "confirmed" || key === "booked" || key === "success" || key === "completed"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : key === "check-in" || key === "check in"
        ? "bg-[#263d21] text-white border-[#263d21]"
        : key === "check-out" || key === "check out"
          ? "bg-teal-50 text-teal-700 border-teal-200"
          : key === "pending"
            ? "bg-amber-50 text-amber-700 border-amber-200"
            : key === "cancelled" || key === "canceled" || key === "failed"
              ? "bg-rose-50 text-rose-700 border-rose-200"
              : "bg-stone-100 text-stone-700 border-stone-200";

  const dot =
    key === "confirmed" || key === "booked" || key === "success" || key === "completed"
      ? "bg-emerald-500"
      : key === "check-in" || key === "check in"
        ? "bg-[#a3e635]"
        : key === "check-out" || key === "check out"
          ? "bg-teal-500"
          : key === "pending"
            ? "bg-amber-500"
            : key === "cancelled" || key === "canceled" || key === "failed"
              ? "bg-rose-500"
              : "bg-stone-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap ${cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
      <span>{raw}</span>
    </span>
  );
};

export const BookingPaymentBadge = ({ status }) => {
  const raw = String(status || "Pending").trim();
  const key = raw.toLowerCase();

  const cls =
    key === "success" || key === "paid"
      ? "bg-[#f0fdf4] text-[#263d21] border-[#bbf7d0]"
      : key === "failed" || key === "failure"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : key === "refunded"
          ? "bg-sky-50 text-sky-700 border-sky-200"
          : "bg-amber-50 text-amber-800 border-amber-200";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-[6px] border text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap ${cls}`}
    >
      {raw}
    </span>
  );
};

export const BookingSourceBadge = ({ source }) => {
  const raw = String(source || "Swagrama Web").trim();
  const key = raw.toLowerCase();

  if (key.includes("app")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-bold">
        <Smartphone className="w-3 h-3" />
        <span>App</span>
      </span>
    );
  }
  if (key.includes("ayurmitra") || key.includes("aayurmitra")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
        <Laptop className="w-3 h-3" />
        <span>Aayurmitra</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#f4f8f1] border border-[#dce6d5] text-[#263d21] text-[10px] font-bold">
      <Globe className="w-3 h-3 text-[#4a7c2c]" />
      <span>{raw || "Web"}</span>
    </span>
  );
};

export const ActiveFilterChips = ({ chips, onRemove }) => {
  if (!chips?.length) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap pt-1">
      <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
        Active Filters:
      </span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onRemove(chip.key)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#f0fdf4] border border-[#bbf7d0] text-[11px] font-bold text-[#263d21] hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 transition-colors"
        >
          <span>{chip.label}</span>
          <X className="w-3 h-3" />
        </button>
      ))}
    </div>
  );
};

export const BookingTableSkeleton = () => (
  <div className="space-y-3">
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <AdminShimmer key={i} className="h-12 w-full rounded-xl" />
    ))}
  </div>
);

export const StatusBadge = BookingStatusBadge;
export const PaymentStatusBadge = BookingPaymentBadge;
export const OriginBadge = BookingSourceBadge;
export const EmptyDetailView = () => null;
