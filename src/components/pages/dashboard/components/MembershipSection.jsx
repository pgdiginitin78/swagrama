import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle as CheckCircleIcon,
  AutoAwesome as SparkleIcon,
} from "@mui/icons-material";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import MembershipUpgradeDrawer from "./MembershipUpgradeDrawer";

const MembershipSection = ({ membershipTiers, user }) => {
  const [selectedTier, setSelectedTier] = useState(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="bg-white border border-gray-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight">
              Membership Plans
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#f0fdf4] border border-[#dcfce7] text-[#3f6b24] text-[11px] font-bold">
              Current: {user?.membershipRank || "Silver Plus"}
            </span>
          </div>
          <p className="text-xs text-gray-500 font-medium mt-0.5">
            Unlock deeper holistic privileges, store savings, and priority Ayurveda care.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4a7c2c] bg-[#f0fdf4] border border-[#dcfce7] px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4" />
          Instant Activation
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {membershipTiers.map((tier, idx) => {
          const isSelected = selectedTier?.id === tier.id;
          return (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -5 }}
              onClick={() => !tier.current && setSelectedTier(tier)}
              className={`relative flex flex-col rounded-2xl border-2 overflow-hidden transition-all duration-200 bg-white ${
                tier.current
                  ? "border-[#4a7c2c]/35 shadow-sm cursor-default"
                  : isSelected
                    ? "border-[#4a7c2c] cursor-pointer shadow-xl shadow-emerald-950/10"
                    : "border-gray-200/80 cursor-pointer hover:border-[#4a7c2c]/45 hover:shadow-lg"
              }`}
            >
              {!tier.current && tier.id === "gold" && (
                <div className="absolute top-3.5 right-3.5 bg-amber-400 text-[#0f1f0f] text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm">
                  Most Popular
                </div>
              )}
              {tier.current && (
                <div className="absolute top-3.5 right-3.5 bg-white text-[#263d21] text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wide shadow-sm">
                  Active Plan
                </div>
              )}

              <div className={`bg-gradient-to-br ${tier.color} p-5 sm:p-6`}>
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-white/15 text-white">
                    {tier.icon}
                  </span>
                  <p className="text-base font-black text-white">{tier.name}</p>
                </div>
                <p className="text-2xl font-black text-white mt-4">
                  {tier.price}
                </p>
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-3">
                  Tier Benefits
                </p>
                <div className="space-y-2.5 flex-1">
                  {tier.perks.map((perk, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <CheckCircleIcon
                        sx={{
                          fontSize: 15,
                          color: tier.current ? "#4a7c2c" : "#4a7c2c",
                          marginTop: "1px",
                          flexShrink: 0,
                        }}
                      />
                      <span className="text-xs font-semibold text-gray-700 leading-snug">
                        {perk}
                      </span>
                    </div>
                  ))}
                </div>

                <motion.button
                  type="button"
                  disabled={tier.current}
                  whileHover={!tier.current ? { y: -1 } : undefined}
                  whileTap={!tier.current ? { scale: 0.97 } : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!tier.current) setSelectedTier(tier);
                  }}
                  className={`group mt-6 w-full h-10 px-4 rounded-[6px] text-xs font-bold tracking-[0.01em] transition-all flex items-center justify-center gap-1.5 ${
                    tier.current
                      ? "bg-[#f0fdf4] text-[#3f6b24] border border-[#cde8cf] cursor-not-allowed"
                      : "bg-gradient-to-b from-[#2f4d28] to-[#1d3118] hover:from-[#3d6332] hover:to-[#284221] border border-[#4a7c2c]/60 text-white shadow-[0_2px_8px_rgba(15,31,15,0.2),inset_0_1px_0_rgba(255,255,255,0.14)]"
                  }`}
                >
                  <span>
                    {tier.current ? "Current Plan" : `Upgrade to ${tier.name}`}
                  </span>
                  {!tier.current && (
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#a3e635] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  )}
                </motion.button>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="bg-gradient-to-r from-[#f0fdf4] to-[#faf8f3] border border-[#dcfce7] rounded-2xl p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-white border border-[#dcfce7] text-[#4a7c2c] shrink-0">
            <SparkleIcon sx={{ fontSize: 18 }} />
          </div>
          <div>
            <p className="text-xs font-black text-[#263d21]">
              Why Upgrade Your Swagrama Membership?
            </p>
            <p className="text-xs text-green-900/80 font-medium mt-1 leading-relaxed">
              Higher tiers unlock deeper healing experiences — from dedicated
              wellness coaches to full family coverage and retreat access. Every
              upgrade brings you closer to complete holistic health.
            </p>
          </div>
        </div>
      </div>

      <MembershipUpgradeDrawer
        tier={selectedTier}
        open={!!selectedTier}
        onClose={() => setSelectedTier(null)}
        currentRank={user?.membershipRank || "Silver Plus"}
      />
    </motion.div>
  );
};

export default MembershipSection;
