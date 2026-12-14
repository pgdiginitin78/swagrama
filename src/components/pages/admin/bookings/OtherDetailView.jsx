import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Clock,
  IndianRupee,
  Info,
  MapPin,
  RotateCcw,
  Sparkles,
  Users,
  X,
  XCircle,
} from "lucide-react";
import PaymentRefundDialog from "../../dashboard/components/PaymentRefundDialog";
import RescheduleOtherBookings from "../../dashboard/components/RescheduleOtherBookings";
import { BookingStatusBadge } from "./BookingComponents";

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase() || "CM";

const formatDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const OtherDetailView = ({ selectedBooking, onClose, populateTable }) => {
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  if (!selectedBooking) return null;

  const status = selectedBooking.status || "Pending";
  const srcLower = String(selectedBooking?.bookingsource || "").toLowerCase();
  const isDisabled =
    selectedBooking?.isRefund === false ||
    srcLower.includes("ayurmitra") ||
    srcLower.includes("aayurmitra") ||
    selectedBooking?.bookingStatus === "Cancelled" ||
    selectedBooking?.status === "Cancelled" ||
    selectedBooking?.status === "Pending";

  const disabledHint = isDisabled
    ? "Actions are unavailable when booking is Pending, Cancelled, via Aayurmitra, or outside the 24-hour refund window."
    : "";

  const handleConfirmRefund = () => {
    setRefundDialogOpen(false);
    if (populateTable) populateTable();
  };

  return (
    <div className="flex flex-col h-full bg-[#f4f7f1]">
      <div className="bg-gradient-to-br from-[#0f1f0f] via-[#1c351b] to-[#263d21] p-3.5 sm:p-4 text-white shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#a3e635]/20 border border-[#a3e635]/40 text-[9.5px] font-black uppercase tracking-wider text-[#d9f99d]">
              <Users className="w-2.5 h-2.5" />
              <span>{selectedBooking.service || selectedBooking.paymentFor || "Community"}</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold text-white">
              #{selectedBooking.bookingId}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-[5px] bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#a3e635] text-[#0f1f0f] flex items-center justify-center text-xs font-black shrink-0">
            {getInitials(selectedBooking.customer)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-black text-white leading-snug truncate">
              {selectedBooking.customer || "Community Guest"}
            </h3>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {selectedBooking.city && (
                <span className="inline-flex items-center gap-1 text-[10.5px] text-white/75 font-medium">
                  <MapPin className="w-2.5 h-2.5 text-[#a3e635]" />
                  {selectedBooking.city}
                </span>
              )}
              <BookingStatusBadge status={status} />
            </div>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-2.5"
      >
        <div className="bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2 shadow-xs">
          <p className="text-[9.5px] font-black uppercase tracking-wider text-gray-400">
            Activity &amp; Schedule
          </p>

          <div className="p-2.5 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0]/70 flex items-start gap-2">
            <div className="w-7 h-7 rounded-[5px] bg-[#263d21] text-[#a3e635] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[9px] font-bold text-[#4a7c2c] uppercase">
                Activity / Program Name
              </p>
              <p className="text-[11px] font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.activityName || selectedBooking.service || "—"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <CalendarDays className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Visit Date
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {formatDate(selectedBooking.visitDate)}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Clock className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Time Window
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.checkIn || selectedBooking.checkOut
                  ? `${selectedBooking.checkIn || "—"} - ${selectedBooking.checkOut || "—"}`
                  : "—"}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase">
                Service Origin
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.service || "—"}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5 text-[#4a7c2c]" />
                City / Origin
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.city || "Swagrama"}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#dce6d5] rounded-xl p-3 shadow-xs">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <IndianRupee className="w-3 h-3 text-[#4a7c2c]" />
              Booking Contribution / Fee
            </span>
            <span className="text-sm font-black text-[#263d21]">
              ₹{Number(selectedBooking.amount ?? 0).toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {disabledHint && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium">
            <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>{disabledHint}</span>
          </div>
        )}
      </motion.div>

      <div className="p-3 bg-white border-t border-[#dce6d5] flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setRescheduleOpen(true)}
          className={`flex-1 h-8 px-3 rounded-[5px] text-[11px] font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 ${
            isDisabled
              ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed"
              : "bg-[#263d21] hover:bg-[#1a2c17] text-white"
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reschedule</span>
        </button>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setRefundDialogOpen(true)}
          className={`flex-1 h-8 px-3 rounded-[5px] text-[11px] font-extrabold border transition-colors inline-flex items-center justify-center gap-1.5 ${
            isDisabled
              ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed"
              : "bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-200"
          }`}
        >
          <XCircle className="w-3 h-3" />
          <span>Cancel</span>
        </button>
      </div>

      {refundDialogOpen && (
        <PaymentRefundDialog
          open={refundDialogOpen}
          onClose={() => setRefundDialogOpen(false)}
          onConfirm={handleConfirmRefund}
          bookingData={selectedBooking}
        />
      )}

      {rescheduleOpen && (
        <RescheduleOtherBookings
          open={rescheduleOpen}
          onClose={() => setRescheduleOpen(false)}
          bookingData={selectedBooking}
          onConfirm={() => setRescheduleOpen(false)}
          populateTable={populateTable}
        />
      )}
    </div>
  );
};

export default OtherDetailView;
