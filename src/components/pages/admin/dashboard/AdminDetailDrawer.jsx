import React from "react";
import { Drawer } from "@mui/material";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  Clock,
  CreditCard,
  Phone,
  Stethoscope,
  UserRound,
  Users,
  X,
} from "lucide-react";

const CATEGORY_TO_BOOKINGS_TAB = {
  OPD: 0,
  Therapy: 1,
  "Wellness Stay": 2,
  Community: 3,
};

const AdminDetailDrawer = ({ record, open, onClose, onNavigateBookings }) => {
  if (!record) return null;

  const targetTab = CATEGORY_TO_BOOKINGS_TAB[record.category] ?? 0;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: "100%",
          maxWidth: { xs: "100%", sm: 420 },
          backgroundColor: "#f4f7f1",
        },
      }}
    >
      <div className="flex flex-col h-full bg-[#f4f7f1]">
        <div className="bg-gradient-to-br from-[#0f1f0f] via-[#1b361a] to-[#263d21] p-5 text-white shrink-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-[#bef264]">
                {record.category}
              </span>
              {record.bookingId != null && (
                <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-white/90">
                  #{record.bookingId}
                </span>
              )}
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={onClose}
              aria-label="Close record drawer"
              className="w-8 h-8 rounded-[6px] bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>

          <h2 className="text-lg font-black leading-snug text-white">
            {record.serviceName || record.category}
          </h2>
          {record.subCategory && (
            <p className="text-xs text-white/75 font-medium mt-0.5">
              {record.subCategory}
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21] flex items-center justify-center shrink-0">
                <UserRound className="w-4 h-4 text-[#4a7c2c]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Patient / Guest
                </p>
                <p className="text-sm font-black text-gray-900 truncate">
                  {record.patientName}
                </p>
                {record.patientPhone && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 mt-0.5">
                    <Phone className="w-3 h-3 text-[#4a7c2c]" />
                    {record.patientPhone}
                  </p>
                )}
              </div>
            </div>

            <div className="text-right px-3 py-1.5 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] shrink-0">
              <p className="text-[9px] font-black uppercase tracking-wider text-[#4a7c2c]">
                Amount
              </p>
              <p className="text-base font-black text-[#263d21]">
                ₹{Number(record.amount || 0).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <CalendarDays className="w-3 h-3 text-[#4a7c2c]" />
                Date
              </p>
              <p className="text-xs font-extrabold text-gray-900">
                {record.dateKey || "—"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#4a7c2c]" />
                Time Slot
              </p>
              <p className="text-xs font-extrabold text-gray-900">
                {record.startTime || "—"}
                {record.endTime && record.endTime !== "—" ? ` – ${record.endTime}` : ""}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Stethoscope className="w-3 h-3 text-[#4a7c2c]" />
                Provider
              </p>
              <p className="text-xs font-extrabold text-gray-900">
                {record.doctorName || "Not Assigned"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Building2 className="w-3 h-3 text-[#4a7c2c]" />
                Facility
              </p>
              <p className="text-xs font-extrabold text-gray-900">
                {record.facilityOrRoom || "—"}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 shadow-sm grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-xl bg-[#f8faf6] border border-[#e3ecdd]">
              <p className="text-[9px] font-bold uppercase text-gray-400">
                Status
              </p>
              <p className="text-xs font-black text-[#263d21] mt-0.5">
                {record.bookingStatus}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-[#f8faf6] border border-[#e3ecdd]">
              <p className="text-[9px] font-bold uppercase text-gray-400 flex items-center justify-center gap-1">
                <CreditCard className="w-2.5 h-2.5 text-[#4a7c2c]" />
                Payment
              </p>
              <p className="text-xs font-black text-[#263d21] mt-0.5">
                {record.paymentStatus}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-[#f8faf6] border border-[#e3ecdd]">
              <p className="text-[9px] font-bold uppercase text-gray-400">
                Source
              </p>
              <p className="text-xs font-black text-[#263d21] mt-0.5 truncate">
                {record.bookingSource}
              </p>
            </div>
          </div>

          {record.noOfPersons != null && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <Users className="w-4 h-4" />
                Total Guests / Participants
              </span>
              <span className="text-sm font-black text-emerald-950">
                {record.noOfPersons}{" "}
                {record.noOfPersons === 1 ? "Person" : "Persons"}
              </span>
            </div>
          )}
        </div>

        <div className="shrink-0 bg-white border-t border-[#dce6d5] p-4 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-[6px] bg-white hover:bg-gray-50 border border-gray-200 text-xs font-bold text-gray-700 transition-colors"
          >
            Close
          </button>
          {onNavigateBookings && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateBookings(targetTab);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold shadow-xs transition-all"
            >
              <span>Manage in Bookings</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635]" />
            </button>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default AdminDetailDrawer;
