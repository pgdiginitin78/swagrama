import AxiosInstance from "../../../AxiosInstance";

export const getDepartmentList = (clinicId) => {
  return AxiosInstance.get(`DepartmentList?clinicId=${clinicId}`);
};

export const getDoctorListByLocationDepartment = (clinicId, departmentName) => {
  return AxiosInstance.get(
    `DoctorListByLocationDepartment?clinicId=${clinicId}&departmentName=${departmentName}`,
  );
};
