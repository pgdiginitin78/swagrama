import { format, isValid } from "date-fns";
import { yupResolver } from "@hookform/resolvers/yup";
import { Box, Modal } from "@mui/material";
import {
  CheckCircle2,
  Clock,
  FileText,
  Home,
  Info,
  User
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  getDoctorsByClinicId,
} from "../../../../services/bookAppointment/BookAppointmentServices";
import {
  GetDetoxTherapyByServiceCategory,
  GetTherapyNameByServiceCategory,
  TherapySlots,
} from "../../../../services/healingServices/detoxTherapyServices/DetoxTherapyServices";
import { getRoomList } from "../../../../services/healingServices/wellnessStay/WellnessStayServices";
import CancelButtonModal from "../../../common/button/CancelButtonModal";
import CommonButton from "../../../common/button/CommonButton";
import { useLoader } from "../../../common/commonLoader/LoaderContext";
import DatePickerField from "../../../common/formFields/DatePickerField";
import DropdownField from "../../../common/formFields/DropdownField";
import SearchDropdown from "../../../common/formFields/SearchDropdown";
import InputArea from "../../../common/formFields/InputArea";
import InputField from "../../../common/formFields/InputField";
import AddPatientModal from "../../opdBooking/AddPatientModal";
import { useAdminKeywordSearch } from "../hooks/useAdminKeywordSearch";

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "85%",
  maxWidth: "1200px",
  maxHeight: "90vh",
  bgcolor: "background.paper",
  boxShadow: 24,
  p: 0,
  borderRadius: "9px",
  outline: "none",
  overflow: "hidden",
};

const formatSlotDisplay = (timeStr) => {
  if (!timeStr) return "";
  const [hStr, mStr = "00"] = String(timeStr).split(":");
  const hourNum = parseInt(hStr, 10);
  if (Number.isNaN(hourNum)) return String(timeStr);
  const suffix = hourNum >= 12 ? "PM" : "AM";
  const displayHour = hourNum % 12 || 12;
  return `${String(displayHour).padStart(2, "0")}:${mStr} ${suffix}`;
};

const validationSchema = yup.object().shape({
  bookingCategory: yup.string().required("Required"),
  daycareFacility: yup.object().nullable().required("Required"),
  therapyType: yup.string().required("Required"),
  therapist: yup.object().nullable().required("Required"),
  room: yup.object().nullable().required("Required"),
  bookingDate: yup.date().nullable().required("Required"),
  timeSlot: yup.string().required("Required"),
  patient: yup
    .object()
    .shape({
      id: yup.mixed().required(),
      label: yup.string().required(),
    })
    .nullable()
    .required("Please select a guest"),
});

