import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarCheck2,
  Hotel,
  RefreshCw,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import OPDBookings from "./bookings/OPDBookings";
import TherapyBookings from "./bookings/TherapyBookings";
import WellnessStayBookings from "./bookings/WellnessStayBookings";
import OtherBookings from "./bookings/OtherBookings";

const BOOKING_TABS = [
  { id: 0, label: "OPD Clinic", icon: Stethoscope, sub: "Consultations & follow-ups" },
  { id: 1, label: "Therapies", icon: Sparkles, sub: "Detox, Nature, Yoga & Beauty" },
  { id: 2, label: "Wellness Stay", icon: Hotel, sub: "Rooms, check-ins & hospitality" },
  { id: 3, label: "Community & Other", icon: Users, sub: "Events, camps & activities" },
];

const BookingsDashboard = ({ initialTab, onTabConsumed, onTabChange }) => {
  const [activeTab, setActiveTab] = useState(initialTab ?? 0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRefresh = () => setRefreshTrigger((prev) => prev + 1);

  useEffect(() => {
    if (initialTab !== undefined) {
      setActiveTab(initialTab);
      if (onTabChange) onTabChange(initialTab);
      if (onTabConsumed) onTabConsumed();
    }
  }, [initialTab, onTabConsumed, onTabChange]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (onTabChange) onTabChange(tabId);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 0:
        return <OPDBookings refreshTrigger={refreshTrigger} />;
      case 1:
        return <TherapyBookings refreshTrigger={refreshTrigger} />;
      case 2:
        return <WellnessStayBookings refreshTrigger={refreshTrigger} />;
      case 3:
        return <OtherBookings refreshTrigger={refreshTrigger} />;
      default:
        return <OPDBookings refreshTrigger={refreshTrigger} />;
    }
  };

  return (
    <div className="min-h-full bg-[#f4f7f1] pb-10">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 pt-4 space-y-5">
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white px-5 py-4 shadow-md"
        >
          <div className="pointer-events-none absolute -top-12 right-12 w-40 h-40 rounded-full bg-[#a3e635]/10 blur-3xl" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-[6px] bg-[#a3e635]/15 border border-[#a3e635]/30 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-5 h-5 text-[#a3e635]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  Booking Operations Console
                </h1>
                <p className="text-xs text-white/75 mt-0.5 font-medium">
                  Manage appointments, therapy slots, stay arrivals, reschedules &amp; refunds across all departments
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[6px] bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync Active Tab</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4 pt-3.5 border-t border-white/10">
            {BOOKING_TABS.map((tab, idx) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: 0.05 + idx * 0.05 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[6px] text-left transition-colors border ${
                    isActive
                      ? "bg-[#a3e635] text-[#0f1f0f] border-[#a3e635] shadow-sm"
                      : "bg-white/5 hover:bg-white/15 text-white border-white/10"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-[#0f1f0f]/10 text-[#0f1f0f]"
                        : "bg-white/10 text-[#a3e635]"
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-black truncate ${
                        isActive ? "text-[#0f1f0f]" : "text-white"
                      }`}
                    >
                      {tab.label}
                    </p>
                    <p
                      className={`text-[10px] truncate ${
                        isActive ? "text-[#0f1f0f]/75 font-semibold" : "text-white/65"
                      }`}
                    >
                      {tab.sub}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.header>

        <main>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderActiveTab()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default BookingsDashboard;
