import React, { useState, useEffect, useMemo } from 'react';
import { PayrollRun, Employee, PayrollEntry } from '../types';
import { formatCurrency } from '../services/payrollUtils';
import { exportToCSV } from '../services/exportUtils';
import { 
  TrendingUp, Calendar, AlertTriangle, ArrowRight, Loader2, DollarSign, 
  PieChart as PieIcon, BarChart3, Users, Calculator, ShieldCheck, Download,
  Settings, CheckCircle2, ChevronRight, Activity, Percent
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Legend, ComposedChart, Line
} from 'recharts';

interface ForecastingProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
}

interface ForecastScenario {
  headcountGrowth: number;
  salaryIncreasePercent: number;
  overtimeFactor: number;
}

export const Forecasting: React.FC<ForecastingProps> = ({ employees, payrollRuns }) => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'simulations' | 'table'>('dashboard');
  
  // Scenario State
  const [scenario, setScenario] = useState<ForecastScenario>({
    headcountGrowth: 2,
    salaryIncreasePercent: 5,
    overtimeFactor: 1.1,
  });

  const [forecastMonths, setForecastMonths] = useState(6);
  const [isApproved, setIsApproved] = useState(false);
  
  // Extract base numbers from historical run (we'll just use the latest run or current employees)
  const baseMonthlyCost = useMemo(() => {
    let gross = 0;
    let paye = 0;
    let pension = 0;
    let net = 0;
    let ot = 0;
    const currentEmployees = employees.length;

    employees.forEach(emp => {
      const grossEmp = emp.basicSalary + emp.housingAllowance + emp.transportAllowance;
      const pensionEmp = (emp.basicSalary + emp.housingAllowance + emp.transportAllowance) * 0.08;
      const payeEmp = grossEmp * 0.15; // rough estimate
      
      gross += grossEmp;
      pension += pensionEmp;
      paye += payeEmp;
      net += (grossEmp - pensionEmp - payeEmp);
      ot += (emp.basicSalary * 0.05); // Estimate 5% overtime
    });

    return { gross, paye, pension, net, ot, count: currentEmployees };
  }, [employees]);

  // Generate projection data
  const projectionData = useMemo(() => {
    const data = [];
    let currentGross = baseMonthlyCost.gross;
    let currentPaye = baseMonthlyCost.paye;
    let currentPension = baseMonthlyCost.pension;
    let currentNet = baseMonthlyCost.net;
    let currentOT = baseMonthlyCost.ot;
    let currentCount = baseMonthlyCost.count;

    const startDate = new Date(2026, 5, 1); // June 2026

    for (let i = 0; i < forecastMonths; i++) {
      const monthDate = new Date(startDate);
      monthDate.setMonth(startDate.getMonth() + i);
      const monthName = monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      // Apply scenario factors
      const headcountMultiplier = 1 + (scenario.headcountGrowth / currentCount);
      const monthlySalaryIncrease = Math.pow(1 + (scenario.salaryIncreasePercent / 100), 1/12);
      
      currentCount += scenario.headcountGrowth;
      currentGross = (currentGross * headcountMultiplier) * monthlySalaryIncrease;
      currentPaye = (currentPaye * headcountMultiplier) * monthlySalaryIncrease;
      currentPension = (currentPension * headcountMultiplier) * monthlySalaryIncrease;
      currentOT = (currentOT * headcountMultiplier) * monthlySalaryIncrease * scenario.overtimeFactor;
      currentNet = currentGross - currentPaye - currentPension;

      data.push({
        id: monthName,
        month: monthName,
        employees: Math.round(currentCount),
        gross: currentGross,
        paye: currentPaye,
        pension: currentPension,
        net: currentNet,
        overtime: currentOT,
        growthCost: currentGross - baseMonthlyCost.gross, // vs base
      });
    }
    return data;
  }, [baseMonthlyCost, scenario, forecastMonths]);

  const handleApplyScenario = () => {
    setLoading(true);
    setIsApproved(false);
    setTimeout(() => {
      setLoading(false);
    }, 800);
  };

  const handleApprove = () => {
    setIsApproved(true);
  };

  const exportForecastTable = () => {
     const formattedData = projectionData.map(d => ({
        Period: d.month,
        Headcount: d.employees,
        'Gross Payroll (₦)': d.gross.toFixed(2),
        'PAYE Tax (₦)': d.paye.toFixed(2),
        'Pension (₦)': d.pension.toFixed(2),
        'Net Payout (₦)': d.net.toFixed(2),
        'Overtime (₦)': d.overtime.toFixed(2)
     }));
     exportToCSV(formattedData, 'Financial_Payroll_Forecast');
  };

  const nextMonth = projectionData[0] || baseMonthlyCost;
  const currentActualMonth = baseMonthlyCost;
  
  const calcPerc = (newVal: number, oldVal: number) => {
    if (!oldVal) return 0;
    return ((newVal - oldVal) / oldVal) * 100;
  };

  const grossIncrease = calcPerc(nextMonth.gross, currentActualMonth.gross);
  const payeIncrease = calcPerc(nextMonth.paye, currentActualMonth.paye);
  const pensionIncrease = calcPerc(nextMonth.pension, currentActualMonth.pension);

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-6 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Activity className="text-indigo-600 dark:text-indigo-400" />
              Financial Projection Module
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Enterprise forecasting, workforce cost modeling & scenario simulations.
            </p>
          </div>
          <div className="flex items-center gap-3">
             {isApproved && (
               <div className="px-3 py-1.5 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-bold rounded-full flex items-center gap-1.5 border border-green-200 dark:border-green-800/50">
                  <CheckCircle2 size={14} /> Forecast Locked
               </div>
             )}
             <button onClick={exportForecastTable} className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition flex items-center gap-2 shadow-sm">
               <Download size={16} /> Export Report
             </button>
             {!isApproved && (
               <button onClick={handleApprove} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-2 shadow-sm">
                 <ShieldCheck size={16} /> Approve Forecast
               </button>
             )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        
        {/* Module Navigation */}
        <div className="flex space-x-1 p-1 bg-slate-200 dark:bg-slate-800/80 rounded-lg w-full max-w-md">
          {['dashboard', 'simulations', 'table'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`flex-1 py-1.5 px-3 text-sm font-medium rounded-md capitalize transition-all ${
                activeTab === tab 
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-800 rounded-xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden group">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Projected Gross Payroll</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">₦{formatCurrency(nextMonth.gross)}</div>
                <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${grossIncrease > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                   {grossIncrease > 0 ? <TrendingUp size={12}/> : <ArrowRight size={12}/>}
                   {grossIncrease > 0 ? '+' : ''}{grossIncrease.toFixed(1)}% vs Current
                </div>
                <div className="absolute right-0 bottom-0 top-0 w-16 bg-gradient-to-l from-indigo-50 to-transparent dark:from-indigo-900/10 pointer-events-none opacity-0 group-hover:opacity-100 transition"></div>
              </div>
              
              <div className="bg-white dark:bg-slate-800 rounded-xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm relative">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Estimated PAYE Tax</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">₦{formatCurrency(nextMonth.paye)}</div>
                <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${payeIncrease > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                   {payeIncrease > 0 ? <TrendingUp size={12}/> : <ArrowRight size={12}/>}
                   {payeIncrease > 0 ? '+' : ''}{payeIncrease.toFixed(1)}% vs Current
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm relative">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Expected Pension Liability</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">₦{formatCurrency(nextMonth.pension)}</div>
                <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${pensionIncrease > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                   {pensionIncrease > 0 ? <TrendingUp size={12}/> : <ArrowRight size={12}/>}
                   {pensionIncrease > 0 ? '+' : ''}{pensionIncrease.toFixed(1)}% vs Current
                </div>
              </div>

              <div className="bg-indigo-600 dark:bg-indigo-700 rounded-xl p-5 border border-indigo-700 shadow-sm relative text-white">
                <div className="text-sm font-medium text-indigo-100 mb-1">Projected Net Payout</div>
                <div className="text-2xl font-bold">₦{formatCurrency(nextMonth.net)}</div>
                <div className="text-xs font-medium mt-2 text-indigo-200 flex items-center gap-1">
                   <Users size={12}/> Forecasted Headcount: {nextMonth.employees}
                </div>
              </div>
            </div>

            {/* Main Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="font-bold text-slate-800 dark:text-white mb-6">Payroll Expense Trajectory (Next {forecastMonths} Months)</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={projectionData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis yAxisId="left" tickFormatter={(v) => `₦${(v/1000000).toFixed(1)}M`} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <Tooltip 
                        formatter={(value: number, name: string) => [
                          name === 'Headcount' ? value : `₦${formatCurrency(value)}`, 
                          name
                        ]}
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Legend />
                      <Bar yAxisId="left" dataKey="gross" name="Gross Payroll" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      <Line yAxisId="right" type="monotone" dataKey="employees" name="Headcount" stroke="#f59e0b" strokeWidth={3} dot={{r: 4}} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                   <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                     <AlertTriangle size={18} className="text-amber-500" />
                     Smart AI Forecast Insights
                   </h3>
                   <ul className="space-y-4">
                     <li className="flex items-start gap-3">
                        <div className="p-1.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-lg mt-0.5"><TrendingUp size={14}/></div>
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Payroll expenses increasing</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Projected to rise by {grossIncrease.toFixed(1)}% next month due to programmed headcount growth.</p>
                        </div>
                     </li>
                     <li className="flex items-start gap-3">
                        <div className="p-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg mt-0.5"><ShieldCheck size={14}/></div>
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Pension liability warning</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Pension obligations expected to hit ₦{formatCurrency(projectionData[projectionData.length-1].pension)} by end of period.</p>
                        </div>
                     </li>
                     <li className="flex items-start gap-3">
                        <div className="p-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-lg mt-0.5"><DollarSign size={14}/></div>
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Cost Optimization</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Reducing systematic overtime by 15% could save ₦{formatCurrency(nextMonth.overtime * 0.15)} monthly.</p>
                        </div>
                     </li>
                   </ul>
                </div>
                
                <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-lg text-white">
                   <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                     Budget Monitoring Alert
                   </h3>
                   <p className="text-sm text-slate-400 mb-4">Real-time surveillance on financial trajectories.</p>
                   
                   {grossIncrease > 5 ? (
                     <div className="bg-rose-500/20 border border-rose-500/50 rounded-lg p-3 flex gap-3">
                        <AlertTriangle className="text-rose-400 shrink-0" size={20} />
                        <div className="text-sm">
                           <strong className="text-rose-300 block mb-1">Excessive Growth Detected</strong>
                           <span className="text-rose-200/80">Projected costs exceed standard 5% quarterly variance threshold. Review hiring velocity.</span>
                        </div>
                     </div>
                   ) : (
                     <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-lg p-3 flex gap-3">
                        <CheckCircle2 className="text-emerald-400 shrink-0" size={20} />
                        <div className="text-sm">
                           <strong className="text-emerald-300 block mb-1">Growth Within Limits</strong>
                           <span className="text-emerald-200/80">Projected payroll expansion aligns with corporate financial thresholds.</span>
                        </div>
                     </div>
                   )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'simulations' && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm animate-in fade-in">
             <div className="mb-6">
               <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                 <Calculator className="text-indigo-600" /> Scenario Simulation Engine
               </h2>
               <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Model workforce changes and financial events to instantly see their impact on corporate cash flow.</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                   <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-xl border border-slate-200 dark:border-slate-700">
                     <h3 className="font-bold text-slate-800 dark:text-white mb-4">Workforce Variables</h3>
                     
                     <div className="space-y-4">
                       <div>
                         <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Target Monthly Hiring Rate (Net New Employees)</label>
                         <div className="flex items-center gap-3">
                           <input 
                             type="range" min="-10" max="25" step="1"
                             value={scenario.headcountGrowth}
                             onChange={(e) => setScenario({...scenario, headcountGrowth: parseInt(e.target.value)})}
                             className="flex-1 accent-indigo-600"
                           />
                           <span className="w-12 text-right font-mono text-sm bg-white dark:bg-slate-800 p-1 rounded border border-slate-200 dark:border-slate-700">{scenario.headcountGrowth}</span>
                         </div>
                       </div>
                       
                       <div>
                         <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Annual Salary Inflation / Increment (%)</label>
                         <div className="flex items-center gap-3">
                           <input 
                             type="range" min="0" max="20" step="0.5"
                             value={scenario.salaryIncreasePercent}
                             onChange={(e) => setScenario({...scenario, salaryIncreasePercent: parseFloat(e.target.value)})}
                             className="flex-1 accent-indigo-600"
                           />
                           <span className="w-12 text-right font-mono text-sm bg-white dark:bg-slate-800 p-1 rounded border border-slate-200 dark:border-slate-700">{scenario.salaryIncreasePercent}%</span>
                         </div>
                       </div>

                       <div>
                         <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Overtime & Variable Growth Multiplier</label>
                         <div className="flex items-center gap-3">
                           <input 
                             type="range" min="0.5" max="2" step="0.1"
                             value={scenario.overtimeFactor}
                             onChange={(e) => setScenario({...scenario, overtimeFactor: parseFloat(e.target.value)})}
                             className="flex-1 accent-indigo-600"
                           />
                           <span className="w-12 text-right font-mono text-sm bg-white dark:bg-slate-800 p-1 rounded border border-slate-200 dark:border-slate-700">{scenario.overtimeFactor}x</span>
                         </div>
                       </div>
                       
                       <div>
                         <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Forecast Horizon</label>
                         <select 
                            value={forecastMonths}
                            onChange={(e) => setForecastMonths(parseInt(e.target.value))}
                            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                         >
                            <option value={3}>Next 1 Quarter (3 Months)</option>
                            <option value={6}>Next 2 Quarters (6 Months)</option>
                            <option value={12}>Next 1 Year (12 Months)</option>
                         </select>
                       </div>
                     </div>
                     
                     <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <button 
                          onClick={handleApplyScenario}
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition flex items-center justify-center gap-2"
                        >
                          {loading ? <Loader2 className="animate-spin" size={18} /> : <Activity size={18} />}
                          Run AI Simulation
                        </button>
                     </div>
                   </div>
                </div>

                <div>
                   <h3 className="font-bold text-slate-800 dark:text-white mb-4">Simulation Impact (End of Period: {projectionData[projectionData.length-1].month})</h3>
                   <div className="space-y-3">
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-lg flex justify-between items-center border border-slate-100 dark:border-slate-800">
                        <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">End Period Headcount</span>
                        <span className="text-lg font-bold text-slate-900 dark:text-white">{projectionData[projectionData.length-1].employees}</span>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-lg flex justify-between items-center border border-slate-100 dark:border-slate-800">
                        <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">End Period Gross Payroll</span>
                        <span className="text-lg font-bold text-slate-900 dark:text-white text-right">
                           ₦{formatCurrency(projectionData[projectionData.length-1].gross)}
                           <div className="text-xs text-rose-500 font-medium">+{calcPerc(projectionData[projectionData.length-1].gross, baseMonthlyCost.gross).toFixed(1)}% vs Current</div>
                        </span>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-lg flex justify-between items-center border border-slate-100 dark:border-slate-800">
                        <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">Total Additional Capital Required</span>
                        <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400 text-right">
                           ₦{formatCurrency(projectionData.reduce((acc, curr) => acc + curr.growthCost, 0))}
                           <div className="text-xs text-slate-500 font-medium">Cumulative variance over {forecastMonths} mos</div>
                        </span>
                      </div>
                   </div>
                   
                   <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-900/50">
                      <h4 className="text-sm font-bold text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2">
                        <PieIcon size={16} /> Asset & Liability Shift
                      </h4>
                      <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                        Based on your {scenario.headcountGrowth > 0 ? 'expansion' : 'contraction'} model of {scenario.headcountGrowth} employees/mo, statutory obligations (PAYE & Pension) will escalate. Ensure treasury maintains a liquidity buffer of at least ₦{formatCurrency(projectionData[projectionData.length-1].gross * 1.5)} for stable cash flow reserves.
                      </p>
                   </div>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'table' && (
          <div className="bg-white dark:bg-slate-800 p-0 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden animate-in fade-in">
             <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <h3 className="font-bold text-slate-800 dark:text-white">Detailed Period Projection Ledger</h3>
                <button onClick={exportForecastTable} className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline flex items-center gap-1">
                  Export CSV <ChevronRight size={14} />
                </button>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-sm">
                   <thead>
                     <tr className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 font-medium">
                       <th className="px-4 py-3 text-left">Forecast Period</th>
                       <th className="px-4 py-3 text-right">Employees</th>
                       <th className="px-4 py-3 text-right">Gross Payroll</th>
                       <th className="px-4 py-3 text-right">Est. PAYE Tax</th>
                       <th className="px-4 py-3 text-right">Est. Pension</th>
                       <th className="px-4 py-3 text-right text-indigo-600 dark:text-indigo-400">Net Payout</th>
                       <th className="px-4 py-3 text-right text-amber-600 dark:text-amber-500">Predicted Growth (vs Base)</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80">
                     {projectionData.map((row) => (
                       <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                         <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{row.month}</td>
                         <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">{row.employees}</td>
                         <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300">₦{formatCurrency(row.gross)}</td>
                         <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">₦{formatCurrency(row.paye)}</td>
                         <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">₦{formatCurrency(row.pension)}</td>
                         <td className="px-4 py-3 text-right font-bold text-indigo-600 dark:text-indigo-400">₦{formatCurrency(row.net)}</td>
                         <td className="px-4 py-3 text-right font-medium text-amber-600 dark:text-amber-500">
                           {row.growthCost > 0 ? '+' : ''}₦{formatCurrency(row.growthCost)}
                         </td>
                       </tr>
                     ))}
                   </tbody>
                </table>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Forecasting;
