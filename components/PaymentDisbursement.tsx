import React, { useState, useMemo } from 'react';
import { Employee, PayrollRun, PayrollEntry } from '../types';
import { 
  Wallet, Send, AlertTriangle, CheckCircle, XCircle, Search, 
  Filter, Download, RotateCcw, CreditCard, Activity, MoreVertical, 
  RefreshCw, FileText, Check, Clock, ChevronDown, CheckSquare, Square, History
} from 'lucide-react';
import { formatCurrency, formatDate } from '../services/payrollUtils';

interface PaymentDisbursementProps {
  payrollRuns: PayrollRun[];
  employees: Employee[];
}

type PaymentStatus = 'Pending' | 'Processing' | 'Paid' | 'Failed' | 'Reversed';

interface PaymentRecord {
  id: string;
  runId: string;
  month: string;
  employeeId: string;
  employeeName: string;
  bankName: string;
  accountNumber: string;
  amount: number;
  status: PaymentStatus;
  date: string | null;
  referenceId: string | null;
}

export const PaymentDisbursement: React.FC<PaymentDisbursementProps> = ({ payrollRuns, employees }) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(
    payrollRuns.filter(r => r.status === 'Finalized')[0]?.month || ''
  );
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'All'>('All');
  
  // Initialize mock payment states from finalized runs
  const [mockPayments, setMockPayments] = useState<PaymentRecord[]>(() => {
    const records: PaymentRecord[] = [];
    payrollRuns.filter(r => r.status === 'Finalized').forEach(run => {
      run.entries.forEach(entry => {
        const emp = employees.find(e => e.id === entry.employeeId);
        if (!emp) return;
        
        // Mock some statuses based on hash
        let status: PaymentStatus = 'Paid';
        let date = new Date(run.dateCreated || Date.now()).toISOString();
        let ref = `REF-PNX-${Math.floor(Math.random() * 10000000)}`;
        
        if (Math.random() > 0.8) status = 'Pending';
        else if (Math.random() > 0.9) status = 'Failed';
        else if (Math.random() > 0.95) status = 'Reversed';

        if (status === 'Pending') {
            date = null;
            ref = null;
        }

        records.push({
          id: `${run.id}-${entry.employeeId}`,
          runId: run.id,
          month: run.month,
          employeeId: entry.employeeId,
          employeeName: emp.firstName + ' ' + emp.lastName,
          bankName: Math.random() > 0.5 ? 'Zenith Bank' : 'GT Bank',
          accountNumber: `0123${entry.employeeId.padStart(6, '0')}`,
          amount: entry.netPay,
          status,
          date,
          referenceId: ref
        });
      });
    });
    return records;
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);

  const availableMonths = useMemo(() => {
    return Array.from(new Set(mockPayments.map(p => p.month))).sort((a, b) => b.localeCompare(a));
  }, [mockPayments]);

  const filteredPayments = useMemo(() => {
    return mockPayments.filter(p => {
      const matchMonth = p.month === selectedMonth;
      const matchSearch = p.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.accountNumber.includes(searchTerm) ||
                          (p.referenceId && p.referenceId.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchStatus = statusFilter === 'All' || p.status === statusFilter;
      return matchMonth && matchSearch && matchStatus;
    });
  }, [mockPayments, selectedMonth, searchTerm, statusFilter]);

  // Metrics
  const metrics = useMemo(() => {
    const currentMonthData = mockPayments.filter(p => p.month === selectedMonth);
    const totalAmount = currentMonthData.reduce((sum, p) => sum + p.amount, 0);
    const totalPaid = currentMonthData.filter(p => p.status === 'Paid').reduce((sum, p) => sum + p.amount, 0);
    const pendingCount = currentMonthData.filter(p => p.status === 'Pending').length;
    const failedCount = currentMonthData.filter(p => p.status === 'Failed').length;
    const paidCount = currentMonthData.filter(p => p.status === 'Paid').length;
    
    return {
      totalAmount,
      totalPaid,
      pendingCount,
      failedCount,
      paidCount,
      totalCount: currentMonthData.length
    };
  }, [mockPayments, selectedMonth]);

  const handleSelectAll = () => {
    if (selectedIds.size === filteredPayments.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredPayments.map(p => p.id)));
    }
  };

  const handleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const processSelected = () => {
    if (selectedIds.size === 0) return;
    setIsProcessingBulk(true);
    
    setTimeout(() => {
      setMockPayments(prev => prev.map(p => {
        if (selectedIds.has(p.id) && (p.status === 'Pending' || p.status === 'Failed')) {
          return {
            ...p,
            status: 'Paid',
            date: new Date().toISOString(),
            referenceId: `REF-PNX-${Math.floor(Math.random() * 10000000)}`
          };
        }
        return p;
      }));
      setIsProcessingBulk(false);
      setSelectedIds(new Set());
    }, 2000);
  };

  const getStatusColor = (status: PaymentStatus) => {
    switch (status) {
      case 'Paid': return 'text-green-700 bg-green-100 dark:bg-green-500/20 dark:text-green-400 border-green-200 dark:border-green-800';
      case 'Pending': return 'text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
      case 'Failed': return 'text-red-700 bg-red-100 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-800';
      case 'Processing': return 'text-blue-700 bg-blue-100 dark:bg-blue-500/20 dark:text-blue-400 border-blue-200 dark:border-blue-800';
      case 'Reversed': return 'text-orange-700 bg-orange-100 dark:bg-orange-500/20 dark:text-orange-400 border-orange-200 dark:border-orange-800';
      default: return 'text-slate-700 bg-slate-100';
    }
  };

  const getStatusIcon = (status: PaymentStatus) => {
    switch (status) {
      case 'Paid': return <CheckCircle size={14} className="mr-1" />;
      case 'Pending': return <Clock size={14} className="mr-1" />;
      case 'Failed': return <XCircle size={14} className="mr-1" />;
      case 'Processing': return <RefreshCw size={14} className="mr-1 animate-spin" />;
      case 'Reversed': return <RotateCcw size={14} className="mr-1" />;
      default: return null;
    }
  };

  if (!payrollRuns.find(r => r.status === 'Finalized')) {
    return (
      <div className="p-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                <Wallet className="text-slate-400" size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">No Approved Payrolls</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                You need to have at least one finalized payroll run to start processing employee payments.
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-8">
       {/* Header */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Send className="text-indigo-600 dark:text-indigo-400" />
            Salary Disbursements
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage, approve, and process employee payments securely.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {availableMonths.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <button className="flex-1 md:flex-none px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium text-sm hover:bg-indigo-700 transition flex items-center justify-center gap-2 shadow-sm">
            <Download size={16} /> Export Report
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
             <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                   <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Total Processed</h3>
                   <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-800 dark:text-white">{formatCurrency(metrics.totalPaid)}</span>
                   </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <CreditCard size={20} />
                </div>
             </div>
             <div className="flex items-center gap-1 text-xs font-medium text-slate-500 relative z-10">
                <span>{metrics.paidCount} of {metrics.totalCount} employees paid</span>
             </div>
             <div className="absolute right-0 bottom-0 opacity-5 dark:opacity-10 pointer-events-none transform translate-x-1/4 translate-y-1/4">
                 <CreditCard size={100} />
             </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
             <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                   <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Pending Approvals</h3>
                   <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-800 dark:text-white">{metrics.pendingCount}</span>
                   </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                  <Clock size={20} />
                </div>
             </div>
             <div className="flex items-center gap-1 text-xs font-medium text-orange-600 relative z-10">
                <span>Awaiting authorization</span>
             </div>
             <div className="absolute right-0 bottom-0 opacity-5 dark:opacity-10 pointer-events-none transform translate-x-1/4 translate-y-1/4">
                 <Clock size={100} />
             </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
             <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                   <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Failed Transfers</h3>
                   <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-800 dark:text-white">{metrics.failedCount}</span>
                   </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/40 flex items-center justify-center text-red-600 dark:text-red-400">
                  <AlertTriangle size={20} />
                </div>
             </div>
             <div className="flex items-center gap-1 text-xs font-medium text-red-600 relative z-10">
                <span>Requires attention</span>
             </div>
             <div className="absolute right-0 bottom-0 opacity-5 dark:opacity-10 pointer-events-none transform translate-x-1/4 translate-y-1/4">
                 <AlertTriangle size={100} />
             </div>
          </div>
          
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
             <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                   <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Wallet Balance</h3>
                   <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-800 dark:text-white">₦42.5M</span>
                   </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/40 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <Wallet size={20} />
                </div>
             </div>
             <div className="flex items-center gap-1 text-xs font-medium text-teal-600 relative z-10">
                <span>Available for disbursement</span>
             </div>
             <div className="absolute right-0 bottom-0 opacity-5 dark:opacity-10 pointer-events-none transform translate-x-1/4 translate-y-1/4">
                 <Wallet size={100} />
             </div>
          </div>
      </div>

      {/* Payment Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
             <div className="relative flex-1 sm:flex-none sm:w-64">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
               <input 
                 type="text" 
                 placeholder="Search by name, account..." 
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm bg-slate-50 dark:bg-slate-800/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
               />
             </div>
             <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="pl-3 pr-8 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm bg-slate-50 dark:bg-slate-800/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-300 appearance-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                  <option value="Reversed">Reversed</option>
                </select>
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
             </div>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
             {selectedIds.size > 0 && (
                <button
                  onClick={processSelected}
                  disabled={isProcessingBulk}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                >
                  {isProcessingBulk ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                  Pay Selected ({selectedIds.size})
                </button>
             )}
          </div>
        </div>
        
        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
             <thead>
               <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-700">
                 <th className="p-4 w-10 text-center">
                   <button onClick={handleSelectAll} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                     {selectedIds.size > 0 && selectedIds.size === filteredPayments.length ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />}
                   </button>
                 </th>
                 <th className="p-4">Employee</th>
                 <th className="p-4">Account Details</th>
                 <th className="p-4 text-right">Amount</th>
                 <th className="p-4 text-center">Status</th>
                 <th className="p-4 text-right">Reference</th>
                 <th className="p-4 text-center">Action</th>
               </tr>
             </thead>
             <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
               {filteredPayments.length === 0 ? (
                 <tr>
                   <td colSpan={7} className="p-8 text-center text-slate-500">
                     No payments found matching your criteria.
                   </td>
                 </tr>
               ) : (
                 filteredPayments.map(payment => {
                   const isSelected = selectedIds.has(payment.id);
                   return (
                     <tr 
                       key={payment.id} 
                       className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer ${isSelected ? 'bg-indigo-50/50 dark:bg-indigo-900/20' : ''}`}
                       onClick={() => setSelectedPayment(payment)}
                     >
                       <td className="p-4 text-center" onClick={(e) => { e.stopPropagation(); handleSelect(payment.id); }}>
                         <button className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                           {isSelected ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />}
                         </button>
                       </td>
                       <td className="p-4">
                         <div className="font-semibold text-slate-800 dark:text-slate-200">{payment.employeeName}</div>
                         <div className="text-xs text-slate-500">ID: {payment.employeeId}</div>
                       </td>
                       <td className="p-4">
                         <div className="text-sm text-slate-700 dark:text-slate-300 font-medium">{payment.bankName}</div>
                         <div className="text-xs text-slate-500 font-mono">{payment.accountNumber}</div>
                       </td>
                       <td className="p-4 text-right font-bold text-slate-800 dark:text-slate-200">
                         {formatCurrency(payment.amount)}
                       </td>
                       <td className="p-4 text-center">
                         <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusColor(payment.status)}`}>
                           {getStatusIcon(payment.status)}
                           {payment.status}
                         </span>
                       </td>
                       <td className="p-4 text-right">
                         {payment.referenceId ? (
                           <div className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded inline-block">
                             {payment.referenceId}
                           </div>
                         ) : (
                           <span className="text-xs text-slate-400">-</span>
                         )}
                       </td>
                       <td className="p-4 text-center">
                           <button className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition">
                             <MoreVertical size={16} />
                           </button>
                       </td>
                     </tr>
                   )
                 })
               )}
             </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Details Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
             <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start bg-slate-50/50 dark:bg-slate-900">
                <div className="flex gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 border-white dark:border-slate-800 shadow-sm ${getStatusColor(selectedPayment.status).split(' ')[1]} ${getStatusColor(selectedPayment.status).split(' ')[0]}`}>
                    {selectedPayment.status === 'Paid' ? <CheckCircle size={24} /> : 
                     selectedPayment.status === 'Failed' ? <AlertTriangle size={24} /> : 
                     <Activity size={24} />}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">{formatCurrency(selectedPayment.amount)}</h3>
                    <p className="text-sm font-medium text-slate-500">{selectedPayment.employeeName}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedPayment(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                   <XCircle size={24} />
                </button>
             </div>
             
             <div className="p-6 overflow-y-auto w-full">
                <div className="space-y-6">
                   <div className="flex flex-col gap-3">
                     <div className="flex justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-sm text-slate-500 w-1/3">Status</span>
                        <span className={`inline-flex flex-row items-center justify-end px-2.5 py-0.5 rounded-full text-xs font-bold border w-max ${getStatusColor(selectedPayment.status)}`}>
                          {getStatusIcon(selectedPayment.status)}
                          {selectedPayment.status}
                        </span>
                     </div>
                     <div className="flex justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-sm text-slate-500">Date/Time</span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {selectedPayment.date ? new Date(selectedPayment.date).toLocaleString() : 'Not Processed'}
                        </span>
                     </div>
                     <div className="flex justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-sm text-slate-500">Bank Details</span>
                        <div className="text-right">
                          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{selectedPayment.bankName}</div>
                          <div className="text-xs font-mono text-slate-500">{selectedPayment.accountNumber}</div>
                        </div>
                     </div>
                     <div className="flex justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-sm text-slate-500">Reference ID</span>
                        <span className="text-sm font-mono text-slate-800 dark:text-slate-200">{selectedPayment.referenceId || 'N/A'}</span>
                     </div>
                   </div>

                   {/* Activity Log Simulation */}
                   <div>
                     <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                       <History size={16} /> Transaction Log
                     </h4>
                     <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                        <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                          <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10">
                            <Clock size={16} />
                          </div>
                          <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm ml-4 md:ml-0 md:group-odd:mr-8 md:group-even:ml-8 text-sm text-slate-600 dark:text-slate-400">
                            Payment initiated via Batch Processing
                            <div className="text-xs text-slate-400 mt-1">2 hours ago</div>
                          </div>
                        </div>
                        {selectedPayment.status === 'Paid' && (
                          <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-green-100 text-green-600 dark:bg-green-900/50 dark:text-green-400 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10">
                              <Check size={16} />
                            </div>
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm ml-4 md:ml-0 md:group-odd:mr-8 md:group-even:ml-8 text-sm text-slate-600 dark:text-slate-400">
                              Payment successful. NIBSS confirmation received.
                              <div className="text-xs text-slate-400 mt-1">1 hour ago</div>
                            </div>
                          </div>
                        )}
                        {selectedPayment.status === 'Failed' && (
                          <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10">
                              <XCircle size={16} />
                            </div>
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 shadow-sm ml-4 md:ml-0 md:group-odd:mr-8 md:group-even:ml-8 text-sm text-red-700 dark:text-red-400">
                              Account number invalid or dormant.
                              <div className="text-xs opacity-70 mt-1">1 hour ago</div>
                            </div>
                          </div>
                        )}
                     </div>
                   </div>
                </div>
             </div>
             
             <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex justify-end gap-3 mt-auto shrink-0 w-full">
                {selectedPayment.status === 'Failed' && (
                  <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 flex items-center gap-2">
                    <RotateCcw size={16} /> Retry Payment
                  </button>
                )}
                {selectedPayment.status === 'Paid' && (
                  <button className="px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2">
                    <FileText size={16} /> View Receipt
                  </button>
                )}
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentDisbursement;
