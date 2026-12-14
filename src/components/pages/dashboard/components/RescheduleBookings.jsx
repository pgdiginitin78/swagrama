import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Box, Modal } from "@mui/material";
import { CalendarMonth as CalendarMonthIcon } from "@mui/icons-material";
import { format } from "date-fns";

import { ModalStyle } from "../../../common/modalStyle/ModalStyle";
import DatePickerField from "../../../common/formFields/DatePickerField";
import CancelButtonModal from "../../../common/button/CancelButtonModal";
import CommonButton from "../../../common/button/CommonButton";
import {
  BookDetoxTherapy,
  GetTherapySlots,
  TherapySlots,
} from "../../../../services/healingServices/detoxTherapyServices/DetoxTherapyServices";
import { errorAlert, successAlert } from "../../../common/toast/CustomToast";
import ConfirmationModal from "../../../common/ConfirmationModal";
import { useLoader } from "../../../common/commonLoader/LoaderContext";

// ─── Validation Schema ─────────────────────────────────────────────────────────
const validationSchema = yup.object().shape({
  rescheduleDate: yup
    .date()
    .nullable()
    .required("Date is required")
    .typeError("Date is required"),
});

// ─── Helper: check if slot is in the past (only relevant when date = today) ────
function isSlotPast(slot, selectedDate) {
  if (!selectedDate) return false;
  const sel = new Date(selectedDate);
  const today = new Date();
  // Only disable past slots when the chosen date is today
  const isToday =
    sel.getFullYear() === today.getFullYear() &&
    sel.getMonth() === today.getMonth() &&
    sel.getDate() === today.getDate();
  if (!isToday) return false;

  // Compare slot end time (HH:MM:SS) with current time
  const [eh, em, es] = slot.slotEndTime.split(":").map(Number);
  const slotEnd = new Date();
  slotEnd.setHours(eh, em, es || 0, 0);
  return slotEnd <= today;
}

// ─── Time Slot Chip ────────────────────────────────────────────────────────────
function TimeSlotChip({ slot, isSelected, isPast, isBooked, onSelect }) {
  const fmt = (t) => {
    const [h, m] = t.split(":");
    let hour = parseInt(h);
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return `${hour}:${m} ${ampm}`;
  };

  const disabled = isPast || isBooked;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={!disabled ? onSelect : undefined}
      title={
        isBooked
          ? "This slot is already booked"
          : isPast
            ? "This slot has already passed"
            : undefined
      }
      className={`
        w-full py-2 px-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold
        transition-all duration-200 border text-center leading-tight
        ${
          isBooked
            ? "bg-red-50 text-red-300 border-red-200 cursor-not-allowed"
            : isPast
              ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed line-through"
              : isSelected
                ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-200 active:scale-95"
                : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/60 active:scale-95"
        }
      `}
    >
      <span className="block">{fmt(slot.slotStartTime)}</span>
      <span className="block text-[9px] opacity-70">
        {isBooked ? "Booked" : fmt(slot.slotEndTime)}
      </span>
    </button>
  );
}

