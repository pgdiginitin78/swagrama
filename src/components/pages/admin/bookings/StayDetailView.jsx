import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BedDouble,
  CalendarRange,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  Hotel,
  IndianRupee,
  LogIn,
  LogOut,
  PawPrint,
  Stethoscope,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { UpdateStayCheckInOut } from "../../../../services/adminDashboard/AdminDashboardServices";
import { errorAlert, successAlert } from "../../../common/toast/CustomToast";
import PaymentRefundDialog from "../../dashboard/components/PaymentRefundDialog";
import {
  BookingPaymentBadge,
  BookingSourceBadge,
  BookingStatusBadge,
} from "./BookingComponents";

const formatDateOnly = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const StayDetailView = ({ selectedBooking, onClose, onSuccess }) => {
  const [openCancelModal, setOpenCancelModal] = useState(false);

  if (!selectedBooking) return null;

  const bookingStatus = selectedBooking.bookingStatus || "Pending";
  const financialStatus = selectedBooking.financials || "Pending";

  const handleConfirmRefund = () => {
    setOpenCancelModal(false);
    if (onSuccess) onSuccess();
  };

  const handleCheckInOut = (bookingId) => {
    UpdateStayCheckInOut(bookingId, 5)
      .then((res) => {
        successAlert(res?.data?.message || "Stay status updated.");
        if (onSuccess) onSuccess();
      })
      .catch(() => errorAlert("Unable to update check-in/out status."));
  };

  return (
    <div className="flex flex-col h-full bg-[#f4f7f1]">
      <div className="relative bg-gradient-to-br from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white shrink-0 overflow-hidden">
        {selectedBooking?.images && (
          <img
            src={selectedBooking.images}
            alt={selectedBooking.room || "Room"}
            className="w-full h-32 object-cover opacity-40"
          />
        )}
        <div
          className={`${
            selectedBooking?.images
              ? "absolute inset-0 bg-gradient-to-t from-[#0f1f0f] via-[#0f1f0f]/60 to-black/30 p-3.5 sm:p-4 flex flex-col justify-between"
              : "p-3.5 sm:p-4 space-y-2"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#a3e635]/20 border border-[#a3e635]/40 text-[9.5px] font-black uppercase tracking-wider text-[#d9f99d]">
                <Hotel className="w-2.5 h-2.5" />
                <span>{selectedBooking.room || "Wellness Stay"}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[9.5px] font-bold text-white">
                #{selectedBooking.bookingId}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-[5px] bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <h3 className="text-sm font-black text-white leading-snug">
              {selectedBooking.customer || "Guest"}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              {selectedBooking.patientId != null && (
                <span className="text-[10.5px] font-semibold text-white/75">
                  Patient ID: {selectedBooking.patientId}
                </span>
              )}
              <BookingStatusBadge status={bookingStatus} />
              <BookingPaymentBadge status={financialStatus} />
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
          <div className="flex items-center justify-between">
            <p className="text-[9.5px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <CalendarRange className="w-3 h-3 text-[#4a7c2c]" />
              Stay Period
            </p>
            {selectedBooking.daysRemaining && (
              <span className="px-2 py-0.5 rounded-full bg-[#263d21] text-[#d9f99d] text-[9.5px] font-extrabold">
                {selectedBooking.daysRemaining}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0]/70">
              <p className="text-[9px] font-bold text-[#4a7c2c] uppercase flex items-center gap-1">
                <LogIn className="w-2.5 h-2.5" />
                Check-In
              </p>
              <p className="font-black text-[#0f1f0f] mt-0.5">
                {formatDateOnly(selectedBooking.checkInDate)}
              </p>
              {selectedBooking.checkInTime && (
                <p className="text-[10px] font-semibold text-[#263d21] mt-0.5 flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {String(selectedBooking.checkInTime).slice(0, 5)}
                </p>
              )}
            </div>

            <div className="p-2 rounded-lg bg-[#faf8f3] border border-[#dce6d5]">
              <p className="text-[9px] font-bold text-rose-600 uppercase flex items-center gap-1">
                <LogOut className="w-2.5 h-2.5" />
                Check-Out
              </p>
              <p className="font-black text-[#0f1f0f] mt-0.5">
                {formatDateOnly(selectedBooking.checkOutDate)}
              </p>
              {selectedBooking.checkoutTime && (
                <p className="text-[10px] font-semibold text-gray-600 mt-0.5 flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {String(selectedBooking.checkoutTime).slice(0, 5)}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2 shadow-xs">
          <p className="text-[9.5px] font-black uppercase tracking-wider text-gray-400">
            Room &amp; Guest Preferences
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div
              className={`p-2 rounded-lg border flex items-center gap-2 ${
                selectedBooking.petFriendly
                  ? "bg-[#f0fdf4] border-[#bbf7d0]"
                  : "bg-[#f8faf6] border-[#e6ede0]"
              }`}
            >
              <div className="w-7 h-7 rounded-[5px] bg-white border border-[#dce6d5] flex items-center justify-center shrink-0">
                <PawPrint
                  className={`w-3.5 h-3.5 ${
                    selectedBooking.petFriendly ? "text-[#4a7c2c]" : "text-gray-400"
                  }`}
                />
              </div>
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase">
                  Pet Policy
                </p>
                <p className="font-extrabold text-[#0f1f0f]">
                  {selectedBooking.petFriendly ? "Pet Allowed" : "No Pets"}
                </p>
              </div>
            </div>

            <div
              className={`p-2 rounded-lg border flex items-center gap-2 ${
                selectedBooking.twinsharing
                  ? "bg-[#f0fdf4] border-[#bbf7d0]"
                  : "bg-[#f8faf6] border-[#e6ede0]"
              }`}
            >
              <div className="w-7 h-7 rounded-[5px] bg-white border border-[#dce6d5] flex items-center justify-center shrink-0">
                <BedDouble
                  className={`w-3.5 h-3.5 ${
                    selectedBooking.twinsharing ? "text-[#4a7c2c]" : "text-gray-500"
                  }`}
                />
              </div>
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase">
                  Occupancy
                </p>
                <p className="font-extrabold text-[#0f1f0f]">
                  {selectedBooking.twinsharing ? "Double / Twin" : "Single"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-[#eff4eb] text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <Stethoscope className="w-3 h-3 text-[#4a7c2c]" />
              Assigned Doctor
            </span>
            <span className="font-bold text-[#0f1f0f]">
              {selectedBooking.doctor || "Hospitality Team"}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-[#eff4eb] text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-[#4a7c2c]" />
              Booking Source
            </span>
            <BookingSourceBadge source={selectedBooking.bookingSource} />
          </div>
        </div>

        {Array.isArray(selectedBooking.familyMembers) &&
          selectedBooking.familyMembers.length > 0 && (
            <div className="bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2 shadow-xs">
              <p className="text-[9.5px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Users className="w-3 h-3 text-[#4a7c2c]" />
                Family &amp; Accompanying Guests ({selectedBooking.familyMembers.length})
              </p>
              <div className="divide-y divide-[#eff4eb]">
                {selectedBooking.familyMembers.map((member, idx) => (
                  <div
                    key={member.familyMemberId || idx}
                    className="py-1.5 flex items-center justify-between text-[11px]"
                  >
                    <span className="font-bold text-[#0f1f0f]">
                      {`${member.firstName || ""} ${member.lastName || ""}`.trim() ||
                        "Guest"}
                    </span>
                    <span className="text-[10px] text-gray-500 font-medium">
                      {[
                        member.age != null ? `${member.age} yrs` : "",
                        member.gender || "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        <div className="bg-white border border-[#dce6d5] rounded-xl p-3 space-y-2 shadow-xs">
          <p className="text-[9.5px] font-black uppercase tracking-wider text-gray-400">
            Financial Summary
          </p>
          <div className="flex items-center justify-between py-1.5 border-b border-[#eff4eb] text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <IndianRupee className="w-3 h-3 text-[#4a7c2c]" />
              Grand Total
            </span>
            <span className="text-sm font-black text-[#263d21]">
              {selectedBooking.amount != null
                ? `₹${Number(selectedBooking.amount).toLocaleString("en-IN")}`
                : "—"}
            </span>
          </div>
          <div className="flex items-center justify-between pt-0.5 text-[11px]">
            <span className="text-gray-500 font-semibold flex items-center gap-1.5">
              <CreditCard className="w-3 h-3 text-[#4a7c2c]" />
              Payment State
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[9.5px] font-extrabold text-[#263d21]">
              <CheckCircle2 className="w-2.5 h-2.5 text-[#4a7c2c]" />
              {selectedBooking.isRefund
                ? "Refund Eligible / Active"
                : financialStatus}
            </span>
          </div>
        </div>
      </motion.div>

      <div className="p-3 bg-white border-t border-[#dce6d5] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleCheckInOut(selectedBooking.bookingId)}
          className="flex-1 h-8 px-3 rounded-[5px] bg-[#263d21] hover:bg-[#1a2c17] text-white text-[11px] font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
        >
          {financialStatus === "Pending" ? (
            <>
              <LogIn className="w-3 h-3" />
              <span>Check-In</span>
            </>
          ) : (
            <>
              <LogOut className="w-3 h-3" />
              <span>Check-Out</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setOpenCancelModal(true)}
          className="flex-1 h-8 px-3 rounded-[5px] bg-rose-50 hover:bg-rose-600 border border-rose-200 text-rose-700 hover:text-white text-[11px] font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <XCircle className="w-3 h-3" />
          <span>Cancel</span>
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
    </div>
  );
};

export default StayDetailView;
