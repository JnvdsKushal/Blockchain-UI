import { Home, BarChart3, Zap, History, Lock, TrendingUp, Settings } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

interface SidebarProps {
  currentPage?: string;
  onNavigate?: (page: string) => void;
}

const menuItems = [
  { icon: Home, label: "Home", href: "/", id: "home" },
  { icon: BarChart3, label: "Dashboard", href: "/dashboard", id: "dashboard" },
  { icon: Zap, label: "Bridge", href: "/bridge", id: "bridge" },
  { icon: History, label: "Transactions", href: "/transactions", id: "transactions" },
  { icon: Lock, label: "Security", href: "/security", id: "security" },
  { icon: TrendingUp, label: "Analytics", href: "/analytics", id: "analytics" },
];

export default function Sidebar({ currentPage = "home", onNavigate }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <motion.aside
      initial={{ x: -250 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.3 }}
      className="hidden lg:flex flex-col fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 border-r border-white/10 bg-black/40 backdrop-blur-xl p-4 space-y-4 overflow-y-auto"
    >
      {/* Sidebar Header */}
      <div className="space-y-2 mb-8">
        <h2 className="text-xs uppercase tracking-widest text-gray-400 font-semibold px-4">
          Navigation
        </h2>
      </div>

      {/* Menu Items */}
      <nav className="space-y-2 flex-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;

          return (
            <motion.a
              key={item.id}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.(item.id);
              }}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                isActive
                  ? "bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-blue-400 border border-blue-500/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </motion.a>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="border-t border-white/10 pt-4 space-y-2"
      >
        <a
          href="#"
          className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-all duration-200"
        >
          <Settings className="w-5 h-5" />
          <span className="text-sm font-medium">Settings</span>
        </a>
      </motion.div>
    </motion.aside>
  );
}
