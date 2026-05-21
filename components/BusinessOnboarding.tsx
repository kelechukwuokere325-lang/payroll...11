import React, { useState, useEffect } from 'react';
import { 
  Building, Lock, ShieldCheck, Users, Calculator, CheckCircle, 
  ArrowRight, ArrowLeft, Building2, Briefcase, ChevronRight, Upload,
  CreditCard, Loader2
} from 'lucide-react';

interface BusinessOnboardingProps {
  onComplete: () => void;
  onCancel: () => void;
}

const STEPS = [
  { id: 'business', title: 'Registration', icon: <Building size={18} /> },
  { id: 'admin', title: 'Admin Setup', icon: <Lock size={18} /> },
  { id: 'verification', title: 'Verification', icon: <ShieldCheck size={18} /> },
  { id: 'employees', title: 'Employees', icon: <Users size={18} /> },
  { id: 'payroll', title: 'Payroll Config', icon: <Calculator size={18} /> },
  { id: 'billing', title: 'Subscription', icon: <CreditCard size={18} /> }
];

const BusinessOnboarding: React.FC<BusinessOnboardingProps> = ({ onComplete, onCancel }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processMessage, setProcessMessage] = useState('');
  const [showApproval, setShowApproval] = useState(false);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(s => s + 1);
    } else {
      finishOnboarding();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(s => s - 1);
    } else {
      onCancel();
    }
  };

  const finishOnboarding = () => {
    setIsProcessing(true);
    setProcessMessage('Running compliance & security checks...');
    
    // Simulate complex background verification
    setTimeout(() => {
      setProcessMessage('Validating RC Number & TIN...');
      setTimeout(() => {
        setProcessMessage('Securing platform & encrypting data...');
        setTimeout(() => {
          setIsProcessing(false);
          setShowApproval(true);
        }, 1500);
      }, 1500);
    }, 1500);
  };

  const completeOnboarding = () => {
    onComplete();
  };

  if (showApproval) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 md:p-12 max-w-lg w-full text-center shadow-xl border border-slate-100">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-emerald-600" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-4">You're All Set!</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            Your business account has been successfully verified, secured, and customized. You can now start managing employees and running payroll on PayNexus.
          </p>
          <button 
            onClick={completeOnboarding}
            className="w-full bg-[#0b9c73] hover:bg-[#098360] text-white py-4 rounded-xl font-bold text-lg transition-colors shadow-lg shadow-emerald-500/20"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (isProcessing) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-10 max-w-sm w-full text-center shadow-lg border border-slate-100 flex flex-col items-center">
          <Loader2 size={48} className="text-[#0b9c73] animate-spin mb-6" />
          <h3 className="text-xl font-bold text-slate-900 mb-2">Finalizing Setup</h3>
          <p className="text-slate-500">{processMessage}</p>
        </div>
      </div>
    );
  }

  const StepIndicator = () => (
    <div className="hidden md:flex flex-col w-64 lg:w-80 shrink-0 border-r border-slate-200 bg-slate-50/50 p-8 h-full">
      <div className="mb-10 cursor-pointer" onClick={onCancel}>
        <h1 className="text-2xl font-extrabold tracking-tight">
          <span className="text-slate-900">Pay</span>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-500">Nexus</span>
        </h1>
      </div>
      <div className="space-y-6">
        {STEPS.map((step, idx) => (
          <div key={step.id} className={`flex items-center gap-4 ${idx === currentStep ? 'opacity-100' : 'opacity-40'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              idx < currentStep 
                ? 'bg-[#0b9c73] text-white' 
                : idx === currentStep 
                  ? 'bg-white border-2 border-[#0b9c73] text-[#0b9c73] shadow-sm'
                  : 'bg-slate-200 text-slate-500'
            }`}>
              {idx < currentStep ? <CheckCircle size={18} /> : step.icon}
            </div>
            <div>
              <p className={`text-sm font-bold ${idx === currentStep ? 'text-slate-900' : 'text-slate-500'}`}>
                {step.title}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row overflow-hidden">
      <StepIndicator />
      
      {/* Mobile Header indicator */}
      <div className="md:hidden bg-slate-50 border-b border-slate-200 p-4">
        <div className="flex items-center justify-between">
            <h1 className="text-xl font-extrabold tracking-tight" onClick={onCancel}>
              <span className="text-slate-900">Pay</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-500">Nexus</span>
            </h1>
            <div className="text-sm font-bold text-slate-500">
              Step {currentStep + 1} of {STEPS.length}
            </div>
        </div>
        <div className="flex mt-4 gap-1">
          {STEPS.map((_, idx) => (
            <div key={idx} className={`h-1.5 flex-1 rounded-full ${idx <= currentStep ? 'bg-[#0b9c73]' : 'bg-slate-200'}`} />
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
        <div className="flex-1 max-w-3xl w-full mx-auto p-6 md:p-12 lg:p-16">
          
          <button onClick={handleBack} className="flex items-center text-slate-400 hover:text-slate-600 mb-8 transition-colors text-sm font-medium">
            <ArrowLeft size={16} className="mr-2" /> Back
          </button>
          
          {currentStep === 0 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Business Registration</h2>
              <p className="text-slate-500 mb-8">Tell us about your organization to get started.</p>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Company Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400">
                      <Building2 size={24} />
                    </div>
                    <button className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                      Upload Logo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Business Name</label>
                    <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none" placeholder="e.g. Nexa Industries Ltd" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Business Type</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none">
                      <option>Private Limited Company (LTD)</option>
                      <option>Public Limited Company (PLC)</option>
                      <option>Partnership</option>
                      <option>Sole Proprietorship</option>
                      <option>NGO / Non-Profit</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">RC / Reg Number</label>
                    <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none" placeholder="RC-1234567" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Tax ID Number (TIN)</label>
                    <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none" placeholder="12345678-0001" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Business Address</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none mb-4" placeholder="123 Example Street, Lagos" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Official Email</label>
                    <input type="email" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none" placeholder="contact@example.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Official Phone Number</label>
                    <input type="tel" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none" placeholder="+234 800 000 0000" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Industry</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none">
                      <option>Technology</option>
                      <option>Manufacturing</option>
                      <option>Finance</option>
                      <option>Healthcare</option>
                      <option>Retail</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">No. of Employees</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] focus:ring-2 focus:ring-[#0b9c73]/20 bg-slate-50 focus:bg-white transition-all outline-none">
                      <option>1 - 10</option>
                      <option>11 - 50</option>
                      <option>51 - 200</option>
                      <option>201 - 500</option>
                      <option>500+</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Admin Account Setup</h2>
              <p className="text-slate-500 mb-8">Create the primary super-admin account for your business.</p>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Full Name</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Admin Email</label>
                  <input type="email" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none" placeholder="admin@example.com" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Secure Password</label>
                  <input type="password" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none" placeholder="••••••••" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Assign Role</label>
                  <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none">
                    <option>Business Owner / Super Admin</option>
                    <option>HR Manager</option>
                    <option>Payroll Manager</option>
                  </select>
                </div>
                
                <div className="p-5 border border-emerald-100 rounded-2xl bg-emerald-50/50 mt-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mr-4 -mt-4 text-emerald-100"><Lock size={80} /></div>
                  <h3 className="font-bold text-emerald-800 flex items-center gap-2 mb-2 relative z-10">
                    <ShieldCheck size={20} className="text-emerald-500" /> Enable Two-Factor Auth (2FA)
                  </h3>
                  <p className="text-sm text-emerald-700 mb-4 relative z-10 max-w-[80%]">Secure your payroll data with SMS or Authenticator app verification.</p>
                  <button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 font-semibold text-sm transition-colors relative z-10">
                    Configure 2FA
                  </button>
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Business Verification</h2>
              <p className="text-slate-500 mb-8">Upload documents to verify your business and comply with regulations.</p>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Director's BVN or NIN</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none" placeholder="11 digit number" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 hover:border-[#0b9c73] hover:bg-[#0b9c73]/5 transition-colors cursor-pointer group flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 bg-slate-100 group-hover:bg-white rounded-full flex items-center justify-center mb-3 transition-colors">
                      <Upload className="text-slate-500 group-hover:text-[#0b9c73]" size={20} />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-1 text-sm">CAC Certificate</h3>
                    <p className="text-xs text-slate-500">PDF, JPG, or PNG</p>
                  </div>

                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 hover:border-[#0b9c73] hover:bg-[#0b9c73]/5 transition-colors cursor-pointer group flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 bg-slate-100 group-hover:bg-white rounded-full flex items-center justify-center mb-3 transition-colors">
                      <Upload className="text-slate-500 group-hover:text-[#0b9c73]" size={20} />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-1 text-sm">Valid ID Document</h3>
                    <p className="text-xs text-slate-500">NIN Slip, Passport, or DL</p>
                  </div>
                </div>
                
                <div className="p-5 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex-1 w-full">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Verify Phone Number</label>
                    <div className="flex gap-2">
                       <input type="text" className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none" placeholder="Enter OTP sent to phone" />
                       <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-medium hover:bg-slate-200">Send OTP</button>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 mt-6 flex items-start gap-4">
                  <div className="text-amber-500 mt-1"><ShieldCheck size={24} /></div>
                  <div>
                    <h3 className="font-bold text-slate-900">Automated Fraud Detection Active</h3>
                    <p className="text-sm text-slate-500 mt-1">Our AI compliance system automatically checks for duplicate businesses, fake documents, and validates BVN/NIN with the central registry.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Employee Setup</h2>
              <p className="text-slate-500 mb-8">How would you like to initially add your employees?</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="border border-slate-200 p-6 rounded-2xl hover:border-[#0b9c73] hover:shadow-md cursor-pointer transition-all">
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
                    <Building2 size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">CSV / Excel Upload</h3>
                  <p className="text-slate-500 text-sm">Download our template and upload your entire team in one click.</p>
                </div>
                
                <div className="border border-[#0b9c73] bg-[#0b9c73]/5 p-6 rounded-2xl cursor-pointer transition-all relative overflow-hidden">
                  <div className="absolute top-4 right-4 text-[#0b9c73]"><CheckCircle size={20} /></div>
                  <div className="w-12 h-12 bg-emerald-100 text-[#0b9c73] rounded-full flex items-center justify-center mb-4">
                    <Users size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Manual Setup</h3>
                  <p className="text-slate-500 text-sm">I'll add them one by one through the dashboard later.</p>
                </div>
              </div>

              <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex items-start gap-4">
                <div className="text-blue-500 mt-1"><Users size={24} /></div>
                <div>
                  <h3 className="font-bold text-blue-900">Employee Self-Service included</h3>
                  <p className="text-sm text-blue-700 mt-1 mb-3">All employees get access to their personal portal for payslips and biometric setup.</p>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-blue-600" />
                    <span className="text-sm font-medium text-blue-900">Auto-send welcome emails with portal access links</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Payroll Configuration</h2>
              <p className="text-slate-500 mb-8">Set up your company's standard payroll rules.</p>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Default Payment Schedule</label>
                  <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0b9c73] outline-none">
                    <option>Monthly (e.g. 25th of month)</option>
                    <option>Bi-Weekly</option>
                    <option>Weekly</option>
                  </select>
                </div>
                
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Calculator size={18} /> Default Compliance Rules</h3>
                  
                  <div className="space-y-4">
                    <label className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100 cursor-pointer">
                      <div>
                        <p className="font-bold text-slate-800">PAYE Tax Deductions</p>
                        <p className="text-xs text-slate-500">Automatically calculate and deduct state taxes</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 text-[#0b9c73] rounded border-slate-300" />
                    </label>
                    
                    <label className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100 cursor-pointer">
                      <div>
                        <p className="font-bold text-slate-800">Pension Deductions (PENCOM)</p>
                        <p className="text-xs text-slate-500">8% Employee, 10% Employer match</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 text-[#0b9c73] rounded border-slate-300" />
                    </label>
                  </div>
                </div>

                <div className="bg-[#0b9c73]/5 border border-[#0b9c73]/20 rounded-2xl p-6">
                  <h3 className="font-bold text-[#0b9c73] mb-2 text-lg">Early Wage Access (EWA)</h3>
                  <p className="text-sm text-slate-600 mb-4">Allow employees to withdraw a portion of their earned salary before payday.</p>
                  
                  <label className="flex items-center justify-between p-3 bg-white rounded-xl border border-[#0b9c73]/20 cursor-pointer">
                    <div>
                      <p className="font-bold text-slate-800">Enable EWA Feature</p>
                      <p className="text-xs text-[#0b9c73]">Requires HR approval per request</p>
                    </div>
                    <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                      <input type="checkbox" defaultChecked name="toggle" id="toggle" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-[#0b9c73] right-0 translate-x-full" />
                      <label htmlFor="toggle" className="toggle-label block overflow-hidden h-6 rounded-full bg-[#0b9c73] cursor-pointer"></label>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Subscription & Billing</h2>
              <p className="text-slate-500 mb-8">Simple, transparent transaction-based pricing.</p>

              <div className="border-2 border-[#0b9c73] bg-[#0b9c73]/5 p-8 rounded-3xl relative shadow-lg mb-8 max-w-2xl mx-auto text-center">
                <div className="absolute top-0 right-0 bg-[#0b9c73] text-white text-xs font-bold px-4 py-1.5 rounded-bl-xl rounded-tr-xl">PAY AS YOU GO</div>
                
                <h3 className="font-bold text-2xl mb-2 text-slate-800">Standard Rate</h3>
                <div className="flex items-end justify-center gap-1 mb-6">
                  <span className="text-5xl font-black text-[#0b9c73]">0.5%</span>
                  <span className="text-slate-500 font-medium pb-1">per transaction</span>
                </div>
                
                <div className="bg-white rounded-2xl p-6 border border-[#0b9c73]/20 mb-6 text-left shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600 mt-1">
                      <ShieldCheck size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1">Customer Service Bonus</h4>
                      <p className="text-slate-600 text-sm">
                        As a courtesy for our customers, the <strong>first 3 transactions every day are completely free</strong>. 
                        No amount will be collected.
                      </p>
                    </div>
                  </div>
                </div>

                <ul className="space-y-4 text-sm text-slate-700 font-medium text-left max-w-md mx-auto">
                  <li className="flex items-center gap-3"><div className="bg-emerald-100 p-1 rounded-full"><CheckCircle size={14} className="text-emerald-600" /></div> Unlimited Employees</li>
                  <li className="flex items-center gap-3"><div className="bg-emerald-100 p-1 rounded-full"><CheckCircle size={14} className="text-emerald-600" /></div> Full Payroll Processing & Tax Calc</li>
                  <li className="flex items-center gap-3"><div className="bg-emerald-100 p-1 rounded-full"><CheckCircle size={14} className="text-emerald-600" /></div> EWA, Loans & Gemini AI Audits</li>
                </ul>
              </div>
              
              <div className="bg-slate-50 p-4 rounded-xl text-center text-sm text-slate-500 border border-slate-200">
                Billing happens securely via Paystack. Your daily free transaction count resets at midnight.
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="bg-white border-t border-slate-200 p-6 flex justify-between items-center sticky bottom-0 z-10 w-full max-w-3xl mx-auto">
          <button onClick={onCancel} className="text-slate-500 font-medium hover:text-slate-900 transition-colors">
            Cancel
          </button>
          
          <button 
            onClick={handleNext} 
            className="bg-[#0b9c73] hover:bg-[#098360] text-white px-8 py-3.5 rounded-xl font-bold flex items-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
          >
            {currentStep === STEPS.length - 1 ? 'Complete Setup' : 'Continue'} <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default BusinessOnboarding;
