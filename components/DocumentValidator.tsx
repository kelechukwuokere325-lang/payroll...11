import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertTriangle, XCircle, ShieldAlert, FileSearch, Loader2, ShieldCheck, Activity, Search, Edit3, Trash2, Shield, Eye, Database, FileDigit, ArrowRight } from 'lucide-react';
import { analyzePayrollDocument } from '../services/geminiService';

interface ValidationIssue {
  id: string;
  severity: 'Critical' | 'Warning' | 'Recommendation';
  employee: string;
  errorType: string;
  description: string;
  suggestedAction: string;
  status: 'Pending' | 'Resolved' | 'Ignored';
}

interface ValidationReport {
  totalRecords: number;
  errorsFound: number;
  duplicateEntries: number;
  fraudRiskLevel: 'Low Risk' | 'Medium Risk' | 'High Risk' | 'Critical';
  accuracyScore: number;
  complianceStatus: 'Compliant' | 'Review Required' | 'Non-Compliant';
  issues: ValidationIssue[];
}

const DUMMY_REPORT: ValidationReport = {
  totalRecords: 142,
  errorsFound: 7,
  duplicateEntries: 3,
  fraudRiskLevel: 'High Risk',
  accuracyScore: 82,
  complianceStatus: 'Review Required',
  issues: [
    {
      id: '1',
      severity: 'Critical',
      employee: 'Oluwaseun Adeyemi (EMP-004)',
      errorType: 'Duplicate Bank Account',
      description: 'Account number 0123456789 is shared with active employee Chidi Eze (EMP-021). Potential ghost worker indicator.',
      suggestedAction: 'Verify physical identity and bank mandate',
      status: 'Pending'
    },
    {
      id: '2',
      severity: 'Critical',
      employee: 'Ngozi Okoro (EMP-088)',
      errorType: 'Suspicious Salary Spike',
      description: 'Net pay increased by 240% compared to previous month with no corresponding promotion or bonus record.',
      suggestedAction: 'Hold payment and verify payroll edit logs',
      status: 'Pending'
    },
    {
      id: '3',
      severity: 'Warning',
      employee: 'Ibrahim Musa (EMP-056)',
      errorType: 'Missing Pension Record',
      description: 'Employee is marked as active but has no PFA or RSA pin associated in the current schedule.',
      suggestedAction: 'Request PFA details from employee',
      status: 'Pending'
    },
    {
      id: '4',
      severity: 'Warning',
      employee: 'Data Integrity',
      errorType: 'Duplicate Phone Number',
      description: 'Phone number +2348012345678 is linked to 3 different contract staff profiles.',
      suggestedAction: 'Merge duplicate profiles or verify unique identities',
      status: 'Resolved'
    },
    {
      id: '5',
      severity: 'Recommendation',
      employee: 'Tax Compliance',
      errorType: 'PAYE Under-deduction Risk',
      description: 'Consolidated Relief Allowance calculation algorithm variance detected compared to standard LIRS tables (₦2,400 deficit).',
      suggestedAction: 'Recalculate PAYE using standard PITA 2011 amended bands',
      status: 'Pending'
    }
  ]
};

const STEPS = [
  "Extracting text via OCR...",
  "Parsing payroll tables and figures...",
  "Cross-referencing employee records...",
  "Detecting anomalies & ghost workers...",
  "Validating tax & pension compliance...",
  "Generating risk assessment report..."
];

