import React, { useState, useMemo, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import BusinessDashboard from './components/BusinessDashboard';
import TopHeader from './components/TopHeader';
import EmployeeManager from './components/EmployeeManager';
import PayrollProcessor from './components/PayrollProcessor';
import Reports from './components/Reports';
import GeminiAudit from './components/GeminiAudit';
import EmployeePortal from './components/EmployeePortal';
import AuditLogViewer from './components/AuditLogViewer';
import Forecasting from './components/Forecasting';
import IssueTracker from './components/IssueTracker';
import PerformanceReviewModule from './components/PerformanceReview';
import LandingPage from './components/LandingPage';
import BusinessOnboarding from './components/BusinessOnboarding';
import EWAApprovals from './components/EWAApprovals';
import BillingDashboard from './components/BillingDashboard';
import AttendanceTracker from './components/AttendanceTracker';
import PerformanceManager from './components/PerformanceManager';
import DocumentValidator from './components/DocumentValidator';
import PaymentDisbursement from './components/PaymentDisbursement';
import BalanceSheet from './components/BalanceSheet';
import { AIPayrollAssistant } from './components/AIPayrollAssistant';
import { Employee, EmployeeStatus, PayrollRun, AuditLogEntry, PayrollEntry, PayrollIssue, PerformanceReview, BillingConfig, BillingTransaction } from './types';
import { calculatePayrollEntry } from './services/payrollUtils';
import { Menu, Clock } from 'lucide-react';

// Helper to generate random employees
const generateDummyData = () => {
  const departments = ['Production', 'Sales', 'HR', 'Finance', 'Logistics', 'Engineering', 'Quality Control'];
  const designations = ['Operator', 'Supervisor', 'Manager', 'Assistant', 'Analyst', 'Driver', 'Technician'];
  const pfas = ['Stanbic IBTC Pension Managers', 'ARM Pension Managers', 'Leadway Pensure', 'Fidelity Pension', 'Premium Pension'];
  const firstNames = ['Olu', 'Ade', 'Chi', 'Emeka', 'Fatima', 'Musa', 'Ngozi', 'Yusuf', 'Zainab', 'Bisi', 'Kemi', 'Tunde', 'Sola', 'Femi', 'Chika', 'Ibrahim', 'Samuel', 'David', 'Sarah', 'Grace', 'Emmanuel', 'Precious', 'Kehinde', 'Idris', 'Blessing'];
  const lastNames = ['Adeyemi', 'Okonkwo', 'Balogun', 'Ojo', 'Ibrahim', 'Mohammed', 'Eze', 'Okafor', 'Lawal', 'Bello', 'Odunsi', 'Soweto', 'Danladi', 'Okeke', 'Adebayo', 'Oni', 'Bakare', 'Cole', 'Davies', 'Ajayi', 'Nwosu', 'Danjuma', 'Bankole', 'Popoola', 'Sanni'];

  const employees: Employee[] = [];

  // 1. Add Specific Demo Characters - Updated to use the requested example phone number for testing
  employees.push(
    { id: '1', firstName: 'Tola', lastName: 'Adeyemi', email: 'tola@nexa.com', phoneNumber: '+2348133192655', designation: 'Production Supervisor', department: 'Production', basicSalary: 150000, housingAllowance: 70000, transportAllowance: 30000, pfa: 'Stanbic IBTC Pension Managers', rsaNumber: 'PEN100234', status: EmployeeStatus.ACTIVE, joinDate: '2023-01-10', cooperativeLoanBalance: 0, faceVerified: true },
    { id: '2', firstName: 'Chinedu', lastName: 'Okonkwo', email: 'chinedu@nexa.com', phoneNumber: '+2348133192655', designation: 'Machine Operator', department: 'Production', basicSalary: 80000, housingAllowance: 30000, transportAllowance: 20000, pfa: 'ARM Pension Managers', rsaNumber: 'PEN100555', status: EmployeeStatus.ACTIVE, joinDate: '2024-05-15', cooperativeLoanBalance: 50000, faceVerified: true },
    { id: '3', firstName: 'Segun', lastName: 'Balogun', email: 'segun@nexa.com', phoneNumber: '+2348055555555', designation: 'Factory Worker', department: 'Production', basicSalary: 70000, housingAllowance: 25000, transportAllowance: 15000, pfa: 'Stanbic IBTC Pension Managers', rsaNumber: 'PEN100999', status: EmployeeStatus.ACTIVE, joinDate: '2025-02-01', cooperativeLoanBalance: 0, faceVerified: false }
  );

  // 2. Generate remaining to reach 250
  for (let i = 4; i <= 250; i++) {
    const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
    const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
    const dept = departments[Math.floor(Math.random() * departments.length)];
    const desig = designations[Math.floor(Math.random() * designations.length)];
    const pfa = pfas[Math.floor(Math.random() * pfas.length)];
    
    // Random salary between 60k and 450k basic
    const basic = Math.floor(Math.random() * (450000 - 60000) + 60000);
    const housing = Math.floor(basic * 0.4); // 40% of basic
    const transport = Math.floor(basic * 0.2); // 20% of basic

    employees.push({
      id: i.toString(),
      firstName: fn,
      lastName: ln,
      email: `${fn.toLowerCase()}@nexa.com`,
      phoneNumber: `+23480${Math.floor(Math.random() * 90000000) + 10000000}`,
      designation: desig,
      department: dept,
      basicSalary: basic,
      housingAllowance: housing,
      transportAllowance: transport,
      pfa: pfa,
      rsaNumber: `PEN${Math.floor(Math.random() * 899999) + 100000}`,
      status: Math.random() > 0.95 ? EmployeeStatus.RESIGNED : EmployeeStatus.ACTIVE, // 5% resigned
      joinDate: '2024-06-15',
      cooperativeLoanBalance: Math.random() > 0.8 ? Math.floor(Math.random() * 200000) : 0, // 20% have loans
      faceVerified: Math.random() > 0.1 // 90% verified
    });
  }

  // 3. Generate Historical Payroll Run (May 2026)
  const entries: PayrollEntry[] = employees.map(emp => {
      // Simulate that some active employees might have been resigned last month (unlikely) or just different values
      return calculatePayrollEntry(emp, 0, 0, 0); 
  });

  const totalPayout = entries.reduce((acc, curr) => acc + curr.netPay, 0);
  const totalTax = entries.reduce((acc, curr) => acc + curr.taxPAYE, 0);
  const totalPension = entries.reduce((acc, curr) => acc + curr.pensionEmployee + curr.pensionEmployer, 0);

  const historicalRun: PayrollRun = {
    id: 'run-may-2026',
    month: '2026-05',
    status: 'Finalized',
    dateCreated: '2026-05-28T14:30:00.000Z',
    entries: entries,
    totalPayout,
    totalTax,
    totalPension
  };

  return { employees, payrollRuns: [historicalRun] };
};

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
    { id: 'log-1', timestamp: '2026-05-28T14:30:00.000Z', action: 'Payroll Finalized', user: 'Mr. Adebayo', role: 'Admin', details: 'Finalized payroll for May 2026.', category: 'Payroll', module: 'Payroll', ipAddress: '192.168.1.18', device: 'Chrome / macOS', status: 'Success' },
    { id: 'log-2', timestamp: '2026-05-20T10:15:00.000Z', action: 'Employee Update', user: 'Mr. Adebayo', role: 'Admin', details: 'Updated housing allowance for Tola Adeyemi to ₦70,000', category: 'Employee', module: 'Employee Management', affectedRecord: 'Tola Adeyemi', ipAddress: '192.168.1.18', device: 'Chrome / macOS', status: 'Success' },
    { id: 'log-3', timestamp: '2026-05-15T09:00:00.000Z', action: 'System Init', user: 'System', role: 'System', details: 'System initialized and compliance tables updated for FY2026', category: 'System', module: 'System Admin', ipAddress: '127.0.0.1', device: 'Server', status: 'Success' },
    { id: 'log-4', timestamp: '2026-05-16T02:15:00.000Z', action: 'Failed Login Attempt', user: 'Unknown', role: 'None', details: '3 failed login attempts for admin account', category: 'Security', module: 'Authentication', ipAddress: '45.22.11.89', device: 'Firefox / Linux', status: 'Critical' },
];

