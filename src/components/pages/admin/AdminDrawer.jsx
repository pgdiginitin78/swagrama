import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  ChevronDown,
  ChevronsUpDown,
  Globe,
  Hotel,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import ConfirmationModal from "../../common/ConfirmationModal";

const NAV_GROUPS = [
  {
    id: "command",
  
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        desc: "Analytics & Schedule",
        Icon: LayoutDashboard,
        badge: "Live",
        keywords: "dashboard analytics revenue kpi charts calendar overview",
      },
      {
        key: "enquiries",
        label: "Enquiries",
        desc: "Leads & CSV Reports",
        Icon: MessageSquare,
        keywords: "enquiries leads crm inquiries contacts city origin export csv",
      },
    ],
  },
  {
    id: "operations",

    items: [
      {
        key: "bookings",
        label: "Bookings",
        desc: "OPD, Therapy, Stay & Events",
        Icon: CalendarCheck,
        keywords: "bookings opd therapy wellness stay community appointments",
        children: [
          {
            key: "opd",
            tabIndex: 0,
            label: "OPD Clinic",
            Icon: Stethoscope,
            keywords: "opd doctor consultation appointment",
          },
          {
            key: "therapy",
            tabIndex: 1,
            label: "Therapies",
            Icon: Sparkles,
            keywords: "therapy detox yoga nature beauty slot",
          },
          {
            key: "stay",
            tabIndex: 2,
            label: "Wellness Stay",
            Icon: Hotel,
            keywords: "stay cottage room checkin checkout",
          },
          {
            key: "other",
            tabIndex: 3,
            label: "Community & Other",
            Icon: Users,
            keywords: "community activity camp event commune",
          },
        ],
      },
    ],
  },
];

const getInitials = (name) => {
  const clean = String(name || "SA").trim();
  if (!clean) return "SA";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
};

