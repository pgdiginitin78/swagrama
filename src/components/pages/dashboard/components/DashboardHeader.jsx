import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Avatar } from "@mui/material";
import {
  Logout as LogoutIcon,
  Menu as MenuIcon,
} from "@mui/icons-material";
import { ArrowUpRight, Calendar, Sparkles } from "lucide-react";

const DashboardHeader = ({
  user,
  menuItems = [],
  activeTab,
  setActiveTab,
  activeTabLabel,
  setMobileDrawerOpen,
  logout,
  membershipRank,
}) => {
  const navigate = useNavigate();
  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const initials =
    `${user?.firstName?.charAt(0) || ""}${user?.lastName?.charAt(0) || ""}`.trim() ||
    "S";

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-16 md:top-20 z-30 bg-white/90 backdrop-blur-lg border-b border-[#dce6d5] shadow-sm shadow-emerald-950/5"
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Row: Member Identity + Quick Actions */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden h-9 w-9 rounded-[6px] bg-[#f4f7f1] border border-[#cde0c2] text-[#263d21] hover:bg-[#e5f0de] hover:border-[#4a7c2c]/50 flex items-center justify-center shadow-xs transition-colors shrink-0"
              aria-label="Open menu"
            >
              <MenuIcon sx={{ fontSize: 19 }} />
            </motion.button>

            <div className="relative shrink-0">
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: "#263d21",
                  fontSize: 14,
                  fontWeight: 900,
                }}
              >
                {initials}
              </Avatar>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#84cc16] ring-2 ring-white" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-black text-gray-900 tracking-tight truncate">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[10px] font-extrabold text-[#263d21]">
                  <Sparkles className="w-3 h-3 text-[#4a7c2c]" />
                  {membershipRank}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 font-medium flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3 h-3 text-[#4a7c2c]" />
                <span>{formattedDate}</span>
                <span className="hidden sm:inline text-gray-300">•</span>
                <span className="hidden sm:inline text-[#4a7c2c] font-bold">
                  {activeTabLabel}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("/healing")}
              className="group inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white text-xs font-bold tracking-[0.01em] shadow-[0_2px_6px_rgba(38,61,33,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all"
            >
              <span className="hidden sm:inline">Book Healing</span>
              <span className="sm:hidden">Book</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={logout}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[6px] bg-white hover:bg-rose-600 border border-rose-200 hover:border-rose-600 text-rose-700 hover:text-white text-xs font-bold shadow-xs transition-all group"
            >
              <LogoutIcon
                sx={{ fontSize: 15 }}
                className="group-hover:-translate-x-0.5 transition-transform"
              />
              <span>Sign Out</span>
            </motion.button>
          </div>
        </div>

        {/* Bottom Row: Precision 6px Navigation Tabs with Framer Motion Active Slide */}
        <nav className="flex items-center gap-1.5 pb-3 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab(item.id)}
                className={`relative inline-flex items-center gap-2 h-9 px-3.5 rounded-[6px] text-xs font-bold whitespace-nowrap transition-colors duration-150 shrink-0 border ${
                  isActive
                    ? "text-white border-transparent"
                    : "bg-[#f6f9f3] border-[#e2ebdc] text-gray-600 hover:text-[#263d21] hover:bg-[#ebf2e5] hover:border-[#cad9c0]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="dashboardHeaderActiveTab"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-[6px] bg-gradient-to-b from-[#2f4d28] to-[#20351a] border border-[#4a7c2c]/60 shadow-[0_2px_8px_rgba(38,61,33,0.22),inset_0_1px_0_rgba(255,255,255,0.14)]"
                  />
                )}
                <span
                  className={`relative z-10 w-4 h-4 flex items-center justify-center shrink-0 transition-all ${
                    isActive ? "brightness-0 invert" : "opacity-75"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </nav>
      </div>
    </motion.header>
  );
};

export default DashboardHeader;