const INITIAL_ISSUES: PayrollIssue[] = [
    { id: 'iss-1', employeeId: '2', employeeName: 'Chinedu Okonkwo', type: 'Incorrect Salary Amount', description: 'My overtime for last weekend was not included in May pay.', status: 'Open', dateReported: '2026-06-01T09:30:00.000Z' },
    { id: 'iss-2', employeeId: '1', employeeName: 'Tola Adeyemi', type: 'Pension Not Remitted', description: 'I got an alert from my PFA that April contribution is missing.', status: 'Resolved', dateReported: '2026-05-25T14:00:00.000Z', resolutionNotes: 'Payment trace sent to PFA, issue resolved.' }
];

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<'landing' | 'admin' | 'employee' | 'onboarding'>('landing');
  const [currentView, setCurrentView] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Use useMemo so we don't regenerate 250 employees on every render
  const { employees: initialEmployees, payrollRuns: initialRuns } = useMemo(() => generateDummyData(), []);
  
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>(initialRuns);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [payrollIssues, setPayrollIssues] = useState<PayrollIssue[]>(INITIAL_ISSUES);
  const [performanceReviews, setPerformanceReviews] = useState<PerformanceReview[]>([]);
  const [billingConfig, setBillingConfig] = useState<BillingConfig>({ feePercentage: 0.5, freeDailyTransactions: 3 });
  const [billingTransactions, setBillingTransactions] = useState<BillingTransaction[]>([]);

  const processBillingTransaction = (type: string, description: string, amount: number) => {
    setBillingTransactions(prev => {
        const todayStr = new Date().toLocaleDateString();
        const todaysTransactions = prev.filter(t => new Date(t.date).toLocaleDateString() === todayStr);
        const isFree = todaysTransactions.length < billingConfig.freeDailyTransactions;
        const feeApplied = isFree ? 0 : amount * (billingConfig.feePercentage / 100);
        
        const tx: BillingTransaction = {
            id: Math.random().toString(36).substring(2, 9),
            date: new Date().toISOString(),
            type,
            description,
            amount,
            feeApplied,
            isFree
        };

        // Mock sending billing receipt/notification
        setTimeout(() => {
            const receiptMsg = isFree 
              ? `[Billing] Free transaction applied for ${type}.` 
              : `[Billing Receipt] Service charge of ₦${feeApplied.toFixed(2)} applied for ${type}.`;
            console.log(receiptMsg);
        }, 500);

        return [tx, ...prev];
    });
  };

  // Effect to toggle body class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const addAuditLog = (action: string, details: string, category: AuditLogEntry['category'], module: string = 'System', status: AuditLogEntry['status'] = 'Success', affectedRecord?: string) => {
    const newLog: AuditLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        user: 'Mr. Adebayo', // Hardcoded for demo
        role: 'Admin',
        action,
        details,
        category,
        module,
        ipAddress: '192.168.1.45',
        device: 'Chrome / Windows 11',
        status,
        affectedRecord
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const addPayrollIssue = (issue: Omit<PayrollIssue, 'id' | 'status' | 'dateReported'>) => {
      const newIssue: PayrollIssue = {
          ...issue,
          id: crypto.randomUUID(),
          status: 'Open',
          dateReported: new Date().toISOString()
      };
      setPayrollIssues(prev => [newIssue, ...prev]);
      // Optional: Add audit log for system tracking
      addAuditLog('Ticket Created', `New issue reported by ${issue.employeeName}: ${issue.type}`, 'System');
  };

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return <BusinessDashboard onNavigate={setCurrentView} />;
      case 'employees':
        return <EmployeeManager employees={employees} setEmployees={setEmployees} addAuditLog={addAuditLog} payrollRuns={payrollRuns} />;
      case 'performance':
        return <PerformanceReviewModule employees={employees} reviews={performanceReviews} setReviews={setPerformanceReviews} addAuditLog={addAuditLog} />;
      case 'payroll':
        return <PayrollProcessor employees={employees} payrollRuns={payrollRuns} setPayrollRuns={setPayrollRuns} addAuditLog={addAuditLog} processBillingTransaction={processBillingTransaction} />;
      case 'forecasting':
        return <Forecasting employees={employees} payrollRuns={payrollRuns} />;
      case 'reports':
        return <Reports payrollRuns={payrollRuns} employees={employees} />;
      case 'audit':
        return <GeminiAudit payrollRuns={payrollRuns} />;
      case 'ewa-approvals':
        return <EWAApprovals employees={employees} setEmployees={setEmployees} addAuditLog={addAuditLog} processBillingTransaction={processBillingTransaction} />;
      case 'billing':
        return <BillingDashboard config={billingConfig} setConfig={setBillingConfig} transactions={billingTransactions} />;
      case 'audit-logs':
        return <AuditLogViewer logs={auditLogs} />;
      case 'attendance':
        return <AttendanceTracker employees={employees} />;
      case 'payments':
        return <PaymentDisbursement payrollRuns={payrollRuns} employees={employees} />;
      case 'balancesheet':
        return <BalanceSheet payrollRuns={payrollRuns} employees={employees} />;
      case 'document-validator':
        return <DocumentValidator />;
      case 'help-desk':
        return <IssueTracker issues={payrollIssues} setIssues={setPayrollIssues} addAuditLog={addAuditLog} />;
      case 'portal':
        return <EmployeePortal 
          employees={employees} 
          payrollRuns={payrollRuns} 
          onRaiseIssue={addPayrollIssue} 
          onUpdateEmployee={(updatedEmp) => {
            setEmployees(prev => prev.map(e => e.id === updatedEmp.id ? updatedEmp : e));
          }}
        />;
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center p-8 animate-in fade-in zoom-in duration-500">
             <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                <span className="text-3xl">🚀</span>
             </div>
             <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Coming Soon</h2>
             <p className="text-slate-500 dark:text-slate-400 max-w-md">
                The {currentView.replace('-', ' ')} module is currently in development. We are working hard to bring this feature to the PayNexus platform.
             </p>
          </div>
        );
    }
  };

  return (
    <>
      {appMode === 'landing' && (
        <LandingPage onSelectMode={setAppMode} />
      )}
      
      {appMode === 'onboarding' && (
        <BusinessOnboarding 
          onComplete={() => setAppMode('admin')} 
          onCancel={() => setAppMode('landing')} 
        />
      )}
      
      {appMode === 'employee' && (
        <div className="h-screen w-full flex flex-col">
          <EmployeePortal 
            employees={employees} 
            payrollRuns={payrollRuns} 
            onRaiseIssue={addPayrollIssue} 
            onUpdateEmployee={(updatedEmp) => {
              setEmployees(prev => prev.map(e => e.id === updatedEmp.id ? updatedEmp : e));
            }}
            onExit={() => setAppMode('landing')} 
          />
        </div>
      )}

      {appMode === 'admin' && (
        <div className={`flex h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-200`}>
          <Sidebar 
            currentView={currentView} 
            setCurrentView={setCurrentView} 
            isDarkMode={darkMode} 
            toggleDarkMode={toggleDarkMode} 
            onExit={() => setAppMode('landing')}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
          <main className="flex-1 lg:ml-64 h-full overflow-hidden flex flex-col relative w-full">
            <TopHeader setIsSidebarOpen={setIsSidebarOpen} isDarkMode={darkMode} />
            
            <div className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-900">
              {renderContent()}
            </div>
          </main>

          {/* Overlay */}
          {isSidebarOpen && (
            <div 
              className="fixed inset-0 bg-black/50 z-20 lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
            />
          )}

          {/* Global AI Payroll Assistant */}
          <AIPayrollAssistant employees={employees} payrollRuns={payrollRuns} />
        </div>
      )}
    </>
  );
};

export default App;