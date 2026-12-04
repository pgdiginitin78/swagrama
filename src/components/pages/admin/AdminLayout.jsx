import React, { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu } from "lucide-react";
import SwagramaLogo from "../../assets/landing-page/swagramaLogo.svg";
import AdminDrawer from "./AdminDrawer";
import SuperAdminDashboard from "./SuperAdminDashboard";
import EnquiryDashboard from "./EnquiryDashboard";
import BookingsDashboard from "./BookingsDashboard";
import DoctorMaster from "../masters/doctorMaster/DoctorMaster";
import TherapyMaster from "../masters/therapyMaster/TherapyMaster";

const PlaceholderPage = ({ title }) => (
  <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
    <div className="w-16 h-16 rounded-2xl bg-[#e8f5e0] flex items-center justify-center mb-4">
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#3d6b1f"
        strokeWidth="2"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="9" y1="9" x2="15" y2="9" />
        <line x1="9" y1="12" x2="15" y2="12" />
        <line x1="9" y1="15" x2="12" y2="15" />
      </svg>
    </div>
    <h2 className="text-[18px] font-black text-[#1a2a0f] m-0">{title}</h2>
    <p className="text-[12px] text-[#9aa090] mt-2 font-medium">
      This section is coming soon.
    </p>
  </div>
);

const BOOKING_SUB_LABELS = [
  "OPD Clinic",
  "Therapies",
  "Wellness Stay",
  "Community & Other",
];

const MENU_LABELS = {
  dashboard: "Analytics Overview",
  enquiries: "Enquiries & Leads",
  bookings: "Bookings Hub",
};

const AdminLayout = () => {
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [bookingsInitialTab, setBookingsInitialTab] = useState(undefined);
  const [activeBookingTab, setActiveBookingTab] = useState(0);

  const handleNavigate = useCallback((menu, tab) => {
    if (tab !== undefined) {
      setBookingsInitialTab(tab);
      setActiveBookingTab(tab);
    }
    setActiveMenu((prev) => {
      if (prev !== menu) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return menu;
    });
  }, []);

  const handleTabConsumed = useCallback(() => {
    setBookingsInitialTab(undefined);
  }, []);

  const contentMap = useMemo(
    () => ({
      dashboard: <SuperAdminDashboard onNavigate={handleNavigate} />,
      enquiries: <EnquiryDashboard />,
      bookings: (
        <BookingsDashboard
          initialTab={bookingsInitialTab}
          onTabConsumed={handleTabConsumed}
          onTabChange={setActiveBookingTab}
        />
      ),
      inventory: <PlaceholderPage title="Inventory" />,
      masters: <PlaceholderPage title="Masters" />,
      "doctor-master": <DoctorMaster />,
      "service-master": <TherapyMaster />,
    }),
    [bookingsInitialTab, handleNavigate, handleTabConsumed]
  );

  const mobileSubtitle =
    activeMenu === "bookings"
      ? `Bookings · ${BOOKING_SUB_LABELS[activeBookingTab] || "All"}`
      : MENU_LABELS[activeMenu] || "Admin Portal";

  return (
    <div className="flex min-h-[calc(100vh-5rem)] bg-[#f4f7f1]">
      <div className="lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] z-20 flex-shrink-0">
        <AdminDrawer
          activeMenu={activeMenu}
          activeBookingTab={activeBookingTab}
          onMenuChange={handleNavigate}
          mobileOpen={mobileDrawerOpen}
          onMobileClose={() => setMobileDrawerOpen(false)}
        />
      </div>

      <div className="flex flex-col flex-1 min-w-0">
        <div className="lg:hidden flex items-center justify-between gap-3 px-4 py-2.5 bg-white/95 backdrop-blur-md border-b border-[#dce6d5] sticky top-16 z-20 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation drawer"
              className="w-9 h-9 rounded-[6px] border border-[#dce6d5] bg-[#f4f7f1] hover:bg-[#e5ede0] text-[#263d21] flex items-center justify-center transition-colors shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <img
              src={SwagramaLogo}
              alt="Swagrama"
              className="w-7 h-7 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-black text-[#0f1f0f] leading-tight truncate">
                Swagrama <span className="text-[#4a7c2c]">Admin</span>
              </p>
              <p className="text-[10px] font-bold text-gray-500 truncate">
                {mobileSubtitle}
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] font-black text-[#263d21] shrink-0">
            Live
          </span>
        </div>

        <div className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeMenu}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-full"
            >
              {contentMap[activeMenu] || (
                <PlaceholderPage title="Page Not Found" />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
