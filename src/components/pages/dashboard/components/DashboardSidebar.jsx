import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Avatar } from "@mui/material";
import { Logout as LogoutIcon } from "@mui/icons-material";
import { ArrowUpRight, Sparkles } from "lucide-react";

const DashboardSidebar = ({
  user,
  menuItems,
  activeTab,
  setActiveTab,
  setMobileDrawerOpen,
  logout,
  membershipRank,
}) => {
  const navigate = useNavigate();
  const initials =
    `${user?.firstName?.charAt(0) || ""}${user?.lastName?.charAt(0) || ""}`.trim() ||
    "S";

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0f1f0f] via-[#132613] to-[#0b180b] text-white">
      <div className="px-4 py-5 border-b border-white/10">
        <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/5 border border-white/10">
          <Avatar
            sx={{
              width: 40,
              height: 40,
              bgcolor: "#4a7c2c",
              fontSize: 14,
              fontWeight: 900,
            }}
          >
            {initials}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white leading-tight truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#4a7c2c]/30 border border-[#a3e635]/30 text-[10px] font-bold text-[#bef264]">
              <Sparkles className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{membershipRank}</span>
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setActiveTab(item.id);
                if (setMobileDrawerOpen) setMobileDrawerOpen(false);
              }}
              className={`relative flex items-center w-full h-10 px-3 gap-3 transition-colors duration-150 rounded-[6px] group border ${
                isActive
                  ? "text-white border-transparent"
                  : "text-white/70 border-transparent hover:text-white hover:bg-white/[0.06] hover:border-white/10"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="dashboardSidebarActiveTab"
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-[6px] bg-gradient-to-r from-[#4a7c2c] to-[#34591f] border border-[#84cc16]/35 shadow-md"
                />
              )}
              <span
                className={`relative z-10 shrink-0 p-1 rounded-[6px] brightness-0 invert ${
                  isActive ? "bg-white/15 opacity-100" : "opacity-55"
                }`}
              >
                {item.icon}
              </span>
              <span className="relative z-10 text-xs font-bold tracking-wide truncate">
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </nav>

      <div className="px-3 pb-5 pt-3 space-y-2 border-t border-white/10">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            if (setMobileDrawerOpen) setMobileDrawerOpen(false);
            navigate("/healing");
          }}
          className="group w-full flex items-center justify-between h-10 px-3.5 rounded-[6px] bg-gradient-to-b from-[#345c26] to-[#244019] hover:from-[#427331] hover:to-[#2e5220] border border-[#65a30d]/45 text-xs font-bold text-[#ecfccb] shadow-sm transition-all"
        >
          <span>Book Healing Service</span>
          <ArrowUpRight className="w-4 h-4 text-[#bef264] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={logout}
          className="flex items-center justify-center w-full h-10 px-3.5 gap-2.5 text-rose-200 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-400/25 hover:border-rose-500 transition-all rounded-[6px]"
        >
          <LogoutIcon sx={{ fontSize: 16 }} />
          <span className="text-xs font-bold">Sign Out</span>
        </motion.button>
      </div>
    </div>
  );
};

export default DashboardSidebar;
