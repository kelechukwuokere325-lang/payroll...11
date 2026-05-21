import React from 'react';
import { Employee, AuditLogEntry } from '../types';
import { Check, X, Clock, HelpCircle, Coins } from 'lucide-react';
import { formatCurrency } from '../services/payrollUtils';

interface EWAApprovalsProps {
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
  addAuditLog: (action: string, details: string, category: AuditLogEntry['category']) => void;
  processBillingTransaction?: (type: string, description: string, amount: number) => void;
}

const EWAApprovals: React.FC<EWAApprovalsProps> = ({ employees, setEmployees, addAuditLog, processBillingTransaction }) => {
  // Aggregate all pending EWA requests from all employees
  const pendingRequests = employees.flatMap(emp => 
    (emp.ewaRequests || [])
      .filter(req => req.status === 'Pending')
      .map(req => ({ ...req, employeeId: emp.id, employeeName: `${emp.firstName} ${emp.lastName}`, designation: emp.designation }))
  ).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const handleApprove = (employeeId: string, requestId: string, amount: number) => {
    setEmployees(prev => prev.map(emp => {
      if (emp.id === employeeId) {
        const currentWithdrawn = emp.earlyWageWithdrawn || 0;
        const newHistoryEntry = { amount, date: new Date().toISOString() };
        
        return {
          ...emp,
          earlyWageWithdrawn: currentWithdrawn + amount,
          ewaHistory: [...(emp.ewaHistory || []), newHistoryEntry],
          ewaRequests: (emp.ewaRequests || []).map(req => req.id === requestId ? { ...req, status: 'Approved' } : req)
        };
      }
      return emp;
    }));
    
    addAuditLog('EWA Approved', `Approved Early Wage Access of ₦${formatCurrency(amount)} for employee ID ${employeeId}`, 'Employee');
    
    if (processBillingTransaction) {
      processBillingTransaction('EWA Approval', `Early Wage Access withdrawal for employee ${employeeId}`, amount);
    }
  };

  const handleReject = (employeeId: string, requestId: string) => {
    setEmployees(prev => prev.map(emp => {
      if (emp.id === employeeId) {
        return {
          ...emp,
          ewaRequests: (emp.ewaRequests || []).map(req => req.id === requestId ? { ...req, status: 'Rejected' } : req)
        };
      }
      return emp;
    }));
    
    addAuditLog('EWA Rejected', `Rejected Early Wage Access request for employee ID ${employeeId}`, 'Employee');
  };

  return (
    <div className="p-6 h-full overflow-y-auto pb-24 text-slate-900 dark:text-slate-100">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Coins className="text-emerald-500" />
            Early Wage Access Approvals
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Review and manage pending salary withdrawal requests.</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        {pendingRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-500">
            <Check className="w-16 h-16 text-emerald-400 mb-4 opacity-50" />
            <h3 className="text-xl font-medium text-slate-700 dark:text-slate-300">All caught up!</h3>
            <p className="text-sm dark:text-slate-400">There are no pending early wage access requests.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 text-sm">
                <th className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">Employee</th>
                <th className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">Designation</th>
                <th className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">Request Date</th>
                <th className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">Amount (₦)</th>
                <th className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingRequests.map(req => (
                <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900 dark:text-white">{req.employeeName}</div>
                    <div className="text-xs text-slate-500">{req.employeeId}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm">
                    {req.designation}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-sm">
                      <Clock size={14} className="text-amber-500" />
                      {new Date(req.date).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                    ₦{formatCurrency(req.amount)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                       <button
                         onClick={() => handleReject(req.employeeId, req.id)}
                         className="flex items-center gap-1 px-3 py-1.5 rounded bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400 font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition"
                       >
                         <X size={16} /> Reject
                       </button>
                       <button
                         onClick={() => handleApprove(req.employeeId, req.id, req.amount)}
                         className="flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 font-medium hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                       >
                         <Check size={16} /> Approve
                       </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default EWAApprovals;
