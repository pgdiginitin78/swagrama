import AxiosInstance from "../../AxiosInstance";

export const GetUpcomingStays = (clinicId, data) => {
  return AxiosInstance.post(`GetUpcomingStays?ClinicFid=${clinicId || 5}`, data);
};


export const GetEnquiryByTypeDropdown = () => {
  return AxiosInstance.get(`GetEnquiryByTypeDropdown`);
};

export const GetServiceTypeDropdown = () => {
  return AxiosInstance.get(`GetServiceTypeDropdown`);
};

export const SearchEnquiry = (search) => {
  return AxiosInstance.get(`SearchEnquiry?search=${search}`);
};

export const GetEnquiryList = (searchData) => {
  return AxiosInstance.post(`GetEnquiryList`, searchData);
};

export const ExportEnquiryReport = (searchData) => {
  return AxiosInstance.post(`ExportEnquiryReport`, searchData, {
    responseType: "blob",
  });
};

export const GetNext24HoursArrivals = (clinicId) => {
  return AxiosInstance.get(`GetNext24HoursArrivals?ClinicFid=${clinicId}`);
};

export const GetOtherBookingsList = (data) => {
  return AxiosInstance.post(`GetCommunityBookings`, data);
};

export const GetTodayOPDCount = (clinicId) => {
  return AxiosInstance.get(`GetTodayOPDCount?clinicId=${clinicId}`);
};

export const GetAllOPDBookingList = (data) => {
  return AxiosInstance.post(`GetOPDBooking`, data);
};

export const GetDoctorDashboard = (clinicId) => {
  return AxiosInstance.get(`GetDoctorDashboard?ClinicId=${clinicId}`);
};

export const GetClinicRevenue = (clinicId, filter) => {
  return AxiosInstance.get(
    `GetClinicRevenue?clinicId=${clinicId}&filter=${filter}`,
  );
};

export const GetRevenueTrends = (clinicId, filter) => {
  return AxiosInstance.get(
    `GetRevenueTrends?clinicId=${clinicId}&filter=${filter}`,
  );
};

export const GetTherapySplit = (clinicId, filter) => {
  return AxiosInstance.get(
    `GetTherapySplit?clinicId=${clinicId}&Filter=${filter}`,
  );
};

export const GetDashboardCount = (clinicId, filter) => {
  return AxiosInstance.get(
    `GetDashboardCount?clinicId=${clinicId}&filter=${filter}`,
  );
};

export const GetTherapyBookingList = (clinicId, page, size, filters = {}) => {
  const params = new URLSearchParams({
    clinicId: String(clinicId || 5),
    page: String(page || 1),
    size: String(size || 10),
  });
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    params.set("paymentStatus", filters.paymentStatus);
  }
  if (filters.bookingStatus && filters.bookingStatus !== "all") {
    params.set("bookingStatus", filters.bookingStatus);
  }
  if (filters.therapyType && filters.therapyType !== "all") {
    params.set("therapyType", filters.therapyType);
  }
  if (filters.bookingSource && filters.bookingSource !== "all") {
    params.set("bookingSource", filters.bookingSource);
  }
  if (filters.doctorName && filters.doctorName !== "all") {
    params.set("doctorName", filters.doctorName);
  }
  if (filters.fromDate) {
    params.set("fromDate", filters.fromDate);
  }
  if (filters.toDate) {
    params.set("toDate", filters.toDate);
  }
  if (filters.search && filters.search.trim()) {
    params.set("search", filters.search.trim());
  }
  return AxiosInstance.get(`GetTherapyBookingList?${params.toString()}`);
};

export const UpdateStayCheckInOut = (bookingId, ClinicId) => {
  return AxiosInstance.post(
    `UpdateStayCheckInOut?bookingId=${bookingId}&ClinicFid=${ClinicId}`,
  );
};

export const GetAdminAnalyticsOverview = (payload) => {
  return AxiosInstance.post(`GetAdminAnalyticsOverview`, payload);
};

export const SearchAdminPatients = (clinicId = 5, keyword = "", scope = "") => {
  const params = new URLSearchParams();
  params.set("clinicId", clinicId);
  params.set("keyword", keyword);
  if (scope) {
    params.set("scope", scope);
  }
  return AxiosInstance.get(`SearchAdminPatients?${params.toString()}`);
};

export const ExportAdminReport = (payload) => {
  return AxiosInstance.post(`ExportAdminReport`, payload, {
    responseType: "blob",
  });
};
