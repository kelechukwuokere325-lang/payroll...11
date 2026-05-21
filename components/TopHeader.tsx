import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, User, Building, ChevronDown, Menu, LogOut, Settings, HelpCircle, CheckCircle2 } from 'lucide-react';

interface TopHeaderProps {
  setIsSidebarOpen: (isOpen: boolean) => void;
  isDarkMode: boolean;
}

const TopHeader: React.FC<TopHeaderProps> = ({ setIsSidebarOpen, isDarkMode }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 lg:px-8 z-20 sticky top-0">
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="lg:hidden text-slate-500 hover:text-slate-700 dark:text-slate-400"
        >
          <Menu size={24} />
        </button>
        
        <div className="hidden md:flex relative max-w-md w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input 
            type="text" 
            placeholder="Search transactions, invoices, or help..." 
            className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0b9c73]/20 focus:border-[#0b9c73] text-slate-900 dark:text-white transition-colors"
          />
        </div>
      </div>
      
      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden sm:flex items-center gap-2 pr-4 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors">
          <div className="w-8 h-8 bg-[#0b9c73]/10 text-[#0b9c73] rounded-md flex items-center justify-center font-bold text-xs">
            NI
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-900 dark:text-white">Nexa Industries</span>
            <span className="text-[10px] text-slate-500">Business Account</span>
          </div>
          <ChevronDown size={14} className="text-slate-400 ml-1" />
        </div>
        
        <div className="relative" ref={notificationsRef}>
          <button 
            onClick={() => { setShowNotifications(!showNotifications); setShowProfile(false); }}
            className="relative p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white transition-colors rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-white dark:border-slate-900"></span>
          </button>
          
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in slide-in-from-top-2">
               <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                 <h3 className="font-bold text-slate-900 dark:text-white text-sm">Notifications</h3>
                 <button className="text-slate-400 hover:text-[#0b9c73] text-xs font-medium transition-colors">Mark all as read</button>
               </div>
               <div className="max-h-80 overflow-y-auto">
                 {/* Notification items */}
                 <div className="p-4 border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition cursor-pointer">
                   <div className="flex gap-3">
                     <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                       <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                     </div>
                     <div>
                       <p className="text-sm text-slate-800 dark:text-slate-200"><span className="font-bold">May Payroll</span> has been finalized successfully.</p>
                       <p className="text-xs text-slate-500 mt-1">1 hour ago</p>
                     </div>
                   </div>
                 </div>
                 <div className="p-4 border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition cursor-pointer relative">
                   <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-500"></div>
                   <div className="flex gap-3">
                     <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
                       <User size={16} className="text-rose-600 dark:text-rose-400" />
                     </div>
                     <div>
                       <p className="text-sm text-slate-800 dark:text-slate-200"><span className="font-bold">Segun Balogun</span> requires ID verification.</p>
                       <p className="text-xs text-slate-500 mt-1">2 hours ago</p>
                     </div>
                   </div>
                 </div>
               </div>
               <div className="p-3 text-center border-t border-slate-100 dark:border-slate-700">
                 <button className="text-[#0b9c73] text-sm font-medium hover:underline">View All</button>
               </div>
            </div>
          )}
        </div>
        
        <div className="relative" ref={profileRef}>
          <div 
            onClick={() => { setShowProfile(!showProfile); setShowNotifications(false); }}
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity p-1 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
               <User size={16} className="text-slate-500 dark:text-slate-400" />
            </div>
          </div>
          
          {showProfile && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in slide-in-from-top-2">
               <div className="p-4 border-b border-slate-100 dark:border-slate-700">
                 <p className="text-sm font-bold text-slate-900 dark:text-white">Admin User</p>
                 <p className="text-xs text-slate-500 truncate">admin@nexaindustries.com</p>
               </div>
               <div className="p-2">
                  <button className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors flex items-center gap-2">
                    <User size={16} /> My Profile
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors flex items-center gap-2">
                    <Settings size={16} /> Settings
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors flex items-center gap-2">
                    <HelpCircle size={16} /> Help & Support
                  </button>
               </div>
               <div className="p-2 border-t border-slate-100 dark:border-slate-700">
                  <button className="w-full text-left px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-md transition-colors flex items-center gap-2">
                    <LogOut size={16} /> Log out
                  </button>
               </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
