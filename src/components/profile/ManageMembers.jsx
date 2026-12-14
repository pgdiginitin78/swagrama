import { Box, FormHelperText, Modal } from "@mui/material";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Droplet,
  Heart,
  Pencil,
  Phone,
  Plus,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { getPatientDataByMobileNo } from "../../services/bookAppointment/BookAppointmentServices";
import { updatePatient } from "../../services/login/LoginServices";
import ConfirmationModal from "../common/ConfirmationModal";
import CommonButton from "../common/button/CommonButton";
import { useLoader } from "../common/commonLoader/LoaderContext";
import DatePickerField from "../common/formFields/DatePickerField";
import DropdownField from "../common/formFields/DropdownField";
import InputArea from "../common/formFields/InputArea";
import InputField from "../common/formFields/InputField";
import { errorAlert, successAlert } from "../common/toast/CustomToast";
import AddPatientModal from "../pages/opdBooking/AddPatientModal";
import { ModalStyle } from "../common/modalStyle/ModalStyle";

const relationOptions = [
  { value: "Self", label: "Self" },
  { value: "Father", label: "Father" },
  { value: "Mother", label: "Mother" },
  { value: "Spouse", label: "Spouse" },
  { value: "Son", label: "Son" },
  { value: "Daughter", label: "Daughter" },
  { value: "Brother", label: "Brother" },
  { value: "Sister", label: "Sister" },
  { value: "Other", label: "Other" },
];

const bloodGroupOptions = [
  { id: 1, value: "A+", label: "A+" },
  { id: 2, value: "A-", label: "A-" },
  { id: 3, value: "B+", label: "B+" },
  { id: 4, value: "B-", label: "B-" },
  { id: 5, value: "AB+", label: "AB+" },
  { id: 6, value: "AB-", label: "AB-" },
  { id: 7, value: "O+", label: "O+" },
  { id: 8, value: "O-", label: "O-" },
];

const FAMILY_RELATIONS = new Set([
  "father",
  "mother",
  "spouse",
  "husband",
  "wife",
  "son",
  "daughter",
  "brother",
  "sister",
  "child",
  "parent",
  "grandfather",
  "grandmother",
  "grandson",
  "granddaughter",
  "uncle",
  "aunt",
  "nephew",
  "niece",
  "cousin",
]);

const HONORIFIC_PREFIXES = new Set([
  "mr",
  "mrs",
  "ms",
  "miss",
  "dr",
  "vd",
  "vaidya",
  "shri",
  "smt",
]);

const WAVE_CARD_PRESETS = [
  {
    upperLeft: "animate-wave-a1",
    pale: "animate-wave-b1",
    hill: "animate-wave-a3",
    pocket: "animate-wave-b4",
    base: "animate-wave-base-1",
  },
  {
    upperLeft: "animate-wave-a2",
    pale: "animate-wave-b2",
    hill: "animate-wave-a6",
    pocket: "animate-wave-b5",
    base: "animate-wave-base-2",
  },
  {
    upperLeft: "animate-wave-a5",
    pale: "animate-wave-a4",
    hill: "animate-wave-b2",
    pocket: "animate-wave-a1",
    base: "animate-wave-base-3",
  },
  {
    upperLeft: "animate-wave-b3",
    pale: "animate-wave-a3",
    hill: "animate-wave-b5",
    pocket: "animate-wave-a6",
    base: "animate-wave-base-4",
  },
  {
    upperLeft: "animate-wave-a4",
    pale: "animate-wave-b6",
    hill: "animate-wave-a5",
    pocket: "animate-wave-b1",
    base: "animate-wave-base-5",
  },
  {
    upperLeft: "animate-wave-b6",
    pale: "animate-wave-a6",
    hill: "animate-wave-b4",
    pocket: "animate-wave-a2",
    base: "animate-wave-base-6",
  },
  {
    upperLeft: "animate-wave-a3",
    pale: "animate-wave-b3",
    hill: "animate-wave-a2",
    pocket: "animate-wave-b6",
    base: "animate-wave-base-2",
  },
  {
    upperLeft: "animate-wave-b4",
    pale: "animate-wave-a1",
    hill: "animate-wave-b1",
    pocket: "animate-wave-a5",
    base: "animate-wave-base-4",
  },
  {
    upperLeft: "animate-wave-a6",
    pale: "animate-wave-b5",
    hill: "animate-wave-b3",
    pocket: "animate-wave-a4",
    base: "animate-wave-base-1",
  },
  {
    upperLeft: "animate-wave-b2",
    pale: "animate-wave-a5",
    hill: "animate-wave-a4",
    pocket: "animate-wave-b3",
    base: "animate-wave-base-5",
  },
];

