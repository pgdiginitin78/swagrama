import { yupResolver } from "@hookform/resolvers/yup";
import Event from "@mui/icons-material/Event";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { Box, Modal } from "@mui/material";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Banknote,
  Calendar,
  Clock,
  Info,
  User,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { useAuth } from "../../../../context/AuthContext";
import {
  getPatientDataByMobileNo,
  getServicesByClinicId,
  InitiatePayment,
} from "../../../../services/bookAppointment/BookAppointmentServices";
import {
  BookDetoxTherapy,
  TherapySlots,
} from "../../../../services/healingServices/detoxTherapyServices/DetoxTherapyServices";
import ConfirmationModal from "../../../common/ConfirmationModal";
import CancelButtonModal from "../../../common/button/CancelButtonModal";
import CommonButton from "../../../common/button/CommonButton";
import { useLoader } from "../../../common/commonLoader/LoaderContext";
import CheckBoxField from "../../../common/formFields/CheckBoxField";
import DatePickerField from "../../../common/formFields/DatePickerField";
import DropdownField from "../../../common/formFields/DropdownField";
import InputArea from "../../../common/formFields/InputArea";
import InputField from "../../../common/formFields/InputField";
import { ModalStyle } from "../../../common/modalStyle/ModalStyle";
import { errorAlert, successAlert } from "../../../common/toast/CustomToast";
import AddPatientModal from "../../opdBooking/AddPatientModal";
import { RedirectToSabPaisa } from "../../opdBooking/RedirectToSabPaisa";

/**
 * Resolves single, group (2-5), and bulk (5+) per-person pricing from API therapy charges.
 */
export const resolveTherapyPricing = (therapy, origin) => {
  if (
    therapy?.pricing &&
    !Array.isArray(therapy.pricing) &&
    therapy.pricing.single != null &&
    therapy.pricing.group != null &&
    therapy.pricing.bulk != null
  ) {
    const single = Number(therapy.pricing.single) || 0;
    const group = Number(therapy.pricing.group) || 0;
    const bulk = Number(therapy.pricing.bulk) || 0;
    if (single > 0) {
      return {
        single,
        group: Math.max(1, group),
        bulk: Math.max(1, bulk),
      };
    }
    return { single, group, bulk };
  }

  const baseCharges = Number(therapy?.charges) || 0;
  if (baseCharges <= 0) {
    return { single: 0, group: 0, bulk: 0 };
  }

  if (origin === "Yoga Therapy") {
    return {
      single: baseCharges,
      group: Math.max(1, Math.round(baseCharges * 0.75)),
      bulk: Math.max(1, Math.round(baseCharges * 0.5)),
    };
  }

  return {
    single: baseCharges,
    group: Math.max(1, Math.round(baseCharges * 0.5)),
    bulk: Math.max(1, Math.round(baseCharges * 0.25)),
  };
};

const getPricePerPerson = (pricing, totalPeople) => {
  if (totalPeople >= 5) return pricing.bulk;
  if (totalPeople >= 2) return pricing.group;
  return pricing.single;
};

const schema = yup.object().shape({
  serviceFid: yup.object().nullable().required("Therapy is required"),
  fromDate: yup
    .date()
    .typeError("Invalid date")
    .required("Date is required")
    .nullable(),
  noOfPerson: yup
    .number()
    .typeError("Must be a number")
    .integer("Must be a whole number")
    .min(1, "At least 1 person is required")
    .required("Required"),
  termsAccepted: yup
    .boolean()
    .oneOf([true], "You must accept the terms")
    .required(),
  specialRequest: yup.string().nullable(),
  fullName: yup.string().required("Full name is required"),
  mobile: yup.string().required("Mobile number is required"),
  email: yup.string().email("Invalid email").required("Email is required"),
  city: yup.string().nullable(),
  patientFid: yup.object().nullable().required("Patient is required"),
});

const containerVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.3,
      ease: "easeOut",
      staggerChildren: 0.1,
    },
  },
};

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: "easeOut",
    },
  },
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

export const resolvePatientGender = (person) => {
  if (!person) return "";
  const raw = typeof person === "string" ? person : person.gender || "";
  const g = String(raw).toLowerCase().trim();
  if (!g) return "";
  if (g.startsWith("f") || g.includes("female")) return "female";
  if (g.startsWith("m") && !g.includes("fe")) return "male";
  return g;
};

const getRoomNamesText = (therapy) =>
  String(therapy?.roomNames ?? therapy?.roomName ?? "").trim();

export const getTherapyGenderRestriction = (therapy) => {
  if (!therapy) return null;
  const roomText = getRoomNamesText(therapy);
  if (!roomText) return null;

  const lower = roomText.toLowerCase();
  if (/\b(both|all|any)\b/.test(lower)) return null;

  const hasFemale = /(?:^|[^a-z])female/i.test(roomText);
  const hasMale = /(?:^|[^a-z])male/i.test(roomText);
  if (hasFemale && !hasMale) return "female";
  if (hasMale && !hasFemale) return "male";
  return null;
};

const hasRoomNamesGenderRule = (therapy) => {
  const roomText = getRoomNamesText(therapy);
  if (!roomText) return true;
  if (/\b(both|all|any)\b/i.test(roomText)) return false;
  return (
    /(?:^|[^a-z])female/i.test(roomText) ||
    /(?:^|[^a-z])male/i.test(roomText)
  );
};

const getSlotGenderRestrictionType = (slot) => {
  const msg = String(slot?.genderMessage || "")
    .toLowerCase()
    .trim();
  if (!msg) return null;
  if (/\b(both|all|any)\b/.test(msg)) return "both";
  if (/\b(female|females|women|woman|ladies)\b/.test(msg)) return "female";
  if (/\b(male|males|men|man|gents)\b/.test(msg)) return "male";
  return "restricted";
};

