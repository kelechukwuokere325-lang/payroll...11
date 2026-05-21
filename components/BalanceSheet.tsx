import React, { useState, useMemo } from 'react';
import { 
  Building2, Landmark, TrendingUp, TrendingDown, FileText, 
  Download, Filter, ChevronRight, ChevronDown, Activity, 
  PieChart, BarChart3, AlertCircle, DollarSign, Wallet
} from 'lucide-react';
import { PayrollRun, Employee } from '../types';
import { formatCurrency } from '../services/payrollUtils';
import { exportToCSV } from '../services/exportUtils';

interface BalanceSheetProps {
  payrollRuns: PayrollRun[];
  employees: Employee[];
}

interface FinancialCategory {
  id: string;
  name: string;
  currentValue: number;
  previousValue: number;
  subcategories?: FinancialCategory[];
  isExpanded?: boolean;
}

export const BalanceSheet: React.FC<BalanceSheetProps> = ({ payrollRuns, employees }) => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>('Q2 2026');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['assets', 'liabilities']));

  // Dummy data generation based on selected period representing the balance sheet
  const balanceSheetData: FinancialCategory[] = [
    {
      id: 'assets',
      name: 'Assets',
      currentValue: 125000000,
      previousValue: 118000000,
      subcategories: [
        { id: 'a1', name: 'Cash & Bank Balances', currentValue: 85000000, previousValue: 80000000 },
        { id: 'a2', name: 'Payroll Reserve Funds', currentValue: 35000000, previousValue: 35000000 },
        { id: 'a3', name: 'Salary Advance Recoverables', currentValue: 3500000, previousValue: 2000000 },
        { id: 'a4', name: 'Employee Loan Receivables', currentValue: 1500000, previousValue: 1000000 },
      ]
    },
    {
      id: 'liabilities',
      name: 'Liabilities',
      currentValue: 42000000,
      previousValue: 38000000,
      subcategories: [
        { id: 'l1', name: 'Salaries Payable', currentValue: 28000000, previousValue: 25000000 },
        { id: 'l2', name: 'PAYE Tax Payable', currentValue: 6500000, previousValue: 6000000 },
        { id: 'l3', name: 'Pension Contributions Payable', currentValue: 5500000, previousValue: 5000000 },
        { id: 'l4', name: 'NHF Contributions Payable', currentValue: 1200000, previousValue: 1100000 },
        { id: 'l5', name: 'Outstanding Bonuses', currentValue: 800000, previousValue: 900000 },
      ]
    },
    {
      id: 'equity',
      name: 'Equity / Net Position',
      currentValue: 83000000,
      previousValue: 80000000,
      subcategories: [
        { id: 'e1', name: 'Retained Earnings Impact', currentValue: 75000000, previousValue: 72000000 },
        { id: 'e2', name: 'Company Payroll Reserves', currentValue: 8000000, previousValue: 8000000 },
      ]
    }
  ];

  const toggleCategory = (id: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedCategories(newExpanded);
  };

  const calculateVariance = (current: number, prev: number) => {
    if (prev === 0) return 0;
    return ((current - prev) / prev) * 100;
  };

  const renderRow = (item: FinancialCategory, level: number = 0, isNegative: boolean = false) => {
    const hasChildren = item.subcategories && item.subcategories.length > 0;
    const isExpanded = expandedCategories.has(item.id);
    const variance = calculateVariance(item.currentValue, item.previousValue);
    
    return (
      <React.Fragment key={item.id}>
        <tr 
          className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition border-b border-slate-100 dark:border-slate-800 ${level === 0 ? 'bg-slate-50/50 dark:bg-slate-800/20 font-semibold' : ''}`}
          onClick={() => hasChildren && toggleCategory(item.id)}
          style={{ cursor: hasChildren ? 'pointer' : 'default' }}
        >
          <td className="p-4" style={{ paddingLeft: `${level * 2 + 1}rem` }}>
            <div className="flex items-center gap-2">
              {hasChildren ? (
                isExpanded ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />
              ) : (
                <span className="w-4 inline-block"></span>
              )}
              <span className={level === 0 ? 'text-slate-800 dark:text-slate-200' : 'text-slate-600 dark:text-slate-400'}>
                {item.name}
              </span>
            </div>
          </td>
          <td className={`p-4 text-right font-mono ${level === 0 ? 'text-slate-800 dark:text-slate-200' : 'text-slate-600 dark:text-slate-400'}`}>
            {isNegative && item.currentValue > 0 ? '-' : ''}{formatCurrency(item.currentValue)}
          </td>
          <td className={`p-4 text-right font-mono text-slate-500 dark:text-slate-500`}>
            {isNegative && item.previousValue > 0 ? '-' : ''}{formatCurrency(item.previousValue)}
          </td>
          <td className="p-4 text-right font-mono">
             {formatCurrency(Math.abs(item.currentValue - item.previousValue))}
          </td>
          <td className="p-4 text-right">
             <div className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                variance > 0 
                  ? (item.id.startsWith('a') || item.id === 'assets' || item.id === 'equity' || item.id.startsWith('e') ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400')
                  : variance < 0
                  ? (item.id.startsWith('a') || item.id === 'assets' || item.id === 'equity' || item.id.startsWith('e') ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400')
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
             }`}>
                {variance > 0 ? <TrendingUp size={12} /> : variance < 0 ? <TrendingDown size={12} /> : null}
                {Math.abs(variance).toFixed(1)}%
             </div>
          </td>
        </tr>
        {hasChildren && isExpanded && (
           item.subcategories!.map(sub => renderRow(sub, level + 1, item.id === 'liabilities'))
        )}
      </React.Fragment>
    );
  };

  const totalAssets = balanceSheetData.find(d => d.id === 'assets')?.currentValue || 0;
  const totalLiabilities = balanceSheetData.find(d => d.id === 'liabilities')?.currentValue || 0;
  const netPosition = balanceSheetData.find(d => d.id === 'equity')?.currentValue || 0;

  const handleExport = () => {
    const flattenedData = balanceSheetData.flatMap(cat => [
      {
        Category: cat.name,
        'Current Period (NGN)': cat.currentValue,
        'Previous Period (NGN)': cat.previousValue,
        'Variance (NGN)': cat.currentValue - cat.previousValue,
        'Trend (%)': calculateVariance(cat.currentValue, cat.previousValue).toFixed(1)
      },
      ...(cat.subcategories || []).map(sub => ({
        Category: `    ${sub.name}`,
        'Current Period (NGN)': sub.currentValue,
        'Previous Period (NGN)': sub.previousValue,
        'Variance (NGN)': sub.currentValue - sub.previousValue,
        'Trend (%)': calculateVariance(sub.currentValue, sub.previousValue).toFixed(1)
      }))
    ]);
    exportToCSV(flattenedData, `BalanceSheet_${selectedPeriod.replace(' ', '_')}`);
  };

  return (
    <div className="space-y-6 p-4 md:p-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Landmark className="text-indigo-600 dark:text-indigo-400" />
            Balance Sheet & Financials
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Real-time visibility into payroll assets, liabilities, and equity.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select 
            value={selectedPeriod} 
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="Q2 2026">Q2 2026</option>
            <option value="Q1 2026">Q1 2026</option>
            <option value="FY 2025">FY 2025</option>
          </select>
          <button onClick={handleExport} className="flex-1 md:flex-none px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium text-sm hover:bg-indigo-700 transition flex items-center justify-center gap-2 shadow-sm">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {/* AI Insights Board */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800/30 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity size={20} className="text-indigo-600 dark:text-indigo-400" />
          <h3 className="font-bold text-indigo-900 dark:text-indigo-100">Financial Intelligence</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/60 dark:bg-slate-900/50 p-4 rounded-xl border border-indigo-50 dark:border-indigo-500/10 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-orange-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Liability Increase</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">PAYE Tax Payables increased by 8.3% this quarter. Ensure sufficient liquidity for upcoming LIRS remittance.</p>
              </div>
            </div>
          </div>
          <div className="bg-white/60 dark:bg-slate-900/50 p-4 rounded-xl border border-indigo-50 dark:border-indigo-500/10 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <TrendingUp size={20} className="text-green-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Asset Growth</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Cash & Bank Balances reflect strong payroll reserves, covering projected salary expenses for 2.4 months.</p>
              </div>
            </div>
          </div>
          <div className="bg-white/60 dark:bg-slate-900/50 p-4 rounded-xl border border-indigo-50 dark:border-indigo-500/10 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <Activity size={20} className="text-indigo-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Loan Recovery</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Salary advance recoveries are tracking 15% above forecast. Consider expanding the EWA program cap.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
           <div className="flex justify-between items-start mb-4 relative z-10">
              <div>
                 <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Total Assets</h3>
                 <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{formatCurrency(totalAssets)}</span>
                 </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Building2 size={20} />
              </div>
           </div>
           <div className="flex items-center gap-1 text-xs font-medium text-green-600 relative z-10">
              <TrendingUp size={14} />
              <span>+5.9% from last period</span>
           </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
           <div className="flex justify-between items-start mb-4 relative z-10">
              <div>
                 <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Total Liabilities</h3>
                 <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{formatCurrency(totalLiabilities)}</span>
                 </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/40 flex items-center justify-center text-red-600 dark:text-red-400">
                <Wallet size={20} />
              </div>
           </div>
           <div className="flex items-center gap-1 text-xs font-medium text-orange-600 relative z-10">
              <TrendingUp size={14} />
              <span>+10.5% from last period</span>
           </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
           <div className="flex justify-between items-start mb-4 relative z-10">
              <div>
                 <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Net Position</h3>
                 <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{formatCurrency(netPosition)}</span>
                 </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <PieChart size={20} />
              </div>
           </div>
           <div className="flex items-center gap-1 text-xs font-medium text-green-600 relative z-10">
              <TrendingUp size={14} />
              <span>+3.7% from last period</span>
           </div>
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden">
           <div className="flex justify-between items-start mb-4 relative z-10">
              <div>
                 <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium">Pension & Tax Obligations</h3>
                 <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{formatCurrency(12000000)}</span>
                 </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <BarChart3 size={20} />
              </div>
           </div>
           <div className="flex items-center gap-1 text-xs font-medium text-amber-600 relative z-10">
              <AlertCircle size={14} />
              <span>Remittance due in 12 days</span>
           </div>
        </div>
      </div>

      {/* Main Balance Sheet Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/20">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <FileText size={20} className="text-indigo-600 dark:text-indigo-400" />
            Statement of Financial Position
          </h3>
          <div className="text-sm font-medium text-slate-500">
            As of {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric'})}
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-700">
                <th className="p-4 w-1/3">Category</th>
                <th className="p-4 text-right">Current Period ({selectedPeriod})</th>
                <th className="p-4 text-right">Previous Period</th>
                <th className="p-4 text-right">Variance (₦)</th>
                <th className="p-4 text-right w-24">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
               {balanceSheetData.map(category => renderRow(category))}
            </tbody>
            {/* Accounting Equation Check */}
            <tfoot className="bg-indigo-50/50 dark:bg-indigo-900/20 border-t-2 border-indigo-100 dark:border-indigo-800">
              <tr>
                <td className="p-4 font-bold text-slate-800 dark:text-slate-200">Assets = Liabilities + Equity</td>
                <td className="p-4 text-right font-mono font-bold text-indigo-700 dark:text-indigo-400">
                  {formatCurrency(totalAssets)} = {formatCurrency(totalLiabilities + netPosition)}
                </td>
                <td colSpan={3} className="p-4 text-right">
                  {totalAssets === (totalLiabilities + netPosition) ? (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400 px-3 py-1 rounded-full">
                      Balanced <Activity size={14} />
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400 px-3 py-1 rounded-full">
                      Imbalance Detected <AlertCircle size={14} />
                    </span>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      
    </div>
  );
};

export default BalanceSheet;
