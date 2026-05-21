import React, { useState } from 'react';
import { ShieldCheck, Zap, Users, Play, ArrowRight, Target, UserCircle, X, LogIn } from 'lucide-react';

interface LandingPageProps {
  onSelectMode: (mode: 'admin' | 'employee' | 'onboarding') => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onSelectMode }) => {
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleHRLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app this would call an authentication service
    if (email === 'hr@nexa.com' && password === 'hr123') {
      onSelectMode('admin');
    } else if (email && password) {
      setError('Invalid email or password');
    } else {
       setError('Please enter email and password');
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center pt-20 pb-16 px-4 font-sans overflow-y-auto">
      
      {/* Top Banner & App Selection */}
      <div className="w-full max-w-5xl flex flex-col items-center mb-24">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-12">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-3xl flex items-center justify-center shadow-xl shadow-emerald-500/20 mb-6">
            <Zap size={40} className="text-white fill-white" />
          </div>
          <div className="flex flex-col items-center">
            <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight">
              <span className="text-slate-900">Pay</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-500">Nexus</span>
            </h1>
            <p className="mt-3 text-sm md:text-base font-medium tracking-widest text-slate-400 uppercase flex items-center gap-3">
              <span className="w-8 h-px bg-slate-200"></span>
              By Nexa Industries
              <span className="w-8 h-px bg-slate-200"></span>
            </p>
          </div>
        </div>

        {/* Portal Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
          <button 
            onClick={() => setShowAdminLogin(true)}
            className="group text-left bg-white border border-slate-200 rounded-3xl p-8 hover:bg-slate-50 hover:border-slate-300 transition-all duration-300 shadow-sm hover:shadow"
          >
            <div className="w-14 h-14 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 mb-6 group-hover:scale-110 transition-transform">
              <Users size={28} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">HR & Payroll Admin</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              Access the full administrative suite. Manage employees, run payroll, and review reports.
            </p>
          </button>

          <button 
            onClick={() => onSelectMode('employee')}
            className="group text-left bg-white border border-slate-200 rounded-3xl p-8 hover:bg-slate-50 hover:border-slate-300 transition-all duration-300 shadow-sm hover:shadow"
          >
            <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 mb-6 group-hover:scale-110 transition-transform">
              <UserCircle size={28} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Employee Portal</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              View your payslips, manage your profile, report issues, and enroll biometrics.
            </p>
          </button>
        </div>
      </div>

      <div className="w-full max-w-5xl border-t border-slate-100 pt-16 flex flex-col items-center">
        {/* Top Banner Pill */}
        <div className="mb-8 border border-slate-200 rounded-full px-4 py-1.5 text-sm font-medium text-slate-600 shadow-sm flex items-center gap-2 cursor-pointer hover:bg-slate-50 transition-colors">
          <span>Replace 10 separate HR & finance apps today!</span>
        </div>

        {/* Trust Badge */}
        <div className="mb-10 border border-slate-200 rounded-full p-1.5 pr-6 flex items-center gap-4 shadow-sm bg-white">
          <div className="flex -space-x-2 pl-1">
             <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-white flex items-center justify-center overflow-hidden">
               <img src="https://i.pravatar.cc/100?img=33" alt="User" />
             </div>
             <div className="w-8 h-8 rounded-full bg-emerald-100 border-2 border-white flex items-center justify-center overflow-hidden">
               <img src="https://i.pravatar.cc/100?img=47" alt="User" />
             </div>
             <div className="w-8 h-8 rounded-full bg-purple-100 border-2 border-white flex items-center justify-center overflow-hidden">
               <img src="https://i.pravatar.cc/100?img=12" alt="User" />
             </div>
             <div className="w-8 h-8 rounded-full bg-amber-100 border-2 border-white flex items-center justify-center overflow-hidden">
               <img src="https://i.pravatar.cc/100?img=32" alt="User" />
             </div>
          </div>
          <span className="text-sm text-slate-600 font-medium">Trusted by founders, creators, business owners, and teams from startup to enterprise.</span>
        </div>

        {/* Main Content */}
        <div className="max-w-5xl text-center mb-10">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-[#1a1a1a] leading-tight mb-8">
            Run Your Entire Business Payroll <br className="hidden lg:block"/> from one intelligent dashboard.
          </h1>
          <p className="text-lg md:text-xl text-slate-500 max-w-3xl mx-auto leading-relaxed">
            Salaries, taxes, pensions, compliance, performance, and employee portals all in one powerful platform built for modern Nigerian businesses.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-24 justify-center">
          <button 
            onClick={() => onSelectMode('onboarding')}
            className="bg-[#0b9c73] hover:bg-[#098360] text-white px-8 py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-500/20"
          >
            Start for free <ArrowRight size={20} />
          </button>
        </div>

        {/* Value Props / Visuals */}
        <div className="w-full max-w-5xl rounded-3xl bg-slate-50 border border-slate-100 p-10 flex flex-col items-center">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-10 w-full">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center transform transition-transform hover:-translate-y-1">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <ShieldCheck size={24} />
                </div>
                <h3 className="font-bold text-lg mb-2 text-[#1a1a1a]">Automated Compliance</h3>
                <p className="text-slate-500 text-sm leading-relaxed">PITA tax calculations, automated pension remittances, and real-time ghost worker detection.</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center transform transition-transform hover:-translate-y-1">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Users size={24} />
                </div>
                <h3 className="font-bold text-lg mb-2 text-[#1a1a1a]">Smart HR & Portals</h3>
                <p className="text-slate-500 text-sm leading-relaxed">Secure employee portal with Face ID verification, self-service payslips, and issue tracking.</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center transform transition-transform hover:-translate-y-1">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Target size={24} />
                </div>
                <h3 className="font-bold text-lg mb-2 text-[#1a1a1a]">AI-Powered Insights</h3>
                <p className="text-slate-500 text-sm leading-relaxed">Predict future payroll costs and analyze anomalies with our integrated Gemini AI auditor.</p>
              </div>
           </div>
        </div>
      </div>
      
      {showAdminLogin && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative border border-slate-200">
            <button 
              onClick={() => setShowAdminLogin(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={20} />
            </button>
            
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center text-teal-600">
                <ShieldCheck size={32} />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-center text-slate-900 mb-2">HR Portal Login</h2>
            <p className="text-center text-slate-500 mb-8 max-w-[280px] mx-auto">Enter your credentials to access the HR and Payroll suite.</p>
            
            {error && (
              <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl mb-6 text-center">
                {error}
              </div>
            )}
            
            <form onSubmit={handleHRLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 outline-none transition-all placeholder:text-slate-400"
                  placeholder="hr@nexa.com"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 outline-none transition-all placeholder:text-slate-400"
                  placeholder="••••••••"
                  required
                />
                <div className="text-xs text-slate-400 mt-2 text-right">
                  Demo credentials: hr@nexa.com / hr123
                </div>
              </div>
              
              <button 
                type="submit"
                className="w-full bg-[#0b9c73] hover:bg-[#098360] text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all mt-4"
              >
                Sign In to HR Portal <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default LandingPage;
