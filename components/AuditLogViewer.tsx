import React, { useState, useMemo } from 'react';
import { AuditLogEntry } from '../types';
import { Search, Filter, Shield, Clock, User, Download, ShieldAlert, CheckCircle2, AlertTriangle, FileSpreadsheet, Printer, Activity, Key, XCircle } from 'lucide-react';
import { exportToCSV, exportToPDF } from '../services/exportUtils';
import { formatDate } from '../services/payrollUtils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar } from 'recharts';

interface AuditLogViewerProps {
  logs: AuditLogEntry[];
}

const AuditLogViewer: React.FC<AuditLogViewerProps> = ({ logs }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All Time');
  
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  // Filters
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = 
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) || 
        log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.affectedRecord && log.affectedRecord.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory = categoryFilter === 'All' || log.category === categoryFilter;
      
      // Basic date matching
      let matchesDate = true;
      const logDate = new Date(log.timestamp);
      const today = new Date();
      if (dateFilter === 'Today') {
        matchesDate = logDate.toDateString() === today.toDateString();
      } else if (dateFilter === 'Last 7 Days') {
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        matchesDate = logDate >= weekAgo;
      }
      
      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [logs, searchTerm, categoryFilter, dateFilter]);

  // Derived Summary
  const todayCount = logs.filter(l => new Date(l.timestamp).toDateString() === new Date().toDateString()).length;
  const payrollCount = logs.filter(l => l.category === 'Payroll').length;
  const employeeCount = logs.filter(l => l.category === 'Employee').length;
  const failedLogins = logs.filter(l => l.action === 'Failed Login Attempt' || l.status === 'Critical').length;
  const payrollApprovals = logs.filter(l => l.action.toLowerCase().includes('payroll finalized') || l.action.toLowerCase().includes('approve')).length;
  const suspiciousCount = logs.filter(l => l.status === 'Critical' || l.category === 'Security' || l.status === 'Warning').length;

  const chartData = useMemo(() => {
    // Generate trend data simply by categorizing logs by dummy dates or real dates
    const dataObj: Record<string, {name: string, Success: number, Critical: number, Warning: number}> = {};
    const sorted = [...logs].sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    sorted.forEach(log => {
        const dateString = new Date(log.timestamp).toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
        if (!dataObj[dateString]) {
            dataObj[dateString] = { name: dateString, Success: 0, Critical: 0, Warning: 0 };
        }
        if(log.status === 'Success') dataObj[dateString].Success++;
        else if(log.status === 'Critical') dataObj[dateString].Critical++;
        else if(log.status === 'Warning') dataObj[dateString].Warning++;
    });
    return Object.values(dataObj);
  }, [logs]);

  const handleExportCSV = () => {
    exportToCSV(filteredLogs, `Audit_Logs_${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportPDF = () => {
    const headers = ['Timestamp', 'User', 'Role', 'Action Performed', 'Module', 'Affected Record', 'IP Address', 'Device', 'Status'];
    const data = filteredLogs.map(l => [
       formatDate(l.timestamp), 
       l.user, 
       l.role, 
       l.action, 
       l.module,
       l.affectedRecord || '-',
       l.ipAddress,
       l.device,
       l.status
    ]);
    exportToPDF(headers, data, 'Audit Log Report', `Audit_Logs_${new Date().toISOString().split('T')[0]}`);
  };

  return (
    <div className="p-6 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 min-h-full pb-20">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Shield className="text-blue-600 dark:text-blue-400" /> Audit Logs & Security
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Complete transparency, accountability, and security tracking.</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">Total Activities (Today)</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{todayCount}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">Payroll Actions</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{payrollCount}</div>
        </div>
         <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">Employee Changes</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{employeeCount}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-red-200 dark:border-red-900 border-l-4 border-l-red-500">
          <div className="text-red-500 dark:text-red-400 text-xs mb-1 font-medium flex gap-1"><AlertTriangle size={14}/> Failed Logins</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{failedLogins}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="text-emerald-500 dark:text-emerald-400 text-xs mb-1 font-medium flex gap-1"><CheckCircle2 size={14}/> Payroll Approvals</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{payrollApprovals}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-amber-200 dark:border-amber-900 border-l-4 border-l-amber-500">
          <div className="text-amber-600 dark:text-amber-400 text-xs mb-1 font-medium flex gap-1"><ShieldAlert size={14}/> Suspicious</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{suspiciousCount}</div>
        </div>
      </div>
      
      {/* Activity Trend Chart */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm mb-6 hidden md:block">
         <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4">System Activity Trend</h3>
         <div className="h-40">
           <ResponsiveContainer width="100%" height="100%">
             <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
               <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
               <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b'}} />
               <RechartsTooltip cursor={{fill: 'rgba(0,0,0,0.05)'}} />
               <Bar dataKey="Success" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
               <Bar dataKey="Warning" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
               <Bar dataKey="Critical" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
             </BarChart>
           </ResponsiveContainer>
         </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[500px]">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-4 justify-between items-center bg-slate-50 dark:bg-slate-900/50">
           <div className="flex flex-wrap gap-3 w-full lg:w-auto">
             <div className="relative flex-1 lg:w-72">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search user, action, record..." 
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
             </div>
             <select 
                className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
             >
                <option value="All">All Modules</option>
                <option value="Payroll">Payroll</option>
                <option value="Employee">Employee Mgmt</option>
                <option value="Compliance">Compliance</option>
                <option value="System">System Admin</option>
                <option value="Security">Security</option>
             </select>
             <select 
                className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
             >
                <option value="All Time">All Time</option>
                <option value="Today">Today</option>
                <option value="Last 7 Days">Last 7 Days</option>
             </select>
           </div>
           
           <div className="flex gap-2 w-full lg:w-auto text-sm">
             <button 
               onClick={handleExportCSV}
               className="flex-1 lg:flex-none flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition font-medium"
             >
                <FileSpreadsheet size={16} /> Excel / CSV
             </button>
             <button 
               onClick={handleExportPDF}
               className="flex-1 lg:flex-none flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition font-medium"
             >
                <Printer size={16} /> PDF
             </button>
           </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-600">
                <tr>
                   <th className="px-4 py-3">Timestamp</th>
                   <th className="px-4 py-3">User</th>
                   <th className="px-4 py-3">Role</th>
                   <th className="px-4 py-3">Action Performed</th>
                   <th className="px-4 py-3">Module</th>
                   <th className="px-4 py-3">Affected Record</th>
                   <th className="px-4 py-3">IP Address</th>
                   <th className="px-4 py-3">Device</th>
                   <th className="px-4 py-3 text-center">Status</th>
                </tr>
             </thead>
             <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-slate-400">
                       <Activity size={48} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                       <p>No audit records found matching your filters.</p>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map(log => (
                    <tr 
                      key={log.id} 
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-blue-50/50 dark:hover:bg-slate-800 transition cursor-pointer"
                    >
                       <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono text-xs">
                           {formatDate(log.timestamp)}
                       </td>
                       <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                          {log.user}
                       </td>
                       <td className="px-4 py-3 text-xs text-slate-500">
                          {log.role}
                       </td>
                       <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                          {log.action}
                       </td>
                       <td className="px-4 py-3 text-slate-600 dark:text-slate-400 text-xs">
                          {log.module}
                       </td>
                       <td className="px-4 py-3 text-slate-600 dark:text-slate-400 text-xs truncate max-w-[150px]">
                          {log.affectedRecord || '-'}
                       </td>
                       <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-[11px] font-mono leading-tight">
                          {log.ipAddress}
                       </td>
                       <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-[11px] font-mono leading-tight">
                          <div className="truncate max-w-[120px]" title={log.device}>{log.device}</div>
                       </td>
                       <td className="px-4 py-3 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                             log.status === 'Success' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                             log.status === 'Warning' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                             'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          }`}>
                             {log.status}
                          </span>
                       </td>
                    </tr>
                  ))
                )}
             </tbody>
          </table>
        </div>
        
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500 dark:text-slate-400 flex justify-between items-center">
           <span>Showing {filteredLogs.length} of {logs.length} records</span>
           <span className="flex items-center gap-1"><Shield size={14}/> Immutable audit trail is active.</span>
        </div>
      </div>

      {/* Detailed Activity Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]">
             <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-700">
               <h3 className="font-bold text-lg flex items-center gap-2">
                 <Activity className="text-blue-600 dark:text-blue-400" size={20} /> Audit Activity Details
               </h3>
               <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                 <XCircle size={24} />
               </button>
             </div>
             
             <div className="p-6 overflow-y-auto flex-1">
                <div className="flex items-center gap-4 mb-6">
                   <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow-inner ${
                      selectedLog.status === 'Success' ? 'bg-emerald-500' : 
                      selectedLog.status === 'Warning' ? 'bg-amber-500' : 'bg-red-500'
                   }`}>
                     {selectedLog.status === 'Success' ? <CheckCircle2 size={24} /> : 
                      selectedLog.status === 'Warning' ? <AlertTriangle size={24} /> : <ShieldAlert size={24} />}
                   </div>
                   <div>
                     <h4 className="text-xl font-bold text-slate-900 dark:text-white">{selectedLog.action}</h4>
                     <p className="text-slate-500 text-sm">Status: <strong className={
                        selectedLog.status === 'Success' ? 'text-emerald-600 dark:text-emerald-400' :
                        selectedLog.status === 'Warning' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'
                     }>{selectedLog.status}</strong></p>
                   </div>
                </div>
                
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 mb-6">
                   <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{selectedLog.details}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm mb-4">
                   <div className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs font-semibold uppercase tracking-wider">Timestamp</span>
                      <p className="font-mono text-slate-800 dark:text-slate-200">{formatDate(selectedLog.timestamp)}</p>
                   </div>
                   <div className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs font-semibold uppercase tracking-wider">User & Role</span>
                      <p className="font-medium text-slate-800 dark:text-slate-200">{selectedLog.user} <span className="text-slate-400 font-normal">({selectedLog.role})</span></p>
                   </div>
                   <div className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs font-semibold uppercase tracking-wider">Module</span>
                      <p className="text-slate-800 dark:text-slate-200">{selectedLog.module}</p>
                   </div>
                   <div className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs font-semibold uppercase tracking-wider">Affected Record</span>
                      <p className="text-slate-800 dark:text-slate-200">{selectedLog.affectedRecord || 'N/A'}</p>
                   </div>
                   <div className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs font-semibold uppercase tracking-wider">IP Address</span>
                      <p className="font-mono text-slate-800 dark:text-slate-200">{selectedLog.ipAddress}</p>
                   </div>
                   <div className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs font-semibold uppercase tracking-wider">Device & Browser</span>
                      <p className="text-slate-800 dark:text-slate-200">{selectedLog.device}</p>
                   </div>
                </div>
             </div>
             
             <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                <button 
                  onClick={() => setSelectedLog(null)} 
                  className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white px-6 py-2 rounded-lg font-medium transition"
                >
                  Close
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogViewer;