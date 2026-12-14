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
  Stethoscope,
  X,
  XCircle,
} from "lucide-react";
import PaymentRefundDialog from "../../dashboard/components/PaymentRefundDialog";
import RescheduleAppointments from "../../dashboard/RescheduleAppointments";
import {
  BookingPaymentBadge,
  BookingSourceBadge,
  BookingStatusBadge,
} from "./BookingComponents";

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase() || "PT";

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

const OPDDetailView = ({ selectedBooking, onClose, onRescheduleSuccess }) => {
  const [openCancelModal, setOpenCancelModal] = useState(false);
  const [openRescheduleModal, setOpenRescheduleModal] = useState(false);

  if (!selectedBooking) return null;

  const status = selectedBooking.status?.trim();
  const patientId = selectedBooking.userId ?? selectedBooking.appointmnetId;
  const originLower = String(selectedBooking?.origin || "").toLowerCase();
  const isNonWeb = originLower !== "web" && !originLower.includes("web");
  const isFree = Number(selectedBooking?.amount ?? 0) === 0;
  const actionDisabled = isNonWeb || isFree;

  const disabledReason = isNonWeb
    ? `Booked via ${selectedBooking?.origin || "external app"} — changes are managed outside web.`
    : isFree
      ? "₹0 follow-up appointments cannot be cancelled/rescheduled via refund gateway."
      : "";

  const handleConfirmRefund = () => {
    setOpenCancelModal(false);
    if (onRescheduleSuccess) onRescheduleSuccess();
  };

  return (
    <div className="flex flex-col h-full bg-[#f4f7f1]">
      <div className="bg-gradient-to-br from-[#0f1f0f] via-[#1c351b] to-[#263d21] p-3.5 sm:p-4 text-white shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-[#a3e635]/20 border border-[#a3e635]/40 text-[9.5px] font-black uppercase tracking-wider text-[#d9f99d]">
              OPD Consultation
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold text-white">
              #{selectedBooking.appointmnetId}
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
              {selectedBooking.customer || "Patient"}
            </h3>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {patientId != null && (
                <span className="text-[10.5px] font-semibold text-white/75">
                  Patient ID: {patientId}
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
            Schedule &amp; Clinical Details
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <CalendarDays className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Date
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {formatDate(selectedBooking.appointmentDate)}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Clock className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Time Slot
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.slotTime || "—"}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Stethoscope className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Doctor
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.doctorName ? `Dr. ${selectedBooking.doctorName}` : "Not Assigned"}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#f8faf6] border border-[#e6ede0]">
              <p className="text-[9px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <Building2 className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Department
              </p>
              <p className="font-extrabold text-[#0f1f0f] mt-0.5">
                {selectedBooking.departmentName || "Ayurveda"}
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0]/70 flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#263d21]">Service Type</span>
            <span className="text-[11px] font-black text-[#0f1f0f]">
              {selectedBooking.service || "Consultation"}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2 shadow-xs">
          <p className="text-[9.5px] font-black uppercase tracking-wider text-gray-400">
            Payment &amp; Channel
          </p>
          <div className="flex items-center justify-between py-1.5 border-b border-[#eff4eb] text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <IndianRupee className="w-3 h-3 text-[#4a7c2c]" />
              Consultation Fee
            </span>
            <span className="text-sm font-black text-[#263d21]">
              ₹{Number(selectedBooking.amount ?? 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-[#eff4eb] text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <CreditCard className="w-3 h-3 text-[#4a7c2c]" />
              Payment Status
            </span>
            <BookingPaymentBadge status={selectedBooking.paymentStatus} />
          </div>
          <div className="flex items-center justify-between pt-0.5 text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-[#4a7c2c]" />
              Booking Source
            </span>
            <BookingSourceBadge source={selectedBooking.origin} />
          </div>
        </div>

        {disabledReason && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium">
            <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>{disabledReason}</span>
          </div>
        )}
      </motion.div>

      <div className="p-3 bg-white border-t border-[#dce6d5] flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={actionDisabled}
          onClick={() => setOpenCancelModal(true)}
          className={`flex-1 h-8 px-3 rounded-[5px] text-[11px] font-extrabold border transition-colors inline-flex items-center justify-center gap-1.5 ${
            actionDisabled
              ? "bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed"
              : "bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-200"
          }`}
        >
          <XCircle className="w-3 h-3" />
          <span>Cancel</span>
        </button>

        <button
          type="button"
          disabled={actionDisabled}
          onClick={() => setOpenRescheduleModal(true)}
          className={`flex-1 h-8 px-3 rounded-[5px] text-[11px] font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 ${
            actionDisabled
              ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed"
              : "bg-[#263d21] hover:bg-[#1a2c17] text-white"
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reschedule</span>
        </button>
      </div>

      {openCancelModal && (
        <PaymentRefundDialog
          open={openCancelModal}
          onClose={() => setOpenCancelModal(false)}
          onConfirm={handleConfirmRefund}
          bookingData={selectedBooking}
        />
      )}

      {openRescheduleModal && (
        <RescheduleAppointments
          open={openRescheduleModal}
          onClose={() => setOpenRescheduleModal(false)}
          bookingData={selectedBooking}
          onSuccess={onRescheduleSuccess}
          onRescheduleSuccess={onRescheduleSuccess}
        />
      )}
    </div>
  );
};

export default OPDDetailView;