export const isGenderAllowed = (
  slot,
  patient,
  requiredGender = null,
  enforceSlotGender = true,
) => {
  const patientGender = resolvePatientGender(patient);

  if (requiredGender) {
    if (!patient) return true;
    if (!patientGender) return false;
    if (patientGender !== requiredGender) return false;
  }

  if (!enforceSlotGender || !slot) return true;
  const slotRestriction = getSlotGenderRestrictionType(slot);
  if (!slotRestriction || slotRestriction === "both") return true;

  if (!patient) return true;
  if (!patientGender) return false;
  if (slotRestriction === "restricted") return false;
  return slotRestriction === patientGender;
};

const formatGenderLabel = (gender) => {
  if (gender === "female") return "Female";
  if (gender === "male") return "Male";
  if (!gender) return "";
  return gender.charAt(0).toUpperCase() + gender.slice(1);
};

const getSlotAvailableCapacity = (slot) => {
  if (!slot || typeof slot.maxBookings !== "number") return null;
  return Math.max(0, slot.maxBookings - (slot.bookingCount || 0));
};

const getDisabledReasonBadge = ({
  isTimePast,
  isFull,
  genderOk,
  genderMessage,
  requiredGender,
}) => {
  if (isTimePast) return "Time passed";
  if (isFull) return "Full";
  if (genderOk === false) {
    const msg = String(genderMessage || "").toLowerCase();
    if (/\bfemale\b/.test(msg) || requiredGender === "female")
      return "Female only";
    if (/\bmale\b/.test(msg) || requiredGender === "male") return "Male only";
    return "Restricted";
  }
  return null;
};

function TimeSlotChip({
  slot,
  isSelected,
  onSelect,
  isTimePast = false,
  requestedPersons = 0,
  requiredGender = null,
}) {
  const availableCapacity = getSlotAvailableCapacity(slot);
  const isFull = availableCapacity !== null && availableCapacity <= 0;
  const exceedsChipCapacity =
    availableCapacity !== null &&
    availableCapacity > 0 &&
    requestedPersons > availableCapacity;
  const displayRemaining =
    isSelected &&
    availableCapacity !== null &&
    requestedPersons >= 1 &&
    !exceedsChipCapacity
      ? Math.max(0, availableCapacity - requestedPersons)
      : availableCapacity;
  const isDisabled =
    !slot.isAvailable ||
    slot.isBookedByUser ||
    isTimePast ||
    isFull ||
    (!isSelected && exceedsChipCapacity);
  const disabledReason = isDisabled
    ? getDisabledReasonBadge({
        isTimePast,
        isFull,
        genderOk: slot.genderOk,
        genderMessage: slot.genderMessage,
        requiredGender,
      })
    : null;
  const restrictedFallback =
    requiredGender === "female"
      ? "This therapy is only for Female patients"
      : requiredGender === "male"
        ? "This therapy is only for Male patients"
        : "Not allowed for selected patient gender";
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={isDisabled}
      title={
        isTimePast
          ? "This time slot has already passed"
          : slot.genderOk === false
            ? slot.genderMessage || restrictedFallback
            : isFull
              ? "No capacity remaining"
              : exceedsChipCapacity
                ? `Only ${availableCapacity} spot(s) left; reduce Number of Persons to ${availableCapacity} or less`
                : availableCapacity !== null
                  ? `${slot.genderMessage ? `${slot.genderMessage} • ` : ""}${availableCapacity} of ${slot.maxBookings} spots available`
                  : slot.genderMessage
      }
      className={`
        relative px-2 py-2 rounded-md font-semibold text-[10px] transition-all duration-200 flex flex-col items-start gap-0.5
        ${
          isSelected
            ? "bg-booking-primary text-white shadow-md"
            : isDisabled
              ? "bg-slate-100 text-slate-400 border border-slate-200 line-through"
              : "bg-slate-100 text-booking-label hover:bg-booking-primaryLight border border-booking-border"
        }
        disabled:opacity-40 disabled:cursor-not-allowed
      `}
    >
      <span className="flex items-center space-x-1 whitespace-nowrap">
        <span className="font-bold">{formatTime(slot.slotStartTime)}</span>
        <NavigateNextIcon sx={{ fontSize: 14 }} />
        <span className="font-normal opacity-90">
          {formatTime(slot.slotEndTime)}
        </span>
      </span>
      {(availableCapacity !== null || disabledReason) && (
        <span
          className={`text-[9px] font-medium ${
            isSelected
              ? "text-white/90"
              : isDisabled || exceedsChipCapacity
                ? "text-red-500"
                : "text-emerald-700"
          }`}
        >
          {disabledReason
            ? isFull
              ? "Full"
              : availableCapacity !== null
                ? `${availableCapacity} left • ${disabledReason}`
                : disabledReason
            : exceedsChipCapacity
              ? `Only ${availableCapacity} left`
              : `${displayRemaining} left`}
        </span>
      )}
    </button>
  );
}