export default function TherapyAdminBooking({ open, handleClose }) {
  const [serviceCategories, setServiceCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [roomList, setRoomList] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [openAddPatient, setOpenAddPatient] = useState(false);

  const { setIsLoading } = useLoader();

  const {
    searchOptions: patientOptions,
    searching: searchingPatients,
    noOptionsMessage: patientNoOptionsMessage,
    handleSearchInputChange: handlePatientInputChange,
    clearSearchOptions: clearPatientOptions,
  } = useAdminKeywordSearch({
    scope: "all",
    subjectPlural: "patients",
    emptyHint: "Type patient name or mobile...",
  });

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(validationSchema),
    defaultValues: {
      bookingCategory: "OPD",
      therapyType: "abhyanga",
      bookingDate: new Date(),
      selectServiceCategory: null,
      selectService: null,
      patient: null,
      patientId: "",
      timeSlot: "",
    },
  });

  const selectedCategory = watch("bookingCategory");
  const selectServiceCategory = watch("selectServiceCategory");
  const selectService = watch("selectService");
  const bookingDate = watch("bookingDate");
  const selectedSlot = watch("timeSlot");
  const selectedPatient = watch("patient");

  const onSubmit = () => {
    handleClose();
  };

  useEffect(() => {
    if (!open) return;

    GetDetoxTherapyByServiceCategory(5)
      .then((res) => {
        const data = res?.data?.data;
        setIsLoading(false);
        if (Array.isArray(data) && data.length > 0) {
          setServiceCategories(
            data.map((d) => ({
              id: d?.serviceGroupId,
              value: d?.serviceGroupId,
              label: d?.serviceGroupName,
            })),
          );
        } else {
          setServiceCategories([]);
        }
      })
      .catch(() => setServiceCategories([]));

    getDoctorsByClinicId(5)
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
      .catch(() => setDoctorOptions([]));

    getRoomList()
      .then((res) => {
        if (res?.status === 200 && Array.isArray(res?.data?.data)) {
          const data = res.data.data;
          setRoomList(
            data.map((item) => ({
              ...item,
              id: item.roomTypeId,
              value: item.roomTypeId,
              label: item.roomName,
            })),
          );
        } else {
          setRoomList([]);
        }
      })
      .catch(() => setRoomList([]));
  }, [open, setIsLoading]);

  useEffect(() => {
    if (!open) return;
    GetTherapyNameByServiceCategory(
      5,
      selectServiceCategory !== null ? selectServiceCategory?.value : 0,
      1,
      100,
    )
      .then((res) => {
        const responseData = res?.data?.data;
        const list = Array.isArray(responseData?.data)
          ? responseData.data
          : Array.isArray(responseData)
            ? responseData
            : [];
        if (list.length > 0) {
          setServices(
            list.map((d) => ({
              id: d?.serviceId,
              value: d?.serviceId,
              label: d?.serviceName,
            })),
          );
        } else {
          setServices([]);
        }
      })
      .catch(() => setServices([]))
      .finally(() => setIsLoading(false));
  }, [open, selectServiceCategory, setIsLoading]);

  useEffect(() => {
    const serviceId = selectService?.value;
    const parsedDate = bookingDate ? new Date(bookingDate) : null;
    if (!open || !serviceId || !parsedDate || !isValid(parsedDate)) {
      setAvailableSlots([]);
      setLoadingSlots(false);
      return;
    }

    let cancelled = false;
    setLoadingSlots(true);
    TherapySlots(serviceId, format(parsedDate, "yyyy-MM-dd"))
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res?.data?.data) ? res.data.data : [];
        const uniqueMap = new Map();
        rows.forEach((row) => {
          const start = String(row?.startTime ?? "").trim();
          const end = String(row?.endTime ?? "").trim();
          if (!start) return;
          const key = `${start}|${end}`;
          if (!uniqueMap.has(key)) {
            const label = end
              ? `${formatSlotDisplay(start)} - ${formatSlotDisplay(end)}`
              : formatSlotDisplay(start);
            uniqueMap.set(key, {
              key,
              startTime: start,
              endTime: end,
              label,
            });
          }
        });
        const sorted = Array.from(uniqueMap.values()).sort((a, b) =>
          a.startTime.localeCompare(b.startTime),
        );
        setAvailableSlots(sorted);
        if (selectedSlot && !sorted.some((s) => s.label === selectedSlot)) {
          setValue("timeSlot", "");
        }
      })
      .catch(() => {
        if (!cancelled) setAvailableSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectService, bookingDate, selectedSlot, setValue]);

  useEffect(() => {
    if (selectedPatient !== null && selectedPatient !== undefined) {
      setValue(
        "patientId",
        selectedPatient?.patientId ??
          selectedPatient?.id ??
          selectedPatient?.userId ??
          "",
      );
    } else {
      setValue("patientId", "");
    }
  }, [selectedPatient, setValue]);

  return (
    <>
      <Modal open={open}>
        <Box sx={modalStyle}>
          <div className="flex flex-col h-full max-h-[90vh] bg-slate-50">
            <div className="bg-white px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 sticky top-0 z-10">
              <div>
                <h1 className="text-xl font-bold text-[#003d32] tracking-tight">
                  Therapy Booking
                </h1>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Schedule a new wellness session in the digital sanctuary.
                </p>
              </div>
              <CancelButtonModal onClick={handleClose} />
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 no-scrollbar">
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="grid grid-cols-1 lg:grid-cols-3 gap-4"
              >
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-white p-5 rounded-[9px] border shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="p-1.5 bg-slate-50 rounded-md flex items-center space-x-2">
                        <User className="text-[#003d32]" size={18} />
                        <h2 className="text-lg font-bold text-[#003d32]">
                          Patient Selection
                        </h2>
                      </div>
                      <CommonButton
                        type="button"
                        onClick={() => setOpenAddPatient(true)}
                        label="+ Add Patient"
                        className="bg-white text-booking-primary  border border-booking-primary hover:bg-emerald-50 transition-all shadow-sm shrink-0"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="">
                        <SearchDropdown
                          control={control}
                          name="patient"
                          placeholder="Search by Name or Number..."
                          searchIcon={true}
                          error={errors.patient}
                          dataArray={patientOptions}
                          handleInputChange={handlePatientInputChange}
                          isLoading={searchingPatients}
                          noOptionsMessage={patientNoOptionsMessage}
                          isClearable={true}
                        />
                      </div>
                      <div className="">
                        <InputField
                          control={control}
                          name="patientId"
                          label="Patient ID"
                          disabled={true}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                          Booking Category
                        </label>
                        <div className="flex bg-slate-100/80 p-1 rounded-xl w-full">
                          <button
                            type="button"
                            onClick={() => setValue("bookingCategory", "OPD")}
                            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${selectedCategory === "OPD" ? "bg-green-200 text-[#003d32] shadow-sm scale-[1.01]" : "text-slate-500 hover:text-slate-700"}`}
                          >
                            OPD
                          </button>
                          <button
                            type="button"
                            onClick={() => setValue("bookingCategory", "IPD")}
                            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${selectedCategory === "IPD" ? "bg-green-200 text-[#003d32] shadow-sm scale-[1.01]" : "text-slate-500 hover:text-slate-700"}`}
                          >
                            IPD
                          </button>
                          <button
                            type="button"
                            onClick={() => setValue("bookingCategory", "Both")}
                            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${selectedCategory === "Both" ? "bg-green-200 text-[#003d32] shadow-sm scale-[1.01]" : "text-slate-500 hover:text-slate-700"}`}
                          >
                            Both
                          </button>
                        </div>
                      </div>
                      {/* <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        Daycare Facility
                      </label>
                      <DropdownField
                        control={control}
                        name="daycareFacility"
                        placeholder="Select Suite/Room"
                        error={errors.daycareFacility}
                        dataArray={[]}
                      />
                    </div> */}
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-[9px] border shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="p-1.5 bg-slate-50 rounded-md">
                        <Home className="text-[#003d32]" size={18} />
                      </div>
                      <h2 className="text-lg font-bold text-[#003d32]">
                        Therapy Details 
                      </h2>
                    </div>
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                          Therapy Type
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="">
                            <DropdownField
                              control={control}
                              name="selectServiceCategory"
                              placeholder="Select Category"
                              searchIcon={true}
                              error={errors.selectServiceCategory}
                              dataArray={serviceCategories}
                              isSearchable={true}
                              isClearable={true}
                            />
                          </div>
                          <div className="">
                            <DropdownField
                              control={control}
                              name="selectService"
                              placeholder="Select Service"
                              searchIcon={true}
                              error={errors.selectService}
                              dataArray={services}
                              isSearchable={true}
                              isClearable={true}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                            Therapist Assignment
                          </label>
                          <DropdownField
                            control={control}
                            name="therapist"
                            placeholder="Select Therapist"
                            error={errors.therapist}
                            dataArray={doctorOptions}
                            isSearchable={true}
                            isClearable={true}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                            Room Assignment
                          </label>
                          <DropdownField
                            control={control}
                            name="room"
                            placeholder="Select Room"
                            error={errors.room}
                            dataArray={roomList}
                            isSearchable={true}
                            isClearable={true}
                          />
                        </div>
                        <div className="bg-emerald-50/30 p-5 rounded-[9px] border border-emerald-300 shadow-sm col-span-2">
                          <div className="flex items-center gap-2 mb-3">
                            <Info size={16} className="text-[#003d32]" />
                            <h2 className="text-[11px] font-black text-[#003d32] uppercase tracking-wider">
                              Booking Guidelines
                            </h2>
                          </div>
                          <div className="space-y-2.5">
                            {[
                              "Confirm therapist availability.",
                              "IPD require room verification.",
                              "Cancellation: 4h prior notice.",
                            ].map((text, i) => (
                              <p
                                key={i}
                                className="flex gap-2.5 text-[11px] text-slate-600 font-medium leading-tight"
                              >
                                <div className="w-1 h-1 bg-emerald-500 rounded-full mt-1.5 shrink-0" />
                                {text}
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-[#003d32] p-5 rounded-[9px] shadow-xl shadow-[#003d32]/10 text-white">
                    <div className="flex items-center gap-2 mb-4">
                      <Clock size={18} className="text-emerald-400" />
                      <h2 className="text-lg font-bold">Scheduling</h2>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-emerald-100/40 uppercase tracking-wider">
                          Select Date
                        </label>
                        <DatePickerField
                          control={control}
                          name="bookingDate"
                          inputFormat="dd-MM-yyyy"
                          disablePast={true}
                          error={errors.bookingDate}
                        />
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-emerald-100/40 uppercase tracking-wider">
                          Available Slots
                        </label>
                        {loadingSlots ? (
                          <div className="py-4 text-center text-[11px] font-semibold text-emerald-100/70">
                            Loading available slots...
                          </div>
                        ) : availableSlots.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2.5 max-h-[200px] overflow-y-auto no-scrollbar">
                            {availableSlots.map((slot) => (
                              <button
                                key={slot.key}
                                type="button"
                                onClick={() => setValue("timeSlot", slot.label)}
                                className={`py-2 px-2 rounded-xl text-[10.5px] font-bold transition-all border ${
                                  selectedSlot === slot.label
                                    ? "bg-white text-[#003d32] border-white shadow-md scale-[1.02]"
                                    : "bg-[#004d40] text-emerald-50/75 border-emerald-500/15 hover:border-emerald-500/35 hover:text-white"
                                }`}
                              >
                                {slot.label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="py-4 px-3 rounded-xl bg-[#004d40]/50 border border-emerald-500/15 text-center text-[11px] font-medium text-emerald-100/70">
                            {selectService?.value
                              ? "No slots available for selected therapy and date"
                              : "Select a therapy service to load slots"}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#4d5d30] p-5 rounded-[9px] shadow-xl shadow-[#4d5d30]/10 text-white">
                    <div className="flex items-center gap-2 mb-3">
                      <FileText size={18} className="text-lime-400" />
                      <h2 className="text-lg font-bold">Session Notes</h2>
                    </div>
                    <InputArea
                      control={control}
                      name="notes"
                      label="Special medical instructions..."
                      multiline={true}
                      minRows={3}
                      maxRows={5}
                    />
                  </div>
                </div>
                <div className="flex justify-end items-center gap-3 mt-3 md:mt-0 col-span-4">
                  <CommonButton
                    type="button"
                    label="Reset"
                    className="border border-red-600 text-red-600 bg-red-50"
                  />
                  <CommonButton
                    type="submit"
                    label="Create Booking"
                    icon={<CheckCircle2 size={16} />}
                    className="!h-auto !px-5 !py-2 !bg-[#003d32] !text-white !text-sm !font-bold g flex items-center gap-2 hover:!bg-[#002b23] transition-all shadow-md active:scale-95"
                  />
                </div>
              </form>
            </div>
          </div>
        </Box>
      </Modal>
      {openAddPatient && (
        <AddPatientModal
          open={openAddPatient}
          handleClose={() => {
            setOpenAddPatient(false);
            clearPatientOptions();
          }}
        />
      )}
    </>
  );
}
