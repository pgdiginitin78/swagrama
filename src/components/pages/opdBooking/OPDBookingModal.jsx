import { yupResolver } from "@hookform/resolvers/yup";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Stethoscope } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import PatientInfoIcon from "../../../assets/PatientInfo.svg";
import ScheduleIcon from "../../../assets/ScheduleIcon.svg";
import TimeSlotsIcon from "../../../assets/timeSlotsIcon.svg";
import { useAuth } from "../../../context/AuthContext";
import {
  bookAppointment,
  getClinicList,
  getDoctorAvailableSlots,
  getDoctorsByClinicId,
  getLocationList,
  getPatientDataByMobileNo,
  getServicesByClinicId,
  InitiatePayment,
} from "../../../services/bookAppointment/BookAppointmentServices";
import CancelButtonModal from "../../common/button/CancelButtonModal";
import CommonButton from "../../common/button/CommonButton";
import { useLoader } from "../../common/commonLoader/LoaderContext";
import ConfirmationModal from "../../common/ConfirmationModal";
import DatePickerField from "../../common/formFields/DatePickerField";
import DropdownField from "../../common/formFields/DropdownField";
import { errorAlert, successAlert } from "../../common/toast/CustomToast";
import AddPatientModal from "./AddPatientModal";
import { RedirectToSabPaisa } from "./RedirectToSabPaisa";

import BookAppointmentIcon from "../../../assets/bookAppointment.svg";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  bgcolor: "background.paper",
  boxShadow: 24,
  outline: "none",
  zIndex: 100,
};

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

const statusData = [
  { id: "1", value: "1", label: "Check-In" },
  { id: "2", value: "2", label: "Check-Out" },
];

const dropdownObjectSchema = yup
  .object()
  .shape({
    id: yup.mixed().required(),
    label: yup.string().required(),
  })
  .nullable()
  .required("This field is required");

const validationSchema = yup.object().shape({
  location: dropdownObjectSchema.typeError("Location is required"),
  clinicFid: dropdownObjectSchema.typeError("Clinic is required"),
  serviceFid: dropdownObjectSchema.typeError("Service is required"),
  patientFid: dropdownObjectSchema.typeError("Patient is required"),
  doctorFid: dropdownObjectSchema.typeError("Doctor is required"),
  appointmentDate: yup
    .date()
    .nullable()
    .required("Appointment date is required")
    .typeError("Appointment date is required"),
});

function TimeSlotChip({ slot, isSelected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!slot.slotStartTime}
      className={`
        relative px-2 py-2 rounded-md font-semibold text-[10px] transition-all duration-200 
        ${
          isSelected
            ? "bg-booking-primary text-white shadow-md"
            : "bg-slate-100 text-booking-label hover:bg-booking-primaryLight border border-booking-border"
        }
        disabled:opacity-40 disabled:cursor-not-allowed
      `}
    >
      <span className="flex items-center space-x-1 whitespace-nowrap">
        <span className="font-bold">{slot.slotStartTime}</span>
        <NavigateNextIcon sx={{ fontSize: 14 }} />
        <span className="font-normal opacity-90">{slot.slotEndTime}</span>
      </span>
    </button>
  );
}

