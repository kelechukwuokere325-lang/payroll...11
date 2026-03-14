import React, { useState, useRef, useEffect } from 'react';
import { Employee, PayrollRun, PayrollIssue } from '../types';
import { Download, AlertCircle, CheckCircle, Wallet, Calendar, ChevronRight, X, Lock, LogIn, LogOut, ScanFace, Camera, Loader2, UserCheck, HelpCircle, Send } from 'lucide-react';
import { generatePayslipPDF } from '../services/exportUtils';

interface EmployeePortalProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
  onRaiseIssue?: (issue: Omit<PayrollIssue, 'id' | 'status' | 'dateReported'>) => void;
}

const EmployeePortal: React.FC<EmployeePortalProps> = ({ employees, payrollRuns, onRaiseIssue }) => {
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
      <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-6">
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
                        placeholder="name@company.com"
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
                  <Lock size={12} /> Protected by PayPulse Security
               </div>
               <div className="bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg text-left">
                  <p className="font-bold mb-1 flex items-center gap-1"><HelpCircle size={10}/> Login Help:</p>
                  <ul className="list-disc list-inside space-y-1">
                      <li>Use your company email (e.g. <em>tola.a@company.com</em>)</li>
                      <li>For generated staff, use: <em>firstname.lastname[ID]@company.com</em></li>
                      <li>Example: <strong>musa.bello15@company.com</strong></li>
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

  return (
    <div className="p-6 h-screen overflow-y-auto bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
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
                  <span className="text-slate-400 text-sm font-medium">
                    {latestPay ? latestPay.month : 'No Data'}
                  </span>
                </div>
                <div className="mb-1 text-slate-500 dark:text-slate-400 text-sm">Net Pay</div>
                <div className="text-4xl font-bold text-slate-900 dark:text-white">
                  ₦{latestPay ? latestPay.entry.netPay.toLocaleString() : '0.00'}
                </div>
              </div>

              <div className="p-6 grid grid-cols-2 gap-y-4 gap-x-8">
                 <div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 uppercase font-semibold mb-1">Earnings</div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Basic</span>
                      <span className="font-medium dark:text-slate-200">₦{latestPay?.entry.basic.toLocaleString() || '0'}</span>
                    </div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Housing</span>
                      <span className="font-medium dark:text-slate-200">₦{latestPay?.entry.housing.toLocaleString() || '0'}</span>
                    </div>
                     <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Transport</span>
                      <span className="font-medium dark:text-slate-200">₦{latestPay?.entry.transport.toLocaleString() || '0'}</span>
                    </div>
                 </div>
                 <div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 uppercase font-semibold mb-1">Deductions</div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Tax (PAYE)</span>
                      <span className="font-medium text-red-600 dark:text-red-400">-₦{latestPay?.entry.taxPAYE.toLocaleString() || '0'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Pension</span>
                      <span className="font-medium text-red-600 dark:text-red-400">-₦{latestPay?.entry.pensionEmployee.toLocaleString() || '0'}</span>
                    </div>
                 </div>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 flex justify-between items-center">
                 <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                   <CheckCircle size={14} className="text-green-500" />
                   Paid to Savings Account •••• 4521
                 </div>
                 <button 
                    onClick={() => latestPay && downloadPayslip(latestPay)}
                    className="text-blue-600 dark:text-blue-400 text-sm font-bold flex items-center gap-1 hover:underline"
                 >
                   <Download size={16} /> Download PDF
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
                            <p className="text-xs text-slate-500 dark:text-slate-400">Processed on {new Date(item.dateCreated).toLocaleDateString()}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-6">
                          <div className="text-right">
                             <p className="font-bold text-slate-900 dark:text-white">₦{item.entry.netPay.toLocaleString()}</p>
                             <p className="text-xs text-green-600 dark:text-green-400 font-medium">Paid</p>
                          </div>
                          <button 
                            onClick={() => downloadPayslip(item)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            title="Download PDF"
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
    </div>
  );
};

export default EmployeePortal;