const EMPTY_FORM_VALUES = {
  firstName: "",
  middleName: "",
  lastName: "",
  mobileNo: "",
  dob: null,
  relation: null,
  address: "",
  pinCode: "",
  bloodGroup: null,
};

const getMemberInitials = (firstName = "", lastName = "") => {
  const firstTokens = String(firstName || "")
    .trim()
    .split(/\s+/)
    .filter(
      (tok) =>
        tok && !HONORIFIC_PREFIXES.has(tok.replace(/\./g, "").toLowerCase()),
    );
  const cleanFirst = firstTokens[0] || String(firstName || "").trim();
  const cleanLast = String(lastName || "").trim();
  const a = cleanFirst.charAt(0);
  const b = cleanLast ? cleanLast.charAt(0) : cleanFirst.charAt(1);
  return `${a}${b}`.toUpperCase() || "M";
};

const formatRelationLabel = (relation) => {
  const raw = String(relation || "").trim();
  if (!raw) return "Member";
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
};

const classifyMemberCategory = (member, loggedInUserId) => {
  const rel = String(member?.relation || "")
    .trim()
    .toLowerCase();
  if (rel === "self") return "self";
  if (
    !rel &&
    loggedInUserId &&
    String(member?.userId) === String(loggedInUserId)
  ) {
    return "self";
  }
  if (FAMILY_RELATIONS.has(rel)) return "family";
  return "other";
};

const resolveAgeDisplay = (member) => {
  if (member?.age !== null && member?.age !== undefined && member?.age !== "") {
    return `${member.age} yrs`;
  }
  if (member?.dob) {
    const birth = new Date(member.dob);
    if (!Number.isNaN(birth.getTime())) {
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const mDiff = today.getMonth() - birth.getMonth();
      if (mDiff < 0 || (mDiff === 0 && today.getDate() < birth.getDate())) {
        age -= 1;
      }
      if (age >= 0) return `${age} yrs`;
    }
  }
  return null;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 320, damping: 26 },
  },
};

const validationSchema = yup.object().shape({
  firstName: yup.string().required("First name is required"),
  lastName: yup.string().required("Last name is required"),
  mobileNo: yup
    .string()
    .matches(/^[0-9]{10}$/, "Mobile number must be 10 digits")
    .required("Mobile number is required"),
  dob: yup.date().nullable().required("Date of birth is required"),
  relation: yup
    .object()
    .shape({
      value: yup.string().required(),
      label: yup.string().required(),
    })
    .nullable()
    .required("Relationship is required"),
  pinCode: yup
    .string()
    .matches(/^[0-9]{6}$/, "Pin code must be 6 digits")
    .required("Pin code is required"),
  address: yup.string().required("Address is required"),
});