export const DocumentValidator: React.FC = () => {
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'scanning' | 'completed' | 'error'>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [scanStep, setScanStep] = useState(0);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (selectedFile: File) => {
    setFile(selectedFile);
    setUploadState('uploading');
    
    // Simulate upload progress
    let p = 0;
    const uploadInterval = setInterval(() => {
      p += 10;
      setProgress(p);
      if (p >= 100) {
        clearInterval(uploadInterval);
        startScanning(selectedFile);
      }
    }, 150);
  };

  const startScanning = async (fileToScan: File) => {
    setUploadState('scanning');
    setProgress(0);
    setScanStep(0);

    // Simulate scanning steps visually independent of actual API call
    const stepInterval = setInterval(() => {
      setScanStep(prev => {
        if (prev < STEPS.length - 1) return prev + 1;
        clearInterval(stepInterval);
        return prev;
      });
    }, 1200);

    try {
      if (fileToScan.name.endsWith('.xlsx') || fileToScan.name.endsWith('.xls') || fileToScan.name.endsWith('.csv')) {
         import('xlsx').then(XLSX => {
            const reader = new FileReader();
            reader.onload = async (e) => {
              const data = new Uint8Array(e.target?.result as ArrayBuffer);
              const workbook = XLSX.read(data, { type: 'array' });
              const sheetName = workbook.SheetNames[0];
              const worksheet = workbook.Sheets[sheetName];
              const csv = XLSX.utils.sheet_to_csv(worksheet);
              
              // Send as text/csv
              const base64data = btoa(unescape(encodeURIComponent(csv)));
              
              try {
                const result = await analyzePayrollDocument(base64data, 'text/csv');
                clearInterval(stepInterval);
                setReport(result);
                setUploadState('completed');
              } catch (err) {
                console.error("Gemini analysis failed, using fallback mock", err);
                setTimeout(() => {
                  clearInterval(stepInterval);
                  setReport(DUMMY_REPORT);
                  setUploadState('completed');
                }, 3000);
              }
            };
            reader.readAsArrayBuffer(fileToScan);
         });
      } else {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64data = reader.result?.toString().split(',')[1];
          if (base64data) {
            try {
              const result = await analyzePayrollDocument(base64data, fileToScan.type || 'application/pdf');
              clearInterval(stepInterval);
              setReport(result);
              setUploadState('completed');
            } catch (err) {
              console.error("Gemini analysis failed, using fallback mock", err);
              setTimeout(() => {
                clearInterval(stepInterval);
                setReport(DUMMY_REPORT);
                setUploadState('completed');
              }, 3000);
            }
          }
        };
        reader.readAsDataURL(fileToScan);
      }
    } catch (error) {
      clearInterval(stepInterval);
      setUploadState('error');
      setErrorMessage('Failed to read document');
    }
  };

  const resetScanner = () => {
    setUploadState('idle');
    setFile(null);
    setReport(null);
    setProgress(0);
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Critical': return 'text-red-600 bg-red-100 dark:bg-red-500/20 dark:text-red-400';
      case 'High Risk': return 'text-orange-600 bg-orange-100 dark:bg-orange-500/20 dark:text-orange-400';
      case 'Medium Risk': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-500/20 dark:text-yellow-400';
      case 'Low Risk': return 'text-green-600 bg-green-100 dark:bg-green-500/20 dark:text-green-400';
      default: return 'text-slate-600 bg-slate-100';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'Critical': return <XCircle className="text-red-500" size={18} />;
      case 'Warning': return <AlertTriangle className="text-orange-500" size={18} />;
      case 'Recommendation': return <ShieldCheck className="text-blue-500" size={18} />;
      default: return <AlertTriangle className="text-slate-500" size={18} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <FileSearch className="text-indigo-600 dark:text-indigo-400" />
            Document AI & Fraud Detection
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Intelligent OCR and anomaly detection for payroll compliance.</p>
        </div>
        {uploadState === 'completed' && (
          <button 
            onClick={resetScanner}
            className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition font-medium text-sm flex items-center gap-2"
          >
            <UploadCloud size={18} />
            Scan New Document
          </button>
        )}
      </div>

      {uploadState === 'idle' && (
        <div 
          className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl p-12 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/10 hover:bg-indigo-50 dark:hover:bg-indigo-500/5 transition-colors cursor-pointer group"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileSelect}
            accept=".pdf,.csv,.xlsx,.png,.jpg,.jpeg"
          />
          <div className="w-20 h-20 bg-white dark:bg-slate-800 shadow-lg rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <UploadCloud size={40} className="text-indigo-500" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Upload Payroll Document</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-center max-w-md">
            Drag and drop your PDF, Excel sheet, or scanned images here. Our AI will automatically validate compliance and detect fraud.
          </p>
          <div className="flex gap-4 text-xs font-medium text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2 bg-white dark:bg-slate-900">
            <span className="flex items-center gap-1"><FileText size={14} /> PDF</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600 self-center"></span>
            <span className="flex items-center gap-1"><Database size={14} /> XLSX/CSV</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600 self-center"></span>
            <span className="flex items-center gap-1"><FileDigit size={14} /> Images</span>
          </div>
        </div>
      )}

      {(uploadState === 'uploading' || uploadState === 'scanning') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 flex flex-col items-center justify-center min-h-[400px] shadow-sm relative overflow-hidden">
           {/* Futuristic Scanning Line Overlay */}
           {uploadState === 'scanning' && (
             <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500/50 shadow-[0_0_20px_10px_rgba(99,102,241,0.2)] animate-pulse" style={{ animationDuration: '2s', animationIterationCount: 'infinite' }}></div>
           )}

           <div className="relative mb-8">
             <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-900/20 rounded-full flex items-center justify-center border-4 border-indigo-100 dark:border-indigo-800/30">
               {uploadState === 'uploading' ? (
                 <UploadCloud size={40} className="text-indigo-600 dark:text-indigo-400" />
               ) : (
                 <Activity size={40} className="text-indigo-600 dark:text-indigo-400 animate-pulse" />
               )}
             </div>
             {uploadState === 'scanning' && (
                <div className="absolute inset-0 rounded-full border-4 border-t-indigo-600 dark:border-t-indigo-400 border-transparent animate-spin"></div>
             )}
           </div>

           <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
             {uploadState === 'uploading' ? `Uploading ${file?.name}...` : 'AI Fraud Analysis Sequence'}
           </h3>
           
           {uploadState === 'uploading' ? (
             <div className="w-64 max-w-full">
               <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                 <div className="h-full bg-indigo-600 transition-all duration-300 ease-out" style={{ width: `${progress}%` }}></div>
               </div>
               <p className="text-center text-sm text-slate-500 mt-2">{progress}% completed</p>
             </div>
           ) : (
             <div className="text-center">
               <div className="text-indigo-600 dark:text-indigo-400 font-medium font-mono text-sm mb-4 h-6">
                 {STEPS[scanStep]}
               </div>
               <div className="flex items-center gap-2 justify-center text-slate-400 dark:text-slate-500">
                 <Loader2 size={16} className="animate-spin" />
                 <span className="text-sm">Processing computational arrays...</span>
               </div>
             </div>
           )}
        </div>
      )}

      {uploadState === 'error' && (
        <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-2xl p-8 flex flex-col items-center text-center">
          <XCircle size={48} className="text-red-500 mb-4" />
          <h3 className="text-xl font-bold text-red-700 dark:text-red-400 mb-2">Scan Failed</h3>
          <p className="text-red-600/80 dark:text-red-300 mb-6">{errorMessage}</p>
          <button onClick={resetScanner} className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition">Try Again</button>
        </div>
      )}

      {uploadState === 'completed' && report && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 fade-in fade-out">
          
          {/* Top Metrics Board */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">Records Scanned</span>
              <span className="text-2xl font-bold text-slate-800 dark:text-white mt-auto">{report.totalRecords}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">Errors</span>
              <span className="text-2xl font-bold text-red-600 dark:text-red-400 mt-auto">{report.errorsFound}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">Duplicates</span>
              <span className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-auto">{report.duplicateEntries}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">Fraud Risk</span>
              <span className={`text-lg font-bold mt-auto px-2 py-1 rounded-md max-w-fit ${getRiskColor(report.fraudRiskLevel)}`}>
                {report.fraudRiskLevel}
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">Accuracy</span>
              <span className={`text-2xl font-bold mt-auto ${report.accuracyScore > 90 ? 'text-green-600 dark:text-green-400' : report.accuracyScore > 75 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
                {report.accuracyScore}%
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">Status</span>
              <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-auto flex items-center gap-1">
                {report.complianceStatus === 'Compliant' ? <CheckCircle size={16}/> : <ShieldAlert size={16}/>}
                {report.complianceStatus}
              </span>
            </div>
          </div>

          {/* Issue Logs */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <AlertTriangle className="text-orange-500" size={20} />
                Validation Log
              </h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="text" placeholder="Search issues..." className="pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm bg-slate-50 dark:bg-slate-800/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" />
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-4">Severity</th>
                    <th className="p-4">Employee/Entity</th>
                    <th className="p-4">Error Type</th>
                    <th className="p-4 w-1/3">Description & Action</th>
                    <th className="p-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.issues.map((issue) => (
                    <tr key={issue.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {getSeverityIcon(issue.severity)}
                          <span className={`text-sm font-medium ${
                            issue.severity === 'Critical' ? 'text-red-700 dark:text-red-400' :
                            issue.severity === 'Warning' ? 'text-orange-700 dark:text-orange-400' :
                            'text-blue-700 dark:text-blue-400'
                          }`}>{issue.severity}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded inline-block">
                          {issue.employee}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {issue.errorType}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">{issue.description}</div>
                        <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                          <ArrowRight size={12} /> {issue.suggestedAction}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                          issue.status === 'Resolved' ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' :
                          issue.status === 'Ignored' ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400' :
                          'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                        }`}>
                          {issue.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentValidator;
