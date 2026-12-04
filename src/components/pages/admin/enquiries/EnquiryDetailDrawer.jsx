import React from "react";
import { Drawer } from "@mui/material";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Sparkles,
  Tag,
  UserRound,
  X,
} from "lucide-react";
import { format, isValid } from "date-fns";
import { successAlert } from "../../../common/toast/CustomToast";

const ORIGIN_BADGE = {
  Membership: "bg-lime-400/20 text-lime-200 border-lime-400/30",
  CommunityActivity: "bg-teal-400/20 text-teal-200 border-teal-400/30",
  CommunityVision: "bg-emerald-400/20 text-emerald-200 border-emerald-400/30",
  AnnualEvents: "bg-amber-400/20 text-amber-200 border-amber-400/30",
  WeddingCeremony: "bg-rose-400/20 text-rose-200 border-rose-400/30",
  Commune: "bg-sky-400/20 text-sky-200 border-sky-400/30",
};

const formatDateLabel = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (!isValid(d)) return String(value);
  return format(d, "dd MMM yyyy");
};

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase() || "EN";

const EnquiryDetailDrawer = ({ enquiry, open, onClose }) => {
  if (!enquiry) return null;

  const copyValue = (label, text) => {
    if (!text) return;
    navigator.clipboard?.writeText(String(text));
    successAlert(`${label} copied to clipboard.`);
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: "100%",
          maxWidth: { xs: "100%", sm: 440 },
          backgroundColor: "#f4f7f1",
        },
      }}
    >
      <div className="flex flex-col h-full bg-[#f4f7f1]">
        <div className="bg-gradient-to-br from-[#0f1f0f] via-[#1c351b] to-[#263d21] p-5 text-white shrink-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  ORIGIN_BADGE[enquiry.origin] ||
                  "bg-white/15 text-white border-white/20"
                }`}
              >
                {enquiry.origin || "General Enquiry"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-[#d9f99d]">
                #{enquiry.id}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-[6px] bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#a3e635] text-[#0f1f0f] flex items-center justify-center text-sm font-black shrink-0">
              {getInitials(enquiry.applicant)}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-black text-white leading-snug truncate">
                {enquiry.applicant || "Unnamed Applicant"}
              </h3>
              <div className="flex items-center gap-2 text-xs text-white/75 font-medium mt-0.5 flex-wrap">
                {enquiry.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#a3e635]" />
                    {enquiry.city}
                  </span>
                )}
                {enquiry.status && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-[#ecfccb]">
                    <Check className="w-2.5 h-2.5" />
                    {enquiry.status}
                  </span>
                )}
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
              Applicant Contact
            </p>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-[6px] bg-[#263d21] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Mobile Number
                  </p>
                  <p className="text-xs font-extrabold text-[#0f1f0f] truncate">
                    {enquiry.mobile || "Not Provided"}
                  </p>
                </div>
              </div>
              {enquiry.mobile && (
                <button
                  type="button"
                  onClick={() => copyValue("Mobile number", enquiry.mobile)}
                  className="p-1.5 rounded-[6px] bg-white border border-[#dce6d5] text-[#263d21] hover:bg-[#f0fdf4]"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-[6px] bg-[#4a7c2c] text-white flex items-center justify-center shrink-0">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Email Address
                  </p>
                  <p className="text-xs font-extrabold text-[#0f1f0f] truncate">
                    {enquiry.email || "Not Provided"}
                  </p>
                </div>
              </div>
              {enquiry.email && (
                <button
                  type="button"
                  onClick={() => copyValue("Email address", enquiry.email)}
                  className="p-1.5 rounded-[6px] bg-white border border-[#dce6d5] text-[#263d21] hover:bg-[#f0fdf4]"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-3 shadow-xs">
            <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
              Enquiry Metadata
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
                <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#4a7c2c]" />
                  Service Interest
                </p>
                <p className="font-extrabold text-[#0f1f0f] mt-1">
                  {enquiry.service || "General"}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
                <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#4a7c2c]" />
                  Duration
                </p>
                <p className="font-extrabold text-[#0f1f0f] mt-1">
                  {enquiry.enquiryDuration || "—"}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
                <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                  <CalendarDays className="w-3 h-3 text-[#4a7c2c]" />
                  Enquiry Date
                </p>
                <p className="font-extrabold text-[#0f1f0f] mt-1">
                  {formatDateLabel(enquiry.created_Date)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#f8faf6] border border-[#e6ede0]">
                <p className="text-[10px] text-gray-400 font-bold uppercase flex items-center gap-1">
                  <Tag className="w-3 h-3 text-[#4a7c2c]" />
                  Contact Mode
                </p>
                <p className="font-extrabold text-[#0f1f0f] mt-1">
                  {enquiry.contactMode || "Web Form"}
                </p>
              </div>
            </div>

            {enquiry.createdName && (
              <div className="flex items-center justify-between pt-2 border-t border-[#eff4eb] text-xs">
                <span className="text-gray-500 font-semibold flex items-center gap-1.5">
                  <UserRound className="w-3.5 h-3.5 text-[#4a7c2c]" />
                  Linked User Account
                </span>
                <span className="font-extrabold text-[#263d21]">
                  {enquiry.createdName}
                </span>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#dce6d5] rounded-2xl p-4 space-y-2 shadow-xs">
            <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <MessageSquareText className="w-3.5 h-3.5 text-[#4a7c2c]" />
              Applicant Message
            </p>
            <div className="p-3 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0]/70 text-xs font-medium text-[#0f1f0f] leading-relaxed whitespace-pre-wrap">
              {enquiry.message?.trim()
                ? enquiry.message
                : "No additional message was provided by the applicant."}
            </div>
          </div>
        </motion.div>

        <div className="p-4 bg-white border-t border-[#dce6d5] flex items-center gap-2.5 shrink-0">
          {enquiry.mobile && (
            <a
              href={`tel:${enquiry.mobile}`}
              className="flex-1 h-10 px-4 rounded-[6px] bg-[#263d21] hover:bg-[#1a2c17] text-white text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Applicant</span>
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 px-4 rounded-[6px] bg-[#f4f7f1] hover:bg-[#e5ede0] border border-[#dce6d5] text-[#0f1f0f] text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default EnquiryDetailDrawer;
