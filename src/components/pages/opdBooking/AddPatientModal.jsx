import { yupResolver } from "@hookform/resolvers/yup";
import { Dialog, FormHelperText } from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import * as yup from "yup";
import { useAuth } from "../../../context/AuthContext";
import { AddPatient } from "../../../services/bookAppointment/BookAppointmentServices";
import { getUserDetails } from "../../../services/login/LoginServices";
import CancelButtonModal from "../../common/button/CancelButtonModal";
import CommonButton from "../../common/button/CommonButton";
import { useLoader } from "../../common/commonLoader/LoaderContext";
import ConfirmationModal from "../../common/ConfirmationModal";
import DatePickerField from "../../common/formFields/DatePickerField";
import DropdownField from "../../common/formFields/DropdownField";
import InputArea from "../../common/formFields/InputArea";
import InputField from "../../common/formFields/InputField";
import RadioField from "../../common/formFields/RadioField";
import { errorAlert, successAlert } from "../../common/toast/CustomToast";

const today = new Date();
today.setHours(0, 0, 0, 0);

const GENDER_OPTIONS = [
  { id: "Male", value: "Male", label: "Male" },
  { id: "Female", value: "Female", label: "Female" },
  { id: "Other", value: "Other", label: "Other" },
];

const BLOOD_GROUP_OPTIONS = [
  { id: 1, value: "A+", label: "A+" },
  { id: 2, value: "A-", label: "A-" },
  { id: 3, value: "B+", label: "B+" },
  { id: 4, value: "B-", label: "B-" },
  { id: 5, value: "AB+", label: "AB+" },
  { id: 6, value: "AB-", label: "AB-" },
  { id: 7, value: "O+", label: "O+" },
  { id: 8, value: "O-", label: "O-" },
];

const patientSchema = yup.object().shape({
  firstName: yup
    .string()
    .required("First name is required")
    .min(2, "Minimum 2 characters")
    .max(50, "Maximum 50 characters")
    .matches(/^[A-Za-z\s]+$/, "Letters only"),

  lastName: yup
    .string()
    .required("Last name is required")
    .min(2, "Minimum 2 characters")
    .max(50, "Maximum 50 characters")
    .matches(/^[A-Za-z\s]+$/, "Letters only"),

  bloodGroup: yup.object().nullable().required("Blood group is required"),

  mobileNO: yup
    .string()
    .required("Contact number is required")
    .matches(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),

  dob: yup
    .date()
    .typeError("Enter a valid date (DD/MM/YYYY)")
    .required("Date of birth is required")
    .test("not-future", "Date of birth cannot be in the future", (value) => {
      if (!value || isNaN(new Date(value))) return false;
      const dob = new Date(value);
      dob.setHours(0, 0, 0, 0);
      return dob <= today;
    }),

  age: yup
    .string()
    .required("Age is required")
    .test("is-number", "Age must be a number", (value) => {
      if (!value) return false;
      return !isNaN(Number(value)) && value.trim() !== "";
    })
    .test("is-integer", "Age must be a whole number", (value) => {
      if (!value) return false;
      return Number.isInteger(Number(value));
    })
    .test("min-age", "Minimum age is 0", (value) => {
      if (!value) return false;
      return Number(value) >= 0;
    })
    .test("max-age", "Maximum age is 120", (value) => {
      if (!value) return false;
      return Number(value) <= 120;
    }),

  emailId: yup
    .string()
    .required("EmailId is required")
    .email("Enter a valid email address"),

  relation: yup.string().max(50, "Maximum 50 characters"),

  address: yup.string().max(200, "Maximum 200 characters"),

  pinCode: yup
    .string()
    .trim()
    .matches(/^[1-9][0-9]{5}$/, "Enter valid pin code")
    .nullable()
    .notRequired(),
});

