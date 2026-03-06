import React, { useState, useEffect } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  NavLink,
  useLocation
} from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ICONS } from './types';
import { CurrencyProvider, useCurrency } from './CurrencyContext';
import Dashboard from './Dashboard';
import Transactions from './Transactions';
import Assets from './Assets';
import Budgets from './Budgets';
import Goals from './Goals';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SidebarItem = ({ to, icon: Icon, label, onClick }: { to: string, icon: any, label: string, onClick?: () => void }) => (
  <NavLink 
    to={to}
    onClick={onClick}
    className={({ isActive }) => cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
      isActive 
        ? "bg-zinc-900 text-white shadow-lg shadow-zinc-200" 
        : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
    )}
  >
    <Icon size={20} className={cn("transition-transform group-hover:scale-110")} />
    <span className="font-medium">{label}</span>
  </NavLink>
);

const AppContent = () => {
  const location = useLocation();
  const { currency, setCurrency } = useCurrency();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-zinc-50 font-sans text-zinc-900">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-zinc-200 z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
            <ICONS.DollarSign className="text-white" size={18} />
          </div>
          <span className="font-bold tracking-tight">FinTrack Pro</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg"
        >
          {isMobileMenuOpen ? <ICONS.Close size={24} /> : <ICONS.Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:sticky top-0 left-0 h-screen w-72 bg-white border-r border-zinc-200 p-6 flex flex-col gap-8 z-50 transition-transform duration-300 ease-in-out",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center">
              <ICONS.DollarSign className="text-white" size={24} />
            </div>
            <span className="text-xl font-bold tracking-tight">FinTrack Pro</span>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg"
          >
            <ICONS.Close size={20} />
          </button>
        </div>

        <nav className="flex flex-col gap-2 flex-1 overflow-y-auto">
          <SidebarItem to="/" icon={ICONS.Dashboard} label="Dashboard" onClick={() => setIsMobileMenuOpen(false)} />
          <SidebarItem to="/transactions" icon={ICONS.Income} label="Transactions" onClick={() => setIsMobileMenuOpen(false)} />
          <SidebarItem to="/assets" icon={ICONS.Assets} label="Assets" onClick={() => setIsMobileMenuOpen(false)} />
          <SidebarItem to="/budgets" icon={ICONS.Budgets} label="Budgets" onClick={() => setIsMobileMenuOpen(false)} />
          <SidebarItem to="/goals" icon={ICONS.Goals} label="Goals" onClick={() => setIsMobileMenuOpen(false)} />
        </nav>

        <div className="pt-6 border-t border-zinc-100 mt-auto">
          {/* Currency Switcher */}
          <div className="mb-6 px-2">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Base Currency</p>
            <div className="grid grid-cols-2 gap-2">
              {(['USD', 'NTD', 'RMB', 'SGD'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={cn(
                    "px-3 py-2 rounded-lg text-xs font-bold transition-all",
                    currency === c 
                      ? "bg-zinc-900 text-white shadow-md" 
                      : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 px-2 mb-6">
            <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center overflow-hidden">
              <img src="https://picsum.photos/seed/user/100/100" alt="Avatar" referrerPolicy="no-referrer" />
            </div>
            <div>
              <p className="text-sm font-bold">Demo User</p>
              <p className="text-xs text-zinc-500">Free Plan</p>
            </div>
          </div>
          <SidebarItem to="/settings" icon={ICONS.Settings} label="Settings" onClick={() => setIsMobileMenuOpen(false)} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pt-20 lg:p-10 lg:pt-10 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/budgets" element={<Budgets />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="/settings" element={<div className="p-8">Settings Page (Coming Soon)</div>} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <CurrencyProvider>
      <Router>
        <AppContent />
      </Router>
    </CurrencyProvider>
  );
}
