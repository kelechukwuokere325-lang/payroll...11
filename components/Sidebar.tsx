import React from 'react';
import { LayoutDashboard, Users, Calculator, FileText, Bot, UserCircle, ClipboardList, TrendingUp, Moon, Sun, MessageSquare, Target } from 'lucide-react';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  openIssueCount?: number;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView, isDarkMode, toggleDarkMode, openIssueCount = 0 }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'employees', label: 'Employees', icon: <Users size={20} /> },
    { id: 'performance', label: 'Performance', icon: <Target size={20} /> },
    { id: 'payroll', label: 'Run Payroll', icon: <Calculator size={20} /> },
    { id: 'forecasting', label: 'Cost Forecasting', icon: <TrendingUp size={20} /> },
    { id: 'reports', label: 'Compliance & Reports', icon: <FileText size={20} /> },
    { id: 'audit-logs', label: 'Audit Logs', icon: <ClipboardList size={20} /> },
    { id: 'audit', label: 'AI Auditor', icon: <Bot size={20} /> },
    { id: 'help-desk', label: 'Help Desk', icon: <MessageSquare size={20} />, badge: openIssueCount },
    { id: 'portal', label: 'Employee Portal', icon: <UserCircle size={20} /> },
  ];

  return (
    <div className="w-64 bg-slate-900 dark:bg-black text-white min-h-screen flex flex-col fixed left-0 top-0 z-10 border-r border-slate-800">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
          PayPulse
        </h1>
        <p className="text-xs text-slate-400 mt-1">Efficient Payroll for SMEs</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors duration-200 ${
              currentView === item.id
                ? 'bg-emerald-600 text-white shadow-lg'
                : 'text-slate-300 hover:bg-slate-800 dark:hover:bg-slate-900 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
                {item.icon}
                <span className="font-medium">{item.label}</span>
            </div>
            {item.badge ? (
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                </span>
            ) : null}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-4">
        <button
            onClick={toggleDarkMode}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
        >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            <span className="text-sm font-medium">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <div className="flex items-center gap-3 pt-2">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-white">
            MA
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Mr. Adebayo</p>
            <p className="text-xs text-slate-400">HR Manager</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;