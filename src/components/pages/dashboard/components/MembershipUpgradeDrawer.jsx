import React from "react";
import { Drawer } from "@mui/material";
import { motion } from "framer-motion";
import { CheckCircle as CheckCircleIcon } from "@mui/icons-material";
import { ArrowUpRight, X } from "lucide-react";

const MembershipUpgradeDrawer = ({ tier, open, onClose, currentRank }) => {
  if (!tier) return null;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: "100%", maxWidth: 400 } }}
    >
      <div className="flex flex-col h-full bg-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <p className="text-sm font-black text-gray-900">Upgrade Plan</p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={onClose}
            aria-label="Close upgrade drawer"
            className="w-8 h-8 rounded-[6px] bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-700 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className={`bg-gradient-to-br ${tier.color} rounded-2xl p-6 text-white shadow-md`}
          >
            <div className="flex items-center gap-2 mb-2">
              {tier.icon}
              <p className="text-sm font-black">{tier.name}</p>
            </div>
            <p className="text-3xl font-black">{tier.price}</p>
            <p className="text-xs opacity-70 mt-1">
              per year · cancel anytime
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="bg-gray-50 rounded-xl p-4 sm:p-5 border border-gray-100"
          >
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">
              All Benefits Included
            </p>
            <div className="space-y-3">
              {tier.perks.map((p, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <CheckCircleIcon
                    sx={{
                      color: "#4a7c2c",
                      fontSize: 15,
                      marginTop: "1px",
                      flexShrink: 0,
                    }}
                  />
                  <span className="text-xs font-semibold text-gray-700">
                    {p}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="bg-amber-50 border border-amber-200/80 rounded-xl p-4"
          >
            <p className="text-[10px] font-black text-amber-800">
              Upgrading from {currentRank}
            </p>
            <p className="text-[11px] text-amber-700 font-medium mt-1">
              You'll keep all existing benefits and gain everything listed
              above.
            </p>
          </motion.div>
        </div>
        <div className="p-4 sm:p-5 border-t border-gray-100 space-y-2.5 shrink-0">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            className="group w-full h-10 px-4 bg-gradient-to-b from-[#2f4d28] to-[#1d3118] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white font-bold text-xs tracking-[0.01em] rounded-[6px] shadow-[0_2px_8px_rgba(15,31,15,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center gap-1.5 transition-all"
          >
            <span>Confirm Upgrade to {tier.name}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className="w-full h-10 px-4 bg-white hover:bg-gray-50 border border-gray-200 hover:border-gray-300 text-gray-600 hover:text-gray-900 font-bold text-xs rounded-[6px] transition-all"
          >
            Maybe Later
          </motion.button>
        </div>
      </div>
    </Drawer>
  );
};

export default MembershipUpgradeDrawer;