const NatureTherapyBookingModal = ({ open, handleClose, therapy, origin }) => {
  const [openConfirmation, setOpenConfirmation] = useState(false);
  const [formData, setFormData] = useState(null);
  const [servicesOptions, setServicesOptions] = useState([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [slotError, setSlotError] = useState("");
  const [isPaymentPending, setIsPaymentPending] = useState(false);
  const [openAddPatient, setOpenAddPatient] = useState(false);
  const [rawPatients, setRawPatients] = useState([]);
  const [rawTherapySlots, setRawTherapySlots] = useState([]);
  const [isSlotsLoading, setIsSlotsLoading] = useState(false);
  const [capacityWarning, setCapacityWarning] = useState("");
  const { setIsLoading } = useLoader();

  const { user } = useAuth();

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      serviceFid: null,
      fromDate: new Date(),
      noOfPerson: 1,
      termsAccepted: false,
      specialRequest: "",
      totalAmount: 0,
      perDayAmount: 0,
      fullName: "",
      email: "",
      mobile: "",
      city: "",
      patientFid: null,
    },
    mode: "onChange",
  });

  const patientFid = watch("patientFid");
  const cancelPaymentRef = useRef(null);
  const fromDate = watch("fromDate");
  const noOfPerson = watch("noOfPerson");
  const termsAccepted = watch("termsAccepted");

  const requiredGender = useMemo(
    () => getTherapyGenderRestriction(therapy),
    [therapy],
  );
  const enforceSlotGender = useMemo(
    () => hasRoomNamesGenderRule(therapy),
    [therapy],
  );
  const requiredGenderLabel = formatGenderLabel(requiredGender);
  const patientGender = resolvePatientGender(patientFid);
  const patientGenderLabel = formatGenderLabel(patientGender);

  const isMissingRequiredGender = Boolean(
    requiredGender && patientFid && !patientGender,
  );
  const isTherapyGenderMismatch = Boolean(
    requiredGender &&
    patientFid &&
    patientGender &&
    patientGender !== requiredGender,
  );

  const therapyGenderErrorMsg = isMissingRequiredGender
    ? `Selected patient (${patientFid.fullName || patientFid.label}) does not have a gender specified. ${therapy?.serviceName || "This therapy"} is only for ${requiredGenderLabel} patients.`
    : isTherapyGenderMismatch
      ? `Selected patient (${patientFid.fullName || patientFid.label} • ${patientGenderLabel}) is not eligible. ${therapy?.serviceName || "This therapy"} is strictly for ${requiredGenderLabel} patients only.`
      : "";

  const patientOptions = useMemo(() => {
    if (!requiredGender) return rawPatients;
    return [...rawPatients].sort((a, b) => {
      const aMatch = resolvePatientGender(a) === requiredGender ? 0 : 1;
      const bMatch = resolvePatientGender(b) === requiredGender ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [rawPatients, requiredGender]);

  const therapySlots = useMemo(() => {
    const slotByStartTime = new Map();
    rawTherapySlots.forEach((s) => {
      if (!s?.startTime) return;
      const existing = slotByStartTime.get(s.startTime);
      if (!existing) {
        slotByStartTime.set(s.startTime, s);
        return;
      }

      const sGenderOk = isGenderAllowed(
        s,
        patientFid,
        requiredGender,
        enforceSlotGender,
      )
        ? 1
        : 0;
      const existingGenderOk = isGenderAllowed(
        existing,
        patientFid,
        requiredGender,
        enforceSlotGender,
      )
        ? 1
        : 0;
      if (sGenderOk !== existingGenderOk) {
        if (sGenderOk > existingGenderOk) {
          slotByStartTime.set(s.startTime, s);
        }
        return;
      }

      const cap =
        getSlotAvailableCapacity(s) ?? Number.MAX_SAFE_INTEGER;
      const existingCap =
        getSlotAvailableCapacity(existing) ?? Number.MAX_SAFE_INTEGER;
      if (cap > existingCap) {
        slotByStartTime.set(s.startTime, s);
      }
    });

    const uniqueData = Array.from(slotByStartTime.values());
    uniqueData.sort((a, b) =>
      (a.startTime || "").localeCompare(b.startTime || ""),
    );
    return uniqueData;
  }, [rawTherapySlots, patientFid, requiredGender, enforceSlotGender]);

  const isSlotTimeInPast = (startTime, dateValue) => {
    if (!dateValue || !startTime) return false;
    const targetDate = new Date(dateValue);
    if (isNaN(targetDate.getTime())) return false;
    const now = new Date();
    if (targetDate.toDateString() !== now.toDateString()) return false;
    const [h, m, s] = String(startTime).split(":").map(Number);
    if (isNaN(h) || isNaN(m)) return false;
    const slotDateTime = new Date();
    slotDateTime.setHours(h, m, s || 0, 0);
    return slotDateTime < now;
  };

  const doctorSlots = therapySlots.map((s) => {
    const genderOk = isGenderAllowed(
      s,
      patientFid,
      requiredGender,
      enforceSlotGender,
    );
    const availableCapacity = getSlotAvailableCapacity(s);
    const hasCapacity =
      availableCapacity === null ? true : availableCapacity > 0;
    const isTimePast = isSlotTimeInPast(s.startTime, fromDate);
    const baseAvailable =
      String(s.status || "").toLowerCase() === "available" && hasCapacity;
    return {
      ...s,
      slotStartTime: s.startTime,
      slotEndTime: s.endTime,
      availableCapacity,
      genderOk,
      isTimePast,
      baseAvailable,
      isAvailable: baseAvailable && genderOk,
    };
  });

  const activeSelectedSlot = selectedTimeSlot
    ? doctorSlots.find(
        (s) =>
          s.slotStartTime === selectedTimeSlot.slotStartTime &&
          s.serviceRoomID === selectedTimeSlot.serviceRoomID,
      ) || selectedTimeSlot
    : null;

  const selectedSlotCapacity = activeSelectedSlot
    ? getSlotAvailableCapacity(activeSelectedSlot)
    : null;

  const bookableCapacities = doctorSlots
    .filter(
      (s) => s.isAvailable && !s.isTimePast && s.availableCapacity !== null,
    )
    .map((s) => s.availableCapacity);

  const maxDayAvailableCapacity =
    bookableCapacities.length > 0 ? Math.max(...bookableCapacities) : null;

  const hasAnyRawSlotWithCapacity = doctorSlots.some(
    (s) =>
      s.baseAvailable &&
      !s.isTimePast &&
      (s.availableCapacity === null || s.availableCapacity > 0),
  );

  const hasAnyBookableSlot = doctorSlots.some(
    (s) =>
      s.isAvailable &&
      !s.isTimePast &&
      (s.availableCapacity === null || s.availableCapacity > 0),
  );

  const noCapacityRemains =
    !isSlotsLoading && Boolean(fromDate) && !hasAnyRawSlotWithCapacity;

  const noGenderCompatibleSlot =
    !isSlotsLoading &&
    Boolean(fromDate) &&
    hasAnyRawSlotWithCapacity &&
    !hasAnyBookableSlot;

  const activeAvailableCapacity =
    selectedSlotCapacity !== null
      ? selectedSlotCapacity
      : noCapacityRemains || noGenderCompatibleSlot
        ? 0
        : maxDayAvailableCapacity;

  const parsedRequestedPersons = parseInt(noOfPerson, 10);
  const requestedPersons = Number.isNaN(parsedRequestedPersons)
    ? 0
    : parsedRequestedPersons;

  const exceedsSelectedCapacity =
    activeAvailableCapacity !== null &&
    requestedPersons > activeAvailableCapacity;

  const remainingAfterSelection =
    selectedSlotCapacity !== null &&
    requestedPersons >= 1 &&
    requestedPersons <= selectedSlotCapacity
      ? Math.max(0, selectedSlotCapacity - requestedPersons)
      : selectedSlotCapacity;

  const isBookingDisabled =
    !termsAccepted ||
    isTherapyGenderMismatch ||
    isMissingRequiredGender ||
    noCapacityRemains ||
    noGenderCompatibleSlot ||
    (selectedSlotCapacity !== null && selectedSlotCapacity <= 0) ||
    exceedsSelectedCapacity ||
    requestedPersons < 1;

  useEffect(() => {
    if (noOfPerson === "" || noOfPerson === null || noOfPerson === undefined) {
      setCapacityWarning("");
      return;
    }
    const n = parseInt(noOfPerson, 10);
    if (isNaN(n) || n < 1) {
      setCapacityWarning("");
      setValue("noOfPerson", 1, { shouldValidate: true });
      return;
    }
    if (
      activeAvailableCapacity !== null &&
      activeAvailableCapacity > 0 &&
      n > activeAvailableCapacity
    ) {
      setCapacityWarning(
        `Maximum ${activeAvailableCapacity} person(s) allowed for this slot.`,
      );
      setValue("noOfPerson", activeAvailableCapacity, {
        shouldValidate: true,
        shouldDirty: true,
      });
      return;
    }
    if (n !== activeAvailableCapacity) {
      setCapacityWarning("");
    }
    if (n !== Number(noOfPerson)) {
      setValue("noOfPerson", n, { shouldValidate: true });
    }
  }, [noOfPerson, activeAvailableCapacity, setValue]);

  useEffect(() => {
    setCapacityWarning("");
  }, [fromDate, open]);

  useEffect(() => {
    if (
      selectedTimeSlot &&
      patientFid &&
      !isGenderAllowed(
        selectedTimeSlot,
        patientFid,
        requiredGender,
        enforceSlotGender,
      )
    ) {
      setSelectedTimeSlot(null);
    }
  }, [patientFid, requiredGender, enforceSlotGender, selectedTimeSlot]);

  useEffect(() => {
    if (!therapy) return;
    const totalPeople = parseInt(noOfPerson, 10) || 1;
    const pricing = resolveTherapyPricing(therapy, origin);
    const pricePerPerson = getPricePerPerson(pricing, totalPeople);

    const sessionAmount = pricePerPerson * totalPeople;
    setValue("perDayAmount", pricePerPerson);
    setValue("totalAmount", sessionAmount);

    setValue("serviceFid", {
      ...therapy,
      value: therapy.serviceId,
      label: therapy?.serviceName,
    });
  }, [noOfPerson, therapy, origin, setValue]);

  useEffect(() => {
    setSelectedTimeSlot(null);
    setSlotError("");
    if (patientFid?.userId) {
      getServicesByClinicId(5, patientFid?.userId)
        .then((res) => {
          const data = res?.data?.data;
          if (Array.isArray(data) && data.length > 0) {
            const formatted = data.map((item) => ({
              ...item,
              id: item.serviceFid,
              value: item.serviceFid,
              label: `${item.serviceName || ""}`,
              charges: item.charges || 0,
            }));
            setServicesOptions(formatted);
          } else {
            setServicesOptions([]);
          }
        })
        .catch((error) => console.error(error));
    }
  }, [setValue, patientFid?.userId]);

  const handleGetPatientData = () => {
    if (!user?.userId) return;
    getPatientDataByMobileNo(user?.mobileNo, user.userId, "IPD", 5)
      .then((res) => {
        const data = Array.isArray(res?.data?.data) ? res.data.data : [];
        if (data.length > 0) {
          const formatted = data.map((d) => {
            const fullName = `${d.firstName || ""} ${d.lastName || ""}`.trim();
            const normGender = resolvePatientGender(d);
            const genderDisplay = d.gender
              ? String(d.gender).trim()
              : formatGenderLabel(normGender);
            const optionId = d.patientId ?? d.userId ?? d.id;
            return {
              ...d,
              id: optionId,
              value: optionId,
              fullName,
              gender: genderDisplay,
              label: genderDisplay
                ? `${fullName} (${genderDisplay})`
                : fullName,
            };
          });
          setRawPatients(formatted);

          const selfPatient = formatted.find(
            (item) =>
              String(item.patientId ?? item.userId) === String(user?.userId),
          );
          const currentSelected = getValues("patientFid");
          if (selfPatient && !currentSelected) {
            const selfMatchesTherapy =
              !requiredGender ||
              resolvePatientGender(selfPatient) === requiredGender;
            if (selfMatchesTherapy) {
              setValue("patientFid", selfPatient, { shouldValidate: true });
            }
          }
        } else {
          setRawPatients([]);
        }
      })
      .catch((error) => console.error(error));
  };

  useEffect(() => {
    if (patientFid !== null && patientFid !== undefined) {
      setValue("fullName", patientFid.fullName || patientFid.label || "", {
        shouldValidate: true,
      });
      setValue("mobile", String(patientFid.mobileNo || ""), {
        shouldValidate: true,
      });
      setValue("email", patientFid.emailId || "", { shouldValidate: true });
      setValue("city", patientFid.city || "", { shouldValidate: true });
    } else {
      setValue("fullName", "");
      setValue("mobile", "");
      setValue("email", "");
      setValue("city", "");
    }
  }, [patientFid, setValue]);

  useEffect(() => {
    if (user !== null) {
      handleGetPatientData();
    }
  }, [user]);

  useEffect(() => {
    if (servicesOptions?.length > 0 && therapy?.nameEnglish) {
      const matchedService = servicesOptions.find(
        (item) =>
          item.label.toLowerCase() === therapy.nameEnglish.toLowerCase(),
      );
      if (matchedService) {
        setValue("serviceFid", matchedService);
      } else {
        setValue("serviceFid", {
          id: therapy.nameEnglish,
          value: therapy.nameEnglish,
          label: therapy.nameEnglish,
          charges: therapy.price ? parseInt(therapy.price.split("/")[0]) : 0,
        });
      }
    }
  }, [servicesOptions, therapy, setValue]);

  useEffect(() => {
    if (
      !open ||
      !therapy?.serviceId ||
      !fromDate ||
      isNaN(new Date(fromDate).getTime())
    ) {
      setRawTherapySlots([]);
      return;
    }

    const activeDate = format(new Date(fromDate), "yyyy-MM-dd");
    setSelectedTimeSlot(null);
    setSlotError("");
    setIsSlotsLoading(true);

    TherapySlots(therapy.serviceId, activeDate)
      .then((res) => {
        const data = Array.isArray(res?.data?.data) ? res?.data?.data : [];
        setRawTherapySlots(data);
      })
      .catch((error) => {
        console.error("therapy slots error", error);
        setRawTherapySlots([]);
      })
      .finally(() => setIsSlotsLoading(false));
  }, [open, therapy?.serviceId, fromDate]);

  const onSubmit = (data) => {
    if (!user) {
      errorAlert("login first");
      return;
    }
    if (requiredGender) {
      if (!patientFid) {
        errorAlert("Please select a patient");
        return;
      }
      if (!patientGender) {
        const msg = `Selected patient's gender is missing. This therapy is only for ${requiredGenderLabel} patients.`;
        setSlotError(msg);
        errorAlert(msg);
        return;
      }
      if (patientGender !== requiredGender) {
        const msg = `This therapy is strictly for ${requiredGenderLabel} patients only. Please select a ${requiredGenderLabel} patient.`;
        setSlotError(msg);
        errorAlert(msg);
        return;
      }
    }
    if (!selectedTimeSlot) {
      setSlotError("Please select a time slot");
      errorAlert("Please select a time slot");
      return;
    }
    if (!selectedTimeSlot?.serviceRoomID) {
      setSlotError("Selected slot has no room assigned. Please re-select.");
      errorAlert("Selected slot has no room assigned. Please re-select.");
      return;
    }
    if (
      noCapacityRemains ||
      (selectedSlotCapacity !== null && selectedSlotCapacity <= 0)
    ) {
      const msg = "No capacity remaining for the selected slot.";
      setSlotError(msg);
      errorAlert(msg);
      return;
    }
    const requestedCount = parseInt(data.noOfPerson, 10) || 1;
    if (requestedCount < 1) {
      errorAlert("At least 1 person is required.");
      return;
    }
    if (
      activeAvailableCapacity !== null &&
      requestedCount > activeAvailableCapacity
    ) {
      const msg = `Only ${activeAvailableCapacity} person(s) available for the selected slot.`;
      setSlotError(msg);
      errorAlert(msg);
      return;
    }
    setSlotError("");
    if (
      !isGenderAllowed(
        selectedTimeSlot,
        patientFid,
        requiredGender,
        enforceSlotGender,
      )
    ) {
      const msg =
        selectedTimeSlot?.genderMessage ||
        (requiredGender
          ? `This therapy is only for ${requiredGenderLabel} patients`
          : "Slot not allowed for this patient's gender");
      setSlotError(msg);
      errorAlert(msg);
      return;
    }
    const parsedDuration = parseInt(therapy?.duration, 10);
    const saveObj = {
      role: patientFid?.userId === user?.userId ? "self" : "other",
      userId: patientFid?.userId,
      patientFid: patientFid?.userId,
      createdBy: user?.userId,
      clinicFid: 5,
      no_Of_Person: parseInt(data.noOfPerson, 10) || 1,
      No_Of_Sessions: 1,
      Duration:
        Number.isFinite(parsedDuration) && parsedDuration > 0
          ? parsedDuration
          : null,
      TherapyName: therapy?.serviceName,
      doctorFid: null,
      fromDate: format(new Date(data.fromDate), "yyyy-MM-dd"),
      toDate: format(new Date(data.fromDate), "yyyy-MM-dd"),
      SpecificRequest: data.specialRequest,
      Amount: watch("totalAmount"),
      totalAmount: watch("totalAmount"),
      serviceGroupID: therapy?.serviceGroupId,
      serviceFid: therapy?.serviceId,
      serviceRoomID:
        selectedTimeSlot?.serviceRoomID ||
        therapy?.serviceRoomId ||
        therapy?.serviceRoomID,
      slots: [
        {
          SlotDate:
            data.fromDate && !isNaN(new Date(data.fromDate).getTime())
              ? format(new Date(data.fromDate), "yyyy-MM-dd")
              : "",
          slotStart: selectedTimeSlot?.slotStartTime,
          slotEnd: selectedTimeSlot?.slotEndTime,
        },
      ],
      FirstTimeTaking: null,
      origin: origin || "Nature Therapy",
    };

    setFormData(saveObj);
    setOpenConfirmation(true);
  };

  const handleConfirmBooking = async () => {
    if (isPaymentPending || !formData) return;
    try {
      setIsLoading(true);
      const bookingRes = await BookDetoxTherapy(formData);
      const bookingData = bookingRes?.data;

      if (bookingData?.message) {
        const bookingId = bookingData?.bookingId || bookingData?.data;

        const tempObj = {
          amount: watch("totalAmount"),
          userId: bookingId?.patientUserId,
          paymentFor: "TherapyBooking",
          bookingId: bookingId?.therapyBookingId || bookingId,
        };

        const res = await InitiatePayment(5, bookingId?.patientUserId, tempObj);
        const data = res?.data;

        if (data?.status === 200) {
          setIsLoading(false);
          setIsPaymentPending(true);

          cancelPaymentRef.current = RedirectToSabPaisa(
            data,
            5,
            data.clientTxnId,
            async () => {
              successAlert(bookingData.message);
              setOpenConfirmation(false);
              setIsPaymentPending(false);
              handleClose();
              reset();
              setValue("fromDate", new Date());
            },
            (errorStatus) => {
              const msg =
                errorStatus?.message || "Payment failed or cancelled.";
              errorAlert(msg);
              setOpenConfirmation(false);
              setIsPaymentPending(false);
            },
            {
              paymentFor: "TherapyBooking",
              bookingId: bookingId?.therapyBookingId || bookingId,
              amount: watch("totalAmount"),
              successMessage: bookingData.message,
              bookingSummary: {
                title: therapy?.serviceName || "Nature Therapy",
                category: origin || "Nature Therapy",
                patientName:
                  patientFid?.label ||
                  `${patientFid?.firstName || ""} ${patientFid?.lastName || ""}`.trim(),
                bookingDate: formData?.fromDate || "",
                fromDate: formData?.fromDate || "",
                toDate: formData?.toDate || "",
                bookingTime:
                  selectedTimeSlot?.slotStartTime &&
                  selectedTimeSlot?.slotEndTime
                    ? `${selectedTimeSlot.slotStartTime} - ${selectedTimeSlot.slotEndTime}`
                    : selectedTimeSlot?.slotStartTime || "",
                slots: Array.isArray(formData?.slots)
                  ? formData.slots.map((s) => ({
                      date: s.SlotDate || formData?.fromDate || "",
                      startTime: s.slotStart || "",
                      endTime: s.slotEnd || "",
                    }))
                  : [],
                guests: formData?.no_Of_Person || 1,
                numberOfSessions: formData?.No_Of_Sessions || 1,
                duration: therapy?.duration || "",
              },
            },
          );
        } else {
          setIsLoading(false);
          errorAlert(data?.message || "Failed to initiate payment");
        }
      } else {
        setIsLoading(false);
        errorAlert(bookingData?.message || "Booking failed");
      }
    } catch (error) {
      setIsLoading(false);
      const serverMsg =
        error?.response?.data?.message ||
        "An unexpected error occurred during the booking process.";
      errorAlert(serverMsg);
      console.error(error);
    }
  };

  return (
    <>
      <Modal open={open}>
        <Box
          sx={ModalStyle}
          className="w-[98%] sm:w-[95%] md:w-[90%] lg:w-[80%] xl:w-[75%] 2xl:w-[65%] max-h-[90dvh] overflow-hidden rounded-xl  p-0 no-scrollbar"
        >
          <AnimatePresence>
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              <div className="relative bg-[#f8fafc] rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
                <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 shadow-sm flex items-center justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
                      <span className="bg-emerald-50 p-1.5 rounded-lg flex items-center justify-center">
                        <Event
                          sx={{ fontSize: 20, color: "var(--booking-primary)" }}
                        />
                      </span>
                      {origin === "Yoga Therapy"
                        ? "Book Yoga Therapy"
                        : "Book Nature Therapy"}
                    </h2>
                    {requiredGender && (
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          requiredGender === "female"
                            ? "bg-pink-50 text-pink-700 border-pink-200"
                            : "bg-sky-50 text-sky-700 border-sky-200"
                        }`}
                      >
                        {requiredGenderLabel} Only
                      </span>
                    )}
                  </div>
                  <CancelButtonModal onClick={handleClose} />
                </div>

                <div className="max-h-[calc(90vh-64px)] overflow-y-auto px-4 sm:px-6 py-6 no-scrollbar">
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <motion.div
                        variants={sectionVariants}
                        className="lg:col-span-8 flex flex-col gap-5"
                      >
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                          <div className="bg-emerald-50 px-5 py-3 flex items-center gap-3">
                            <User className="w-4 h-4 text-emerald-700 shrink-0" />
                            <h2 className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex-1">
                              Patient Information
                            </h2>
                            <CommonButton
                              type="button"
                              onClick={() => setOpenAddPatient(true)}
                              label="+ Add Patient"
                              className="bg-white border border-emerald-600 text-emerald-700 text-xs hover:bg-emerald-50 transition-colors shadow-sm shrink-0 px-3 py-1 rounded-md"
                            />
                          </div>

                          <div className="p-5 space-y-4">
                            {requiredGender && !therapyGenderErrorMsg && (
                              <div
                                className={`rounded-lg px-3 py-2 border text-xs font-medium flex items-start gap-2 ${
                                  requiredGender === "female"
                                    ? "bg-pink-50 border-pink-200 text-pink-800"
                                    : "bg-sky-50 border-sky-200 text-sky-800"
                                }`}
                              >
                                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>
                                  {patientFid
                                    ? `Eligible patient selected for this ${requiredGenderLabel}-only therapy.`
                                    : `${requiredGenderLabel} Only Therapy: Please select a ${requiredGenderLabel} patient or click "+ Add Patient".`}
                                </span>
                              </div>
                            )}

                            <div className="flex flex-col">
                              <DropdownField
                                control={control}
                                name="patientFid"
                                placeholder="Select Patient *"
                                dataArray={patientOptions}
                                isClearable={true}
                                searchIcon={true}
                                error={errors.patientFid}
                              />
                              {errors.patientFid && (
                                <p className="text-red-500 text-[10px] mt-1 ml-1">
                                  {errors.patientFid.message}
                                </p>
                              )}
                              {therapyGenderErrorMsg && (
                                <div className="mt-2 rounded-lg px-3 py-2 bg-red-50 border border-red-200 text-red-700 text-[11px] font-medium flex items-start gap-2">
                                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                  <span>
                                    {therapyGenderErrorMsg} Please select a{" "}
                                    {requiredGenderLabel} patient or click
                                    &ldquo;+ Add Patient&rdquo;.
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="col-span-1 sm:col-span-2">
                                <div className="flex flex-col">
                                  <InputField
                                    control={control}
                                    name="fullName"
                                    label="Full Name *"
                                    error={errors.fullName}
                                    shrink={true}
                                  />
                                  {errors.fullName && (
                                    <p className="text-red-500 text-[10px] mt-1 ml-1">
                                      {errors.fullName.message}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col">
                                <InputField
                                  control={control}
                                  name="mobile"
                                  label="Mobile Number *"
                                  error={errors.mobile}
                                  shrink={true}
                                />
                                {errors.mobile && (
                                  <p className="text-red-500 text-[10px] mt-1 ml-1">
                                    {errors.mobile.message}
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-col">
                                <InputField
                                  control={control}
                                  name="email"
                                  label="Email Address *"
                                  error={errors.email}
                                  shrink={true}
                                  dontCapitalize="none"
                                />
                                {errors.email && (
                                  <p className="text-red-500 text-[10px] mt-1 ml-1">
                                    {errors.email.message}
                                  </p>
                                )}
                              </div>
                              <div className="col-span-1 sm:col-span-2">
                                <InputField
                                  control={control}
                                  name="city"
                                  label="City"
                                  error={errors.city}
                                  shrink={true}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                          <div className="bg-emerald-50 px-5 py-3 flex items-center gap-3">
                            <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                            <h2 className="text-xs font-bold text-emerald-700 uppercase tracking-widest">
                              Therapy &amp; Schedule
                            </h2>
                          </div>

                          <div className="p-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="col-span-1 sm:col-span-2">
                                <div className="flex flex-col">
                                  <DropdownField
                                    control={control}
                                    name="serviceFid"
                                    placeholder="Select Therapy *"
                                    dataArray={[]}
                                    error={errors.serviceFid}
                                    isDisabled={true}
                                  />
                                  {errors.serviceFid && (
                                    <p className="text-red-500 text-[10px] mt-1 ml-1">
                                      {errors.serviceFid.message}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col">
                                <DatePickerField
                                  control={control}
                                  name="fromDate"
                                  label="Appointment Date *"
                                  inputFormat="dd-MM-yyyy"
                                  disablePast={true}
                                  error={errors.fromDate}
                                />
                                {errors.fromDate && (
                                  <p className="text-red-500 text-[10px] mt-1 ml-1">
                                    {errors.fromDate.message}
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-col">
                                <InputField
                                  control={control}
                                  name="noOfPerson"
                                  label="Number of Persons *"
                                  type="number"
                                  error={errors.noOfPerson}
                                  disabled={
                                    noCapacityRemains ||
                                    isTherapyGenderMismatch ||
                                    isMissingRequiredGender ||
                                    noGenderCompatibleSlot ||
                                    (selectedSlotCapacity !== null &&
                                      selectedSlotCapacity <= 0)
                                  }
                                  onKeyDown={(e) => {
                                    if (
                                      ["-", "+", "e", "E", "."].includes(e.key)
                                    )
                                      e.preventDefault();
                                  }}
                                  inputProps={{
                                    min: 1,
                                    max:
                                      activeAvailableCapacity !== null &&
                                      activeAvailableCapacity > 0
                                        ? activeAvailableCapacity
                                        : undefined,
                                    step: 1,
                                  }}
                                />
                                {errors.noOfPerson && (
                                  <p className="text-red-500 text-[10px] mt-1 ml-1">
                                    {errors.noOfPerson.message}
                                  </p>
                                )}
                                {capacityWarning && (
                                  <p className="text-amber-700 text-[10px] mt-1 ml-1 font-semibold">
                                    {capacityWarning}
                                  </p>
                                )}
                                {exceedsSelectedCapacity &&
                                  activeAvailableCapacity > 0 && (
                                    <p className="text-red-500 text-[10px] mt-1 ml-1 font-semibold">
                                      Requested {requestedPersons} person(s)
                                      exceeds available capacity (
                                      {activeAvailableCapacity} remaining).
                                    </p>
                                  )}
                                {isTherapyGenderMismatch ||
                                isMissingRequiredGender ? (
                                  <p className="text-red-500 text-[11px] mt-1 ml-1 font-semibold">
                                    Only {requiredGenderLabel} patients can book
                                    this therapy.
                                  </p>
                                ) : noGenderCompatibleSlot ? (
                                  <p className="text-amber-700 text-[11px] mt-1 ml-1 font-semibold">
                                    No slots available for{" "}
                                    {patientGenderLabel || "selected"} patient
                                    on this date.
                                  </p>
                                ) : selectedSlotCapacity !== null ? (
                                  selectedSlotCapacity > 0 ? (
                                    <p className="text-emerald-700 text-[11px] mt-1 ml-1 font-medium">
                                      Available: {selectedSlotCapacity} of{" "}
                                      {activeSelectedSlot?.maxBookings}
                                      {requestedPersons >= 1 &&
                                      !exceedsSelectedCapacity
                                        ? ` • Remaining after ${requestedPersons} person(s): ${remainingAfterSelection}`
                                        : ""}
                                    </p>
                                  ) : (
                                    <p className="text-red-500 text-[11px] mt-1 ml-1 font-semibold">
                                      No capacity remaining for this slot.
                                    </p>
                                  )
                                ) : noCapacityRemains ? (
                                  <p className="text-red-500 text-[11px] mt-1 ml-1 font-semibold">
                                    No capacity remaining for this date.
                                  </p>
                                ) : maxDayAvailableCapacity !== null ? (
                                  <p className="text-slate-500 text-[11px] mt-1 ml-1 font-medium">
                                    Available capacity: up to{" "}
                                    {maxDayAvailableCapacity} person(s)
                                  </p>
                                ) : null}
                                {requiredGender &&
                                  !isTherapyGenderMismatch &&
                                  !isMissingRequiredGender &&
                                  requestedPersons > 1 && (
                                    <p className="text-slate-600 text-[10px] mt-1 ml-1 font-medium">
                                      Note: All {requestedPersons} participants
                                      must be {requiredGenderLabel}.
                                    </p>
                                  )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-5 space-y-4">
                          <InputArea
                            name="specialRequest"
                            control={control}
                            label="Specific Requests or Medical Conditions"
                            placeholder="Please mention any special requirements..."
                            error={errors.specialRequest}
                          />
                          <div className="flex flex-col">
                            <CheckBoxField
                              name="termsAccepted"
                              control={control}
                              label="I agree to the clinical guidelines and terms."
                              error={errors.termsAccepted}
                            />
                            {errors.termsAccepted && (
                              <p className="text-red-500 text-[10px] mt-1 ml-1">
                                {errors.termsAccepted.message}
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.div>

                      <motion.div
                        variants={sectionVariants}
                        className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-0 h-fit"
                      >
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                          <div className="bg-sky-50 px-5 py-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                              <h2 className="text-xs font-bold text-sky-600 uppercase tracking-widest">
                                Available Slots
                              </h2>
                            </div>
                            {selectedSlotCapacity !== null && (
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                  selectedSlotCapacity > 0 &&
                                  !exceedsSelectedCapacity
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-red-100 text-red-600"
                                }`}
                              >
                                {selectedSlotCapacity > 0
                                  ? `${
                                      requestedPersons >= 1 &&
                                      !exceedsSelectedCapacity
                                        ? remainingAfterSelection
                                        : selectedSlotCapacity
                                    } / ${activeSelectedSlot?.maxBookings} left`
                                  : "Full"}
                              </span>
                            )}
                          </div>

                          <div className="p-4 min-h-[180px] flex flex-col">
                            {isSlotsLoading ? (
                              <div className="flex flex-1 items-center justify-center h-40">
                                <div className="w-8 h-8 border-4 border-emerald-100 border-t-emerald-500 rounded-full animate-spin" />
                              </div>
                            ) : doctorSlots?.length > 0 ? (
                              <div className="grid grid-cols-2 gap-2">
                                {doctorSlots.map((slot, index) => {
                                  const isPast = Boolean(slot.isTimePast);
                                  const isAvailable = slot.isAvailable;
                                  const chipCapacity =
                                    getSlotAvailableCapacity(slot);
                                  const isSlotSelected =
                                    selectedTimeSlot?.slotStartTime ===
                                    slot.slotStartTime;
                                  const exceedsThisSlot =
                                    !isSlotSelected &&
                                    chipCapacity !== null &&
                                    chipCapacity > 0 &&
                                    requestedPersons > chipCapacity;

                                  const isDisabled =
                                    isPast || !isAvailable || exceedsThisSlot;
                                  return (
                                    <TimeSlotChip
                                      key={index}
                                      slot={{ ...slot, isAvailable }}
                                      isTimePast={isPast}
                                      requestedPersons={requestedPersons}
                                      requiredGender={requiredGender}
                                      isSelected={isSlotSelected}
                                      onSelect={() => {
                                        if (!isDisabled) {
                                          setSelectedTimeSlot(slot);
                                          setSlotError("");
                                        }
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex flex-col flex-1 items-center justify-center h-40 text-center p-4 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <Clock className="w-8 h-8 text-slate-300 mb-2" />
                                <p className="text-[11px] text-slate-400 font-medium leading-snug">
                                  {fromDate
                                    ? "No slots available for this date"
                                    : "Select a date to view available slots"}
                                </p>
                              </div>
                            )}

                            {slotError && (
                              <p className="text-red-500 text-[11px] mt-2 font-semibold text-center">
                                {slotError}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="bg-emerald-50 rounded-xl shadow-sm border border-emerald-100 p-5">
                          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-emerald-100">
                            <Banknote className="w-4 h-4 text-emerald-700 shrink-0" />
                            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-widest">
                              Bill Summary
                            </h3>
                          </div>

                          <div className="space-y-2.5">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-500 font-medium">
                                Price / Person
                              </span>
                              <span className="font-bold text-slate-700">
                                ₹{watch("perDayAmount")?.toLocaleString()}
                              </span>
                            </div>

                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-500 font-medium">
                                Persons
                              </span>
                              <span className="font-bold text-slate-700">
                                × {watch("noOfPerson")}
                              </span>
                            </div>

                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-500 font-medium">
                                GST &amp; TC
                              </span>
                              <span className="font-bold text-slate-700">
                                0
                              </span>
                            </div>

                            <div className="pt-3 border-t border-emerald-200 flex justify-between items-end gap-3">
                              <div>
                                <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mb-0.5">
                                  Total Amount
                                </p>
                                <p className="text-2xl font-black tracking-tight text-emerald-800">
                                  ₹{watch("totalAmount")?.toLocaleString()}
                                </p>
                              </div>
                              <CommonButton
                                type="submit"
                                label="Book Now"
                                className={
                                  isBookingDisabled
                                    ? "bg-slate-400 text-white cursor-not-allowed opacity-70"
                                    : "bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white transition-all"
                                }
                                disabled={isBookingDisabled}
                              />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 lg:hidden">
                      <CommonButton
                        type="button"
                        onClick={reset}
                        label="Reset"
                        className="border border-red-600 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-xs"
                      />
                      <CommonButton
                        type="submit"
                        label="Confirm Booking"
                        className={
                          isBookingDisabled
                            ? "bg-slate-400 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-not-allowed opacity-70"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-lg text-xs"
                        }
                        disabled={isBookingDisabled}
                      />
                    </div>
                  </form>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </Box>
      </Modal>

      <ConfirmationModal
        confirmationOpen={openConfirmation}
        confirmationSubmitFunc={handleConfirmBooking}
        confirmationLabel="Confirm Therapy Booking"
        confirmationMsg={
          requiredGender
            ? `Are you sure you want to book this ${requiredGenderLabel}-only therapy for ${requestedPersons} ${requestedPersons === 1 ? "person" : "persons"} in the selected slot? (All participants must be ${requiredGenderLabel}.)`
            : "Are you sure you want to book this nature therapy for the selected slot?"
        }
        confirmationHandleClose={() => {
          if (cancelPaymentRef.current) {
            cancelPaymentRef.current();
            cancelPaymentRef.current = null;
          }
          setIsPaymentPending(false);
          setOpenConfirmation(false);
        }}
        confirmationButtonMsg={
          isPaymentPending ? "Processing..." : "Confirm & Pay"
        }
        disabled={isPaymentPending}
      />

      {openAddPatient && (
        <AddPatientModal
          open={openAddPatient}
          handleClose={() => {
            setOpenAddPatient(false);
            handleGetPatientData();
          }}
        />
      )}
    </>
  );
};

export default NatureTherapyBookingModal;
