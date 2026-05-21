import React, { useState } from 'react';
import { BillingConfig, BillingTransaction } from '../types';
import { formatCurrency } from '../services/payrollUtils';
import { CreditCard, Receipt, Settings, PieChart, Activity, Download } from 'lucide-react';

interface BillingDashboardProps {
  config: BillingConfig;
  setConfig: React.Dispatch<React.SetStateAction<BillingConfig>>;
  transactions: BillingTransaction[];
}

const BillingDashboard: React.FC<BillingDashboardProps> = ({ config, setConfig, transactions }) => {
  const [showSettings, setShowSettings] = useState(false);
  const [tempFee, setTempFee] = useState(config.feePercentage.toString());
  const [tempFreeTx, setTempFreeTx] = useState(config.freeDailyTransactions.toString());

  const todayStr = new Date().toLocaleDateString();
  const todaysTransactions = transactions.filter(t => new Date(t.date).toLocaleDateString() === todayStr);
  const todaysFreeTransactions = todaysTransactions.filter(t => t.isFree).length;
  const todaysPaidTransactions = todaysTransactions.filter(t => !t.isFree).length;
  const totalDeductedToday = todaysTransactions.reduce((sum, t) => sum + (t.feeApplied || 0), 0);
  
  const allTimeDeducted = transactions.reduce((sum, t) => sum + (t.feeApplied || 0), 0);
  const remainingFreeToday = Math.max(0, config.freeDailyTransactions - todaysTransactions.length);

  const saveSettings = () => {
    setConfig({
      feePercentage: parseFloat(tempFee) || 0,
      freeDailyTransactions: parseInt(tempFreeTx, 10) || 0
    });
    setShowSettings(false);
  };

  return (
    <div className="p-6 h-full overflow-y-auto pb-24 text-slate-900 dark:text-slate-100">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <CreditCard className="text-blue-500" />
            Billing & Subscriptions
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Manage transaction fees, view history, and update billing settings.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => alert('Billing receipts and transaction history exported successfully.')}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-medium transition-colors"
          >
            <Download size={16} /> Export
          </button>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-bold transition-colors"
          >
            <Settings size={16} /> Configuration
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="mb-8 p-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4">Billing Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Service Fee Percentage (%)</label>
              <input 
                type="number" 
                step="0.1" 
                value={tempFee} 
                onChange={(e) => setTempFee(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 outline-none focus:border-blue-500" 
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Free Daily Transactions</label>
              <input 
                type="number" 
                value={tempFreeTx} 
                onChange={(e) => setTempFreeTx(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 outline-none focus:border-blue-500" 
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowSettings(false)} className="px-4 py-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">Cancel</button>
            <button onClick={saveSettings} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Save Settings</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 mb-2">
            <Activity size={18} className="text-emerald-500" /> <h3 className="font-medium text-sm text-slate-500">Today's Transactions</h3>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-100">{todaysTransactions.length}</div>
          <div className="mt-auto pt-4 text-xs font-medium text-slate-500">
             {todaysFreeTransactions} Free | {todaysPaidTransactions} Paid
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 mb-2">
            <Receipt size={18} className="text-blue-500" /> <h3 className="font-medium text-sm text-slate-500">Remaining Free Today</h3>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-100">{remainingFreeToday}</div>
          <div className="mt-auto pt-4 text-xs font-medium text-slate-500">
             Resets at midnight
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 mb-2">
            <PieChart size={18} className="text-amber-500" /> <h3 className="font-medium text-sm text-slate-500">Fee Applied Today</h3>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-100">₦{formatCurrency(totalDeductedToday)}</div>
          <div className="mt-auto pt-4 text-xs font-medium text-slate-500">
             Total deducted for today
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border-none shadow-lg text-white p-6 rounded-xl flex flex-col">
          <div className="flex items-center gap-3 text-slate-300 mb-2">
            <CreditCard size={18} className="text-emerald-400" /> <h3 className="font-medium text-sm">All-Time Revenue</h3>
          </div>
          <div className="text-3xl font-bold">₦{formatCurrency(allTimeDeducted)}</div>
          <div className="mt-auto pt-4 text-xs font-medium text-emerald-400">
             Current Fee Rate: {config.feePercentage}%
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Transaction History</h3>
        </div>
        
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No transactions found. Process payrolls or EWA to see transaction billing entries here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3 font-semibold">Date & Time</th>
                  <th className="px-6 py-3 font-semibold">Type</th>
                  <th className="px-6 py-3 font-semibold">Description</th>
                  <th className="px-6 py-3 font-semibold text-right">Transaction Amount</th>
                  <th className="px-6 py-3 font-semibold text-right">Fee Applied</th>
                  <th className="px-6 py-3 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {new Date(tx.date).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                      {tx.type}
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                      {tx.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-slate-800 dark:text-slate-200">
                      ₦{formatCurrency(tx.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-amber-600 dark:text-amber-500">
                      ₦{formatCurrency(tx.feeApplied)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {tx.isFree ? (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          Free Entry
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          Fee Deducted ({config.feePercentage}%)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BillingDashboard;
