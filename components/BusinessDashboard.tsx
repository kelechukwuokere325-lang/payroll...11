import React, { useState } from 'react';
import { 
  Wallet, TrendingUp, TrendingDown, Users, FileText, 
  ArrowUpRight, ArrowDownRight, Plus, PlusCircle,
  Building2, Landmark, CreditCard, ChevronRight, Activity, Banknote,
  Eye, EyeOff
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';

const data = [
  { name: 'Jan', revenue: 4000, expenses: 2400 },
  { name: 'Feb', revenue: 3000, expenses: 1398 },
  { name: 'Mar', revenue: 2000, expenses: 9800 },
  { name: 'Apr', revenue: 2780, expenses: 3908 },
  { name: 'May', revenue: 1890, expenses: 4800 },
  { name: 'Jun', revenue: 2390, expenses: 3800 },
  { name: 'Jul', revenue: 3490, expenses: 4300 },
];

const transactions = [
  { id: '1', date: 'May 12, 2026', description: 'Stripe Payout', amount: '+ ₦450,000', status: 'Completed', type: 'credit' },
  { id: '2', date: 'May 11, 2026', description: 'AWS Cloud Services', amount: '- ₦45,000', status: 'Completed', type: 'debit' },
  { id: '3', date: 'May 10, 2026', description: 'Nexa Invoice #402', amount: '+ ₦120,000', status: 'Pending', type: 'credit' },
  { id: '4', date: 'May 08, 2026', description: 'Supplier Payment (May)', amount: '- ₦4,500,000', status: 'Completed', type: 'debit' },
];

const SummaryCards = ({ showBalances }: { showBalances: boolean }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">Total Balance</p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{showBalances ? '₦12,450,000' : '****'}</h2>
        </div>
        <div className="w-10 h-10 rounded-full bg-[#0b9c73]/10 flex items-center justify-center text-[#0b9c73]">
          <Wallet size={20} />
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="flex items-center text-emerald-500 font-medium"><ArrowUpRight size={16} /> 2.4%</span>
        <span className="text-slate-500">vs last month</span>
      </div>
    </div>

    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">Monthly Profit</p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{showBalances ? '₦3,200,500' : '****'}</h2>
        </div>
        <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
          <Activity size={20} />
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="flex items-center text-emerald-500 font-medium"><ArrowUpRight size={16} /> 12.1%</span>
        <span className="text-slate-500">vs last month</span>
      </div>
    </div>

    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">Active Contracts</p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{showBalances ? '128' : '****'}</h2>
        </div>
        <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500">
          <FileText size={20} />
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-500">Across 32 Clients</span>
      </div>
    </div>
  </div>
);

const BusinessDashboard: React.FC<{ onNavigate?: (view: string) => void }> = ({ onNavigate }) => {
  const [showBalances, setShowBalances] = useState(true);
  const [showAddBankMode, setShowAddBankMode] = useState(false);
  const [bankAccounts, setBankAccounts] = useState([
    { id: 1, name: 'Zenith Bank Plc', balance: '₦8,250,000', accountNum: '**** 9021', primary: true },
    { id: 2, name: 'Guaranty Trust Bank', balance: '₦4,200,000', accountNum: '**** 4432', primary: false }
  ]);
  const [newBank, setNewBank] = useState({ name: '', accountNum: '', balance: '' });

  const handleAddBank = () => {
    if (newBank.name && newBank.accountNum && newBank.balance) {
      setBankAccounts([...bankAccounts, { id: Date.now(), name: newBank.name, accountNum: newBank.accountNum, balance: newBank.balance, primary: false }]);
      setShowAddBankMode(false);
      setNewBank({ name: '', accountNum: '', balance: '' });
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-500">
      
      {showAddBankMode && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Add Bank Account</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bank Name</label>
                <input type="text" value={newBank.name} onChange={e => setNewBank({...newBank, name: e.target.value})} className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b9c73]" placeholder="e.g. Access Bank" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Account Number</label>
                <input type="text" value={newBank.accountNum} onChange={e => setNewBank({...newBank, accountNum: e.target.value})} className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b9c73]" placeholder="e.g. **** 1234" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Initial Balance</label>
                <input type="text" value={newBank.balance} onChange={e => setNewBank({...newBank, balance: e.target.value})} className="w-full border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b9c73]" placeholder="e.g. ₦1,000,000" />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setShowAddBankMode(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors font-medium">Cancel</button>
                <button onClick={handleAddBank} className="px-5 py-2 bg-[#0b9c73] hover:bg-[#098260] text-white rounded-lg transition-colors font-medium">Add Account</button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <span>Home</span> <ChevronRight size={14} /> <span className="text-slate-900 dark:text-white font-medium">Dashboard</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Business Overview</h1>
            <button 
              onClick={() => setShowBalances(!showBalances)}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg transition-colors"
              title={showBalances ? "Hide balances" : "Show balances"}
            >
              {showBalances ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
      </div>

      <SummaryCards showBalances={showBalances} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Cash Flow</h3>
            <button onClick={() => onNavigate?.('reports')} className="text-[#0b9c73] text-sm font-medium hover:underline">View Report</button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0b9c73" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#0b9c73" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dx={-10} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#0b9c73" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Area type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
             <h3 className="font-bold text-lg text-slate-900 dark:text-white">Bank Accounts</h3>
             <button onClick={() => setShowAddBankMode(true)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"><PlusCircle size={20} /></button>
          </div>
          
          <div className="space-y-4 flex-1">
            {bankAccounts.map((account) => (
              <div key={account.id} className={`p-4 border ${account.primary ? 'border-slate-200 dark:border-slate-700 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-[#0b9c73]/50 text-slate-900 dark:text-white'} rounded-xl relative overflow-hidden group transition-colors cursor-pointer`}>
                 <div className="relative z-10 flex flex-col h-full justify-between gap-4">
                   <div className="flex justify-between">
                     <span className={`font-medium ${account.primary ? 'opacity-80' : 'text-slate-700 dark:text-slate-300'} text-sm`}>{account.name}</span>
                     <Landmark size={20} className={account.primary ? 'opacity-80' : 'text-slate-400'} />
                   </div>
                   <div>
                     <p className={`text-sm ${account.primary ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'} mb-1`}>Available Balance</p>
                     <p className={`font-bold ${account.primary ? 'text-2xl' : 'text-xl'}`}>{showBalances ? account.balance : '****'}</p>
                     <p className={`text-xs ${account.primary ? 'opacity-70' : 'text-slate-500'} mt-1`}>{account.accountNum}</p>
                   </div>
                 </div>
                 {account.primary && <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Recent Transactions</h3>
            <button className="text-[#0b9c73] text-sm font-medium hover:underline">View All</button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
             {transactions.map(tx => (
               <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer">
                 <div className="flex items-center gap-4">
                   <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'credit' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                     {tx.type === 'credit' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                   </div>
                   <div>
                     <p className="font-semibold text-sm text-slate-900 dark:text-white">{tx.description}</p>
                     <p className="text-xs text-slate-500">{tx.date} &bull; <span className={tx.status === 'Completed' ? 'text-emerald-500' : 'text-amber-500'}>{tx.status}</span></p>
                   </div>
                 </div>
                 <div className={`font-bold text-sm ${tx.type === 'credit' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                   {showBalances ? tx.amount : '****'}
                 </div>
               </div>
             ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Invoices & Payments</h3>
            <button className="text-slate-400"><CreditCard size={20}/></button>
          </div>
          <div className="p-6 flex-1 flex flex-col gap-6">
            <div>
               <div className="flex justify-between items-end mb-2">
                 <p className="text-sm font-medium text-slate-500">Pending Invoices</p>
                 <p className="font-bold text-lg text-amber-500">{showBalances ? '₦850,000' : '****'}</p>
               </div>
               <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                 <div className="bg-amber-400 h-2.5 rounded-full" style={{ width: '45%' }}></div>
               </div>
            </div>

            <div>
               <div className="flex justify-between items-end mb-2">
                 <p className="text-sm font-medium text-slate-500">Overdue Payments</p>
                 <p className="font-bold text-lg text-rose-500">{showBalances ? '₦320,000' : '****'}</p>
               </div>
               <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                 <div className="bg-rose-500 h-2.5 rounded-full" style={{ width: '15%' }}></div>
               </div>
            </div>

            <div className="mt-auto bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
               <h4 className="font-semibold text-sm mb-2">Tax & Compliance Summary</h4>
               <div className="flex justify-between items-center text-sm">
                 <span className="text-slate-500">Next VAT Remittance</span>
                 <span className="font-bold">May 25, 2026</span>
               </div>
               <div className="flex justify-between items-center text-sm mt-1">
                 <span className="text-slate-500">Est. Total due</span>
                 <span className="font-bold text-slate-900 dark:text-white">{showBalances ? '₦850,000' : '****'}</span>
               </div>
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
};

export default BusinessDashboard;
