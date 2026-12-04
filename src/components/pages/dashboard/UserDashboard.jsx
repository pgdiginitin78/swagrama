import { Drawer } from "@mui/material";
import { AnimatePresence, motion } from "framer-motion";
import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import DashboardHeader from "./components/DashboardHeader";
import DashboardSidebar from "./components/DashboardSidebar";
import MembershipSection from "./components/MembershipSection";
import OverviewTab from "./tabs/OverviewTab";
import AppointmentsTab from "./tabs/AppointmentsTab";
import TherapiesTab from "./tabs/TherapiesTab";
import ShopTab from "./tabs/ShopTab";
import { MEMBERSHIP_TIERS, MENU_ITEMS } from "./constants/dashboardConstants";

const UserDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [isMobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [activeTab]);

  const activeTabLabel = MENU_ITEMS.find((m) => m.id === activeTab)?.label;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-5rem)] bg-gradient-to-b from-[#f4f7f1] via-[#faf9f5] to-[#f2f6ee]"
    >
      <DashboardHeader
        user={user}
        menuItems={MENU_ITEMS}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeTabLabel={activeTabLabel}
        setMobileDrawerOpen={setMobileDrawerOpen}
        logout={logout}
        membershipRank={user?.membershipRank || "Silver Plus"}
      />

      <main className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-7">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === "overview" && (
              <OverviewTab user={user} setActiveTab={setActiveTab} />
            )}
            {activeTab === "appointments" && <AppointmentsTab user={user} />}
            {activeTab === "therapies" && <TherapiesTab user={user} />}
            {activeTab === "shop" && <ShopTab user={user} />}
            {activeTab === "membership" && (
              <MembershipSection
                membershipTiers={MEMBERSHIP_TIERS}
                user={user}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Drawer
        anchor="left"
        open={isMobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        PaperProps={{ sx: { width: 270, bgcolor: "#0f1f0f" } }}
      >
        <DashboardSidebar
          user={user}
          menuItems={MENU_ITEMS}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          setMobileDrawerOpen={setMobileDrawerOpen}
          logout={logout}
          membershipRank={user?.membershipRank || "Silver Plus"}
        />
      </Drawer>
    </motion.div>
  );
};

export default UserDashboard;