export default function RescheduleBookings({
  open,
  onClose,
  onConfirm,
  bookingData = {},
  populateTable
}) {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slotError, setSlotError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const { setIsLoading } = useLoader();

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: { rescheduleDate: new Date() },
    resolver: yupResolver(validationSchema),
    mode: "onChange",
  });

  const selectedDate = watch("rescheduleDate");

  useEffect(() => {
    if (selectedSlot && isSlotPast(selectedSlot, selectedDate)) {
      setSelectedSlot(null);
    }
  }, [selectedDate, selectedSlot]);

  useEffect(() => {
    if (open && bookingData) {
      let tStart =
        bookingData?.time ||
        bookingData?.slotTime ||
        bookingData?.startTime ||
        bookingData?.checkIn;

      if (bookingData?.slotDetails?.length > 0) {
        const fmt = (ts) => (ts?.includes("T") ? ts.split("T")[1] : ts);
        tStart = fmt(bookingData.slotDetails[0].slotStartTime);
      }

      if (tStart && availableSlots.length > 0) {
        const prefix = tStart.slice(0, 5);
        const found = availableSlots.find((s) =>
          s.slotStartTime.startsWith(prefix),
        );
        if (found) {
          setSelectedSlot(found);
        }
      }

      const d =
        bookingData?.date ||
        bookingData?.appointmentDate ||
        bookingData?.fromDate ||
        bookingData?.visitDate ||
        bookingData?.slotDetails?.[0]?.slotDate;
      if (d) {
        const parsed = new Date(d);
        if (!isNaN(parsed)) {
          reset({ rescheduleDate: parsed });
        }
      }
    }
  }, [open, bookingData, reset, availableSlots]);

  const handleClose = () => {
    reset();
    setSelectedSlot(null);
    setSlotError("");
    setConfirmOpen(false);
    setPendingPayload(null);
    setIsLoading(false);
    onClose?.();
  };

  const onSubmit = handleSubmit((data) => {
    if (!selectedSlot) {
      setSlotError("Please select a time slot");
      return;
    }

    const payload = {
      TherapybookingId: bookingData?.bookingId || bookingData?.id,
      serviceFid:   bookingData?.serviceFid,
      fromdate: data.rescheduleDate
        ? format(new Date(data.rescheduleDate), "yyyy-MM-dd")
        : "",
      toDate: data.rescheduleDate
        ? format(new Date(data.rescheduleDate), "yyyy-MM-dd")
        : "",

      slots: selectedSlot
        ? [
            {
              SlotDate: data.rescheduleDate
                ? format(new Date(data.rescheduleDate), "yyyy-MM-dd")
                : "",
              slotStart: selectedSlot.slotStartTime,
              slotEnd: selectedSlot.slotEndTime,
            },
          ]
        : [],
    };

    console.log("payload", payload);
    setPendingPayload(payload);
    setConfirmOpen(true);
  });

  const handleConfirmReschedule = () => {
    if (!pendingPayload) return;
    setIsLoading(true);
    BookDetoxTherapy(pendingPayload)
      .then((res) => {
        const resData = res?.data;
        if (resData?.message) {
          successAlert(resData.message);
          setConfirmOpen(false);
          handleClose();
          populateTable()
        }
      })
      .catch((err) => {
        errorAlert(err.message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const bookingId = bookingData?.bookingId || bookingData?.id || "";
  const patientName =
    bookingData?.customer ||
    bookingData?.fullName ||
    bookingData?.patientName ||
    "—";
  const currentDate = (() => {
    const d =
      bookingData?.date ||
      bookingData?.appointmentDate ||
      bookingData?.fromDate ||
      bookingData?.visitDate ||
      bookingData?.slotDetails?.[0]?.slotDate;
    if (!d) return "—";
    const parsed = new Date(d);
    return isNaN(parsed) ? d : format(parsed, "dd MMM yyyy");
  })();
  const currentTime = (() => {
    const t =
      bookingData?.time ||
      bookingData?.slotTime ||
      bookingData?.startTime ||
      bookingData?.checkIn;
    if (t) return t;
    if (bookingData?.slotDetails?.length > 0) {
      const start = bookingData.slotDetails[0].slotStartTime;
      const end = bookingData.slotDetails[0].slotEndTime;
      const fmt = (ts) => (ts?.includes("T") ? ts.split("T")[1] : ts);
      if (start && end) return `${fmt(start)} - ${fmt(end)}`;
      if (start) return fmt(start);
    }
    return "—";
  })();
  const serviceName =
    bookingData?.therapy ||
    bookingData?.therapyName ||
    bookingData?.service ||
    bookingData?.activityName ||
    bookingData?.service ||
    bookingData?.serviceName ||
    "-";

  console.log("bookingData", bookingData);

  // {
  //     "paymentFor": "AnnualEvents",
  //     "bookingId": 33,
  //     "amount": 1,
  //     "userId": 60,
  //     "customer": "admin admin",
  //     "city": "dadar",
  //     "activityName": "वैशाख बुद्ध पोर्णिमा Workers Day",
  //     "visitDate": "2026-06-20T00:00:00",
  //     "checkIn": "08:45:00",
  //     "checkOut": "09:45:00",
  //     "status": "Pending",
  //     "service": "AnnualEvents"
  // }

  //   {
  //     "paymentFor": "TherapyBooking",
  //     "bookingId": 1020,
  //     "userId": null,
  //     "patientId": 11,
  //     "patientName": "rashi khanna",
  //     "serviceName": "Full Body Unguenसर्वांगअभ्यंग ",
  //     "serviceGroupName": "Unguent Massage & Anointing - अभ्यंग मर्दन एवं लेपन",
  //     "image": "https://ayurmitra.in/WellnessAPILive/Images/Assets/detoxTherapy/BodyUnguent.webp",
  //     "doctorName": "SANTOSH SURYAVANSHI",
  //     "roomName": "Female Detox Room",
  //     "bookingsource": "Aayurmitra",
  //     "fromDate": "2026-05-22T00:00:00",
  //     "toDate": "2026-05-23T00:00:00",
  //     "duration": 30,
  //     "charges": 0,
  //     "slotDetails": [
  //         {
  //             "slotDate": "2026-05-22T00:00:00",
  //             "slotStartTime": "2026-05-22T14:00:00",
  //             "slotEndTime": "2026-05-22T14:30:00"
  //         }
  //     ],
  //     "isCancelBooking": false,
  //     "totalAmount": 0,
  //     "bookingStatus": null,
  //     "createdDate": "2026-05-22T12:37:31.367"
  // }

  // ─── Fetch available & booked slots whenever the selected date changes ─────────
  useEffect(() => {
    if (!open || !selectedDate || !bookingData?.serviceFid) {
      setAvailableSlots([]);
      setBookedSlots([]);
      return;
    }
    let cancelled = false;
    const dateStr = format(new Date(selectedDate), "yyyy-MM-dd");
    setLoadingSlots(true);

    Promise.all([
      TherapySlots(bookingData.serviceFid, dateStr).catch(() => null),
      GetTherapySlots(dateStr, bookingData.serviceFid, dateStr, 5).catch(() => null),
    ])
      .then(([availRes, bookedRes]) => {
        if (cancelled) return;
        const rawAvail = Array.isArray(availRes?.data?.data)
          ? availRes.data.data
          : [];
        const uniqueMap = new Map();
        rawAvail.forEach((item) => {
          const start = String(item?.startTime ?? "").trim();
          const end = String(item?.endTime ?? "").trim();
          if (!start) return;
          const key = `${start}|${end}`;
          if (!uniqueMap.has(key)) {
            uniqueMap.set(key, {
              slotStartTime: start,
              slotEndTime: end,
              isAvailable: true,
            });
          }
        });
        const sortedSlots = Array.from(uniqueMap.values()).sort((a, b) =>
          a.slotStartTime.localeCompare(b.slotStartTime),
        );

        const apiBookedSlots = Array.isArray(bookedRes?.data?.data)
          ? bookedRes.data.data
          : [];
        setAvailableSlots(sortedSlots);
        setBookedSlots(apiBookedSlots);

        setSelectedSlot((prevSlot) => {
          if (!prevSlot) return null;
          const stillExists = sortedSlots.some(
            (s) => s.slotStartTime === prevSlot.slotStartTime,
          );
          const isNowBooked = apiBookedSlots.some(
            (s) =>
              s.slotStartTime === prevSlot.slotStartTime &&
              s.isAvailable === false,
          );
          return !stillExists || isNowBooked ? null : prevSlot;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectedDate, bookingData?.serviceFid]);

  if (!open) return null;

  return (
    <>
      <Modal open={open}>
        <Box
          sx={ModalStyle}
          className="w-[95%] max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        >
          <div className="bg-gradient-to-r from-emerald-700 to-teal-700 px-4 sm:px-5 py-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                <CalendarMonthIcon sx={{ color: "#fff", fontSize: 20 }} />
              </div>
              <div>
                <h2 className="font-bold text-sm sm:text-base text-white leading-tight">
                  Reschedule Booking
                </h2>
                <p className="text-white/65 text-[10px] mt-0.5 font-medium">
                  Choose a new date &amp; time slot
                </p>
              </div>
            </div>
            <CancelButtonModal onClick={handleClose} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2  gap-x-3 gap-y-2 px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-100 shrink-0">
            {[
              { label: "Booking ID", value: bookingId },
              { label: "Service/Therapy", value: serviceName },
              { label: "Patient", value: patientName },
              { label: "Current Date", value: currentDate },
              { label: "Current Time", value: currentTime },
            ].map(({ label, value }) => (
              <div key={label}>
                <span className="block text-[8.5px] uppercase tracking-wider text-slate-400 font-extrabold">
                  {label}
                </span>
                <span className="text-[11px] text-slate-800 font-bold truncate block">
                  {value || "-"}
                </span>
              </div>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar px-4 sm:px-5 py-4 space-y-4">
            <div className="space-y-1">
              <DatePickerField
                control={control}
                name="rescheduleDate"
                label="Select Date *"
                inputFormat="dd-MM-yyyy"
                disablePast={true}
                error={errors.rescheduleDate}
              />
              {errors.rescheduleDate && (
                <p className="text-red-500 text-[10px] font-semibold mt-0.5">
                  {errors.rescheduleDate.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-extrabold text-slate-400  tracking-widest">
                  Select Time Slot <span className="text-red-500">*</span>
                </label>
                {selectedSlot && (
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    ✓ Selected
                  </span>
                )}
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3">
                {loadingSlots ? (
                  <p className="text-[11px] font-semibold text-slate-500 text-center py-6">
                    Loading available slots...
                  </p>
                ) : !Array.isArray(availableSlots) || availableSlots.length === 0 ? (
                  <p className="text-[11px] font-semibold text-slate-500 text-center py-6">
                    No slots available for this date.
                  </p>
                ) : (
                  (() => {
                    const amSlots = availableSlots.filter(
                      (s) => parseInt(s.slotStartTime, 10) < 12,
                    );
                    const pmSlots = availableSlots.filter(
                      (s) => parseInt(s.slotStartTime, 10) >= 12,
                    );
                    const renderGrid = (slots) => (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {(Array.isArray(slots) ? slots : []).map((slot, i) => {
                          const past = isSlotPast(slot, selectedDate);
                          const booked = (
                            Array.isArray(bookedSlots) ? bookedSlots : []
                          ).some(
                            (s) =>
                              s.slotStartTime === slot.slotStartTime &&
                              s.isAvailable === false,
                          );
                          return (
                            <TimeSlotChip
                              key={i}
                              slot={slot}
                              isSelected={
                                selectedSlot?.slotStartTime === slot.slotStartTime
                              }
                              isPast={past}
                              isBooked={booked}
                              onSelect={() => {
                                setSelectedSlot(slot);
                                setSlotError("");
                              }}
                            />
                          );
                        })}
                      </div>
                    );
                    return (
                      <div className="space-y-3">
                        {amSlots.length > 0 && (
                          <div>
                            <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">
                              Morning · AM
                            </p>
                            {renderGrid(amSlots)}
                          </div>
                        )}
                        {pmSlots.length > 0 && (
                          <div className={amSlots.length > 0 ? "pt-2 border-t border-slate-200" : ""}>
                            <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">
                              Afternoon &amp; Evening · PM
                            </p>
                            {renderGrid(pmSlots)}
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>

              {slotError && (
                <p className="text-red-500 text-[10px] font-semibold">
                  {slotError}
                </p>
              )}

              {selectedSlot && (
                <div className="flex items-center justify-between p-2.5 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
                  <div>
                    <span className="block text-[8px] font-bold text-emerald-600 uppercase tracking-wider">
                      Selected Slot
                    </span>
                    <span className="text-[12px] font-extrabold text-emerald-800">
                      {selectedSlot.slotStartTime} – {selectedSlot.slotEndTime}
                    </span>
                  </div>
                  <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
                    <svg
                      className="w-3.5 h-3.5 text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#92400e"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 shrink-0"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span className="text-[10.5px] font-semibold text-amber-800 leading-relaxed">
                Rescheduling is subject to availability. Your previous slot will
                be released upon confirmation.
              </span>
            </div>
          </div>
          <div className="flex flex-col-reverse justify-end sm:flex-row gap-2.5 px-4 sm:px-5 py-4 border-t border-slate-100 shrink-0">
            <CommonButton
              type="button"
              label="Cancel"
              onClick={handleClose}
              className="border border-red-400 text-red-500 hover:bg-red-50 transition-all duration-200 text-xs"
            />
            <CommonButton
              type="button"
              label="Confirm Reschedule"
              onClick={onSubmit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white transition-all duration-200 text-xs shadow-md shadow-emerald-600/20"
            />
          </div>
        </Box>
      </Modal>
      <ConfirmationModal
        confirmationOpen={confirmOpen}
        confirmationHandleClose={() => {
          setConfirmOpen(false);
        }}
        confirmationSubmitFunc={handleConfirmReschedule}
        confirmationLabel="Confirm Reschedule"
        confirmationMsg="Are you sure you want to reschedule this booking with the newly selected date and time?"
        confirmationButtonMsg="Yes, Reschedule"
      />
    </>
  );
}
