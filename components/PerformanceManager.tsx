import React, { useState } from 'react';
import { Employee } from '../types';
import { Award, Target, Plus, Search, DollarSign, Filter, Save, FileText } from 'lucide-react';
import { formatCurrency } from '../services/payrollUtils';

interface PerformanceManagerProps {
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
}

export default function PerformanceManager({ employees, setEmployees }: PerformanceManagerProps) {
  const [activeTab, setActiveTab] = useState<'appraisals' | 'commissions'>('appraisals');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Commission state
  const [selectedStaff, setSelectedStaff] = useState<string>('');
  const [commissionAmount, setCommissionAmount] = useState<string>('');
  const [commissionDesc, setCommissionDesc] = useState<string>('');
  const [showCommissionModal, setShowCommissionModal] = useState(false);

  const filteredEmployees = employees.filter(emp => 
    `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) || 
    emp.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddCommission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff || !commissionAmount || !commissionDesc) return;
    
    setEmployees(prev => prev.map(emp => {
      if(emp.id === selectedStaff) {
        return {
          ...emp,
          commissions: [
            ...(emp.commissions || []),
            {
              amount: parseFloat(commissionAmount),
              description: commissionDesc,
              date: new Date().toISOString().split('T')[0]
            }
          ]
        };
      }
      return emp;
    }));
    
    setShowCommissionModal(false);
    setSelectedStaff('');
    setCommissionAmount('');
    setCommissionDesc('');
  };

  return (
    <div className="p-6 text-slate-900 dark:text-slate-100">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Performance & Appraisals</h1>
          <p className="text-slate-500 dark:text-slate-400">Manage employee appraisals, performance goals, and commissions.</p>
        </div>
      </div>

      <div className="flex gap-4 mb-8 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('appraisals')}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
            activeTab === 'appraisals'
              ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Target size={18} /> Staff Appraisals
          </div>
        </button>
        <button
          onClick={() => setActiveTab('commissions')}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
            activeTab === 'commissions'
              ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <DollarSign size={18} /> Commissions & Bonuses
          </div>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden min-h-[500px]">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by name, department..." 
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {activeTab === 'commissions' && (
            <button 
              onClick={() => setShowCommissionModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition text-sm font-medium"
            >
              <Plus size={16} /> Add Commission
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 font-medium">
              <tr>
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Department</th>
                {activeTab === 'appraisals' ? (
                  <>
                    <th className="px-6 py-4">Current Score</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Last Review</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-4">Total Commission</th>
                    <th className="px-6 py-4">Recent Activity</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filteredEmployees.map(emp => {
                const totalComm = (emp.commissions || []).reduce((acc, curr) => acc + curr.amount, 0);
                
                return (
                  <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold shrink-0">
                          {emp.firstName.charAt(0)}{emp.lastName.charAt(0)}
                        </div>
                        <div className="font-medium">{emp.firstName} {emp.lastName}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{emp.department}</td>
                    
                    {activeTab === 'appraisals' ? (
                      <>
                        <td className="px-6 py-4 font-medium">- / 100</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Pending Review
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-500 dark:text-slate-400">-</td>
                        <td className="px-6 py-4 text-right">
                          <button className="text-indigo-600 dark:text-indigo-400 hover:underline text-xs font-medium">Start Review</button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                           ₦{formatCurrency(totalComm)}
                        </td>
                        <td className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs">
                          {emp.commissions && emp.commissions.length > 0 ? (
                             <span className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded truncate max-w-[150px] inline-block">
                               +{formatCurrency(emp.commissions[emp.commissions.length - 1].amount)} ({emp.commissions[emp.commissions.length - 1].description})
                             </span>
                          ) : 'No commissions'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => {
                              setSelectedStaff(emp.id);
                              setShowCommissionModal(true);
                            }}
                            className="bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-medium transition"
                          >
                            Add
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No employees found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCommissionModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
             <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <h3 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                <DollarSign size={18} className="text-indigo-500" />
                Assign Commission
              </h3>
              <button onClick={() => setShowCommissionModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            
            <form onSubmit={handleAddCommission} className="p-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Select Employee</label>
                  <select 
                    value={selectedStaff}
                    onChange={(e) => setSelectedStaff(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  >
                    <option value="">-- Select Staff --</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.department})</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Commission Amount (₦)</label>
                  <input 
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={commissionAmount}
                    onChange={(e) => setCommissionAmount(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description / Reason</label>
                  <input 
                    type="text"
                    required
                    value={commissionDesc}
                    onChange={(e) => setCommissionDesc(e.target.value)}
                    placeholder="e.g. Q3 Sales Bonus"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
              </div>
              
              <div className="mt-6 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setShowCommissionModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition text-sm font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition text-sm font-medium flex items-center gap-2"
                >
                  <Save size={16} /> Assign Commission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
