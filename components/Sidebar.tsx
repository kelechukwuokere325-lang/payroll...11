import React, { useState } from 'react';
import { 
  LayoutDashboard, Users, Calculator, FileText, Settings, 
  Banknote, CreditCard, ChevronDown, ChevronRight, 
  BookOpen, Briefcase, FileSignature, Receipt,
  Landmark, Wallet, LogOut, Home, X, Moon, Sun, Shield, Clock, Award, Send
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onExit?: () => void;
  isSidebarOpen?: boolean;
  setIsSidebarOpen?: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, setCurrentView, isDarkMode, toggleDarkMode, 
  onExit, isSidebarOpen = false, setIsSidebarOpen 
}) => {
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    'banking': false,
    'sales': false,
    'accounts': false,
  });

  const toggleMenu = (key: string) => {
    setExpandedMenus(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const navItemClass = (isActive: boolean, isSubItem = false) => `
    w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors duration-200
    ${isActive 
      ? 'bg-[#0b9c73] text-white shadow-md' 
      : 'text-slate-400 hover:bg-slate-800 dark:hover:bg-slate-900 hover:text-slate-100'}
    ${isSubItem ? 'pl-11 pr-3 py-2 text-sm' : ''}
  `;

  return (
    <div className={`w-64 bg-slate-900 dark:bg-black text-white h-screen overflow-y-auto flex flex-col fixed left-0 top-0 z-30 border-r border-slate-800 transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      <div className="p-5 border-b border-slate-800 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-[#0b9c73] to-teal-600 rounded-lg flex items-center justify-center shadow-lg">
            <span className="font-extrabold text-white">PN</span>
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold text-white tracking-tight leading-tight">PayNexus</h1>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Business</span>
          </div>
        </div>
        {setIsSidebarOpen && (
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X size={20} />
          </button>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="px-3 space-y-1">
          <button onClick={() => setCurrentView('dashboard')} className={navItemClass(currentView === 'dashboard')}>
            <div className="flex items-center gap-3"><LayoutDashboard size={18} /><span className="font-medium text-sm">Dashboard</span></div>
          </button>



          <button onClick={() => setCurrentView('payroll')} className={navItemClass(currentView === 'payroll')}>
            <div className="flex items-center gap-3"><Banknote size={18} /><span className="font-medium text-sm">Payroll</span></div>
          </button>



          <button onClick={() => setCurrentView('reports')} className={navItemClass(currentView === 'reports')}>
            <div className="flex items-center gap-3"><FileText size={18} /><span className="font-medium text-sm">Reports</span></div>
          </button>

          <button onClick={() => setCurrentView('balancesheet')} className={navItemClass(currentView === 'balancesheet')}>
            <div className="flex items-center gap-3"><Landmark size={18} /><span className="font-medium text-sm">Balance Sheet</span></div>
          </button>
          
          <button onClick={() => setCurrentView('payments')} className={navItemClass(currentView === 'payments')}>
            <div className="flex items-center gap-3"><Send size={18} /><span className="font-medium text-sm">Payments</span></div>
          </button>

          <button onClick={() => setCurrentView('document-validator')} className={navItemClass(currentView === 'document-validator')}>
            <div className="flex items-center gap-3"><Shield size={18} /><span className="font-medium text-sm">Doc AI & Fraud</span></div>
          </button>

          <button onClick={() => setCurrentView('employees')} className={navItemClass(currentView === 'employees')}>
            <div className="flex items-center gap-3"><Users size={18} /><span className="font-medium text-sm">Users / Employees</span></div>
          </button>

          <button onClick={() => setCurrentView('portal')} className={navItemClass(currentView === 'portal')}>
            <div className="flex items-center gap-3"><Home size={18} /><span className="font-medium text-sm">Employee Portal</span></div>
          </button>

          <button onClick={() => setCurrentView('attendance')} className={navItemClass(currentView === 'attendance')}>
            <div className="flex items-center gap-3"><Clock size={18} /><span className="font-medium text-sm">Attendance</span></div>
          </button>

          <button onClick={() => setCurrentView('performance')} className={navItemClass(currentView === 'performance')}>
            <div className="flex items-center gap-3"><Award size={18} /><span className="font-medium text-sm">Performance</span></div>
          </button>
          
          <button onClick={() => setCurrentView('audit-logs')} className={navItemClass(currentView === 'audit-logs')}>
            <div className="flex items-center gap-3"><Shield size={18} /><span className="font-medium text-sm">Audit Trail</span></div>
          </button>

          <button onClick={() => setCurrentView('settings')} className={navItemClass(currentView === 'settings')}>
            <div className="flex items-center gap-3"><Settings size={18} /><span className="font-medium text-sm">Settings</span></div>
          </button>
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800 space-y-3 mt-auto shrink-0">
        <button
            onClick={toggleDarkMode}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
        >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            <span className="text-sm font-medium">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {onExit && (
          <button
            onClick={onExit}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-colors"
          >
            <LogOut size={16} />
            <span className="text-sm font-medium">Logout</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default Sidebar;