const AdminDrawer = ({
  activeMenu,
  activeBookingTab = 0,
  onMenuChange,
  mobileOpen,
  onMobileClose,
}) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(true);
  const [bookingsExpanded, setBookingsExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const searchInputRef = useRef(null);
  const profilePopoverRef = useRef(null);

  const displayName = useMemo(() => {
    const first = user?.firstName || user?.FirstName || "";
    const last = user?.lastName || user?.LastName || "";
    const joined = `${first} ${last}`.trim();
    return joined || user?.fullName || user?.name || "Swagrama Admin";
  }, [user]);

  const roleLabel = useMemo(() => {
    const r = user?.role || user?.Role || "Superuser";
    return String(r).trim() || "Superuser";
  }, [user]);

  const contactSubtitle = useMemo(() => {
    return (
      user?.emailId ||
      user?.email ||
      user?.mobileNo ||
      user?.mobile ||
      "Swagrama Sanctuary"
    );
  }, [user]);

  const initials = useMemo(() => getInitials(displayName), [displayName]);

  useEffect(() => {
    if (activeMenu === "bookings") {
      setBookingsExpanded(true);
    }
  }, [activeMenu]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 60);
      }
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
        if (mobileOpen && onMobileClose) onMobileClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onMobileClose]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (
        profilePopoverRef.current &&
        !profilePopoverRef.current.contains(e.target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NAV_GROUPS;

    return NAV_GROUPS.map((group) => {
      const items = group.items
        .map((item) => {
          const itemMatches =
            item.label.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q) ||
            item.keywords.toLowerCase().includes(q);
          if (!item.children) {
            return itemMatches ? item : null;
          }
          const matchingChildren = item.children.filter(
            (child) =>
              child.label.toLowerCase().includes(q) ||
              child.keywords.toLowerCase().includes(q)
          );
          if (itemMatches && matchingChildren.length === 0) {
            return item;
          }
          if (matchingChildren.length > 0) {
            return { ...item, children: matchingChildren };
          }
          return null;
        })
        .filter(Boolean);

      return items.length > 0 ? { ...group, items } : null;
    }).filter(Boolean);
  }, [searchQuery]);

  const handleNavigate = (menuKey, tabIndex) => {
    onMenuChange(menuKey, tabIndex);
    setProfileMenuOpen(false);
    if (mobileOpen && onMobileClose) onMobileClose();
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredGroups.length === 0) return;
    const firstItem = filteredGroups[0].items[0];
    if (!firstItem) return;
    if (firstItem.children && firstItem.children.length > 0 && searchQuery.trim()) {
      handleNavigate(firstItem.key, firstItem.children[0].tabIndex);
    } else {
      handleNavigate(firstItem.key);
    }
  };

  const handleTriggerCollapsedSearch = () => {
    setOpen(true);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 80);
  };

  const renderDrawerInner = (isMobile) => {
    const expanded = isMobile || open;

    return (
      <div className="relative flex flex-col h-full text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <div className="absolute -top-12 -right-10 w-36 h-36 rounded-full bg-[#a3e635]/12 blur-2xl" />
          <div className="absolute bottom-12 -left-10 w-32 h-32 rounded-full bg-[#4a7c2c]/20 blur-2xl" />
        </div>

        <div
          className={`relative z-10 flex items-center justify-end ${
            expanded ? "justify-between px-3.5 pt-4 pb-3" : "flex-col gap-2.5 px-2 pt-4 pb-3"
          } border-b border-white/10`}
        >
       

          {isMobile ? (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close drawer"
              className="w-8 h-8 rounded-[6px] bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/85 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              title={open ? "Collapse sidebar (Ctrl+B)" : "Expand sidebar (Ctrl+B)"}
              aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
              className="w-8 h-8 rounded-[6px] bg-white/10 hover:bg-[#a3e635] border border-white/15 text-white/85 hover:text-[#0f1f0f] flex items-center justify-center transition-colors shrink-0"
            >
              {open ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        <div className={`relative z-10 ${expanded ? "px-3.5 pt-3.5" : "px-2 pt-3"}`}>
          {expanded ? (
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 h-9 px-2.5 rounded-[6px] bg-white/10 hover:bg-white/15 focus-within:bg-white/15 border border-white/15 focus-within:border-[#a3e635]/70 transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#a3e635] shrink-0" />
              <input
                ref={isMobile ? undefined : searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Quick jump..."
                className="w-full min-w-0 bg-transparent text-xs font-medium text-white placeholder:text-white/50 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear quick jump search"
                  className="text-white/60 hover:text-white p-0.5 rounded-[6px] transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-black/25 border border-white/10 text-[9px] font-bold text-white/65 shrink-0">
                  Ctrl K
                </kbd>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={handleTriggerCollapsedSearch}
              title="Quick jump (Ctrl+K)"
              className="w-full h-10 rounded-[6px] bg-white/10 hover:bg-[#a3e635]/20 border border-white/15 text-white/80 hover:text-[#a3e635] flex items-center justify-center transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav
          className={`relative z-10 flex-1 px-2.5 py-3 space-y-4 ${
            expanded
              ? "overflow-y-auto overflow-x-hidden"
              : "overflow-visible"
          }`}
        >
          {filteredGroups.length === 0 ? (
            expanded && (
              <div className="px-3 py-6 text-center rounded-xl bg-white/5 border border-white/10">
                <p className="text-xs font-bold text-white/80">No sections match</p>
                <p className="text-[10px] text-white/50 mt-1">
                  Try dashboard, opd, therapy or stay
                </p>
              </div>
            )
          ) : (
            filteredGroups.map((group, gIdx) => (
              <div key={group.id} className="space-y-1.5">
             

                <div className="space-y-1">
                  {group.items.map((item, idx) => {
                    const Icon = item.Icon;
                    const isActive = activeMenu === item.key;
                    const hasChildren = Boolean(item.children?.length);
                    const showSubItems =
                      expanded &&
                      hasChildren &&
                      (bookingsExpanded || Boolean(searchQuery.trim()));

                    return (
                      <motion.div
                        key={item.key}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.22,
                          delay: gIdx * 0.06 + idx * 0.04,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="relative group/rail"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (hasChildren && expanded) {
                              if (activeMenu !== item.key) {
                                handleNavigate(item.key);
                                setBookingsExpanded(true);
                              } else {
                                setBookingsExpanded((prev) => !prev);
                              }
                            } else {
                              handleNavigate(item.key);
                            }
                          }}
                          className={`relative w-full flex items-center ${
                            expanded ? "gap-3 px-2.5 py-2.5" : "justify-center p-2.5"
                          } rounded-[6px] text-left transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-white/75 hover:text-white hover:bg-white/10"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId={
                                isMobile ? "mobileAdminNavPill" : "desktopAdminNavPill"
                              }
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 32,
                              }}
                              className="absolute inset-0 rounded-[6px] bg-white/15 border border-[#a3e635]/45 shadow-sm"
                            />
                          )}

                          {isActive && (
                            <span className="relative z-10 w-1 h-5 rounded-full bg-[#a3e635] shrink-0" />
                          )}

                          <span
                            className={`relative z-10 w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 transition-colors ${
                              isActive
                                ? "bg-[#a3e635] text-[#0f1f0f]"
                                : "bg-white/10 text-[#a3e635]"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>

                          {expanded && (
                            <>
                              <div className="relative z-10 flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold truncate">
                                    {item.label}
                                  </span>
                                  {item.badge && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#a3e635]/20 border border-[#a3e635]/40 text-[9px] font-black uppercase tracking-wider text-[#bef264]">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-white/55 truncate mt-0.5 font-medium">
                                  {item.desc}
                                </p>
                              </div>

                              {hasChildren && (
                                <ChevronDown
                                  className={`relative z-10 w-3.5 h-3.5 text-white/65 transition-transform duration-200 ${
                                    showSubItems ? "rotate-180 text-[#a3e635]" : ""
                                  }`}
                                />
                              )}
                            </>
                          )}
                        </button>

                        {!expanded && (
                          <div className="hidden lg:block absolute left-[calc(100%+12px)] top-0 min-w-[205px] rounded-xl bg-[#132612] border border-[#3d6332] p-2.5 shadow-2xl opacity-0 pointer-events-none group-hover/rail:opacity-100 group-hover/rail:pointer-events-auto transition-all duration-150 z-50">
                            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1 border-b border-white/10">
                              <span className="text-xs font-black text-white">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="px-1.5 py-0.5 rounded bg-[#a3e635]/20 text-[9px] font-black text-[#a3e635]">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            {hasChildren ? (
                              <div className="space-y-1 mt-1">
                                {item.children.map((child) => {
                                  const ChildIcon = child.Icon;
                                  const childActive =
                                    activeMenu === "bookings" &&
                                    activeBookingTab === child.tabIndex;
                                  return (
                                    <button
                                      key={child.key}
                                      type="button"
                                      onClick={() =>
                                        handleNavigate(item.key, child.tabIndex)
                                      }
                                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-left text-xs font-bold transition-colors ${
                                        childActive
                                          ? "bg-[#a3e635] text-[#0f1f0f]"
                                          : "text-white/80 hover:bg-white/10 hover:text-white"
                                      }`}
                                    >
                                      <ChildIcon className="w-3.5 h-3.5 shrink-0" />
                                      <span className="truncate">{child.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleNavigate(item.key)}
                                className="w-full text-left text-[11px] font-semibold text-[#bef264] hover:underline pt-0.5"
                              >
                                Open {item.label} →
                              </button>
                            )}
                          </div>
                        )}

                        <AnimatePresence initial={false}>
                          {showSubItems && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden pl-5 pr-1 mt-1"
                            >
                              <div className="border-l border-white/15 pl-2.5 space-y-1 py-0.5">
                                {item.children.map((child) => {
                                  const ChildIcon = child.Icon;
                                  const childActive =
                                    activeMenu === "bookings" &&
                                    activeBookingTab === child.tabIndex;
                                  return (
                                    <button
                                      key={child.key}
                                      type="button"
                                      onClick={() =>
                                        handleNavigate(item.key, child.tabIndex)
                                      }
                                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-left text-[11px] font-bold transition-colors ${
                                        childActive
                                          ? "bg-[#a3e635]/20 border border-[#a3e635]/40 text-[#bef264]"
                                          : "text-white/70 hover:text-white hover:bg-white/10 border border-transparent"
                                      }`}
                                    >
                                      <ChildIcon className="w-3.5 h-3.5 shrink-0 text-[#a3e635]" />
                                      <span className="truncate">{child.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </nav>

        <div className="relative z-20 px-2.5 pb-3 pt-2 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => {
              navigate("/");
              if (mobileOpen && onMobileClose) onMobileClose();
            }}
            title="Back to Swagrama Website"
            className={`w-full h-9 rounded-[6px] bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white/85 hover:text-white flex items-center ${
              expanded ? "justify-between px-3" : "justify-center"
            } transition-colors`}
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Globe className="w-3.5 h-3.5 text-[#a3e635] shrink-0" />
              {expanded && <span className="truncate">Swagrama Website</span>}
            </span>
            {expanded && (
              <span className="text-[10px] font-black text-[#a3e635]">↗</span>
            )}
          </button>

          <div ref={profilePopoverRef} className="relative">
            <AnimatePresence>
              {profileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className={`absolute bottom-[calc(100%+8px)] ${
                    expanded ? "left-0 right-0" : "left-0 min-w-[210px]"
                  } rounded-xl bg-[#132612] border border-[#3d6332] p-2 shadow-2xl z-50 space-y-1`}
                >
                  <div className="px-2.5 py-2 border-b border-white/10">
                    <p className="text-xs font-black text-white truncate">
                      {displayName}
                    </p>
                    <p className="text-[10px] font-medium text-white/60 truncate mt-0.5">
                      {contactSubtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate("/");
                      if (mobileOpen && onMobileClose) onMobileClose();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[6px] text-xs font-bold text-white/85 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#a3e635]" />
                    <span>Visit Public Site</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[6px] text-xs font-bold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div
              className={`flex items-center ${
                expanded ? "justify-between gap-2 p-2" : "justify-center p-1.5"
              } rounded-xl bg-black/25 border border-white/10`}
            >
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className={`flex items-center gap-2.5 min-w-0 text-left rounded-[6px] ${
                  expanded ? "flex-1" : "justify-center"
                }`}
              >
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-[6px] bg-gradient-to-br from-[#a3e635] to-[#65a30d] text-[#0f1f0f] flex items-center justify-center text-xs font-black shadow-sm">
                    {initials}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#a3e635] ring-2 ring-[#132612]" />
                </div>
                {expanded && (
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-white truncate">
                      {displayName}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#a3e635] truncate">
                      {roleLabel}
                    </p>
                  </div>
                )}
              </button>

              {expanded && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-label="Account options"
                    className="w-7 h-7 rounded-[6px] hover:bg-white/10 text-white/65 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoutConfirmOpen(true)}
                    title="Sign out"
                    aria-label="Sign out"
                    className="w-7 h-7 rounded-[6px] bg-white/10 hover:bg-rose-500/25 border border-white/10 hover:border-rose-400/40 text-white/80 hover:text-rose-200 flex items-center justify-center transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onMobileClose}
              className="fixed inset-0 bg-[#0f1f0f]/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full p-2.5"
            >
              <div className="h-full rounded-2xl bg-gradient-to-b from-[#0f1f0f] via-[#172b16] to-[#1e371c] border border-[#2f4d28]/70 shadow-2xl">
                {renderDrawerInner(true)}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="hidden lg:block h-full p-2.5 pr-0">
        <motion.aside
          initial={false}
          animate={{ width: open ? 262 : 78 }}
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          className="h-full rounded-2xl bg-gradient-to-b from-[#0f1f0f] via-[#172b16] to-[#1e371c] border border-[#2f4d28]/70 shadow-[0_16px_40px_rgba(15,31,15,0.18)]"
        >
          {renderDrawerInner(false)}
        </motion.aside>
      </div>

      <ConfirmationModal
        confirmationOpen={logoutConfirmOpen}
        confirmationHandleClose={() => setLogoutConfirmOpen(false)}
        confirmationSubmitFunc={() => {
          setLogoutConfirmOpen(false);
          logout();
        }}
        confirmationLabel="Sign Out of Admin Portal"
        confirmationMsg="Are you sure you want to log out of your Swagrama admin session?"
        confirmationButtonMsg="Sign Out"
      />
    </>
  );
};

export default AdminDrawer;
