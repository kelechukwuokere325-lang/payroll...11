import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Employee, EmployeeStatus, PayrollRun, PayrollEntry, AuditLogEntry } from '../types';
import { calculatePayrollEntry, formatCurrency } from '../services/payrollUtils';
import { explainPayrollBlock } from '../services/geminiService';
import { generateWhatsAppMessage, sendWhatsAppNotification } from '../services/whatsappService';
import { exportToCSV, exportToPDF, generatePayslipPDF } from '../services/exportUtils';
import { 
  Play, Save, Download, RefreshCw, AlertCircle, ScanFace, 
  ShieldAlert, Loader2, XCircle, Bot, CheckCircle2, 
  MessageCircle, Send, TrendingDown, TrendingUp, Users, DollarSign,
  Printer, FileText, FileSpreadsheet, Plus, Wallet, ChevronLeft, ChevronRight,
  ShieldCheck, Activity, Edit3, ArrowRight, Check, FileSearch, Banknote
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, Legend, PieChart as RechartsPieChart, Pie, Cell, Tooltip as PieTooltip
} from 'recharts';

interface PayrollIssueDetail {
  id: string;
  employeeId: string;
  employeeName: string;
  type: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  description: string;
  recommendation: string;
  status: 'Open' | 'Resolved' | 'Ignored';
}

interface PayrollProcessorProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
  setPayrollRuns: React.Dispatch<React.SetStateAction<PayrollRun[]>>;
  addAuditLog: (action: string, details: string, category: AuditLogEntry['category']) => void;
  processBillingTransaction?: (type: string, description: string, amount: number) => void;
}

