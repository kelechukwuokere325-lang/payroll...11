import React, { useState, useRef, useEffect } from 'react';
import { Employee, PayrollRun, PayrollIssue } from '../types';
import { Download, AlertCircle, CheckCircle, Wallet, Calendar, ChevronRight, X, Lock, LogIn, LogOut, ScanFace, Camera, Loader2, UserCheck, HelpCircle, Send, Coins, ArrowRight, Clock, Eye, EyeOff } from 'lucide-react';
import { ServiceLocator } from './ServiceLocator';
import { AIPayrollAssistant } from './AIPayrollAssistant';
import { generatePayslipPDF } from '../services/exportUtils';
import { formatCurrency, calculatePayrollEntry, formatDate } from '../services/payrollUtils';

interface EmployeePortalProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
  onRaiseIssue?: (issue: Omit<PayrollIssue, 'id' | 'status' | 'dateReported'>) => void;
  onUpdateEmployee?: (employee: Employee) => void;
  onExit?: () => void;
}

const EmployeePortal: React.FC<EmployeePortalProps> = ({ employees, payrollRuns, onRaiseIssue, onUpdateEmployee, onExit }) => {
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [loginError, setLoginError] = useState('');
  
  // Login Flow State
  const [loginStep, setLoginStep] = useState<'email' | 'face'>('email');
  const [pendingUser, setPendingUser] = useState<Employee | null>(null);
  
  // Biometric State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueType, setIssueType] = useState('Incorrect Salary Amount');
  const [issueText, setIssueText] = useState('');

  // EWA State
  const [showEWAModal, setShowEWAModal] = useState(false);
  const [ewaAmount, setEwaAmount] = useState<number | ''>('');
  
  // Service Locator State
  const [showServiceLocator, setShowServiceLocator] = useState(false);
  
  // Balance Visibility State
  const [showBalances, setShowBalances] = useState(true);

  // Fix: Attach stream to video element whenever step becomes 'face' and stream is available
  useEffect(() => {
    if (loginStep === 'face' && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [loginStep, stream]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
    } catch (err) {
      console.error(err);
      setLoginError("Camera access required for verification.");
      setLoginStep('email');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    
    const user = employees.find(emp => emp.email.toLowerCase() === emailInput.trim().toLowerCase());
    
    if (user) {
      if (user.status === 'Resigned' || user.status === 'Suspended') {
           setLoginError('Access restricted. Account is not Active.');
           return;
      }

      // STRICT CHECK: Has this employee been enrolled by HR yet?
      if (!user.faceVerified) {
        setLoginError('Face ID not enrolled. Please visit HR to complete biometric registration.');
        return;
      }

      // Found user and verified status, move to face verification
      setPendingUser(user);
      setLoginStep('face');
      await startCamera();
    } else {
      setLoginError('Email not found in employee records.');
    }
  };

  const verifyFace = () => {
    setIsVerifying(true);
    
    // Simulate biometric matching delay
    setTimeout(() => {
        stopCamera();
        setIsVerifying(false);
        if (pendingUser) {
            setCurrentUser(pendingUser);
            setPendingUser(null);
            setLoginStep('email'); // Reset for next time
        }
    }, 2000);
  };

  const cancelLogin = () => {
      stopCamera();
      setLoginStep('email');
      setPendingUser(null);
      setLoginError('');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setEmailInput('');
    setLoginError('');
    setLoginStep('email');
  };

  if (!currentUser) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-6 relative">
        {onExit && (
          <button 
            onClick={onExit}
            className="absolute top-6 left-6 flex items-center gap-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition"
          >
            <ChevronRight size={20} className="rotate-180" /> Back to Home
          </button>
        )}
        <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 border border-slate-100 dark:border-slate-700">
          
          {loginStep === 'email' ? (
            <>
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Lock size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Employee Portal</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-2">Secure access to your payslips.</p>
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-4">
                    <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Work Email</label>
                    <input 
                        type="email" 
                        required
                        className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
                        placeholder="name@nexa.com"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                    />
                    </div>
                    
                    {loginError && (
                    <div className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" />
                        <span>{loginError}</span>
                    </div>
                    )}

                    <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg shadow-blue-200 dark:shadow-blue-900/50 transition flex items-center justify-center gap-2"
                    >
                    <LogIn size={20} /> Next
                    </button>
                </form>
            </>
          ) : (
            // Face Verification Step
            <div className="text-center animate-in fade-in slide-in-from-bottom-4 duration-300">
                 <div className="mb-6">
                    <h2 className="text-xl font-bold text-slate-800 dark:text-white">Verify Identity</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                        Welcome, {pendingUser?.firstName}. Please verify your face to continue.
                    </p>
                </div>

                <div className="relative bg-black rounded-xl overflow-hidden aspect-square mb-6 mx-auto w-64 shadow-inner ring-4 ring-slate-100 dark:ring-slate-700">
                    <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className={`w-full h-full object-cover ${isVerifying ? 'opacity-50' : 'opacity-100'}`}
                    ></video>
                    
                    {/* Overlay */}
                    <div className="absolute inset-0 border-2 border-blue-500/50 rounded-xl pointer-events-none"></div>
                    {!isVerifying && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                             <div className="w-40 h-40 border-2 border-dashed border-white/60 rounded-full"></div>
                        </div>
                    )}

                    {isVerifying && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                            <Loader2 className="w-12 h-12 text-green-400 animate-spin mb-2" />
                            <span className="text-white font-medium text-sm">Matching Biometrics...</span>
                        </div>
                    )}
                </div>

                <div className="space-y-3">
                    <button 
                        onClick={verifyFace}
                        disabled={isVerifying}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3 rounded-lg shadow-lg transition flex items-center justify-center gap-2"
                    >
                        {isVerifying ? 'Verifying...' : (
                            <>
                                <ScanFace size={20} /> Verify & Login
                            </>
                        )}
                    </button>
                    <button 
                        onClick={cancelLogin}
                        disabled={isVerifying}
                        className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-medium py-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600 transition"
                    >
                        Cancel
                    </button>
                </div>
            </div>
          )}

          <div className="mt-8 text-center border-t border-slate-100 dark:border-slate-700 pt-4">
             <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-col gap-2">
               <div className="flex items-center justify-center gap-1 font-semibold">
                  <Lock size={12} /> Protected by PayNexus <span className="italic text-indigo-400">by Nexa Industries</span> Security
               </div>
               <div className="bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg text-left">
                  <p className="font-bold mb-1 flex items-center gap-1"><HelpCircle size={10}/> Login Help:</p>
                  <ul className="list-disc list-inside space-y-1">
                      <li>Use your company email (e.g. <em>tola@nexa.com</em>)</li>
                      <li>For generated staff, use: <em>firstname@nexa.com</em></li>
                      <li>Example: <strong>musa@nexa.com</strong></li>
                  </ul>
               </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  // Get employee specific payroll history
  const history = payrollRuns
    .filter(run => run.status === 'Finalized' && run.entries.some(e => e.employeeId === currentUser.id))
    .map(run => ({
      ...run,
      entry: run.entries.find(e => e.employeeId === currentUser.id)!
    }))
    .reverse(); // Newest first

  const latestPay = history[0];

  const downloadPayslip = (item: typeof history[0]) => {
     generatePayslipPDF(item.entry, currentUser, item.month);
  };

  // --- Early Wage Access Logic ---
  const expectedPayroll = currentUser ? calculatePayrollEntry({...currentUser, earlyWageWithdrawn: 0}) : null;
  const expectedNetPay = expectedPayroll ? expectedPayroll.netPay : 0;
  const currentWithdrawn = currentUser?.earlyWageWithdrawn || 0;
  const maxWithdrawal = expectedNetPay * 0.5;
  const remainingBalance = Math.max(0, maxWithdrawal - currentWithdrawn);
  const finalPayable = expectedNetPay - currentWithdrawn;

  const handleEWAWithdrawal = () => {
    if (!ewaAmount || isNaN(Number(ewaAmount))) return;
    const amount = Number(ewaAmount);
    
    if (amount <= 0) {
      alert("Amount must be greater than zero.");
      return;
    }
    if (amount > remainingBalance) {
      alert(`You can only withdraw up to ₦${formatCurrency(remainingBalance)}`);
      return;
    }

    if (currentUser && onUpdateEmployee) {
      const newRequest = {
        id: Math.random().toString(36).substring(2, 9),
        amount,
        date: new Date().toISOString(),
        status: 'Pending' as const
      };
      
      const updatedUser = {
        ...currentUser,
        ewaRequests: [...(currentUser.ewaRequests || []), newRequest]
      };
      
      onUpdateEmployee(updatedUser);
      setCurrentUser(updatedUser);
      setShowEWAModal(false);
      setEwaAmount('');
      alert(`Withdrawal request for ₦${formatCurrency(amount)} submitted to HR for approval.`);
    } else {
       alert("System error or demo restriction. Cannot process withdrawal.");
    }
  };


  const handleRaiseIssue = () => {
    if (onRaiseIssue && currentUser && issueText.trim()) {
        onRaiseIssue({
            employeeId: currentUser.id,
            employeeName: `${currentUser.firstName} ${currentUser.lastName}`,
            type: issueType,
            description: issueText
        });
        alert(`Issue reported: "${issueType}". Ticket created successfully.`);
        setShowIssueModal(false);
        setIssueText('');
        setIssueType('Incorrect Salary Amount');
    } else {
        alert("Please describe the issue.");
    }
  };

  const handleCheckIn = () => {
    if (!currentUser || !onUpdateEmployee) return;
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toISOString();
    
    const records = currentUser.attendanceRecords || [];
    const updatedUser = {
      ...currentUser,
      attendanceRecords: [...records, { date: today, checkIn: now }]
    };
    onUpdateEmployee(updatedUser);
    setCurrentUser(updatedUser);
    alert("Checked in successfully!");
  };

  const handleCheckOut = () => {
    if (!currentUser || !onUpdateEmployee) return;
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toISOString();
    
    const records = currentUser.attendanceRecords || [];
    const todayRecordIndex = records.findIndex(r => r.date === today && !r.checkOut);
    
    if (todayRecordIndex >= 0) {
      const updatedRecords = [...records];
      updatedRecords[todayRecordIndex].checkOut = now;
      const updatedUser = { ...currentUser, attendanceRecords: updatedRecords };
      onUpdateEmployee(updatedUser);
      setCurrentUser(updatedUser);
      alert("Checked out successfully!");
    } else {
      alert("No active check-in found for today.");
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecords = currentUser?.attendanceRecords?.filter(r => r.date === todayStr) || [];
  const todayAttendance = todayRecords[todayRecords.length - 1];

  return (
    <div className="p-6 h-full overflow-y-auto bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <div className="flex justify-between items-end mb-8">
        <div>
           <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
               Welcome, {currentUser.firstName} <UserCheck className="text-green-500" size={24} />
           </h2>
           <p className="text-slate-500 dark:text-slate-400">Identity Verified. Manage your payslips securely.</p>
        </div>
        <div className="flex gap-2">
            <button 
              onClick={() => setShowIssueModal(true)}
              className="text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition"
            >
              <AlertCircle size={16} /> Report Issue
            </button>
            <button 
              onClick={handleLogout}
              className="text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition shadow-sm"
            >
              <LogOut size={16} /> Logout
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Latest Payslip & Stats */}
        <div className="lg:col-span-2 space-y-6">
           
           {/* Digital Payslip Card */}
           <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Wallet size={120} className="dark:text-white" />
              </div>
              
              <div className="p-6 border-b border-slate-100 dark:border-slate-700">
                <div className="flex justify-between items-center mb-4">
                  <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-bold px-2 py-1 rounded uppercase tracking-wide">
                    Latest Payment
                  </span>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setShowBalances(!showBalances)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      title={showBalances ? "Hide balances" : "Show balances"}
                    >
                      {showBalances ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <span className="text-slate-400 text-sm font-medium">
                      {latestPay ? latestPay.month : 'No Data'}
                    </span>
                  </div>
                </div>
                <div className="mb-1 text-slate-500 dark:text-slate-400 text-sm">Net Pay</div>
                <div className="text-4xl font-bold text-slate-900 dark:text-white">
                  {showBalances ? `₦${latestPay ? formatCurrency(latestPay.entry.netPay) : '0.00'}` : '****'}
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                 <div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 uppercase font-semibold mb-1">Earnings</div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Basic</span>
                      <span className="font-medium dark:text-slate-200">₦{latestPay ? formatCurrency(latestPay.entry.basic) : '0'}</span>
                    </div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Housing</span>
                      <span className="font-medium dark:text-slate-200">₦{latestPay ? formatCurrency(latestPay.entry.housing) : '0'}</span>
                    </div>
                     <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Transport</span>
                      <span className="font-medium dark:text-slate-200">₦{latestPay ? formatCurrency(latestPay.entry.transport) : '0'}</span>
                    </div>
                 </div>
                 <div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 uppercase font-semibold mb-1">Deductions</div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Tax (PAYE)</span>
                      <span className="font-medium text-red-600 dark:text-red-400">-₦{latestPay ? formatCurrency(latestPay.entry.taxPAYE) : '0'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Pension</span>
                      <span className="font-medium text-red-600 dark:text-red-400">-₦{latestPay ? formatCurrency(latestPay.entry.pensionEmployee) : '0'}</span>
                    </div>
                 </div>
              </div>

              {/* Tax Breakdown */}
              <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                 <div className="text-xs text-slate-400 dark:text-slate-500 uppercase font-semibold mb-2">Tax Calculation Breakdown</div>
                 <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400 text-xs">Original Salary</p>
                      <p className="font-medium text-slate-800 dark:text-slate-200">₦{latestPay ? formatCurrency(latestPay.entry.grossIncome) : '0'}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400 text-xs">Tax Percentage</p>
                      <p className="font-medium text-slate-800 dark:text-slate-200">{latestPay?.entry.taxPercentage ? `${latestPay.entry.taxPercentage}%` : '5%'}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400 text-xs">Tax Deducted</p>
                      <p className="font-medium text-red-600 dark:text-red-400">-₦{latestPay ? formatCurrency(latestPay.entry.taxPAYE) : '0'}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400 text-xs">Final Salary</p>
                      <p className="font-medium text-emerald-600 dark:text-emerald-400">₦{latestPay ? formatCurrency(latestPay.entry.netPay) : '0'}</p>
                    </div>
                 </div>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 flex justify-between items-center border-t border-slate-100 dark:border-slate-700">
                 <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                   <CheckCircle size={14} className="text-green-500" />
                   Paid to Savings Account •••• 4521
                 </div>
                 <button 
                    onClick={() => latestPay && downloadPayslip(latestPay)}
                    className="text-blue-600 dark:text-blue-400 text-sm font-bold flex items-center gap-1 hover:underline"
                 >
                   <Download size={16} /> Download payslip
                 </button>
              </div>
           </div>

           {/* History Table */}
           <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <h3 className="font-bold text-slate-800 dark:text-white">Payment History</h3>
                <button className="text-sm text-blue-600 dark:text-blue-400 font-medium">View All</button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {history.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-sm">No payment history found.</div>
                ) : (
                  history.map(item => (
                    <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                            <Calendar size={18} />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">{item.month}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Processed on {formatDate(item.dateCreated)}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-6">
                          <div className="text-right">
                             <p className="font-bold text-slate-900 dark:text-white">
                                {showBalances ? `₦${formatCurrency(item.entry.netPay)}` : '****'}
                             </p>
                             <p className="text-xs text-green-600 dark:text-green-400 font-medium">Paid</p>
                          </div>
                          <button 
                            onClick={() => downloadPayslip(item)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            title="Download payslip"
                          >
                            <Download size={20} />
                          </button>
                       </div>
                    </div>
                  ))
                )}
              </div>
           </div>
        </div>

        {/* Right Col: Profile & Info */}
        <div className="space-y-6">
           <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex flex-col items-center mb-6">
                 <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-700 mb-3 flex items-center justify-center text-2xl font-bold text-slate-500 dark:text-slate-400">
                   {currentUser.firstName[0]}{currentUser.lastName[0]}
                 </div>
                 <h3 className="font-bold text-lg text-slate-900 dark:text-white">{currentUser.firstName} {currentUser.lastName}</h3>
                 <p className="text-sm text-slate-500 dark:text-slate-400">{currentUser.designation}</p>
                 <span className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                    {currentUser.status}
                 </span>
              </div>
              
              <div className="space-y-3">
                 <div className="flex justify-between text-sm py-2 border-b border-slate-50 dark:border-slate-700">
                   <span className="text-slate-500 dark:text-slate-400">Department</span>
                   <span className="font-medium text-slate-900 dark:text-white">{currentUser.department}</span>
                 </div>
                 <div className="flex justify-between text-sm py-2 border-b border-slate-50 dark:border-slate-700">
                   <span className="text-slate-500 dark:text-slate-400">Employee ID</span>
                   <span className="font-medium text-slate-900 dark:text-white">EMP-{currentUser.id.padStart(3, '0')}</span>
                 </div>
                 <div className="flex justify-between text-sm py-2 border-b border-slate-50 dark:border-slate-700">
                   <span className="text-slate-500 dark:text-slate-400">PFA</span>
                   <span className="font-medium text-slate-900 dark:text-white text-right w-32 truncate">{currentUser.pfa}</span>
                 </div>
                 <div className="flex justify-between text-sm py-2">
                   <span className="text-slate-500 dark:text-slate-400">RSA Number</span>
                   <span className="font-medium text-slate-900 dark:text-white">{currentUser.rsaNumber}</span>
                 </div>
              </div>
           </div>

           {/* Attendance Card */}
           <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 mb-4">
                 <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                   <Clock size={20} />
                 </div>
                 <div>
                   <h3 className="font-bold text-slate-800 dark:text-white">Attendance</h3>
                   <p className="text-xs text-slate-500 dark:text-slate-400">Check in and check out</p>
                 </div>
              </div>
              
              <div className="space-y-4">
                 <div>
                   <p className="text-sm text-slate-500 mb-1">Today's Status</p>
                   {todayAttendance ? (
                     <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg">
                       <div>
                         <p className="text-sm font-medium text-slate-900 dark:text-white">
                           In: {new Date(todayAttendance.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                         </p>
                         {todayAttendance.checkOut && (
                           <p className="text-sm font-medium text-slate-900 dark:text-white">
                             Out: {new Date(todayAttendance.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                           </p>
                         )}
                       </div>
                       <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium rounded-full">
                         {todayAttendance.checkOut ? 'Completed' : 'Checked In'}
                       </span>
                     </div>
                   ) : (
                     <p className="text-sm font-medium text-slate-900 dark:text-white">Not checked in yet.</p>
                   )}
                 </div>

                 <div className="flex gap-2">
                   {!todayAttendance || (todayAttendance && todayAttendance.checkOut) ? (
                     <button 
                       onClick={handleCheckIn}
                       className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-bold transition text-sm"
                     >
                       Check In
                     </button>
                   ) : (
                     <button 
                       onClick={handleCheckOut}
                       className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-2 rounded-lg font-bold transition text-sm"
                     >
                       Check Out
                     </button>
                   )}
                 </div>
              </div>
           </div>

           {/* Early Wage Access Card */}
           <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 mb-4">
                 <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                   <Coins size={20} />
                 </div>
                 <div>
                   <h3 className="font-bold text-slate-800 dark:text-white">Early Wage Access</h3>
                   <p className="text-xs text-slate-500 dark:text-slate-400">Withdraw up to 50% early</p>
                 </div>
              </div>
              
              <div className="space-y-4">
                 <div>
                   <div className="flex justify-between text-sm mb-1">
                     <span className="text-slate-500 dark:text-slate-400">Expected Net Pay</span>
                     <span className="font-medium text-slate-900 dark:text-white">
                       {showBalances ? `₦${formatCurrency(expectedNetPay)}` : '****'}
                     </span>
                   </div>
                   <div className="flex justify-between text-sm mb-1">
                     <span className="text-slate-500 dark:text-slate-400">Amount Withdrawn</span>
                     <span className="font-medium text-red-600 dark:text-red-400">
                       {showBalances ? `-₦${formatCurrency(currentWithdrawn)}` : '****'}
                     </span>
                   </div>
                   <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-700 flex justify-between">
                     <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Final Salary (Payday)</span>
                     <span className="font-bold text-emerald-600 dark:text-emerald-400">
                       {showBalances ? `₦${formatCurrency(finalPayable)}` : '****'}
                     </span>
                   </div>
                 </div>

                 <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3">
                   <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Withdrawable Balance</p>
                   <p className="font-bold text-lg text-slate-900 dark:text-white">
                     {showBalances ? `₦${formatCurrency(remainingBalance)}` : '****'}
                   </p>
                 </div>

                 <button 
                   onClick={() => setShowEWAModal(true)}
                   disabled={remainingBalance <= 0}
                   className="w-full bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed py-2.5 rounded-lg font-bold transition flex items-center justify-center gap-2 text-sm"
                 >
                   Withdraw Funds <ArrowRight size={16} />
                 </button>

                 {((currentUser?.ewaHistory && currentUser.ewaHistory.length > 0) || (currentUser?.ewaRequests && currentUser.ewaRequests.length > 0)) && (
                   <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
                     <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Recent Requests</h4>
                     <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                       {currentUser?.ewaRequests?.map((req) => (
                         <div key={req.id} className="flex justify-between items-center text-sm p-2 bg-slate-50 dark:bg-slate-700/30 rounded">
                           <div>
                             <p className="font-medium text-slate-800 dark:text-slate-200">₦{formatCurrency(req.amount)}</p>
                             <p className="text-xs text-slate-500 dark:text-slate-500">{new Date(req.date).toLocaleDateString()}</p>
                           </div>
                           <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${req.status === 'Approved' ? 'text-emerald-600 bg-emerald-100' : req.status === 'Rejected' ? 'text-red-600 bg-red-100' : 'text-amber-600 bg-amber-100'}`}>{req.status}</span>
                         </div>
                       )).reverse()}
                       {currentUser?.ewaHistory?.map((entry, idx) => (
                         <div key={`hist-${idx}`} className="flex justify-between items-center text-sm p-2 bg-slate-50 dark:bg-slate-700/30 rounded">
                           <div>
                             <p className="font-medium text-slate-800 dark:text-slate-200">₦{formatCurrency(entry.amount)}</p>
                             <p className="text-xs text-slate-500 dark:text-slate-500">{new Date(entry.date).toLocaleDateString()}</p>
                           </div>
                           <span className="text-xs font-medium text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded-full">Approved</span>
                         </div>
                       )).reverse()}
                     </div>
                   </div>
                 )}
              </div>
           </div>
           
           <div className="bg-indigo-600 dark:bg-indigo-700 rounded-xl p-6 text-white shadow-lg">
              <h4 className="font-bold text-lg mb-2">Service Locator</h4>
              <p className="text-indigo-100 text-sm mb-4">
                Find nearby Banks, Tax Offices, and Hospitals to assist with your personal management.
              </p>
              <button 
                onClick={() => setShowServiceLocator(true)}
                className="w-full bg-white text-indigo-600 dark:text-indigo-700 font-bold py-2 rounded-lg hover:bg-indigo-50 transition shadow-sm"
              >
                Find Services
              </button>
           </div>
           
           <div className="bg-blue-600 dark:bg-blue-700 rounded-xl p-6 text-white shadow-lg">
              <h4 className="font-bold text-lg mb-2">Need Help?</h4>
              <p className="text-blue-100 text-sm mb-4">
                If you notice any discrepancies in your pay or tax calculations, please raise a ticket immediately.
              </p>
              <button 
                onClick={() => setShowIssueModal(true)}
                className="w-full bg-white text-blue-600 dark:text-blue-700 font-bold py-2 rounded-lg hover:bg-blue-50 transition"
              >
                Raise Ticket
              </button>
           </div>
        </div>
      </div>

      {/* Raise Issue Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-bold text-slate-900 dark:text-white">Report Payroll Issue</h3>
                 <button onClick={() => setShowIssueModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                   <X size={20} />
                 </button>
              </div>
              
              <div className="mb-4">
                 <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Issue Type</label>
                 <select 
                    className="w-full border dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg p-2"
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                 >
                    <option>Incorrect Salary Amount</option>
                    <option>Tax Deduction Error</option>
                    <option>Pension Not Remitted</option>
                    <option>Bank Transfer Issue</option>
                    <option>Other</option>
                 </select>
              </div>
              
              <div className="mb-4">
                 <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                 <textarea 
                   className="w-full border dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg p-3 h-32 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                   placeholder="Please describe the discrepancy..."
                   value={issueText}
                   onChange={(e) => setIssueText(e.target.value)}
                 ></textarea>
              </div>

              <div className="flex gap-3">
                 <button 
                   onClick={() => setShowIssueModal(false)}
                   className="flex-1 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={handleRaiseIssue}
                   className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center justify-center gap-2"
                 >
                   <Send size={16} /> Submit Report
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Early Wage Access Modal */}
      {showEWAModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-800 rounded-xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-lg font-bold text-slate-900 dark:text-white">Withdraw Funds</h3>
                 <button onClick={() => setShowEWAModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                   <X size={20} />
                 </button>
              </div>
              
              <div className="mb-6">
                 <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount to Withdraw (₦)</label>
                 <div className="relative">
                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₦</span>
                   <input 
                     type="number"
                     min="1000"
                     max={remainingBalance}
                     placeholder="e.g. 10000"
                     className="w-full pl-8 pr-4 py-3 border dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none text-lg font-medium"
                     value={ewaAmount}
                     onChange={(e) => setEwaAmount(e.target.value ? Number(e.target.value) : '')}
                   />
                 </div>
                 <p className="text-xs text-slate-500 mt-2">Available: ₦{formatCurrency(remainingBalance)}</p>
              </div>

              <div className="flex gap-3">
                 <button 
                   onClick={() => setShowEWAModal(false)}
                   className="flex-1 py-3 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={handleEWAWithdrawal}
                   disabled={!ewaAmount || Number(ewaAmount) <= 0 || Number(ewaAmount) > remainingBalance}
                   className="flex-1 py-3 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                   Confirm
                 </button>
              </div>
           </div>
        </div>
      )}
      
      {showServiceLocator && (
        <ServiceLocator onClose={() => setShowServiceLocator(false)} />
      )}
      
      <AIPayrollAssistant employees={employees} payrollRuns={payrollRuns} role="employee" currentEmployee={currentUser} />
    </div>
  );
};

export default EmployeePortal;