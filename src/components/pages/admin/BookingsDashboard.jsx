import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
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
    <div className="min-h-full bg-[#f4f7f1] pb-6">
      <div className="max-w-[1600px] mx-auto px-2.5 sm:px-3.5 lg:px-4 pt-2.5 sm:pt-3 space-y-3">
        <header className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0f1f0f] via-[#1c351b] to-[#263d21] text-white px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-sm">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[5px] bg-[#a3e635]/15 border border-[#a3e635]/30 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-4 h-4 text-[#a3e635]" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                  Booking Operations Console
                </h1>
                <p className="text-[11px] text-white/75 mt-0.5 font-medium">
                  Manage appointments, therapy slots, stay arrivals, reschedules &amp; refunds across all departments
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1 h-7 sm:h-8 px-2.5 rounded-[5px] bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync Active Tab</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2 mt-2.5 pt-2.5 border-t border-white/10">
            {BOOKING_TABS.map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-left transition-all duration-150 active:scale-[0.98] border ${
                    isActive
                      ? "bg-[#a3e635] text-[#0f1f0f] border-[#a3e635] shadow-sm"
                      : "bg-white/5 hover:bg-white/15 text-white border-white/10"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-[5px] flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-[#0f1f0f]/10 text-[#0f1f0f]"
                        : "bg-white/10 text-[#a3e635]"
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-[11px] font-black truncate leading-tight ${
                        isActive ? "text-[#0f1f0f]" : "text-white"
                      }`}
                    >
                      {tab.label}
                    </p>
                    <p
                      className={`text-[9.5px] truncate leading-tight ${
                        isActive ? "text-[#0f1f0f]/75 font-semibold" : "text-white/65"
                      }`}
                    >
                      {tab.sub}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </header>

        <main>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {renderActiveTab()}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default React.memo(BookingsDashboard);