export default function OPDBookingModal({
  open,
  handleClose,
  selectedTherapy,
}) {
  const [locationListOptions, setLocationListOptions] = useState([]);
  const [clinicsOptions, setClinicOptions] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [slotError, setSlotError] = useState("");
  const [loading, setLoading] = useState(false);
  const [servicesOptions, setServicesOptions] = useState([]);
  const [openAddPatientModal, setOpenAddPatientModal] = useState(false);
  const [patientOptions, setPatientOptions] = useState([]);
  const [doctorSlots, setDoctorSlots] = useState([]);
  const [ipAddress, setIpAddress] = useState(null);
  const [finalSaveObj, setFinalSaveObj] = useState(null);
  const [openConfirmationModal, setOpenConfirmationModal] = useState(false);
  const [isPaymentPending, setIsPaymentPending] = useState(false);
  const cancelPaymentRef = useRef(null);

  const {
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: {
      clinicFid: null,
      patientFid: null,
      doctorFid: null,
      serviceFid: null,
      appointmentDate: new Date(),
      Status: null,
      ServiceDetails: "",
      taxDetails: "",
      EncounterStatus: "",
      location: null,
    },
    resolver: yupResolver(validationSchema),
    mode: "onChange",
  });

  const clinicFidValue = watch("clinicFid");
  const locationValue = watch("location");
  const doctorValue = watch("doctorFid");
  const appointmentDate = watch("appointmentDate");
  const selectedServiceValue = watch("serviceFid");
  const patientFid = watch("patientFid");

  const { user } = useAuth();
  const { setIsLoading } = useLoader();

  const handleReset = () => {
    setValue("doctorFid", null);
    setValue("appointmentDate", new Date());
    setValue("serviceFid", null);
    setSelectedTimeSlot(null);
    setSlotError("");
  };

  const handleBookAppointment = (dataObj) => {
    if (!user) {
      errorAlert("login first");
      return;
    }
    if (!selectedTimeSlot) {
      setSlotError("Please select a time slot");
      return;
    }
    setSlotError("");
    const saveObj = {
      macId: "",
      macIp: ipAddress || "",
      clinicFid: dataObj.clinicFid?.id,
      patientFid: dataObj.patientFid?.id,
      doctorFid: dataObj?.doctorFid?.id,
      departmentFid:
        dataObj?.doctorFid?.departmentFid ??
        dataObj?.doctorFid?.departmentId ??
        dataObj?.doctorFid?.departmentID ??
        null,
      serviceFid: dataObj.serviceFid?.id ? String(dataObj.serviceFid.id) : "",
      appoinmentDate:
        dataObj.appointmentDate &&
        !isNaN(new Date(dataObj.appointmentDate).getTime())
          ? format(new Date(dataObj.appointmentDate), "yyyy-MM-dd")
          : "",
      Status: dataObj.Status?.label || "",
      SloteEndTime: selectedTimeSlot?.slotEndTime,
      SloteStartTime: selectedTimeSlot?.slotStartTime,
      ServiceDetails: dataObj.ServiceDetails,
      taxDeatils: dataObj.taxDetails,
      EncounterStatus: dataObj?.EncounterStatus,
      bookingSource: "web",
    };
    setFinalSaveObj(saveObj);
    setOpenConfirmationModal(true);
  };

  const initiatePayment = async () => {
    if (isPaymentPending) return;
    try {
      const userId = user?.userId;

      const tempObj = {
        amount: selectedServiceValue?.charges || 0,
        SloteEndTime: selectedTimeSlot?.slotEndTime,
        SloteStartTime: selectedTimeSlot?.slotStartTime,
        appointmentDate:
          appointmentDate && !isNaN(new Date(appointmentDate).getTime())
            ? format(new Date(appointmentDate), "yyyy-MM-dd")
            : "",
        userId: patientFid !== null ? patientFid?.id : userId,
        paymentFor: "OPD",
      };
      setIsLoading(true);
      const res = await InitiatePayment(
        clinicFidValue?.id,
        patientFid !== null ? patientFid?.id : userId,
        tempObj,
      );
      const data = res?.data;

      if (data?.status === 200) {
        setIsLoading(false);
        setIsPaymentPending(true);

        cancelPaymentRef.current = RedirectToSabPaisa(
          data,
          clinicFidValue?.id,
          data.clientTxnId,
          async () => {
            const res = await bookAppointment(
              finalSaveObj,
              patientFid !== null ? patientFid?.id : userId,
            );
            if (res.data.status === 200 || res.data.statusCode === 201) {
              successAlert(res.data.message);
              setOpenConfirmationModal(false);
              setIsPaymentPending(false);
              handleClose();
              reset();
              setValue("appointmentDate", new Date());
            }
          },
          (errorStatus) => {
            const msg =
              errorStatus?.message ||
              "Payment failed or cancelled. Please try again.";
            errorAlert(msg);
            setOpenConfirmationModal(false);
            setIsPaymentPending(false);
          },
          {
            paymentFor: "OPD",
            amount: tempObj.amount,
            opdBookingPayload: finalSaveObj,
            opdUserId: patientFid !== null ? patientFid?.id : userId,
            bookingSummary: {
              title: selectedServiceValue?.label || "OPD Consultation",
              category: "OPD Consultation",
              patientName:
                patientFid?.label ||
                `${patientFid?.firstName || ""} ${patientFid?.lastName || ""}`.trim(),
              mobile: patientFid?.mobileNo || "",
              doctorName: doctorValue?.label || "",
              bookingDate: tempObj.appointmentDate,
              bookingTime:
                selectedTimeSlot?.slotStartTime && selectedTimeSlot?.slotEndTime
                  ? `${selectedTimeSlot.slotStartTime} - ${selectedTimeSlot.slotEndTime}`
                  : selectedTimeSlot?.slotStartTime || "",
              date: tempObj.appointmentDate,
              slot:
                selectedTimeSlot?.slotStartTime && selectedTimeSlot?.slotEndTime
                  ? `${selectedTimeSlot.slotStartTime} - ${selectedTimeSlot.slotEndTime}`
                  : "",
            },
          },
        );
      } else {
        setIsLoading(false);
        errorAlert(data?.message || "Failed to initiate payment");
      }
    } catch (error) {
      setIsLoading(false);
      errorAlert(error?.message || "Payment initiation failed");
    }
  };

  useEffect(() => {
    getLocationList()
      .then((res) => {
        const data = res?.data?.data;
        if (Array.isArray(data) && data.length > 0) {
          const formatted = data.map((item) => ({
            ...item,
            id: item.fid,
            value: item.fid,
            label: item.locationName,
          }));
          setLocationListOptions(formatted);
          const filterLocation = formatted.filter(
            (item) => item.label === "Narhe",
          );
          setValue("location", filterLocation[0] || null);
        } else {
          setLocationListOptions([]);
        }
      })
      .catch((error) => console.error("Error fetching locations:", error));
  }, [setValue]);

  useEffect(() => {
    if (locationValue?.id > 0) {
      getClinicList(locationValue?.id)
        .then((res) => {
          const data = res?.data?.data;
          if (Array.isArray(data) && data.length > 0) {
            setClinicOptions(
              data.map((item) => ({
                ...item,
                id: item.clinicid,
                value: item.clinicid,
                label: item.clinicName,
              })),
            );
          } else {
            setClinicOptions([]);
          }
        })
        .catch((err) => console.error("Error fetching clinics:", err?.message));
    }
  }, [locationValue]);

  useEffect(() => {
    if (Array.isArray(clinicsOptions) && clinicsOptions.length > 0) {
      const filterClinic = clinicsOptions.filter(
        (item) => item.label === "Swagram Community",
      );
      setValue("clinicFid", filterClinic[0] || null);
    }
  }, [clinicsOptions, setValue]);

  useEffect(() => {
    if (clinicFidValue?.id > 0) {
      setValue("doctorFid", null);
      setDoctorSlots([]);
      setSelectedTimeSlot(null);
      setSlotError("");

      getDoctorsByClinicId(clinicFidValue?.id)
        .then((res) => {
          const data = res?.data?.data;
          if (Array.isArray(data) && data.length > 0) {
            setDoctorOptions(
              data.map((item) => ({
                ...item,
                id: item.userId,
                value: item.userId,
                label: `${item.firstName || ""} ${item.lName || ""}`.trim(),
              })),
            );
          } else {
            setDoctorOptions([]);
          }
        })
        .catch((error) => error);

      getServicesByClinicId(clinicFidValue?.id)
        .then((res) => {
          const data = res?.data?.data;
          if (Array.isArray(data) && data.length > 0) {
            setServicesOptions(
              data.map((item) => ({
                ...item,
                id: item.serviceFid,
                value: item.serviceFid,
                label: `${item.serviceName || ""}`,
              })),
            );
          } else {
            setServicesOptions([]);
          }
        })
        .catch((error) => error);

      if (user !== null && (user?.userId || user?.mobileNo)) {
        getPatientDataByMobileNo(
          user?.mobileNo,
          user?.userId,
          "OPD",
          clinicFidValue?.id,
        )
          .then((res) => {
            const data = res?.data?.data;
            if (Array.isArray(data) && data.length > 0) {
              setPatientOptions(
                data.map((item) => ({
                  ...item,
                  id: item.userId ?? item.patientId,
                  value: item.userId ?? item.patientId,
                  label: `${item.firstName || ""} ${item.lastName || ""}`.trim(),
                })),
              );
            } else {
              setPatientOptions([]);
            }
          })
          .catch((error) => error);
      }
    }
  }, [clinicFidValue, user, setValue]);

  useEffect(() => {
    if (
      doctorValue !== null &&
      appointmentDate !== null &&
      clinicFidValue !== null
    ) {
      setSelectedTimeSlot(null);
      setSlotError("");
      setLoading(true);
      setDoctorSlots([]);
      getDoctorAvailableSlots(
        doctorValue.id,
        appointmentDate && !isNaN(new Date(appointmentDate).getTime())
          ? format(new Date(appointmentDate), "yyyy-MM-dd")
          : "",
        clinicFidValue.id,
      )
        .then((res) => {
          const data = res?.data?.data;
          if (Array.isArray(data) && data.length > 0) {
            setDoctorSlots(data);
          } else {
            setDoctorSlots([]);
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setDoctorSlots([]);
      setSelectedTimeSlot(null);
    }
  }, [doctorValue, appointmentDate, clinicFidValue]);

  useEffect(() => {
    if (Array.isArray(patientOptions) && patientOptions.length > 0) {
      const filterPatient = patientOptions.filter(
        (item) => item.id === user?.userId,
      );
      setValue("patientFid", filterPatient[0] || null);
    }
  }, [patientOptions, user, setValue]);

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then((res) => res.json())
      .then((data) => setIpAddress(data?.ip ?? null))
      .catch((error) => console.error("Error:", error));
  }, []);

  useEffect(() => {
    if (
      selectedTherapy !== undefined &&
      Array.isArray(doctorOptions) &&
      doctorOptions.length > 0
    ) {
      const filterdDoctor = doctorOptions.filter(
        (item) => item.id === selectedTherapy?.doctorId,
      );
      setValue("doctorFid", filterdDoctor[0] || null);
    }
  }, [selectedTherapy, doctorOptions, setValue]);

  return (
    <>
      <Modal
        open={open}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box sx={style} className="rounded-xl">
          <AnimatePresence>
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="w-[95vw] sm:w-[85vw] md:w-[75vw] lg:w-[900px] xl:w-[1000px] max-w-[1200px]"
            >
              <div className="relative bg-booking-bg rounded-2xl shadow-2xl border border-booking-border overflow-hidden">
                <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-booking-border px-4 sm:px-6 py-4 shadow-sm">
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3 w-full">
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 200,
                          damping: 15,
                        }}
                        className="w-11 h-11 rounded-xl bg-booking-primary flex items-center justify-center shadow-md"
                      >
                        <img
                          src={BookAppointmentIcon}
                          className="w-6 h-6 text-white"
                        />
                      </motion.div>
                      <div>
                        <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-booking-text whitespace-nowrap">
                          Book an Appointment
                        </h1>
                        <p className="text-xs text-booking-label hidden sm:block">
                          Schedule your visit with our healthcare professionals
                        </p>
                      </div>
                    </div>
                    <CancelButtonModal onClick={handleClose} />
                  </div>
                </div>

                <div className="max-h-[calc(90vh-88px)] overflow-y-auto px-4 sm:px-6 py-6 no-scrollbar">
                  <form
                    onSubmit={handleSubmit(handleBookAppointment)}
                    className="space-y-5"
                  >
                    <div className="grid lg:grid-cols-3 gap-5">
                      <motion.div
                        variants={sectionVariants}
                        className="lg:col-span-2 space-y-5"
                      >
                        <div className="bg-booking-surface rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden border border-booking-border">
                          <div className="bg-booking-primaryLight px-4 py-2 flex items-center gap-2">
                            <div className="p-1.5 bg-booking-primary/10 rounded-lg">
                              <img
                                src={PatientInfoIcon}
                                className="w-5 h-5 text-booking-primary"
                              />
                            </div>
                            <h2 className="text-base sm:text-lg font-bold text-booking-primary">
                              Patient Information
                            </h2>
                          </div>
                          <div className="p-4 sm:p-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="flex justify-end col-span-2">
                                <CommonButton
                                  label="+ Add Patient"
                                  className="border border-emerald-500 hover:bg-emerald-50 text-emerald-500"
                                  onClick={() => {
                                    if (user !== null) {
                                      setOpenAddPatientModal(true);
                                    } else {
                                      errorAlert("Please login first");
                                    }
                                  }}
                                />
                              </div>
                              <DropdownField
                                control={control}
                                name="location"
                                placeholder="Select Location *"
                                dataArray={locationListOptions}
                                error={errors.location}
                                isDisabled={true}
                              />
                              <DropdownField
                                control={control}
                                name="clinicFid"
                                placeholder="Select Clinic *"
                                dataArray={clinicsOptions}
                                error={errors.clinicFid}
                                isDisabled={true}
                              />
                              <DropdownField
                                control={control}
                                name="serviceFid"
                                placeholder="Select Service *"
                                dataArray={servicesOptions}
                                error={errors.serviceFid}
                              />
                              <DropdownField
                                control={control}
                                name="patientFid"
                                placeholder="Select Patient *"
                                dataArray={patientOptions}
                                error={errors.patientFid}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="bg-booking-surface rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden border border-booking-border">
                          <div className="bg-booking-primaryLight px-4 py-2 flex items-center gap-2">
                            <div className="p-1.5 bg-booking-primary/10 rounded-lg">
                              <img
                                src={ScheduleIcon}
                                className="w-5 h-5 text-booking-primary"
                              />
                            </div>
                            <h2 className="text-base sm:text-lg font-bold text-booking-primary">
                              Schedule Details
                            </h2>
                          </div>
                          <div className="p-4 sm:p-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <DatePickerField
                                  control={control}
                                  name="appointmentDate"
                                  label="Appointment Date *"
                                  inputFormat="dd-MM-yyyy"
                                  disablePast={true}
                                  error={errors.appointmentDate}
                                  weekDays={selectedTherapy?.weekDays}
                                />
                              </div>
                              {/* <div>
                                <DropdownField
                                  control={control}
                                  name="Status"
                                  placeholder="Select Status"
                                  dataArray={statusData}
                                />
                              </div> */}
                              <div className="">
                                <DropdownField
                                  control={control}
                                  name="doctorFid"
                                  placeholder="Doctor Name*"
                                  dataArray={doctorOptions}
                                  error={errors.doctorFid}
                                  menuPlacement={"top"}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>

                      <motion.div
                        variants={sectionVariants}
                        className="lg:col-span-1"
                      >
                        <div className="bg-booking-surface rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden border border-booking-border lg:sticky lg:top-0">
                          <div className="bg-booking-secondaryLight px-4 py-2 flex items-center gap-2">
                            <div className="p-1.5 bg-booking-secondary/10 rounded-lg">
                              <img
                                src={TimeSlotsIcon}
                                className="w-5 h-5 text-booking-secondary"
                              />
                            </div>
                            <h2 className="text-base sm:text-lg font-bold text-booking-secondary">
                              Available Slots
                            </h2>
                          </div>

                          <div className="p-4 sm:p-5">
                            <AnimatePresence mode="wait">
                              {!doctorValue ? (
                                <motion.div
                                  key="no-doctor"
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  className="flex flex-col items-center justify-center py-12 text-center"
                                >
                                  <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center mb-4 shadow-inner">
                                    <Stethoscope className="w-8 h-8 text-slate-400" />
                                  </div>
                                  <p className="text-slate-600 text-sm font-medium mb-1">
                                    No Doctor Selected
                                  </p>
                                  <p className="text-slate-400 text-xs px-4">
                                    Please select a doctor and date to view
                                    available time slots
                                  </p>
                                </motion.div>
                              ) : loading ? (
                                <motion.div
                                  key="loading"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="flex flex-col items-center justify-center py-12"
                                >
                                  <div className="relative">
                                    <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                                    <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-b-teal-600 rounded-full animate-spin animation-delay-150"></div>
                                  </div>
                                  <p className="text-slate-600 text-sm font-medium mt-4">
                                    Loading available slots...
                                  </p>
                                </motion.div>
                              ) : doctorSlots.length === 0 ? (
                                <motion.div
                                  key="no-slots"
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  className="flex flex-col items-center justify-center py-12 text-center"
                                >
                                  <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-200 rounded-full flex items-center justify-center mb-4 shadow-inner">
                                    <Clock className="w-8 h-8 text-orange-500" />
                                  </div>
                                  <p className="text-slate-600 text-sm font-medium mb-1">
                                    No Slots Available
                                  </p>
                                  <p className="text-slate-400 text-xs px-4">
                                    No available slots for the selected date
                                  </p>
                                </motion.div>
                              ) : (
                                <motion.div
                                  key="slots"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="space-y-4 max-h-[450px] overflow-y-auto overflow-x-hidden pr-1 no-scrollbar"
                                >
                                  <div>
                                    <div className="grid grid-cols-2 gap-2">
                                      {(Array.isArray(doctorSlots)
                                        ? doctorSlots
                                        : []
                                      ).map((slot, index) => (
                                        <TimeSlotChip
                                          key={index}
                                          slot={slot}
                                          isSelected={
                                            selectedTimeSlot?.slotStartTime ===
                                            slot.slotStartTime
                                          }
                                          onSelect={() => {
                                            setSelectedTimeSlot(slot);
                                            setSlotError("");
                                          }}
                                        />
                                      ))}
                                    </div>
                                  </div>

                                  {slotError && (
                                    <p className="text-red-500 text-xs mt-1">
                                      {slotError}
                                    </p>
                                  )}

                                  {selectedTimeSlot && (
                                    <motion.div
                                      initial={{
                                        opacity: 0,
                                        y: 10,
                                        scale: 0.95,
                                      }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      className="mt-4 p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border-2 border-emerald-200 shadow-sm"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div>
                                          <p className="text-xs text-emerald-600 font-semibold mb-1 uppercase tracking-wide">
                                            Selected Time
                                          </p>
                                          <p className="text-base font-bold text-booking-primaryDark">
                                            {selectedTimeSlot.slotStartTime} To{" "}
                                            {selectedTimeSlot.slotEndTime}
                                          </p>
                                        </div>
                                        <div className="w-10 h-10 bg-booking-primary rounded-full flex items-center justify-center">
                                          <svg
                                            className="w-5 h-5 text-white"
                                            fill="none"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="2"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                          >
                                            <path d="M5 13l4 4L19 7" />
                                          </svg>
                                        </div>
                                      </div>
                                    </motion.div>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {slotError && doctorSlots.length === 0 && (
                              <p className="text-red-500 text-xs mt-2 text-center">
                                {slotError}
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    </div>

                    <motion.div
                      variants={sectionVariants}
                      className="flex flex-col sm:flex-row justify-end items-center gap-3 pt-4 border-t border-slate-200"
                    >
                      <CommonButton
                        type="button"
                        label="Reset"
                        onClick={handleReset}
                        className="bg-white border px-5 border-red-500 text-red-500 hover:bg-red-50 transition-all duration-200"
                      />
                      <CommonButton
                        type="submit"
                        label="Book Appointment"
                        className="bg-booking-primary hover:bg-booking-primaryDark text-white transition-all duration-200"
                      />
                    </motion.div>
                  </form>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </Box>
      </Modal>

      {openAddPatientModal && (
        <AddPatientModal
          open={openAddPatientModal}
          handleClose={() => setOpenAddPatientModal(false)}
        />
      )}

      <ConfirmationModal
        confirmationOpen={openConfirmationModal || isPaymentPending}
        confirmationHandleClose={() => {
          if (isPaymentPending) {
            cancelPaymentRef.current?.();
            setIsPaymentPending(false);
            setOpenConfirmationModal(false);
          } else {
            setOpenConfirmationModal(false);
          }
        }}
        confirmationSubmitFunc={isPaymentPending ? () => {} : initiatePayment}
        confirmationLabel={
          isPaymentPending ? "Payment in Progress" : "Confirm Booking"
        }
        confirmationMsg={
          isPaymentPending
            ? "Please complete the transaction in the new tab to book your appointment. Do not close this window."
            : "Are you sure you want to book this appointment?"
        }
        confirmationButtonMsg={isPaymentPending ? "Waiting..." : "Confirm"}
        disabled={isPaymentPending}
      />

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #10b981;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #059669;
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #10b981 transparent;
        }
        @keyframes spin-delay {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animation-delay-150 {
          animation-delay: 150ms;
        }
      `}</style>
    </>
  );
}