const formatDateToYYYYMMDD = (date) => {
  if (!date || isNaN(new Date(date).getTime())) return "";
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const calculateAgeFromDOB = (dob) => {
  if (!dob || isNaN(new Date(dob))) return "";
  const birthDate = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birthDate.getFullYear();
  const monthDiff = now.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age >= 0 && age <= 120 ? String(age) : "";
};

const calculateDOBFromAge = (age) => {
  const ageNum = Number(age);
  if (
    !age ||
    isNaN(ageNum) ||
    !Number.isInteger(ageNum) ||
    ageNum < 0 ||
    ageNum > 120
  )
    return null;
  const birthYear = new Date().getFullYear() - ageNum;
  return new Date(birthYear, 0, 1);
};

function SectionHeader({ label, children }) {
  return (
    <div className="mb-3.5 sm:mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#dff0d8] px-3.5 sm:px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <span className="h-5 w-[3.5px] rounded-full bg-[#5cb837] shrink-0" />
        <h3 className="text-sm sm:text-[15.5px] font-bold tracking-[-0.01em] text-[#0c3b20] leading-tight">
          {label}
        </h3>
      </div>
      {children}
    </div>
  );
}

const INPUT_FIELD_WRAPPER_CLASS =
  "w-full [&_.MuiTextField-root]:!h-[44px] [&_.MuiTextField-root]:!rounded-lg [&_.MuiInputBase-root]:!h-[44px] [&_.MuiInputBase-root]:!rounded-lg [&_.MuiInputBase-root]:!bg-white [&_.MuiOutlinedInput-notchedOutline]:!rounded-lg [&_.MuiOutlinedInput-notchedOutline]:!border-[#c7cfc6] [&_.MuiOutlinedInput-root:hover_.MuiOutlinedInput-notchedOutline]:!border-[#9eb39e] [&_.MuiOutlinedInput-root.Mui-focused_.MuiOutlinedInput-notchedOutline]:!border-[#188c38] [&_.MuiInputLabel-root]:!text-[13.5px] [&_.MuiInputLabel-root]:!text-[#5c6b60] [&_.MuiInputLabel-root:not(.MuiInputLabel-shrink)]:![transform:translate(14px,11px)_scale(1)] [&_.MuiInputLabel-root.Mui-focused]:!text-[#188c38] [&_.MuiInputBase-input]:!text-[#142d1c] [&_.Mui-disabled]:!bg-[#f4f7f4] [&_.Mui-error_.MuiOutlinedInput-notchedOutline]:!border-red-500";

const MOBILE_FIELD_WRAPPER_CLASS =
  "w-full [&_.MuiTextField-root]:!h-[44px] [&_.MuiTextField-root]:!rounded-lg [&_.MuiTextField-root]:!bg-[#ddf0d7] [&_.MuiInputBase-root]:!h-[44px] [&_.MuiInputBase-root]:!rounded-lg [&_.MuiInputBase-root]:!bg-[#ddf0d7] [&_.MuiOutlinedInput-notchedOutline]:!rounded-lg [&_.MuiOutlinedInput-notchedOutline]:!border-[#cbe4c2] [&_.MuiOutlinedInput-notchedOutline_legend]:!max-w-[0.01px] [&_.MuiOutlinedInput-root:hover_.MuiOutlinedInput-notchedOutline]:!border-[#9ec892] [&_.MuiOutlinedInput-root.Mui-focused_.MuiOutlinedInput-notchedOutline]:!border-[#188c38] [&_.MuiInputLabel-root]:!text-[#1b3d25] [&_.MuiInputLabel-root]:!font-medium [&_.MuiInputLabel-shrink]:![transform:translate(14px,4px)_scale(0.76)] [&_.MuiInputLabel-root.Mui-focused]:!text-[#188c38] [&_.MuiInputBase-input]:!pt-[16px] [&_.MuiInputBase-input]:!pb-[4px] [&_.MuiInputBase-input]:!font-bold [&_.MuiInputBase-input]:!text-[#0c2d19] [&_.Mui-error_.MuiOutlinedInput-notchedOutline]:!border-red-500";

const DATE_PICKER_WRAPPER_CLASS =
  "w-full [&_.MuiPickersOutlinedInput-root]:!h-[44px] [&_.MuiPickersOutlinedInput-root]:!rounded-lg [&_.MuiPickersOutlinedInput-root]:!px-3.5 [&_.MuiPickersOutlinedInput-root]:!bg-white [&_.MuiInputBase-root]:!h-[44px] [&_.MuiInputBase-root]:!rounded-lg [&_.MuiInputLabel-root]:!text-[13.5px] [&_.MuiInputLabel-root]:!text-[#5c6b60] [&_.MuiInputLabel-root:not(.MuiInputLabel-shrink)]:![transform:translate(14px,11px)_scale(1)] [&_.MuiInputLabel-root.Mui-focused]:!text-[#188c38] [&_.MuiPickersOutlinedInput-notchedOutline]:!rounded-lg [&_.MuiOutlinedInput-notchedOutline]:!rounded-lg [&_.MuiPickersOutlinedInput-notchedOutline]:!border-[#c7cfc6] [&_.MuiOutlinedInput-notchedOutline]:!border-[#c7cfc6] [&_.MuiPickersOutlinedInput-root:hover_.MuiPickersOutlinedInput-notchedOutline]:!border-[#9eb39e] [&_.MuiPickersOutlinedInput-root.Mui-focused_.MuiPickersOutlinedInput-notchedOutline]:!border-[#188c38] [&_.MuiOutlinedInput-root.Mui-focused_.MuiOutlinedInput-notchedOutline]:!border-[#188c38] [&_.MuiSvgIcon-root]:!text-[#146c37] [&_.MuiPickersSectionList-root]:!text-sm [&_.MuiPickersSectionList-root]:!text-[#142d1c]";

const RADIO_FIELD_WRAPPER_CLASS =
  "w-full [&_.MuiFormControl-root]:!w-full [&_.MuiFormControl-root>div]:!flex-col [&_.MuiFormControl-root>div]:!gap-1.5 [&_.MuiFormLabel-root]:!text-[13px] [&_.MuiFormLabel-root]:!font-bold [&_.MuiFormLabel-root]:!text-[#0e2d1a] [&_.MuiFormLabel-root]:!leading-5 [&_.MuiFormLabel-root.Mui-focused]:!text-[#0e2d1a] [&_.MuiFormGroup-root]:!mt-0 [&_.MuiFormGroup-root]:!grid [&_.MuiFormGroup-root]:!grid-cols-3 [&_.MuiFormGroup-root]:!h-[44px] [&_.MuiFormGroup-root]:!rounded-lg [&_.MuiFormGroup-root]:!border [&_.MuiFormGroup-root]:!border-[#d6ddd5] [&_.MuiFormGroup-root]:!bg-white [&_.MuiFormGroup-root]:!divide-x [&_.MuiFormGroup-root]:!divide-[#e4e9e3] [&_.MuiFormGroup-root]:!flex-nowrap [&_.MuiFormControlLabel-root]:!m-0 [&_.MuiFormControlLabel-root]:!justify-center [&_.MuiFormControlLabel-root]:!px-1 sm:[&_.MuiFormControlLabel-root]:!px-2 [&_.MuiRadio-root]:!p-1 [&_.MuiRadio-root]:!text-[#8b9890] [&_.MuiRadio-root.Mui-checked]:!text-[#199e3a] [&_.MuiTypography-root]:!text-xs sm:[&_.MuiTypography-root]:!text-[13px] [&_.MuiTypography-root]:!font-medium [&_.MuiTypography-root]:!text-[#142d1c]";

const DROPDOWN_FIELD_WRAPPER_CLASS =
  "w-full [&_[class*='-control']]:!min-h-[44px] [&_[class*='-control']]:!rounded-lg [&_[class*='-control']]:!border-[#c7cfc6] [&_[class*='-control']:hover]:!border-[#9eb39e] [&_[class*='-singleValue']]:!text-sm [&_[class*='-singleValue']]:!text-[#142d1c]";

const INPUT_AREA_WRAPPER_CLASS =
  "w-full [&>div>div]:!rounded-lg [&>div>div]:!border-[#c7cfc6] [&>div>div:hover]:!border-[#9eb39e] [&>div>div:focus-within]:!border-[#188c38] [&_textarea]:!text-sm [&_textarea]:!text-[#142d1c]";

export default function AddPatientModal({
  open,
  handleClose,
  type,
  title = "Patient Registration",
}) {
  const { user } = useAuth();
  const [ipAddress, setIpAddress] = useState(null);
  const [finalSaveObj, setFinalSaveObj] = useState(null);
  const [openConfirmationModal, setOpenConfirmationModal] = useState(false);
  const [sameAddress, setSameAddress] = useState(true);
  const [userAddressData, setUserAddressData] = useState({
    address: "",
    pinCode: "",
  });

  const { setIsLoading } = useLoader();

  const {
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(patientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      mobileNO: "",
      dob: null,
      age: "",
      emailId: "",
      bloodGroup: null,
      relation: "",
      address: "",
      pinCode: "",
      city: "",
      gender: "Male",
      country: "",
      state: "",
      locality: "",
    },
    mode: "onChange",
  });

  const watchedDOB = useWatch({ control, name: "dob" });
  const watchedAge = useWatch({ control, name: "age" });

  const onSubmit = (data) => {
    if (!user) {
      errorAlert("login first");
      return;
    }

    const saveObj = {
      firstName: data.firstName,
      lastName: data.lastName,
      mobileNO: data.mobileNO,
      emailId: data.emailId,
      dob: formatDateToYYYYMMDD(data.dob),
      age: Number(data.age),
      relation: data.relation ?? "",
      address: data.address,
      pinCode: data.pinCode,
      Gender: data.gender ?? "",
      macIp: ipAddress ?? "",
      macId: "",
      bloodGroup: data.bloodGroup?.value ?? "",
      city: sameAddress === true ? data.city : "",
      country: sameAddress === true ? data.country : "",
      state: sameAddress === true ? data.state : "",
      locality: sameAddress === true ? data.locality : "",
      ParentId: user?.userId,
    };

    setFinalSaveObj(saveObj);
    setOpenConfirmationModal(true);
  };

  const handleUserRegister = async () => {
    try {
      setOpenConfirmationModal(false);
      setIsLoading(true);
      const response = await AddPatient(
        type === "OPD" ? "OPD" : "IPD",
        5,
        finalSaveObj,
      );
      const apiData = response?.data?.data || response?.data;

      if (
        response?.data?.statusCode === 201 &&
        (apiData?.userId || apiData?.success)
      ) {
        successAlert(response?.data.message);
        handleClose();
        reset();
      } else {
        errorAlert(apiData?.message);
      }
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message || error?.message || "An error occurred";
      errorAlert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    reset();
    handleClose();
  };

  const handleResetForm = () => {
    reset();
    setValue("mobileNO", user?.mobileNo ? String(user.mobileNo) : "");
    if (sameAddress) {
      setValue("address", userAddressData.address);
      setValue("pinCode", userAddressData.pinCode);
    }
  };

  const onFormError = useCallback((errs) => {
    const firstErrorField = Object.keys(errs)[0];
    if (firstErrorField && errs[firstErrorField]?.message) {
      errorAlert(errs[firstErrorField].message);
    }
  }, []);

  const handleAgeInput = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    if (raw === "") {
      e.target.value = "";
    } else if (Number(raw) > 120) {
      e.target.value = "120";
    } else {
      e.target.value = raw;
    }
  };

  const handleSameAddressToggle = (e) => {
    const checked = e.target.checked;
    setSameAddress(checked);
    if (checked) {
      setValue("address", userAddressData.address, { shouldValidate: true });
      setValue("pinCode", userAddressData.pinCode, { shouldValidate: true });
    } else {
      setValue("address", "", { shouldValidate: false });
      setValue("pinCode", "", { shouldValidate: false });
    }
  };

  useEffect(() => {
    const dob = watchedDOB;
    if (dob && !isNaN(new Date(dob))) {
      const calculatedAge = calculateAgeFromDOB(dob);
      const currentAge = getValues("age");
      if (calculatedAge !== "" && calculatedAge !== currentAge) {
        setValue("age", calculatedAge, { shouldValidate: true });
      }
    }
  }, [watchedDOB, setValue, getValues]);

  useEffect(() => {
    const age = watchedAge;

    if (age === "" || age === null || age === undefined) {
      if (getValues("dob") !== null) {
        setValue("dob", null, { shouldValidate: true });
      }
      return;
    }

    const ageNum = Number(age);
    if (
      !isNaN(ageNum) &&
      Number.isInteger(ageNum) &&
      ageNum >= 0 &&
      ageNum <= 120
    ) {
      const currentDob = getValues("dob");
      const currentAgeFromDOB = calculateAgeFromDOB(currentDob);
      if (currentAgeFromDOB !== age) {
        const calculatedDOB = calculateDOBFromAge(age);
        if (calculatedDOB) {
          setValue("dob", calculatedDOB, { shouldValidate: true });
        }
      }
    }
  }, [watchedAge, setValue, getValues]);

  useEffect(() => {
    if (user !== null) {
      setValue("mobileNO", user?.mobileNo ? String(user.mobileNo) : "");
      fetch("https://api.ipify.org?format=json")
        .then((res) => res.json())
        .then((data) => setIpAddress(data?.ip))
        .catch((err) => console.error("IP fetch error:", err));
    }
  }, [user, setValue]);

  useEffect(() => {
    if (user) {
      getUserDetails(user?.userId, null, 0)
        .then((res) => {
          const data = res?.data?.data;
          const address = data?.address ?? "";
          const pinCode = data?.pinCode ? String(data.pinCode) : "";
          setUserAddressData({ address, pinCode });
          setValue("address", address);
          setValue("pinCode", pinCode);
          setValue("city", data?.city ?? "");
          setValue("state", data?.state ?? "");
          setValue("country", data?.country ?? "");
          setValue("landmark", data?.landmark ?? "");
          setValue("locality", data?.locality ?? "");
        })
        .catch((err) => err);
    }
  }, [user, setValue]);

  useEffect(() => {
    if (open && user) {
      setValue("mobileNO", user?.mobileNo ? String(user.mobileNo) : "");
      if (sameAddress && (userAddressData.address || userAddressData.pinCode)) {
        setValue("address", userAddressData.address);
        setValue("pinCode", userAddressData.pinCode);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user, setValue]);

  return (
    <>
      <Dialog
        open={open}
        onClose={handleCancel}
        maxWidth={false}
        slotProps={{
          backdrop: {
            className: "!bg-[#062315]/50 !backdrop-blur-[2px]",
          },
          paper: {
            className:
              "!rounded-2xl sm:!rounded-[20px] !overflow-hidden !bg-[#074d2c] !shadow-[0_24px_64px_-12px_rgba(7,77,44,0.34)] !w-[calc(100%-20px)] sm:!w-[calc(100%-32px)] !max-w-[660px] !max-h-[92vh] !m-2.5 sm:!m-4 !flex !flex-col",
          },
        }}
      >
        <form
          onSubmit={handleSubmit(onSubmit, onFormError)}
          id="patient-form"
          noValidate
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="relative bg-gradient-to-r from-[#074d2c] via-[#064a2a] to-[#054024] px-4 sm:px-6 pt-4 pb-4 sm:pt-5 sm:pb-5 pr-14 sm:pr-16 shrink-0">
            <div className="min-w-0">
            

              <div className="mt-1 flex items-stretch gap-3 sm:gap-3.5">
                <span className="w-[3px] rounded-full bg-[#b6dc3b] shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-[23px] font-bold tracking-tight text-white leading-tight truncate">
                    {title || "Patient Registration"}
                  </h2>
                
                </div>
              </div>
            </div>

            <div className="[&_button]:!bg-white [&_button]:!border-white [&_button]:!w-8 [&_button]:!h-8 sm:[&_button]:!w-9 sm:[&_button]:!h-9 [&_button]:!top-4 [&_button]:!right-4 sm:[&_button]:!top-5 sm:[&_button]:!right-5 [&_svg]:!text-[#074d2c] [&_button:hover_svg]:!text-red-600">
              <CancelButtonModal onClick={handleCancel} />
            </div>
          </div>

          <div className="bg-white rounded-t-[18px] sm:rounded-t-[20px] flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto no-scrollbar px-4 sm:px-6 pt-4 sm:pt-5 pb-4 sm:pb-5 space-y-5 sm:space-y-6">
              <div>
                <SectionHeader label="Personal Information" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 items-start">
                  <div>
                    <div className={INPUT_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="firstName"
                        control={control}
                        label="First Name *"
                        error={errors.firstName}
                      />
                    </div>
                    {errors.firstName && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.firstName.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div>
                    <div className={INPUT_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="lastName"
                        control={control}
                        label="Last Name *"
                        error={errors.lastName}
                      />
                    </div>
                    {errors.lastName && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.lastName.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div>
                    <div className={MOBILE_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="mobileNO"
                        control={control}
                        label="Registered Mobile No."
                        error={errors.mobileNO}
                        shrink={true}
                        InputLabelProps={{ shrink: true }}
                        inputProps={{ maxLength: 10 }}
                      />
                    </div>
                    {errors.mobileNO && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.mobileNO.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div>
                    <div
                      className={`${DATE_PICKER_WRAPPER_CLASS} ${
                        errors.dob
                          ? "[&_.MuiPickersOutlinedInput-notchedOutline]:!border-red-500 [&_.MuiOutlinedInput-notchedOutline]:!border-red-500"
                          : ""
                      }`}
                    >
                      <DatePickerField
                        name="dob"
                        control={control}
                        label="Date of Birth *"
                        error={errors.dob}
                        maxDate={new Date()}
                        dob={true}
                      />
                    </div>
                    {errors.dob && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.dob.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div>
                    <div className={INPUT_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="age"
                        control={control}
                        label="Age *"
                        error={errors.age}
                        inputProps={{ maxLength: 3 }}
                        onInput={handleAgeInput}
                      />
                    </div>
                    {errors.age && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.age.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div>
                    <div className={INPUT_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="emailId"
                        control={control}
                        label="Email *"
                        error={errors.emailId}
                        dontCapitalize="none"
                      />
                    </div>
                    {errors.emailId && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.emailId.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div className={RADIO_FIELD_WRAPPER_CLASS}>
                    <RadioField
                      control={control}
                      name="gender"
                      label="Gender *"
                      error={errors.gender}
                      dataArray={GENDER_OPTIONS}
                    />
                  </div>

                  <div className="sm:mt-[26px]">
                    <div
                      className={`${DROPDOWN_FIELD_WRAPPER_CLASS} ${
                        errors.bloodGroup
                          ? "[&_[class*='-control']]:!border-red-500"
                          : ""
                      }`}
                    >
                      <DropdownField
                        control={control}
                        name="bloodGroup"
                        placeholder="Select Blood Group *"
                        dataArray={BLOOD_GROUP_OPTIONS}
                        error={errors.bloodGroup}
                      />
                    </div>
                    {errors.bloodGroup && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.bloodGroup.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div className="sm:col-span-1">
                    <div className={INPUT_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="relation"
                        control={control}
                        label="Relation"
                        error={errors.relation}
                      />
                    </div>
                    {errors.relation && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.relation.message}
                      </FormHelperText>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <SectionHeader label="Address Information">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <span className="text-xs sm:text-[13px] font-semibold text-[#0c3b20]">
                      Same As
                    </span>
                    <span className="relative inline-flex items-center">
                      <input
                        type="checkbox"
                        checked={sameAddress}
                        onChange={handleSameAddressToggle}
                        className="sr-only peer"
                      />
                      <span className="w-11 h-6 rounded-full bg-[#c4cfc3] peer-checked:bg-[#199e3a] transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-[#188c38]/40" />
                      <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 peer-checked:translate-x-5" />
                    </span>
                  </label>
                </SectionHeader>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="sm:col-span-1">
                    <div className={INPUT_FIELD_WRAPPER_CLASS}>
                      <InputField
                        name="pinCode"
                        control={control}
                        label="Pin Code"
                        error={errors.pinCode}
                        disabled={sameAddress}
                        inputProps={{ maxLength: 6 }}
                      />
                    </div>
                    {errors.pinCode && (
                      <FormHelperText error className="!ml-1 !mt-0.5 !text-[11px]">
                        {errors.pinCode.message}
                      </FormHelperText>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <div className={INPUT_AREA_WRAPPER_CLASS}>
                      <InputArea
                        name="address"
                        control={control}
                        label="Address"
                        error={errors.address}
                        disabled={sameAddress}
                        minRows={3}
                        rows={3}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 bg-white border-t border-[#e7ece6] px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3">
              <CommonButton
                label="Reset"
                onClick={handleResetForm}
                className="!h-10 sm:!h-11 !px-6 sm:!px-7 !rounded-lg !bg-white hover:!bg-red-50 !border !border-[#c63d3d] !text-[#b91c1c] !font-bold !shadow-none !w-full sm:!w-auto"
              />

              <CommonButton
                label="Register Patient"
                type="submit"
                className="!h-10 sm:!h-11 !px-6 sm:!px-8 !rounded-lg !bg-gradient-to-b !from-[#0b682e] !to-[#064d21] hover:!from-[#0a5d29] hover:!to-[#043f1a] !text-white !font-bold !shadow-sm !w-full sm:!w-auto"
                disabled={isSubmitting}
              />
            </div>
          </div>
        </form>
      </Dialog>

      <ConfirmationModal
        confirmationOpen={openConfirmationModal}
        confirmationHandleClose={() => setOpenConfirmationModal(false)}
        confirmationSubmitFunc={handleUserRegister}
        confirmationLabel="Confirm Registration"
        confirmationMsg="Are you sure you want to register this patient?"
        confirmationButtonMsg="Confirm"
      />
    </>
  );
}
