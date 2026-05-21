import React, { useState } from 'react';
import { Employee } from '../types';
import { Clock, Search, Filter, Download } from 'lucide-react';
import { exportToPDF } from '../services/exportUtils';

interface AttendanceTrackerProps {
  employees: Employee[];
}

const AttendanceTracker: React.FC<AttendanceTrackerProps> = ({ employees }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Aggregate attendance data for the selected date
  const attendanceData = employees.map(emp => {
    const record = emp.attendanceRecords?.find(r => r.date === selectedDate);
    
    let status = 'Absent';
    let isLate = false;
    
    if (record?.checkIn) {
      const checkInDate = new Date(record.checkIn);
      // Late if after 9:00 AM
      isLate = checkInDate.getHours() > 9 || (checkInDate.getHours() === 9 && checkInDate.getMinutes() > 0);
      status = isLate ? 'Late' : 'Present';
    }

    return {
      id: emp.id,
      name: `${emp.firstName} ${emp.lastName}`,
      department: emp.department,
      checkIn: record?.checkIn,
      checkOut: record?.checkOut,
      status: status
    };
  });

  const filteredData = attendanceData.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalEmployees = employees.length;
  const presentCount = attendanceData.filter(d => d.status === 'Present').length;
  const lateCount = attendanceData.filter(d => d.status === 'Late').length;
  const absentCount = attendanceData.filter(d => d.status === 'Absent').length;

  const handleExport = () => {
    const headers = ['Employee', 'Department', 'Check In', 'Check Out', 'Status'];
    const data = filteredData.map(d => [
      d.name,
      d.department,
      d.checkIn ? new Date(d.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
      d.checkOut ? new Date(d.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
      d.status
    ]);
    exportToPDF(headers, data, `Attendance Report - ${selectedDate}`, `Attendance_${selectedDate}`);
  };

  return (
    <div className="p-6 text-slate-900 dark:text-slate-100">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Attendance Tracking</h1>
          <p className="text-slate-500 dark:text-slate-400">Monitor employee check-ins and check-outs.</p>
        </div>
        <button 
          onClick={handleExport}
          className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <Download size={18} /> Export PDF
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Total Employees</p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">{totalEmployees}</span>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Present Today</p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{presentCount}</span>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Late Today</p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-amber-600 dark:text-amber-500">{lateCount}</span>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Absent Today</p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-red-600 dark:text-red-400">{absentCount}</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="relative flex-1 max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Search employee or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0b9c73]"
            />
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0b9c73]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-500 dark:text-slate-400">
                <th className="p-4">Employee</th>
                <th className="p-4">Department</th>
                <th className="p-4">Check In</th>
                <th className="p-4">Check Out</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length > 0 ? (
                filteredData.map((data) => (
                  <tr key={data.id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors last:border-0">
                    <td className="p-4">
                      <div className="font-medium text-slate-900 dark:text-white">{data.name}</div>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">{data.department}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-300 font-mono text-sm">
                      {data.checkIn ? new Date(data.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300 font-mono text-sm">
                      {data.checkOut ? new Date(data.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        data.status === 'Present' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                        data.status === 'Late' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                        'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-400'
                      }`}>
                        {data.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 dark:text-slate-400">
                    No attendance records found for this date.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendanceTracker;
