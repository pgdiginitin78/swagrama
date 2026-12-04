import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  CalendarDays,
  Clock,
  CreditCard,
  Globe,
  IndianRupee,
  Info,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Users,
  X,
  XCircle,
} from "lucide-react";
import PaymentRefundDialog from "../../dashboard/components/PaymentRefundDialog";
import RescheduleBookings from "../../dashboard/components/RescheduleBookings";
import {
  formatPersonCountLabel,
  getNatureOrYogaPersonCount,
} from "../../dashboard/utils/therapyDisplayUtils";
import {
  BookingPaymentBadge,
  BookingSourceBadge,
  BookingStatusBadge,
} from "./BookingComponents";

const formatSlotDate = (dateValue) => {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return String(dateValue);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatSlotClock = (rawTime) => {
  if (!rawTime) return "";
  const timePart = String(rawTime).includes("T")
    ? String(rawTime).split("T")[1]
    : String(rawTime);
  const parts = timePart.split(":");
  if (parts.length < 2) return String(rawTime);
  const h24 = parseInt(parts[0], 10);
  const mins = parts[1].slice(0, 2);
  if (isNaN(h24)) return String(rawTime);
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
};

const getTimeWindowMinutes = (slotDetails = []) => {
  if (!Array.isArray(slotDetails) || slotDetails.length === 0) return null;
  const starts = slotDetails
    .map((s) => new Date(s?.slotStartTime))
    .filter((d) => !isNaN(d.getTime()));
  const ends = slotDetails
    .map((s) => new Date(s?.slotEndTime))
    .filter((d) => !isNaN(d.getTime()));
  if (!starts.length || !ends.length) return null;
  const minStart = Math.min(...starts.map((d) => d.getTime()));
  const maxEnd = Math.max(...ends.map((d) => d.getTime()));
  const diffMins = Math.round((maxEnd - minStart) / 60000);
  return diffMins > 0 ? diffMins : null;
};

const TherapyDetailView = ({ selectedBooking, onClose, populateTable }) => {
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  if (!selectedBooking) return null;

  const rawStatus = (
    selectedBooking.status ||
    selectedBooking.bookingStatus ||
    "Pending"
  ).trim();

  const therapyBadge =
    selectedBooking.therapy ||
    selectedBooking.therapyType ||
    selectedBooking.serviceGroupName ||
    selectedBooking.serviceName;

  const patientDisplay =
    selectedBooking.customer || selectedBooking.patientName || "—";

  const serviceDisplay =
    selectedBooking.serviceName || selectedBooking.therapyName || "Therapy Session";

  const slotDetails = Array.isArray(selectedBooking.slotDetails)
    ? selectedBooking.slotDetails
    : [];
  const firstSlot = slotDetails[0];
  const lastSlot = slotDetails[slotDetails.length - 1];

  const dateDisplay =
    selectedBooking.date ||
    formatSlotDate(
      firstSlot?.slotDate || selectedBooking.fromDate || selectedBooking.toDate
    );

  const timeDisplay =
    selectedBooking.time ||
    (firstSlot?.slotStartTime
      ? [
          formatSlotClock(firstSlot.slotStartTime),
          formatSlotClock(lastSlot?.slotEndTime || firstSlot?.slotEndTime),
        ]
          .filter(Boolean)
          .join(" - ")
      : "");

  const rawDuration =
    selectedBooking.duration ?? selectedBooking.serviceDuration ?? null;
  const computedMins = getTimeWindowMinutes(slotDetails);
  const durationDisplay =
    rawDuration != null && rawDuration !== ""
      ? /^\d+$/.test(String(rawDuration).trim())
        ? `${String(rawDuration).trim()} Min`
        : String(rawDuration).trim()
      : computedMins
        ? `${computedMins} Min`
        : "—";

  const categoryValue =
    selectedBooking.intensity ||
    selectedBooking.therapyType ||
    selectedBooking.serviceCategory ||
    selectedBooking.serviceGroupName ||
    "—";

  const descriptionDisplay =
    selectedBooking.detail ||
    selectedBooking.description ||
    selectedBooking.serviceGroupName ||
    "No detailed clinical notes recorded.";

  const facilityDisplay =
    selectedBooking.facility || selectedBooking.roomName || "Assigned On-Site";

  const doctorDisplay =
    selectedBooking.doctor || selectedBooking.doctorName || "Not Assigned";

  const amountVal =
    selectedBooking.totalAmount ?? selectedBooking.amount ?? 0;

  const noOfPersons = getNatureOrYogaPersonCount(selectedBooking);
  const sourceVal =
    selectedBooking.bookingsource || selectedBooking.bookingSource || "Swagrama Web";
  const srcLower = String(sourceVal).toLowerCase();
  const isExternal = srcLower.includes("app") || srcLower.includes("ayurmitra");
  const isCancelled =
    rawStatus.toLowerCase() === "cancelled" ||
    rawStatus.toLowerCase() === "canceled";

  const disableReschedule =
    selectedBooking?.isCancelBooking === false ||
    selectedBooking?.isCancelBooking === null ||
    isExternal ||
    isCancelled;

  const disableCancel =
    selectedBooking?.isRefund === false ||
    selectedBooking?.isCancelBooking === null ||
    isExternal ||
    isCancelled;

  const policyMessage = isCancelled
    ? "This therapy booking is already cancelled."
    : isExternal
      ? `Booked via ${sourceVal} — rescheduling or refunds are managed externally.`
      : selectedBooking?.isCancelBooking === false
        ? "Rescheduling closes 24 hours prior to the scheduled therapy slot."
        : selectedBooking?.isRefund === false
          ? "Refund window expired or payment is ineligible for online refund."
          : "";

  const handleConfirmRefund = () => {
    setRefundDialogOpen(false);
    if (populateTable) populateTable();
  };

  return (
    <div className="flex flex-col h-full bg-[#f4f7f1]">
      <div className="relative bg-gradient-to-br from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white shrink-0 overflow-hidden">
        {selectedBooking.image && (
          <img
            src={selectedBooking.image}
            alt={serviceDisplay}
            className="w-full h-36 object-cover opacity-35"
          />
        )}
        <div
          className={`${
            selectedBooking.image
              ? "absolute inset-0 bg-gradient-to-t from-[#0f1f0f] via-[#0f1f0f]/60 to-black/30 p-5 flex flex-col justify-between"
              : "p-5 space-y-3"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {therapyBadge && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#a3e635]/20 border border-[#a3e635]/40 text-[10px] font-black uppercase tracking-wider text-[#d9f99d]">
                  {therapyBadge}
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold text-white">
                #{selectedBooking.bookingId}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-[6px] bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h3 className="text-base font-black text-white leading-snug">
              {serviceDisplay}
            </h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-xs text-[#bef264] font-bold">
                {patientDisplay}
              </span>
              <BookingStatusBadge status={rawStatus} />
            </div>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex-1 overflow-y-auto p-5 space-y-4"
      >
        <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-3 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            Session Metadata
          </p>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <CalendarDays className="w-3 h-3 text-[#4a7c2c]" />
                Date
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-1">
                {dateDisplay || "—"}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#4a7c2c]" />
                Time / Duration
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-1">
                {timeDisplay || durationDisplay}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Stethoscope className="w-3 h-3 text-[#4a7c2c]" />
                Doctor
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-1">
                {doctorDisplay}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Building2 className="w-3 h-3 text-[#4a7c2c]" />
                Room / Facility
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-1">
                {facilityDisplay}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0]/70">
              <p className="text-[10px] font-bold text-[#4a7c2c] uppercase flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Therapy Type
              </p>
              <p className="font-extrabold text-[#263d21] mt-1">
                {categoryValue}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0]/70">
              <p className="text-[10px] font-bold text-[#4a7c2c] uppercase flex items-center gap-1">
                <Users className="w-3 h-3" />
                {noOfPersons != null ? "Persons" : "Duration"}
              </p>
              <p className="font-extrabold text-[#263d21] mt-1">
                {noOfPersons != null
                  ? formatPersonCountLabel(noOfPersons)
                  : durationDisplay}
              </p>
            </div>
          </div>
        </div>

        {slotDetails.length > 0 && (
          <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                Scheduled Slots
              </p>
              <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] font-bold text-[#263d21]">
                {slotDetails.length} slot(s)
              </span>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {slotDetails.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#f8faf6] border border-[#e6ede0] text-xs"
                >
                  <span className="font-bold text-[#0f1f0f]">
                    {formatSlotDate(s.slotDate)}
                  </span>
                  <span className="font-semibold text-[#4a7c2c]">
                    {formatSlotClock(s.slotStartTime)} - {formatSlotClock(s.slotEndTime)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-2 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            Therapy Overview
          </p>
          <p className="text-xs font-medium text-[#2c3a2c] leading-relaxed">
            {descriptionDisplay}
          </p>
        </div>

        <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-3 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            Payment &amp; Source
          </p>
          <div className="flex items-center justify-between py-2 border-b border-[#eff4eb] text-xs">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-[#4a7c2c]" />
              Total Amount
            </span>
            <span className="text-base font-black text-[#263d21]">
              ₹{Number(amountVal).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-[#eff4eb] text-xs">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#4a7c2c]" />
              Payment Status
            </span>
            <BookingPaymentBadge status={selectedBooking.paymentStatus} />
          </div>
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#4a7c2c]" />
              Source
            </span>
            <BookingSourceBadge source={sourceVal} />
          </div>
        </div>

        {policyMessage && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{policyMessage}</span>
          </div>
        )}
      </motion.div>

      <div className="p-4 bg-white border-t border-[#dce6d5] flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          disabled={disableReschedule}
          onClick={() => setRescheduleOpen(true)}
          className={`flex-1 h-10 px-4 rounded-[6px] text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 ${
            disableReschedule
              ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed"
              : "bg-[#263d21] hover:bg-[#1a2c17] text-white"
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reschedule</span>
        </button>

        <button
          type="button"
          disabled={disableCancel}
          onClick={() => setRefundDialogOpen(true)}
          className={`flex-1 h-10 px-4 rounded-[6px] text-xs font-extrabold border transition-colors inline-flex items-center justify-center gap-1.5 ${
            disableCancel
              ? "bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed"
              : "bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-200"
          }`}
        >
          <XCircle className="w-3.5 h-3.5" />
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
        <RescheduleBookings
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

export default TherapyDetailView;