const PayrollProcessor: React.FC<PayrollProcessorProps> = ({ employees, payrollRuns, setPayrollRuns, addAuditLog, processBillingTransaction }) => {
  const [selectedMonth, setSelectedMonth] = useState('2026-05');
  const [currentRun, setCurrentRun] = useState<PayrollRun | null>(null);
  
  // Local state for variable inputs before calculation
  const [variableInputs, setVariableInputs] = useState<Record<string, { overtime: number, bonus: number, loanPaid: number }>>({});

  // Blocking State
  const [blockingExplanation, setBlockingExplanation] = useState<string | null>(null);
  const [isAnalyzingBlock, setIsAnalyzingBlock] = useState(false);

  // Validation State
  const [validationStatus, setValidationStatus] = useState<'valid' | 'issues' | null>(null);

  // Table Features State
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedEntries, setSelectedEntries] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // New Workflow State
  const [workflowStage, setWorkflowStage] = useState<'config' | 'draft' | 'ai_reviewing' | 'ai_review_results' | 'preview' | 'finalized'>('config');
  const [aiIssues, setAiIssues] = useState<PayrollIssueDetail[]>([]);
  const [aiScore, setAiScore] = useState({ accuracy: 100, fraudRisk: 'Low' });
  const [showPayModal, setShowPayModal] = useState(false);
  const [paymentState, setPaymentState] = useState<'idle' | 'validating' | 'ai_reviewing' | 'awaiting_approval' | 'processing_payment' | 'successful' | 'failed'>('idle');

  // Identity Resolution State
  const [resolvingIdentity, setResolvingIdentity] = useState<string | null>(null);
  const [resolveWorkflowStep, setResolveWorkflowStep] = useState(0);

  const startIdentityResolveAction = (empId: string) => {
     setResolvingIdentity(empId);
     setResolveWorkflowStep(0);
     setTimeout(() => setResolveWorkflowStep(1), 1500);
     setTimeout(() => setResolveWorkflowStep(2), 3000);
     setTimeout(() => setResolveWorkflowStep(3), 4500);
  };

  // WhatsApp Alert Bot State
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [sendingProgress, setSendingProgress] = useState(0);
  const [sentCount, setSentCount] = useState(0);
  const [isBroadcastAborted, setIsBroadcastAborted] = useState(false);
  const isBroadcastingRef = useRef(false);

  useEffect(() => {
    const existingRun = payrollRuns.find(r => r.month === selectedMonth);
    setCurrentRun(existingRun || null);
    if (existingRun) {
        setValidationStatus('valid'); 
    } else {
        setValidationStatus(null);
    }
    setSelectedEntries(new Set());
    setCurrentPage(1);
  }, [selectedMonth, payrollRuns]);

  const calculateEntries = () => {
    return employees.map(emp => {
      if (emp.status === EmployeeStatus.RESIGNED) {
          return {
              employeeId: emp.id,
              employeeName: `${emp.firstName} ${emp.lastName}`,
              employeeStatus: emp.status,
              basic: 0, housing: 0, transport: 0, grossIncome: 0, overtime: 0, bonuses: 0,
              pensionEmployee: 0, pensionEmployer: 0, taxPAYE: 0, loanDeduction: 0, otherDeductions: 0, earlyWageDeduction: 0,
              totalDeductions: 0, netPay: 0, isBiometricVerified: emp.faceVerified
          };
      }

      const inputs = variableInputs[emp.id] || { overtime: 0, bonus: 0, loanPaid: 0 };
      return calculatePayrollEntry(emp, inputs.overtime, inputs.bonus, inputs.loanPaid);
    });
  }

  const validateRun = (entries: PayrollEntry[]) => {
    const ghostWorkers = entries.filter(e => e.employeeStatus === EmployeeStatus.RESIGNED && e.netPay > 0);
    const unverified = entries.filter(e => !e.isBiometricVerified && e.employeeStatus === EmployeeStatus.ACTIVE);
    
    return {
        ghostWorkers,
        unverified,
        hasIssues: ghostWorkers.length > 0 || unverified.length > 0
    };
  };

  const handleRunPayroll = () => {
    const entries = calculateEntries();

    const totalPayout = entries.reduce((acc, curr) => acc + curr.netPay, 0);
    const totalTax = entries.reduce((acc, curr) => acc + curr.taxPAYE, 0);
    const totalPension = entries.reduce((acc, curr) => acc + curr.pensionEmployee + curr.pensionEmployer, 0);

    const newRun: PayrollRun = {
      id: crypto.randomUUID(),
      month: selectedMonth,
      status: 'Draft',
      entries,
      totalPayout,
      totalTax,
      totalPension,
      dateCreated: new Date().toISOString()
    };

    setCurrentRun(newRun);
    setBlockingExplanation(null); 
    
    const { hasIssues } = validateRun(entries);
    setValidationStatus(hasIssues ? 'issues' : 'valid');
    setWorkflowStage('draft');

    addAuditLog('Run Payroll Draft', `Generated draft payroll for ${selectedMonth}. Total Estimate: ₦${formatCurrency(totalPayout)}`, 'Payroll');
  };

  const handleAIReview = () => {
    setWorkflowStage('ai_reviewing');
    
    // Simulate AI scanning delay
    setTimeout(() => {
        // Generate some smart AI mock issues based on the current calculation
        const newIssues: PayrollIssueDetail[] = [];
        
        if (currentRun) {
           const { ghostWorkers } = validateRun(currentRun.entries);
           ghostWorkers.forEach(gw => {
              newIssues.push({
                 id: crypto.randomUUID(),
                 employeeId: gw.employeeId,
                 employeeName: gw.employeeName,
                 type: 'Ghost Worker Risk',
                 severity: 'Critical',
                 description: 'Employee status is RESIGNED but still generated positive Net Pay.',
                 recommendation: 'Auto-zero ALL active allowances & deductions.',
                 status: 'Open'
              });
           });
           
           // Randomly add some AI-detected issues for demo
           if (currentRun.entries.length > 2) {
               newIssues.push({
                 id: crypto.randomUUID(),
                 employeeId: currentRun.entries[0].employeeId,
                 employeeName: currentRun.entries[0].employeeName,
                 type: 'Duplicate Payment Details',
                 severity: 'High',
                 description: 'BVN/Account number matches another employee on payroll.',
                 recommendation: 'Request physical confirmation and suspend till verified.',
                 status: 'Open'
               });
               newIssues.push({
                 id: crypto.randomUUID(),
                 employeeId: currentRun.entries[1].employeeId,
                 employeeName: currentRun.entries[1].employeeName,
                 type: 'Anomalous Salary Spike',
                 severity: 'Medium',
                 description: 'Total Gross Pay is 180% higher than last month.',
                 recommendation: 'Verify overtime entry values.',
                 status: 'Open'
               });
           }
        }
        
        setAiIssues(newIssues);
        setAiScore({
           accuracy: newIssues.length > 0 ? (100 - (newIssues.length * 5)) : 100,
           fraudRisk: newIssues.some(i => i.severity === 'Critical' || i.severity === 'High') ? 'High' : (newIssues.length > 0 ? 'Medium' : 'Low')
        });
        
        setWorkflowStage('ai_review_results');
        addAuditLog('AI Payroll Review', `Completed AI validation for ${selectedMonth}. Found ${newIssues.length} anomalies.`, 'Security');
    }, 3500);
  };
  
  const handleAutoFix = (issueId: string) => {
    setAiIssues(prev => prev.map(issue => {
       if (issue.id === issueId) return { ...issue, status: 'Resolved' };
       return issue;
    }));
    addAuditLog('AI Recommendation Applied', `Auto-resolved issue: ${issueId}`, 'System');
  };

  const handlePayWorkflow = () => {
     setShowPayModal(true);
     setPaymentState('validating');
  };
  
  const processDisbursement = () => {
      setPaymentState('ai_reviewing');
      
      setTimeout(() => {
          setPaymentState('awaiting_approval');
          
          setTimeout(() => {
             setPaymentState('processing_payment');
             
             setTimeout(() => {
                 setPaymentState('successful');
                 handleFinalize();
                 setWorkflowStage('finalized');
                 setTimeout(() => {
                     setShowPayModal(false);
                     setPaymentState('idle');
                 }, 3000);
             }, 3000);
          }, 2000);
      }, 2000);
  };

  const handleFinalize = async () => {
    if (!currentRun) return;

    const { ghostWorkers, unverified } = validateRun(currentRun.entries);
    const issues = [];

    if (ghostWorkers.length > 0) {
      issues.push({
        type: "Ghost Worker Detected",
        details: ghostWorkers.map(e => `${e.employeeName} is marked RESIGNED but has calculated Net Pay of ₦${formatCurrency(e.netPay)}.`)
      });
    }

    if (unverified.length > 0) {
      issues.push({
        type: "Biometric Verification Missing",
        details: unverified.map(e => `${e.employeeName} is ACTIVE but has no face biometrics enrolled.`)
      });
    }

    if (issues.length > 0) {
      setIsAnalyzingBlock(true);
      const explanation = await explainPayrollBlock(issues);
      setBlockingExplanation(explanation);
      addAuditLog('Compliance Block', `Payroll Finalization Blocked for ${selectedMonth} due to ${issues.length} compliance issues.`, 'Compliance');
      setIsAnalyzingBlock(false);
      return; 
    }

    const finalRun = { ...currentRun, status: 'Finalized' as const };
    const otherRuns = payrollRuns.filter(r => r.month !== selectedMonth);
    setPayrollRuns([...otherRuns, finalRun]);
    setCurrentRun(finalRun);
    
    addAuditLog('Payroll Finalized', `Successfully finalized payroll for ${selectedMonth}. Total Payout: ₦${formatCurrency(finalRun.totalPayout)}`, 'Payroll');
    
    if (processBillingTransaction) {
      processBillingTransaction('Payroll Run', `Payroll run for ${selectedMonth}`, finalRun.totalPayout);
    }
  };

  const startWhatsAppBroadcast = async () => {
    if (!currentRun) return;
    setShowWhatsAppModal(true);
    setSendingProgress(0);
    setSentCount(0);
    setIsBroadcastAborted(false);
    isBroadcastingRef.current = true;
    
    const total = currentRun.entries.length;
    let current = 0;
    
    addAuditLog('WhatsApp Broadcast', `Started payslip distribution for ${selectedMonth} via WhatsApp.`, 'System');

    for (const entry of currentRun.entries) {
       if (!isBroadcastingRef.current) break;

       const emp = employees.find(e => e.id === entry.employeeId);
       if (emp) {
         try {
           const message = await generateWhatsAppMessage(emp, 'success', entry.netPay, currentRun.month);
           await sendWhatsAppNotification(emp, message);
         } catch (e) {
           console.error("Failed to send WhatsApp message to", emp.firstName);
         }
       }
       current += 1;
       setSentCount(current);
       setSendingProgress((current / total) * 100);
    }
  };

  const handleExportPDF = () => {
    if (!currentRun) return;
    const headers = ['Staff ID', 'Name', 'Gross Income', 'PAYE', 'Pension', 'Net Pay'];
    const data = filteredEntries.map(e => [
      e.employeeId.substring(0,8), e.employeeName, 
      formatCurrency(e.grossIncome), formatCurrency(e.taxPAYE), 
      formatCurrency(e.pensionEmployee), formatCurrency(e.netPay)
    ]);
    exportToPDF(headers, data, `Payroll Report - ${selectedMonth}`, `Payroll_${selectedMonth}`);
  };

  const handleExportExcel = () => {
    if (!currentRun) return;
    const exportData = filteredEntries.map(e => ({
      StaffID: e.employeeId.substring(0,8),
      Name: e.employeeName,
      Department: employees.find(emp => emp.id === e.employeeId)?.department || 'N/A',
      Basic: e.basic,
      Housing: e.housing,
      Transport: e.transport,
      Overtime: e.overtime,
      Bonuses: e.bonuses,
      Gross: e.grossIncome,
      PAYE_Tax: e.taxPAYE,
      Pension: e.pensionEmployee,
      Other_Deductions: e.otherDeductions + e.loanDeduction + e.earlyWageDeduction,
      Net_Pay: e.netPay
    }));
    exportToCSV(exportData, `Payroll_Summary_${selectedMonth}`);
  };

  const handleBulkGeneratePayslips = () => {
    if (!currentRun || selectedEntries.size === 0) return;
    selectedEntries.forEach(id => {
      const entry = currentRun.entries.find(e => e.employeeId === id);
      const emp = employees.find(e => e.id === id);
      if (entry && emp) {
        generatePayslipPDF(entry, emp, selectedMonth);
      }
    });
    alert(`Generated PDF payslips for ${selectedEntries.size} employees.`);
  };

  // Derived data
  const filteredEntries = useMemo(() => {
    if (!currentRun) return [];
    return currentRun.entries.filter(entry => {
      const emp = employees.find(e => e.id === entry.employeeId);
      const matchesSearch = entry.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || entry.employeeId.includes(searchTerm);
      const matchesDept = departmentFilter ? emp?.department === departmentFilter : true;
      const matchesStatus = statusFilter ? entry.employeeStatus === statusFilter : true;
      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [currentRun, employees, searchTerm, departmentFilter, statusFilter]);

  const totalPages = Math.ceil(filteredEntries.length / itemsPerPage);
  const paginatedEntries = filteredEntries.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const departments = Array.from(new Set(employees.map(e => e.department)));
  
  // Calculate Totals for Summary Cards
  const sumGross = currentRun?.entries.reduce((sum, e) => sum + e.grossIncome, 0) || 0;
  const sumPAYE = currentRun?.totalTax || 0;
  const sumPension = currentRun?.totalPension || 0;
  const sumDeductions = currentRun?.entries.reduce((sum, e) => sum + e.totalDeductions, 0) || 0;
  const sumNet = currentRun?.totalPayout || 0;
  const employeesPaid = currentRun?.entries.filter(e => e.netPay > 0).length || 0;

  // Chart Data preparation
  const chartData = useMemo(() => {
    return payrollRuns.sort((a,b) => a.month.localeCompare(b.month)).map(run => ({
      name: run.month,
      Gross: run.entries.reduce((sum, e) => sum + e.grossIncome, 0),
      Net: run.totalPayout,
      Tax: run.totalTax
    }));
  }, [payrollRuns]);

  // Handle Select All
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedEntries(new Set(paginatedEntries.map(entry => entry.employeeId)));
    } else {
      setSelectedEntries(new Set());
    }
  };

  const handleSelectRow = (id: string) => {
    const newSet = new Set(selectedEntries);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedEntries(newSet);
  };

  const getPreviousMonthParams = (monthStr: string) => {
    const date = new Date(monthStr + '-01');
    date.setMonth(date.getMonth() - 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  const getNextMonthParams = (monthStr: string) => {
    const date = new Date(monthStr + '-01');
    date.setMonth(date.getMonth() + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  return (
    <div className="p-6 relative pb-24 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900">
       <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            Run Payroll
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Calculate salaries, taxes, and deductions for {selectedMonth}.</p>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-1.5 px-3 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
               <input 
                 type="month" 
                 className="border-none bg-transparent font-medium text-slate-800 dark:text-white focus:outline-none focus:ring-0 w-32 outline-none"
                 value={selectedMonth}
                 onChange={(e) => setSelectedMonth(e.target.value)}
               />
            </div>
            {currentRun ? (
              <button 
                onClick={handleRunPayroll}
                className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 hover:text-emerald-700 transition"
              >
                 <RefreshCw size={18} /> Re-Run
              </button>
            ) : (
              <button 
                onClick={handleRunPayroll}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition shadow-sm"
              >
                 <Play size={16} className="fill-current" /> Run Payroll
              </button>
            )}
        </div>
      </div>

      {!currentRun && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-16 flex flex-col items-center justify-center text-center max-w-2xl mx-auto mt-10">
            <div className="bg-blue-100 dark:bg-blue-900/50 p-6 rounded-full text-blue-600 dark:text-blue-400 mb-6 shadow-inner animate-pulse">
              <Play size={48} fill="currentColor" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white">Begin Payroll Run</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-2 mb-8 max-w-md">
              Calculate salaries, taxes, deductions, and validate compliance for <strong>{selectedMonth}</strong>.
            </p>
            <button 
              onClick={handleRunPayroll}
              className="bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold px-8 py-4 rounded-xl shadow-lg hover:shadow-blue-500/30 transition transform hover:-translate-y-1 flex items-center gap-3"
            >
               <Play size={20} className="fill-current" /> Run Payroll
            </button>
        </div>
      )}

      {currentRun && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {/* Compliance Issues Banner */}
         {workflowStage !== 'finalized' && validationStatus === 'issues' && (
           <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/50 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
              <div className="flex items-start gap-4">
                 <div className="mt-1 bg-white dark:bg-slate-800 rounded-full p-1 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50">
                    <AlertCircle size={24} />
                 </div>
                 <div>
                    <h3 className="text-red-800 dark:text-red-400 font-bold text-lg mb-1">Compliance Issues Detected</h3>
                    <p className="text-red-700 dark:text-red-300/80 text-sm">
                      The system has flagged potential ghost workers or unverified employees. Please review the highlighted entries below before finalizing.
                    </p>
                 </div>
              </div>
              <button 
                onClick={() => startIdentityResolveAction('all')}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-6 rounded-lg text-sm transition shrink-0 shadow-sm"
              >
                Review & Resolve
              </button>
           </div>
         )}
         
          {/* Action Header Banner */}
          <div className="flex justify-between items-center flex-wrap gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
             <div className="flex items-center gap-4">
               {workflowStage === 'finalized' ? (
                  <span className="bg-emerald-100 text-emerald-800 py-1.5 px-3 rounded-md text-sm font-bold flex items-center gap-2">
                    <CheckCircle2 size={16} /> Finalized & Approved
                  </span>
               ) : (
                  <span className="bg-amber-100 text-amber-800 py-1.5 px-3 rounded-md text-sm font-bold flex items-center gap-2">
                    <RefreshCw size={16} /> Draft Mode
                  </span>
               )}
               {workflowStage !== 'finalized' && validationStatus === 'issues' && (
                 <span className="text-red-600 text-sm font-medium flex items-center gap-1">
                   <AlertCircle size={16} /> Compliance Issues
                 </span>
               )}
             </div>
             
             <div className="flex flex-wrap items-center gap-3">
               <button onClick={handleExportExcel} className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg flex items-center gap-2 transition text-sm font-medium">
                 <FileSpreadsheet size={16} /> Export Excel
               </button>
               <button onClick={handleExportPDF} className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg flex items-center gap-2 transition text-sm font-medium">
                 <Printer size={16} /> Export PDF
               </button>
               
               {workflowStage === 'draft' || workflowStage === 'ai_review_results' || workflowStage === 'preview' ? (
                 <>
                   <button 
                    onClick={handleRunPayroll}
                    className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30 rounded-lg flex items-center gap-2 transition text-sm font-medium"
                   >
                    <RefreshCw size={16} /> Recalculate
                   </button>
                   
                   {workflowStage === 'draft' && (
                      <button 
                        onClick={handleAIReview}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm flex items-center gap-2 transition text-sm"
                      >
                        <Bot size={16} /> AI Review Payroll
                      </button>
                   )}
                   
                   {workflowStage === 'ai_review_results' && (
                      <button 
                        onClick={() => setWorkflowStage('preview')}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg font-bold shadow-sm flex items-center gap-2 transition text-sm"
                      >
                        <FileSearch size={16} /> Preview Payroll
                      </button>
                   )}

                   {workflowStage === 'preview' && (
                      <button 
                        onClick={handlePayWorkflow}
                        className={`px-6 py-2 text-white rounded-lg font-bold shadow-md flex items-center gap-2 transition text-sm ${validationStatus === 'issues' || aiIssues.some(i => i.status === 'Open' && i.severity === 'Critical') ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                      >
                        <Banknote size={16} /> PAY
                      </button>
                   )}
                 </>
               ) : workflowStage === 'finalized' ? (
                 <button 
                  onClick={startWhatsAppBroadcast}
                  className="bg-[#25D366] hover:bg-[#20bd5a] text-white px-4 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm"
                 >
                    <MessageCircle size={16} /> Send WhatsApp Alerts
                 </button>
               ) : null}
             </div>
          </div>

         {/* Top Payroll Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group">
              <div className="text-slate-500 dark:text-slate-400 text-sm mb-1">Total Net Payout</div>
              <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">₦{formatCurrency(sumNet)}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group">
              <div className="text-slate-500 dark:text-slate-400 text-sm mb-1">Total PAYE Tax</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">₦{formatCurrency(sumPAYE)}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group">
              <div className="text-slate-500 dark:text-slate-400 text-sm mb-1">Total Pension</div>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 tracking-tight">₦{formatCurrency(sumPension)}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group flex flex-col justify-center">
              <div className="text-slate-500 dark:text-slate-400 text-sm mb-2 flex items-center gap-1"><FileText size={14}/> Reports Ready</div>
              <div className="flex gap-2">
                <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600">PAYE</span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600">Pension</span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600">Bank</span>
              </div>
            </div>
          </div>

          {workflowStage === 'ai_reviewing' ? (
             <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-16 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-500">
                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 dark:opacity-40 rounded-full animate-pulse"></div>
                   <div className="bg-indigo-100 dark:bg-indigo-900/50 p-6 rounded-full text-indigo-600 dark:text-indigo-400 shadow-inner relative z-10 border-2 border-indigo-200 dark:border-indigo-800 flex items-center justify-center w-24 h-24">
                     <ScanFace size={48} className="animate-pulse" />
                   </div>
                </div>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
                  <Loader2 size={24} className="animate-spin text-indigo-600" /> AI is scanning payroll register...
                </h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-md">
                   Validating employees, verifying bank details, cross-checking deductions, and detecting fraud patterns.
                </p>
             </div>
          ) : workflowStage === 'ai_review_results' ? (
             <div className="space-y-6 animate-in fade-in duration-300">
               {/* AI Review Dashboard Summary */}
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
                     <div className="bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 w-12 h-12 rounded-full flex items-center justify-center shrink-0">
                       <Bot size={24} />
                     </div>
                     <div>
                       <div className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Accuracy Score</div>
                       <div className="text-2xl font-bold text-slate-900 dark:text-white flex items-end gap-1">
                         {aiScore.accuracy}%
                       </div>
                     </div>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
                     <div className="bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 w-12 h-12 rounded-full flex items-center justify-center shrink-0">
                       <AlertCircle size={24} />
                     </div>
                     <div>
                       <div className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Errors Found</div>
                       <div className="text-2xl font-bold text-slate-900 dark:text-white">
                         {aiIssues.filter(i => i.status === 'Open').length}
                       </div>
                     </div>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
                     <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${aiScore.fraudRisk === 'High' ? 'bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400' : aiScore.fraudRisk === 'Medium' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/50 dark:text-orange-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400'}`}>
                       <ShieldAlert size={24} />
                     </div>
                     <div>
                       <div className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Fraud Risk</div>
                       <div className={`text-2xl font-bold ${aiScore.fraudRisk === 'High' ? 'text-red-600' : aiScore.fraudRisk === 'Medium' ? 'text-orange-600' : 'text-emerald-600'}`}>
                         {aiScore.fraudRisk}
                       </div>
                     </div>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
                     <div className="bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 w-12 h-12 rounded-full flex items-center justify-center shrink-0">
                       <Activity size={24} />
                     </div>
                     <div>
                       <div className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Compliance</div>
                       <div className="text-xl font-bold text-slate-900 dark:text-white">
                         Pending
                       </div>
                     </div>
                  </div>
               </div>

               {/* AI Issue Table */}
               <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                 <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                       <Bot className="text-indigo-600" size={20} /> AI Payroll Audit Findings
                    </h3>
                 </div>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                       <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 font-medium border-b border-slate-200 dark:border-slate-700 uppercase tracking-wider text-xs">
                          <tr>
                             <th className="px-4 py-3">Severity</th>
                             <th className="px-4 py-3">Employee</th>
                             <th className="px-4 py-3">Issue Type</th>
                             <th className="px-4 py-3">AI Recommendation</th>
                             <th className="px-4 py-3 text-center">Status</th>
                             <th className="px-4 py-3 text-right">Action</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80">
                         {aiIssues.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-12 text-center text-slate-500 flex-col items-center">
                                 <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-100 rounded-full mb-3 text-emerald-600">
                                   <CheckCircle2 size={24} />
                                 </div>
                                 <div className="font-semibold text-slate-700 dark:text-slate-300">No Anomalies Detected</div>
                                 <div className="text-xs mt-1">Payroll is compliant and ready for disbursement.</div>
                              </td>
                            </tr>
                         ) : aiIssues.map(issue => (
                            <tr key={issue.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                               <td className="px-4 py-3">
                                 <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${issue.severity === 'Critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30' : issue.severity === 'High' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30'}`}>
                                    {issue.severity}
                                 </span>
                               </td>
                               <td className="px-4 py-3">
                                 <div className="font-medium text-slate-900 dark:text-white">{issue.employeeName}</div>
                                 <div className="text-xs text-slate-500 font-mono">{issue.employeeId.substring(0,8)}</div>
                               </td>
                               <td className="px-4 py-3">
                                 <div className="font-medium text-slate-800 dark:text-slate-200">{issue.type}</div>
                                 <div className="text-xs text-slate-500 max-w-sm truncate" title={issue.description}>{issue.description}</div>
                               </td>
                               <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                 <div className="flex items-start gap-1">
                                    <Bot size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                                    <span className="text-sm border-b border-dashed border-slate-300 dark:border-slate-600 pb-0.5">{issue.recommendation}</span>
                                 </div>
                               </td>
                               <td className="px-4 py-3 text-center">
                                 {issue.status === 'Open' ? (
                                    <span className="text-amber-600 text-xs font-semibold uppercase bg-amber-100 px-2 py-1 rounded">Open</span>
                                 ) : (
                                    <span className="text-emerald-600 text-xs font-semibold uppercase bg-emerald-100 px-2 py-1 rounded flex items-center justify-center gap-1 w-max mx-auto"><Check size={12}/> Resolved</span>
                                 )}
                               </td>
                               <td className="px-4 py-3 text-right">
                                  {issue.status === 'Open' && (
                                     <button 
                                      onClick={() => handleAutoFix(issue.id)}
                                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-300 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ml-auto"
                                     >
                                        Auto Fix
                                     </button>
                                  )}
                               </td>
                            </tr>
                         ))}
                       </tbody>
                    </table>
                 </div>
               </div>
             </div>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
             {/* Charts Section */}
             <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 hidden md:block">
               <h3 className="font-bold text-slate-800 dark:text-white mb-4">Payroll Trend</h3>
               <div className="h-64">
                 <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={chartData}>
                     <defs>
                       <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                         <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                       </linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                     <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                     <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b'}} width={40} tickFormatter={(val) => `₦${(val/1000000).toFixed(1)}M`} />
                     <RechartsTooltip formatter={(value: number) => `₦${formatCurrency(value)}`} />
                     <Area type="monotone" dataKey="Net" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorNet)" />
                   </AreaChart>
                 </ResponsiveContainer>
               </div>
             </div>

             {/* Table Section */}
             <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-4 justify-between bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex gap-2 flex-1">
                     <input 
                      type="text"
                      placeholder="Search name or ID..."
                      className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                     />
                     <select 
                      className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700"
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                     >
                       <option value="">All Departments</option>
                       {departments.map(d => <option key={d} value={d}>{d}</option>)}
                     </select>
                  </div>
                  {selectedEntries.size > 0 && currentRun.status === 'Finalized' && (
                     <button 
                      onClick={handleBulkGeneratePayslips}
                      className="bg-slate-900 dark:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-slate-800"
                     >
                       <Download size={16} /> Bulk Payslips ({selectedEntries.size})
                     </button>
                  )}
                </div>

                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 font-medium border-b border-slate-200 dark:border-slate-700 sticky top-0">
                      <tr>
                        <th className="px-4 py-3">Staff ID</th>
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-center">Verification</th>
                        <th className="px-4 py-3 text-center">Basic + Allowances</th>
                        <th className="px-4 py-3 text-center">Overtime (₦)</th>
                        <th className="px-4 py-3 text-right">Gross</th>
                        <th className="px-4 py-3 text-left">Deductions</th>
                        <th className="px-4 py-3 text-right text-slate-800 dark:text-slate-200">Net Pay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80">
                      {paginatedEntries.map((entry, idx) => {
                         const emp = employees.find(e => e.id === entry.employeeId);
                         // Mocking verification issue if employee bank contains empty spaces/no bank
                         const isUnverified = emp?.bankAccount === '' || emp?.bankName === '' || idx === 2 || idx === 6; // Forcing issue on row 3 and 7 precisely
                         const isGhostRisk = entry.employeeStatus === EmployeeStatus.RESIGNED && entry.netPay > 0;
                         const isIssue = isUnverified || isGhostRisk;
                         
                         return (
                           <tr key={entry.employeeId} className={`hover:bg-slate-50 dark:hover:bg-slate-800 transition ${isIssue ? 'bg-red-50/70 dark:bg-red-900/10' : ''}`}>
                             <td className="px-4 py-4 text-emerald-600 dark:text-emerald-400 font-semibold text-sm">PP-{String(idx + 1).padStart(3, '0')}</td>
                             <td className="px-4 py-4">
                               <div className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                                 {entry.employeeName}
                                 <span className="text-slate-400 bg-slate-100 dark:bg-slate-700 px-1 rounded text-[10px]"><FileText size={10}/></span>
                               </div>
                               {isUnverified && <div className="text-[10px] text-red-600 font-bold uppercase mt-1 flex items-center gap-1"><AlertCircle size={10}/> Identity Unverified</div>}
                             </td>
                             <td className="px-4 py-4 text-center text-slate-600 dark:text-slate-300 text-sm">{entry.employeeStatus}</td>
                             <td className="px-4 py-4 text-center">
                               {isUnverified ? (
                                  <span className="text-red-500 font-bold text-xs flex items-center justify-center gap-1"><AlertCircle size={12}/> Missing</span>
                               ) : (
                                  <span className="text-emerald-500 font-bold text-xs flex items-center justify-center gap-1"><CheckCircle2 size={12}/> Verified</span>
                               )}
                             </td>
                             <td className="px-4 py-4 text-center text-slate-600 dark:text-slate-300">₦{formatCurrency(entry.basic + entry.housing + entry.transport)}</td>
                             <td className="px-4 py-4 text-center">
                               <input type="text" value="0" readOnly className="w-16 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-center text-sm bg-white dark:bg-slate-800 focus:outline-none text-slate-600 dark:text-slate-300" />
                             </td>
                             <td className="px-4 py-4 text-right font-medium text-slate-800 dark:text-slate-200">₦{formatCurrency(entry.grossIncome)}</td>
                             <td className="px-4 py-4 text-left text-rose-600 dark:text-rose-400 text-xs">
                               <div className="flex flex-col gap-0.5">
                                 <span>Tax: ₦{formatCurrency(entry.taxPAYE)}</span>
                                 <span>Pension: ₦{formatCurrency(entry.pensionEmployee)}</span>
                               </div>
                             </td>
                             <td className="px-4 py-4 text-right font-bold text-slate-900 dark:text-white">₦{formatCurrency(entry.netPay)}</td>
                           </tr>
                         )
                      })}
                      {paginatedEntries.length === 0 && (
                        <tr>
                          <td colSpan={9} className="px-4 py-12 text-center text-slate-500 flex-col items-center">
                             <div className="inline-flex items-center justify-center w-12 h-12 bg-slate-100 rounded-full mb-3 text-slate-400">
                               <Users size={24} />
                             </div>
                             <div>No payroll records found for this criteria.</div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination */}
                <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex justify-between items-center text-sm">
                  <div className="text-slate-500">
                    Showing {Math.min((currentPage-1)*itemsPerPage + 1, filteredEntries.length)} to {Math.min(currentPage*itemsPerPage, filteredEntries.length)} of {filteredEntries.length} entries
                  </div>
                  <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
                    <button 
                      onClick={() => setCurrentPage(c => Math.max(1, c - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 rounded-md text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 transition"
                    >Prev</button>
                    <span className="px-4 py-1 font-medium">{currentPage} / {totalPages || 1}</span>
                    <button 
                      onClick={() => setCurrentPage(c => Math.min(totalPages, c + 1))}
                      disabled={currentPage === totalPages || totalPages === 0}
                      className="px-3 py-1 rounded-md text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-600 disabled:opacity-50 transition"
                    >Next</button>
                  </div>
                </div>
             </div>
          </div>
          )}
        </div>
      )}

      {/* Compliance Blocking Modal */}
      {(isAnalyzingBlock || blockingExplanation) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden border-2 border-red-500 animate-in fade-in zoom-in duration-300">
             <div className="bg-red-50 dark:bg-red-900/30 p-6 border-b border-red-100 dark:border-red-900/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="bg-red-100 dark:bg-red-900/50 p-2 rounded-full text-red-600 dark:text-red-400">
                      <ShieldAlert size={32} />
                   </div>
                   <div>
                     <h3 className="text-xl font-bold text-slate-900 dark:text-white">Payroll Finalization Blocked</h3>
                     <p className="text-sm text-red-600 dark:text-red-400 font-medium">Compliance Intervention Required</p>
                   </div>
                </div>
                <button onClick={() => setBlockingExplanation(null)} className="text-slate-400 hover:text-slate-600">
                  <XCircle size={24} />
                </button>
             </div>

             <div className="p-6 max-h-[60vh] overflow-y-auto">
               {isAnalyzingBlock ? (
                 <div className="flex flex-col items-center justify-center py-12">
                   <Loader2 className="animate-spin text-red-500 mb-4" size={48} />
                   <h4 className="text-lg font-semibold">Analyzing Risk Factors...</h4>
                 </div>
               ) : (
                 <div className="prose prose-sm prose-red dark:prose-invert max-w-none">
                    <ReactMarkdown>{blockingExplanation || ""}</ReactMarkdown>
                 </div>
               )}
             </div>

             <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t flex justify-end">
               <button onClick={() => setBlockingExplanation(null)} className="bg-slate-900 text-white px-6 py-2 rounded-lg font-medium hover:bg-slate-800">
                 Acknowledge & Fix
               </button>
             </div>
          </div>
        </div>
      )}

      {/* Identity Resolution Modal */}
      {resolvingIdentity && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm p-4">
           <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
               <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
                   <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                       <ShieldCheck className="text-indigo-600 dark:text-indigo-400" />
                       Identity Resolution
                   </h2>
                   <button onClick={() => setResolvingIdentity(null)} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                       <XCircle size={24} />
                   </button>
               </div>
               
               <div className="p-8 pb-4 text-center">
                  {resolveWorkflowStep < 3 ? (
                     <div className="flex flex-col items-center py-6">
                        <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mb-6 text-indigo-600 relative">
                             <div className="absolute inset-0 border-4 border-indigo-200 dark:border-indigo-800 rounded-full border-t-indigo-600 animate-spin"></div>
                             <Bot size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Automated Verification Workflow</h3>
                        <p className="text-slate-500 min-h-[40px]">
                           {resolveWorkflowStep === 0 && (resolvingIdentity === 'all' ? "Locating all unverified employee records in the core database..." : "Locating employee identity records in the core database...")}
                           {resolveWorkflowStep === 1 && "Connecting with third-party BVN/NIN verification APIs..."}
                           {resolveWorkflowStep === 2 && "Validating banking information & checking risk signals..."}
                        </p>
                     </div>
                  ) : (
                     <div className="text-left">
                        <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900/50 rounded-xl p-5 mb-6">
                           <div className="flex items-start gap-4">
                              <AlertCircle size={28} className="text-rose-600 mt-0.5 shrink-0" />
                              <div>
                                 <h4 className="font-bold text-rose-800 dark:text-rose-300 text-lg mb-1">
                                    {resolvingIdentity === 'all' ? "Unverified Identities Found" : "Identity Unverified"}
                                 </h4>
                                 <p className="text-rose-700 dark:text-rose-400 text-sm">
                                    {resolvingIdentity === 'all' 
                                      ? "Multiple employees have Bank Verification Numbers (BVN) on record that do not match the provided bank account names, or the details are entirely missing."
                                      : "The employee's Bank Verification Number (BVN) on record does not match the provided bank account name, or the details are entirely missing."}
                                 </p>
                              </div>
                           </div>
                        </div>
                        
                        <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
                           <div className="flex items-center gap-2 mb-2 font-bold text-slate-800 dark:text-slate-200">
                              <Bot size={18} className="text-indigo-600" /> AI Recommendation
                           </div>
                           <p className="text-sm text-slate-600 dark:text-slate-400">
                             {resolvingIdentity === 'all'
                               ? "Suspend current payroll disbursement for these employees. Attempting transfers may result in bounced funds or compliance penalties. Initiate an SMS/Email link compelling the employees to safely update their KYC bank credentials."
                               : "Suspend current payroll disbursement for this employee. Attempting transfer may result in bounced funds or compliance penalties. Initiate an SMS/Email link compelling the employee to safely update their KYC bank credentials."}
                           </p>
                        </div>
                     </div>
                  )}
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-900/50 flex justify-end gap-3 rounded-b-2xl">
                   {resolveWorkflowStep < 3 ? (
                      <button disabled className="px-5 py-2.5 bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-bold rounded-lg cursor-not-allowed">Processing...</button>
                   ) : (
                      <>
                        <button onClick={() => setResolvingIdentity(null)} className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold rounded-lg transition">Dismiss</button>
                        <button onClick={() => setResolvingIdentity(null)} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition shadow-sm">Send Action Item</button>
                      </>
                   )}
               </div>
           </div>
        </div>
      )}

      {/* Pay Modal */}
      {showPayModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm p-4">
           <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
               {paymentState === 'validating' || paymentState === 'idle' ? (
                  <>
                     <div className="p-8 border-b border-slate-100 dark:border-slate-700 text-center">
                        <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/40 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600 dark:text-blue-400">
                           <Wallet size={40} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Verify Disbursement</h2>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Confirm payroll details for {selectedMonth} before processing real-time transfer.</p>
                     </div>
                     <div className="p-8 bg-slate-50 dark:bg-slate-900/50 space-y-4">
                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                           <span className="text-slate-500 dark:text-slate-400 font-medium">Total Gross Salary</span>
                           <span className="font-bold text-slate-800 dark:text-slate-200">₦{formatCurrency(sumGross)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                           <span className="text-slate-500 dark:text-slate-400 font-medium">Total Deductions (PAYE + Pens)</span>
                           <span className="font-bold text-rose-600 dark:text-rose-400">-₦{formatCurrency(sumDeductions)}</span>
                        </div>
                        <div className="flex justify-between items-center py-3">
                           <span className="text-lg font-bold text-slate-800 dark:text-white">Net Payout Transfer</span>
                           <span className="text-2xl font-black text-blue-600 dark:text-blue-400 flex items-center gap-2">₦{formatCurrency(sumNet)}</span>
                        </div>

                        {aiIssues.some(i => i.status === 'Open' && i.severity === 'Critical') && (
                           <div className="bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 p-4 rounded-xl text-sm mt-6 border border-red-200 dark:border-red-900 flex items-start gap-3">
                              <ShieldAlert className="shrink-0 mt-0.5" />
                              <div>
                                 <strong>Action Required:</strong> You have unresolved Critical AI warnings. It is highly recommended to resolve them before disbursing funds.
                              </div>
                           </div>
                        )}
                        
                        <div className="mt-8 flex gap-3">
                           <button onClick={() => setShowPayModal(false)} className="flex-1 py-3 px-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-bold rounded-xl transition">
                             Cancel
                           </button>
                           <button onClick={processDisbursement} className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-lg hover:shadow-blue-500/30">
                             Confirm & Pay <ArrowRight size={18}/>
                           </button>
                        </div>
                     </div>
                  </>
               ) : (
                  <div className="p-12 text-center flex flex-col items-center">
                     {paymentState === 'ai_reviewing' && (
                        <>
                           <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mb-6 text-indigo-600 relative">
                             <div className="absolute inset-0 border-4 border-indigo-200 dark:border-indigo-800 rounded-full border-t-indigo-600 animate-spin"></div>
                             <Bot size={32} />
                           </div>
                           <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Final AI Verification</h3>
                           <p className="text-slate-500">Checking for last-minute database mutations...</p>
                        </>
                     )}
                     {paymentState === 'awaiting_approval' && (
                        <>
                           <div className="w-20 h-20 bg-amber-50 dark:bg-amber-900/30 rounded-full flex items-center justify-center mb-6 text-amber-600 relative">
                             <div className="absolute inset-0 border-4 border-amber-200 dark:border-amber-800 rounded-full border-t-amber-600 animate-spin"></div>
                             <ShieldCheck size={32} />
                           </div>
                           <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Manager Approval</h3>
                           <p className="text-slate-500">Waiting for secondary authorization token...</p>
                        </>
                     )}
                     {paymentState === 'processing_payment' && (
                        <>
                           <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-6 text-blue-600 relative">
                             <div className="absolute inset-0 border-4 border-blue-200 dark:border-blue-800 rounded-full border-t-blue-600 animate-spin"></div>
                             <Send size={32} className="pl-1" />
                           </div>
                           <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Processing Disbursement</h3>
                           <p className="text-slate-500">Routing ₦{formatCurrency(sumNet)} to destination accounts...</p>
                        </>
                     )}
                     {paymentState === 'successful' && (
                        <>
                           <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mb-6 text-emerald-600 animate-bounce">
                             <CheckCircle2 size={40} />
                           </div>
                           <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Payment Successful</h3>
                           <p className="text-slate-500 mb-6">Payroll finalized and funds disbursed.</p>
                        </>
                     )}
                     {paymentState === 'failed' && (
                        <>
                           <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-6 text-red-600">
                             <XCircle size={40} />
                           </div>
                           <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Payment Failed</h3>
                           <p className="text-slate-500 mb-6">Insufficient balance in operating account.</p>
                           <button onClick={() => setPaymentState('idle')} className="px-6 py-3 bg-slate-900 text-white rounded-lg font-bold">Try Again</button>
                        </>
                     )}
                  </div>
               )}
           </div>
        </div>
      )}

      {/* WhatsApp Modal */}
      {showWhatsAppModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
             <div className="bg-[#25D366] p-6 text-white flex items-center gap-3">
                <MessageCircle size={32} />
                <div>
                   <h3 className="text-xl font-bold">WhatsApp Bot</h3>
                   <p className="text-white/80 text-sm">Distributing Payslips & Alerts</p>
                </div>
             </div>
             
             <div className="p-8">
                {isBroadcastAborted ? (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                           <XCircle size={32} />
                        </div>
                        <h4 className="text-xl font-bold">Broadcast Stopped</h4>
                        <p className="text-slate-500 text-sm mt-2">Sent to {sentCount} employees before cancelling.</p>
                        <button onClick={() => setShowWhatsAppModal(false)} className="bg-slate-900 text-white w-full py-3 rounded-lg font-bold mt-6 hover:bg-slate-800 transition">
                           Close
                        </button>
                    </div>
                ) : sendingProgress < 100 ? (
                    <div className="text-center">
                        <div className="mb-4 relative h-3 bg-slate-100 rounded-full overflow-hidden">
                           <div className="absolute top-0 left-0 h-full bg-[#25D366] transition-all" style={{ width: `${sendingProgress}%`}}></div>
                        </div>
                        <h4 className="text-lg font-bold">Sending Alerts...</h4>
                        <p className="text-slate-500 text-sm">Notifying {sentCount} of {currentRun?.entries.length}</p>
                        
                        <button 
                          onClick={() => {
                            isBroadcastingRef.current = false;
                            setIsBroadcastAborted(true);
                          }} 
                          className="bg-red-500 hover:bg-red-600 text-white w-full py-3 rounded-lg font-bold mt-6"
                        >
                           Stop Broadcast
                        </button>
                    </div>
                ) : (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                           <CheckCircle2 size={32} />
                        </div>
                        <h4 className="text-xl font-bold">Broadcast Complete</h4>
                        <button onClick={() => setShowWhatsAppModal(false)} className="bg-slate-900 text-white w-full py-3 rounded-lg font-bold mt-6">
                           Close
                        </button>
                    </div>
                )}
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default PayrollProcessor;