export default function ManageMembers({ open, onClose, user }) {
  const [memberList, setMemberList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [finalSaveObj, setFinalSaveObj] = useState(null);
  const [openConfirmationModal, setOpenConfirmationModal] = useState(false);
  const [ipAddress, setIpAddress] = useState(null);
  const [openAddPatient, setOpenAddPatient] = useState(false);

  const { setIsLoading } = useLoader();

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: EMPTY_FORM_VALUES,
    resolver: yupResolver(validationSchema),
    mode: "onChange",
  });

  const handleEdit = (member) => {
    setEditingId(member.userId);
    setValue("firstName", member.firstName || "");
    setValue("middleName", member.middleName || "");
    setValue("lastName", member.lastName || "");
    setValue(
      "mobileNo",
      member.mobileNo !== null && member.mobileNo !== undefined
        ? String(member.mobileNo)
        : "",
    );
    setValue(
      "pinCode",
      member.pinCode !== null && member.pinCode !== undefined
        ? String(member.pinCode)
        : "",
    );
    const parsedDob = member?.dob ? new Date(member.dob) : null;
    setValue(
      "dob",
      parsedDob && !Number.isNaN(parsedDob.getTime()) ? parsedDob : null,
    );
    const bloodGroup =
      bloodGroupOptions.find(
        (opt) =>
          opt.value.toLowerCase() ===
          String(member?.bloodGroup || "")
            .trim()
            .toLowerCase(),
      ) || null;
    setValue("bloodGroup", bloodGroup);
    const matchedRelation =
      relationOptions.find(
        (opt) =>
          opt.value.toLowerCase() ===
          String(member?.relation || "")
            .trim()
            .toLowerCase(),
      ) || null;
    setValue("relation", matchedRelation);
    setValue("address", member.address || "");
    setView("form");
  };

  const handleAddNew = () => {
    setOpenAddPatient(true);
  };

  const onSubmit = (data) => {
    const payload = {
      userId: editingId,
      firstName: data.firstName,
      lastName: data.lastName,
      DOB:
        data.dob && !isNaN(new Date(data.dob).getTime())
          ? format(new Date(data.dob), "yyyy-MM-dd")
          : "",
      address: data.address,
      pinCode: data.pinCode,
      macId: "",
      macIp: ipAddress ?? "",
      Relation: data.relation?.value || "",
      bloodGroup: data.bloodGroup?.value || null,
      middleName: data.middleName,
    };
    setFinalSaveObj(payload);
    setOpenConfirmationModal(true);
  };

  const onFormError = useCallback((errs) => {
    const firstErrorField = Object.keys(errs)[0];
    if (firstErrorField && errs[firstErrorField]?.message) {
      errorAlert(errs[firstErrorField].message);
    }
  }, []);

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then((res) => res.json())
      .then((data) => setIpAddress(data?.ip))
      .catch(() => {});
  }, []);

  const fetchMembers = useCallback(() => {
    if (user?.userId || user?.mobileNo) {
      setLoading(true);
      getPatientDataByMobileNo(user?.mobileNo, user?.userId, "IPD", 5)
        .then((res) => {
          if (Array.isArray(res?.data?.data)) {
            setMemberList(res.data.data);
          } else {
            setMemberList([]);
          }
          setLoading(false);
        })
        .catch(() => {
          setMemberList([]);
          setLoading(false);
        });
    } else {
      setMemberList([]);
      setLoading(false);
    }
  }, [user?.mobileNo, user?.userId]);

  const handleUpdatePatient = () => {
    setIsLoading(true);
    setOpenConfirmationModal(false);
    updatePatient(finalSaveObj)
      .then((res) => {
        if (res?.data) {
          successAlert(res.data.message || "Updated successfully");
          setIsLoading(false);
          reset(EMPTY_FORM_VALUES);
          setEditingId(null);
          setView("list");
          fetchMembers();
        } else {
          errorAlert("Update failed: No response from server");
          setIsLoading(false);
        }
      })
      .catch((error) => {
        setIsLoading(false);
        errorAlert(error?.message || "An error occurred during update");
      });
  };

  useEffect(() => {
    if (open) {
      setView("list");
      setSearchQuery("");
      setActiveFilter("all");
      fetchMembers();
    }
  }, [open, fetchMembers]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memberList.filter((m) => {
      if (activeFilter !== "all") {
        if (classifyMemberCategory(m, user?.userId) !== activeFilter) {
          return false;
        }
      }
      if (!q) return true;
      const fullName =
        `${m?.firstName || ""} ${m?.lastName || ""}`.toLowerCase();
      const mobile = String(m?.mobileNo || "").toLowerCase();
      const relation = String(m?.relation || "").toLowerCase();
      const blood = String(m?.bloodGroup || "").toLowerCase();
      return (
        fullName.includes(q) ||
        mobile.includes(q) ||
        relation.includes(q) ||
        blood.includes(q)
      );
    });
  }, [memberList, activeFilter, searchQuery, user?.userId]);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        aria-labelledby="manage-members-title"
        closeAfterTransition
      >
        <Box
          sx={ModalStyle}
          className="w-[calc(100vw-16px)] sm:w-[calc(100vw-32px)] md:w-[760px] lg:w-[980px] xl:w-[1100px] focus:outline-none max-h-[90vh] no-scrollbar rounded-2xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 18 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="bg-[#fbf8f1] rounded-2xl overflow-hidden shadow-2xl border border-[#e6dfd0] flex flex-col max-h-[90vh]"
          >
            <div className="relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-3.5 bg-[#fbf8f1] border-b border-[#ede6d6] shrink-0">
              <svg
                viewBox="0 0 1000 96"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none select-none"
              >
                <defs>
                  <linearGradient
                    id="manageMembersHeaderWaveOuter"
                    x1="45%"
                    y1="100%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#e8f2df" stopOpacity="0.6" />
                    <stop offset="55%" stopColor="#e2eed8" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#eef5e8" stopOpacity="0.9" />
                  </linearGradient>
                  <linearGradient
                    id="manageMembersHeaderWaveInner"
                    x1="50%"
                    y1="100%"
                    x2="100%"
                    y2="10%"
                  >
                    <stop offset="0%" stopColor="#d9e9ce" stopOpacity="0.72" />
                    <stop offset="65%" stopColor="#e3f0d9" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#f2f7ec" stopOpacity="0.5" />
                  </linearGradient>
                </defs>
                <path
                  d="M460,96 C575,86 665,36 765,0 L1000,0 L1000,96 Z"
                  fill="url(#manageMembersHeaderWaveOuter)"
                />
                <path
                  d="M520,96 C645,80 745,38 855,0 L1000,0 L1000,96 Z"
                  fill="url(#manageMembersHeaderWaveInner)"
                />
                <path
                  d="M615,96 C745,74 865,42 1000,18 L1000,96 Z"
                  fill="#f7faf3"
                  fillOpacity="0.58"
                />
              </svg>

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2.5 sm:gap-3 min-w-0">
                  {view === "form" && (
                    <button
                      type="button"
                      onClick={() => {
                        reset(EMPTY_FORM_VALUES);
                        setEditingId(null);
                        setView("list");
                      }}
                      aria-label="Back to members list"
                      className="w-9 h-9 rounded-full bg-white hover:bg-[#f2ece0] border border-[#e2dac8] text-[#153922] flex items-center justify-center transition-colors shrink-0"
                    >
                      <ArrowLeft size={16} />
                    </button>
                  )}
                  <div className="min-w-0">
                    <h2
                      id="manage-members-title"
                      className="text-xl sm:text-2xl font-extrabold text-[#153922] tracking-tight leading-tight truncate"
                    >
                      {view === "list"
                        ? "Manage Members"
                        : editingId
                          ? "Edit Member"
                          : "Add New Member"}
                    </h2>
                  </div>
                  {view === "list" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e4f0dc] border border-[#d4e6c9] px-3 py-1 text-xs sm:text-[13px] font-semibold text-[#1e4a27] shadow-sm shrink-0">
                      <Users className="w-3.5 h-3.5 text-[#2d6234] shrink-0" />
                      <span>
                        {memberList.length}{" "}
                        {memberList.length === 1 ? "Member" : "Members"}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 shrink-0">
                  {view === "list" && (
                    <>
                      <button
                        type="button"
                        onClick={handleAddNew}
                        className="h-9 px-4 rounded-full bg-[#1a4326] hover:bg-[#12311b] active:scale-[0.98] text-white text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all shrink-0"
                      >
                        <Plus size={15} />
                        <span>Add Member</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="w-9 h-9 rounded-full bg-white hover:bg-[#f2ece0] border border-[#e3dccb] text-[#28362a] hover:text-[#153922] flex items-center justify-center shadow-sm transition-all shrink-0"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-y-auto no-scrollbar grow px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
              <AnimatePresence mode="wait">
                {view === "list" ? (
                  <motion.div
                    key="list"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    {loading ? (
                      <div className="flex flex-col items-center justify-center py-16 sm:py-24 gap-3.5">
                        <div className="w-9 h-9 border-4 border-[#1a4326]/20 border-t-[#1a4326] rounded-full animate-spin" />
                        <p className="text-xs sm:text-sm text-[#5f685c] font-medium">
                          Fetching family members...
                        </p>
                      </div>
                    ) : filteredMembers.length > 0 ? (
                      <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4"
                      >
                        {filteredMembers.map((member, idx) => {
                          const isSage = idx % 2 === 0;
                          const waveAnim =
                            WAVE_CARD_PRESETS[idx % WAVE_CARD_PRESETS.length];
                          const initials = getMemberInitials(
                            member.firstName,
                            member.lastName,
                          );
                          const fullName = `${member.firstName || ""} ${
                            member.lastName || ""
                          }`.trim();
                          const relationText = formatRelationLabel(
                            member.relation,
                          );
                          const ageText = resolveAgeDisplay(member);
                          const genderText = String(member.gender || "").trim();

                          return (
                            <motion.div
                              key={
                                member.userId ??
                                member.patientId ??
                                member.id ??
                                idx
                              }
                              variants={itemVariants}
                              whileHover={{ y: -2 }}
                              className={`group relative rounded-2xl bg-white shadow-[0_4px_18px_-4px_rgba(30,45,30,0.07)] hover:shadow-[0_10px_24px_-6px_rgba(30,45,30,0.12)] transition-all duration-200 overflow-hidden flex flex-col border-b-[3px] ${
                                isSage
                                  ? "border-b-[#3d7b38]"
                                  : "border-b-[#c08349]"
                              }`}
                            >
                              <div className="relative flex-1 flex flex-col pt-[22px]">
                                <div
                                  className={`absolute top-0 inset-x-0 h-[76px] overflow-hidden pointer-events-none ${
                                    isSage ? "bg-[#e7ebdd]" : "bg-[#f7ecdf]"
                                  }`}
                                >
                                  <svg
                                    viewBox="-45 0 410 124"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                    className={`absolute inset-y-0 -left-[14%] w-[128%] h-full block will-change-transform motion-reduce:animate-none ${waveAnim.upperLeft}`}
                                  >
                                    <defs>
                                      <linearGradient
                                        id={`waveUpperLeft-${idx}`}
                                        x1="0%"
                                        y1="25%"
                                        x2="85%"
                                        y2="85%"
                                      >
                                        <stop
                                          offset="0%"
                                          stopColor={
                                            isSage ? "#dbe4ce" : "#efe0cc"
                                          }
                                          stopOpacity="0.88"
                                        />
                                        <stop
                                          offset="55%"
                                          stopColor={
                                            isSage ? "#e3ead8" : "#f4e7d6"
                                          }
                                          stopOpacity="0.45"
                                        />
                                        <stop
                                          offset="100%"
                                          stopColor={
                                            isSage ? "#e7ebdd" : "#f7ecdf"
                                          }
                                          stopOpacity="0"
                                        />
                                      </linearGradient>
                                    </defs>
                                    <path
                                      d="M-50,14 C-30,15 -14,16 0,18 C46,24 94,42 152,62 C180,72 200,82 215,92 L215,132 L-50,132 Z"
                                      fill={`url(#waveUpperLeft-${idx})`}
                                    />
                                  </svg>

                                  <svg
                                    viewBox="-45 0 410 124"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                    className={`absolute inset-y-0 -left-[14%] w-[128%] h-full block will-change-transform motion-reduce:animate-none ${waveAnim.pale}`}
                                  >
                                    <defs>
                                      <linearGradient
                                        id={`wavePale-${idx}`}
                                        x1="0%"
                                        y1="40%"
                                        x2="100%"
                                        y2="65%"
                                      >
                                        <stop
                                          offset="0%"
                                          stopColor={
                                            isSage ? "#f6f8f0" : "#fefaf4"
                                          }
                                          stopOpacity="0.62"
                                        />
                                        <stop
                                          offset="55%"
                                          stopColor={
                                            isSage ? "#f4f6ed" : "#fef9f2"
                                          }
                                          stopOpacity="0.54"
                                        />
                                        <stop
                                          offset="100%"
                                          stopColor={
                                            isSage ? "#eff2e6" : "#fcf4ea"
                                          }
                                          stopOpacity="0.28"
                                        />
                                      </linearGradient>
                                    </defs>
                                    <path
                                      d="M-50,72 C-32,74 -16,76 0,78 C36,84 72,78 112,59 C144,44 180,46 216,59 C250,71 286,84 320,93 C338,97 354,99 370,96 L370,132 L-50,132 Z"
                                      fill={`url(#wavePale-${idx})`}
                                    />
                                  </svg>

                                  <svg
                                    viewBox="-45 0 410 124"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                    className={`absolute inset-y-0 -left-[14%] w-[128%] h-full block will-change-transform motion-reduce:animate-none ${waveAnim.hill}`}
                                  >
                                    <defs>
                                      <linearGradient
                                        id={`waveHill-${idx}`}
                                        x1="50%"
                                        y1="0%"
                                        x2="50%"
                                        y2="100%"
                                      >
                                        <stop
                                          offset="0%"
                                          stopColor={
                                            isSage ? "#d8e2c8" : "#efdec9"
                                          }
                                          stopOpacity={isSage ? "0.72" : "0.62"}
                                        />
                                        <stop
                                          offset="100%"
                                          stopColor={
                                            isSage ? "#cedcbb" : "#ead4ba"
                                          }
                                          stopOpacity={isSage ? "0.86" : "0.74"}
                                        />
                                      </linearGradient>
                                    </defs>
                                    <path
                                      d="M145,106 C178,92 224,54 276,54 C296,54 310,61 320,68 C336,78 352,82 370,76 L370,132 L145,132 Z"
                                      fill={`url(#waveHill-${idx})`}
                                    />
                                  </svg>

                                  <svg
                                    viewBox="-45 0 410 124"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                    className={`absolute inset-y-0 -left-[14%] w-[128%] h-full block will-change-transform motion-reduce:animate-none ${waveAnim.pocket}`}
                                  >
                                    <defs>
                                      <linearGradient
                                        id={`wavePocket-${idx}`}
                                        x1="0%"
                                        y1="100%"
                                        x2="100%"
                                        y2="25%"
                                      >
                                        <stop
                                          offset="0%"
                                          stopColor={
                                            isSage ? "#cfe0bd" : "#eed8bf"
                                          }
                                          stopOpacity={isSage ? "0.65" : "0.5"}
                                        />
                                        <stop
                                          offset="100%"
                                          stopColor={
                                            isSage ? "#c6d8b3" : "#e8ceb0"
                                          }
                                          stopOpacity={isSage ? "0.85" : "0.68"}
                                        />
                                      </linearGradient>
                                    </defs>
                                    <path
                                      d="M185,112 C214,99 258,77 298,77 C308,77 315,79 320,82 C334,89 350,94 370,88 L370,132 L185,132 Z"
                                      fill={`url(#wavePocket-${idx})`}
                                    />
                                  </svg>

                                  <svg
                                    viewBox="-45 0 410 124"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                    className={`absolute inset-y-0 -left-[14%] w-[128%] h-full block will-change-transform motion-reduce:animate-none ${waveAnim.base}`}
                                  >
                                    <path
                                      d="M-50,116 C-32,118 -14,115 0,108 C22,92 50,86 100,83 C140,80 178,82 210,92 C248,104 280,117 320,118 C338,118 354,114 370,106 L370,132 L-50,132 Z"
                                      fill="#ffffff"
                                    />
                                  </svg>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleEdit(member)}
                                  aria-label={`Edit ${fullName || "member"}`}
                                  className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-white/95 hover:bg-white border border-[#e7e0d2] text-[#60685b] hover:text-[#153922] flex items-center justify-center shadow-sm transition-all"
                                >
                                  <Pencil size={13} />
                                </button>

                                <div
                                  className={`relative z-10 mx-auto w-14 h-14 rounded-full flex items-center justify-center text-lg font-extrabold tracking-tight ring-4 ring-white border-2 border-[#d6be8e] shadow-sm ${
                                    isSage
                                      ? "bg-[#3b6a35] text-white"
                                      : "bg-[#8a5123] text-white"
                                  }`}
                                >
                                  {initials}
                                </div>

                                <div className="relative z-10 px-3 pt-2.5 pb-3.5 flex-1 flex flex-col items-center text-center">
                                  <h3
                                    title={fullName}
                                    className="text-[13.5px] font-bold text-[#17281c] leading-snug truncate w-full"
                                  >
                                    {fullName || "Unnamed Member"}
                                  </h3>

                                  <span
                                    className={`mt-1.5 inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold ${
                                      isSage
                                        ? "bg-[#e1eed9] text-[#28542a]"
                                        : "bg-[#f5e3d0] text-[#7c471b]"
                                    }`}
                                  >
                                    {relationText}
                                  </span>

                                  {(ageText || genderText) && (
                                    <div className="mt-2 inline-flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#5e685b]">
                                      <User className="w-3.5 h-3.5 text-[#788274] shrink-0" />
                                      {ageText && <span>{ageText}</span>}
                                      {ageText && genderText && (
                                        <span className="text-[#c8c2b6]">
                                          |
                                        </span>
                                      )}
                                      {genderText && <span>{genderText}</span>}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="border-t border-[#f1ece2] bg-[#fcfaf6] px-3 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-semibold">
                                <span className="inline-flex items-center gap-1 text-[#374036] shrink-0">
                                  <Droplet className="w-3.5 h-3.5 text-[#8f4421]" />
                                  <span>{member.bloodGroup || "—"}</span>
                                </span>
                                <span className="inline-flex items-center gap-1 text-[#243227] min-w-0">
                                  <Phone className="w-3.5 h-3.5 text-[#2d6234] shrink-0" />
                                  <span className="truncate tabular-nums">
                                    {member.mobileNo || "—"}
                                  </span>
                                </span>
                              </div>
                            </motion.div>
                          );
                        })}
                      </motion.div>
                    ) : memberList.length > 0 ? (
                      <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white/70 rounded-2xl border border-[#ebe4d6]">
                        <Search className="w-9 h-9 text-[#8b9387] mb-3" />
                        <h3 className="text-[#153922] text-base font-bold mb-1">
                          No matching members
                        </h3>
                        <p className="text-[#667062] text-xs max-w-xs">
                          No linked members match your current search or filter.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setActiveFilter("all");
                          }}
                          className="mt-4 px-4 py-1.5 rounded-full bg-[#1a4326] hover:bg-[#12311b] text-white text-xs font-semibold transition-colors"
                        >
                          Clear Filters
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-16 sm:py-24 px-6 text-center">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-2xl sm:rounded-3xl flex items-center justify-center mx-auto mb-5 border-2 border-dashed border-[#dfd6c4]">
                          <Heart className="text-[#8a5123]/40" size={32} />
                        </div>
                        <h3 className="text-[#153922] text-lg sm:text-xl font-bold mb-2">
                          Build Your Family Circle
                        </h3>
                        <p className="text-[#667062] text-sm max-w-xs">
                          Link family members to centralize health records and
                          manage appointments seamlessly.
                        </p>
                        <button
                          type="button"
                          onClick={handleAddNew}
                          className="mt-6 sm:mt-8 px-6 sm:px-8 py-2.5 sm:py-3 bg-[#1a4326] hover:bg-[#12311b] text-white rounded-full font-bold text-sm transition-all shadow-md"
                        >
                          Add First Member
                        </button>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2 }}
                    className="bg-white rounded-2xl border border-[#ebe4d6] p-4 sm:p-6 shadow-sm"
                  >
                    <form
                      onSubmit={handleSubmit(onSubmit, onFormError)}
                      className="space-y-4 sm:space-y-6"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-x-6 sm:gap-y-5">
                        <div>
                          <InputField
                            name="firstName"
                            label="First Name *"
                            control={control}
                            error={errors.firstName}
                          />
                          {errors.firstName && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.firstName.message}
                            </FormHelperText>
                          )}
                        </div>
                        <InputField
                          name="middleName"
                          label="Middle Name"
                          control={control}
                        />
                        <div>
                          <InputField
                            name="lastName"
                            label="Last Name *"
                            control={control}
                            error={errors.lastName}
                          />
                          {errors.lastName && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.lastName.message}
                            </FormHelperText>
                          )}
                        </div>
                        <div>
                          <InputField
                            name="mobileNo"
                            label="Mobile Number *"
                            control={control}
                            error={errors.mobileNo}
                          />
                          {errors.mobileNo && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.mobileNo.message}
                            </FormHelperText>
                          )}
                        </div>
                        <div>
                          <DatePickerField
                            name="dob"
                            label="Date of Birth *"
                            control={control}
                            error={errors.dob}
                          />
                          {errors.dob && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.dob.message}
                            </FormHelperText>
                          )}
                        </div>
                        <div>
                          <DropdownField
                            name="relation"
                            label="Relationship"
                            placeholder="Select Relation *"
                            control={control}
                            dataArray={relationOptions}
                            error={errors.relation}
                          />
                          {errors.relation && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.relation.message}
                            </FormHelperText>
                          )}
                        </div>
                        <div>
                          <InputField
                            name="pinCode"
                            label="Pin Code *"
                            control={control}
                            error={errors.pinCode}
                          />
                          {errors.pinCode && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.pinCode.message}
                            </FormHelperText>
                          )}
                        </div>
                        <div>
                          <DropdownField
                            name="bloodGroup"
                            label="Blood Group"
                            placeholder="Select Blood Group *"
                            control={control}
                            dataArray={bloodGroupOptions}
                            error={errors.bloodGroup}
                          />
                          {errors.bloodGroup && (
                            <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                              {errors.bloodGroup.message}
                            </FormHelperText>
                          )}
                        </div>
                      </div>

                      <div>
                        <InputArea
                          name="address"
                          label="Address *"
                          control={control}
                          error={errors.address}
                          minRows={3}
                        />
                        {errors.address && (
                          <FormHelperText error sx={{ ml: 2, mt: 0 }}>
                            {errors.address.message}
                          </FormHelperText>
                        )}
                      </div>

                      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end pt-1">
                        <CommonButton
                          type="button"
                          label="Reset"
                          onClick={() => reset(EMPTY_FORM_VALUES)}
                          className="border border-red-500 text-red-600 w-full sm:w-auto rounded-full"
                        />
                        <CommonButton
                          type="submit"
                          label={editingId ? "Update Member" : "Save Member"}
                          className="bg-[#1a4326] hover:bg-[#12311b] text-white w-full sm:w-auto rounded-full"
                        />
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </Box>
      </Modal>

      <ConfirmationModal
        confirmationOpen={openConfirmationModal}
        confirmationHandleClose={() => setOpenConfirmationModal(false)}
        confirmationSubmitFunc={handleUpdatePatient}
        confirmationLabel="Confirm Registration"
        confirmationMsg="Are you sure you want to update this member?"
        confirmationButtonMsg="Confirm"
      />

      <AddPatientModal
        open={openAddPatient}
        title="Member Registration"
        handleClose={() => {
          setOpenAddPatient(false);
          fetchMembers();
        }}
      />
    </>
  );
}
