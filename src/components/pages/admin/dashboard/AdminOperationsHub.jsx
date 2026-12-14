import React, { useMemo } from "react";
import {
  ArrowUpRight,
  Clock,
  Download,
  Eye,
  Hotel,
  Stethoscope,
  TableProperties,
  Users,
} from "lucide-react";
import CommonPaginationTable from "../../../common/table/CommonPaginationTable";

const TAB_INDEX_MAP = {
  OPD: 0,
  Therapy: 1,
  "Wellness Stay": 2,
  Community: 3,
};

const AdminOperationsHub = ({
  tableData,
  page,
  setPage,
  rowsPerPage,
  doctors = [],
  upcomingStays = [],
  selectedDoctorId = 0,
  onSelectDoctor,
  onSelectRecord,
  onExportReport,
  exporting = false,
  onNavigate,
}) => {
  const totalRecords = tableData?.totalRecords || 0;

  const formattedRows = useMemo(() => {
    const rawRecords = Array.isArray(tableData?.records)
      ? tableData.records
      : [];
    return rawRecords.map((r) => ({
      __raw: r,
      id: r.bookingId,
      Category: r.category,
      Date: r.dateKey,
      Slot: r.startTime,
      Patient: r.patientName,
      Service: r.serviceName,
      Provider: r.doctorName,
      Status: r.bookingStatus,
      Payment: r.paymentStatus,
      Source: r.bookingSource,
      Amount: `₹${Number(r.amount || 0).toLocaleString("en-IN")}`,
    }));
  }, [tableData]);

  return (
    <div className="space-y-3">
      <section className="bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]">
              <TableProperties className="w-3.5 h-3.5 text-[#4a7c2c]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Filtered Bookings Ledger
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[9.5px] font-extrabold text-[#263d21]">
                  {totalRecords.toLocaleString("en-IN")} records
                </span>
              </div>
              <p className="text-[10px] text-gray-500 font-medium">
                Live multi-department bookings table synced with your active dashboard filters
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: "OPD", tab: 0 },
              { label: "Therapies", tab: 1 },
              { label: "Stays", tab: 2 },
              { label: "Community", tab: 3 },
            ].map((nav) => (
              <button
                key={nav.label}
                type="button"
                onClick={() => onNavigate && onNavigate("bookings", nav.tab)}
                className="inline-flex items-center gap-1 h-7 px-2 rounded-[5px] bg-[#f4f8f1] hover:bg-[#e5efe0] border border-[#d6e2cd] text-[10.5px] font-bold text-[#263d21] transition-colors"
              >
                <span>{nav.label}</span>
                <ArrowUpRight className="w-2.5 h-2.5 text-[#4a7c2c]" />
              </button>
            ))}

            <button
              type="button"
              onClick={onExportReport}
              disabled={exporting}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[5px] bg-[#263d21] hover:bg-[#4a7c2c] text-white text-[10.5px] font-bold transition-colors disabled:opacity-60"
            >
              <Download className="w-3 h-3 text-[#a3e635]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {formattedRows.length > 0 ? (
          <CommonPaginationTable
            tableHeading=""
            dataResult={formattedRows}
            page={page}
            setPage={setPage}
            rowsPerPage={rowsPerPage}
            count={totalRecords}
            removeHeaders={["__raw", "id"]}
            highlightRow={false}
            populateTable={() => {}}
            tableClass="max-h-[320px] no-scrollbar"
            handleSelectedRow={(row) =>
              row?.__raw && onSelectRecord && onSelectRecord(row.__raw)
            }
            renderActions={(row) => (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  row?.__raw && onSelectRecord && onSelectRecord(row.__raw);
                }}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-[5px] bg-[#f0fdf4] hover:bg-[#263d21] border border-[#bbf7d0] text-[#263d21] hover:text-white text-[10px] font-bold transition-colors"
              >
                <Eye className="w-2.5 h-2.5" />
                <span>View</span>
              </button>
            )}
          />
        ) : (
          <div className="py-8 text-center bg-[#f8faf6] rounded-xl border border-dashed border-[#cddbc5]">
            <p className="text-xs font-extrabold text-gray-700">
              No bookings match the selected filters
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Reset filters or widen your date range to inspect clinic records.
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <section className="xl:col-span-7 bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-[5px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#263d21]">
                <Users className="w-3.5 h-3.5 text-[#4a7c2c]" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Doctor Workload &amp; Capacity
                </h2>
                <p className="text-[10px] text-gray-500 font-medium">
                  Click any card to isolate that doctor&apos;s bookings &amp; calendar
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[9.5px] font-extrabold text-[#263d21]">
              {(Array.isArray(doctors) ? doctors : []).length} active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[290px] overflow-y-auto no-scrollbar">
            {(Array.isArray(doctors) ? doctors : []).map((doc) => {
              const isSelected = Number(selectedDoctorId) === doc.doctorId;
              const pct = Math.min(100, Math.round(((doc.bookedCount || 0) / 20) * 100));
              const widthClass =
                pct >= 90
                  ? "w-11/12"
                  : pct >= 70
                    ? "w-9/12"
                    : pct >= 50
                      ? "w-6/12"
                      : pct >= 25
                        ? "w-4/12"
                        : pct > 0
                          ? "w-2/12"
                          : "w-0";
              const initial = (doc.doctorName || "D")
                .replace(/^Dr\.\s*/i, "")
                .trim()
                .charAt(0)
                .toUpperCase();
              const isAvail = doc.availability === "Available";

              return (
                <div
                  key={doc.doctorId}
                  onClick={() =>
                    onSelectDoctor &&
                    onSelectDoctor(isSelected ? 0 : doc.doctorId)
                  }
                  className={`p-2.5 rounded-lg border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? "bg-[#f0fdf4] border-[#4a7c2c] shadow-sm"
                      : "bg-[#fbfcf9] hover:bg-white border-[#e5ede0] hover:border-[#4a7c2c]/50 hover:shadow-xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#263d21] to-[#4a7c2c] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-extrabold text-[#0f1f0f] truncate">
                          {doc.doctorName}
                        </p>
                        <p className="text-[9.5px] text-gray-500 font-medium truncate">
                          {doc.departmentName || "Ayurveda"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[8.5px] font-black uppercase shrink-0 ${
                        isAvail
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-stone-100 text-stone-500 border border-stone-200"
                      }`}
                    >
                      {isAvail ? "Avail" : "Off"}
                    </span>
                  </div>

                  <div>
                    <div className="h-1 w-full bg-[#e6ede0] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r from-[#4a7c2c] to-[#84cc16] transition-all duration-300 ${widthClass}`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] font-bold text-gray-600 mt-1">
                      <span>{doc.bookedCount}/20 slots</span>
                      <span className="text-[#263d21]">
                        ₹{Number(doc.revenue || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-[#edf2e8] flex items-center justify-between text-[9.5px] font-semibold text-gray-500">
                    <span>Upc: {doc.upcomingCount}</span>
                    <span>Done: {doc.completedCount}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-[#dce6d5] rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eff4eb]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-[5px] bg-amber-50 border border-amber-200 text-amber-700">
                <Hotel className="w-3.5 h-3.5" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-[#0f1f0f] tracking-tight">
                  Upcoming Stays &amp; Arrivals
                </h2>
                <p className="text-[10px] text-gray-500 font-medium">
                  Confirmed check-ins &amp; active rooms
                </p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[9.5px] font-extrabold text-[#263d21]">
              {(Array.isArray(upcomingStays) ? upcomingStays : []).length} Arriving
            </span>
          </div>

          <div className="space-y-1.5 flex-1 max-h-[250px] overflow-y-auto no-scrollbar">
            {!Array.isArray(upcomingStays) || upcomingStays.length === 0 ? (
              <div className="py-8 text-center bg-[#f8faf6] rounded-lg border border-dashed border-[#cddbc5]">
                <p className="text-[11px] font-extrabold text-gray-700">
                  No upcoming stay check-ins
                </p>
              </div>
            ) : (
              upcomingStays.map((c, idx) => (
                <div
                  key={c.id || idx}
                  onClick={() =>
                    onSelectRecord &&
                    onSelectRecord({
                      recordKey: `STAY-UP-${c.id || idx}`,
                      bookingId: c.id,
                      category: "Wellness Stay",
                      subCategory: c.staytype || "Wellness Stay",
                      serviceName: c.roomType || c.room || "Stay Room",
                      patientName: c.fullName || c.customer || "Guest",
                      doctorName: c.doctor || "Hospitality Team",
                      dateKey: c.checkInDate || "",
                      startTime: c.checkInTime || "12:00 PM",
                      endTime: c.checkOutTime || "—",
                      bookingStatus: c.bookingStatus || "Confirmed",
                      paymentStatus: c.paymentStatus || "Success",
                      bookingSource: c.bookingSource || "Swagrama Web",
                      amount: c.totalAmount || 0,
                      facilityOrRoom: c.roomType || c.room,
                    })
                  }
                  className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#e5ede0] bg-[#fbfcf9] hover:bg-[#f0fdf4] hover:border-[#4a7c2c]/50 cursor-pointer transition-all"
                >
                  <div
                    className={`w-8 h-8 rounded-[5px] flex flex-col items-center justify-center shrink-0 border ${
                      c.staytype === "Stay"
                        ? "bg-amber-50 border-amber-200 text-amber-700"
                        : "bg-[#f0fdf4] border-[#bbf7d0] text-[#263d21]"
                    }`}
                  >
                    {c.staytype === "Stay" ? (
                      <Hotel className="w-3.5 h-3.5" />
                    ) : (
                      <Stethoscope className="w-3.5 h-3.5" />
                    )}
                    <span className="text-[6.5px] font-black uppercase mt-0.5">
                      {c.staytype || "STAY"}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold text-[#0f1f0f] truncate">
                        {c.fullName || c.customer || "Guest"}
                      </p>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[8.5px] font-bold text-emerald-700 shrink-0">
                        {c.bookingStatus || "Confirmed"}
                      </span>
                    </div>
                    <p className="text-[9.5px] font-bold text-gray-500 mt-0.5 truncate">
                      {c.roomType || c.room || "Wellness Room"}
                      {c.doctor ? ` · ${c.doctor}` : ""}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] bg-white border border-[#dce6d5] text-[8.5px] font-bold text-gray-700">
                        <Clock className="w-2.5 h-2.5 text-[#4a7c2c]" />
                        {c.checkInTime || "—"}
                      </span>
                      {c.daysRemaining && (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-[#f0fdf4] border border-[#bbf7d0] text-[8.5px] font-extrabold text-[#263d21]">
                          {c.daysRemaining}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate && onNavigate("bookings", TAB_INDEX_MAP["Wellness Stay"])}
            className="w-full h-8 px-3 rounded-[5px] bg-[#f4f8f1] hover:bg-[#263d21] border border-[#d6e2cd] text-[#263d21] hover:text-white text-[11px] font-extrabold transition-colors flex items-center justify-center gap-1.5"
          >
            <span>Open Bookings Workspace</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>
    </div>
  );
};

export default React.memo(AdminOperationsHub);
