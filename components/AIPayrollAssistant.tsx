import React, { useState, useRef, useEffect } from 'react';
import { Bot, User, X, Loader2, Send, Minimize2, Maximize2, Sparkles } from 'lucide-react';
import Markdown from 'react-markdown';
import { askPayrollAssistant } from '../services/geminiService';
import { Employee, PayrollRun } from '../types';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
}

interface AIPayrollAssistantProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
  role?: 'admin' | 'employee';
  currentEmployee?: Employee;
}

export const AIPayrollAssistant: React.FC<AIPayrollAssistantProps> = ({ employees, payrollRuns, role = 'admin', currentEmployee }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'ai',
      content: 'Hello! I am your AI Payroll & HR Copilot. How can I assist you with calculations, insights, or compliance today?'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const contextData = role === 'admin' ? {
      role: 'Admin / HR',
      totalEmployees: employees.length,
      activeEmployees: employees.filter(e => e.status === 'Active').length,
      resignedEmployees: employees.filter(e => e.status === 'Resigned').length,
      departmentBreakdown: employees.reduce((acc, emp) => {
          acc[emp.department] = (acc[emp.department] || 0) + 1;
          return acc;
      }, {} as Record<string, number>),
      recentPayrollRuns: payrollRuns.slice(-3).map(run => ({
          month: run.month,
          status: run.status,
          totalPayout: run.totalPayout,
          totalTax: run.totalTax,
          totalPension: run.totalPension,
          employeeCount: run.entries.length
      })),
      history: messages.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n')
    } : {
      role: 'Employee',
      employeeProfile: currentEmployee ? {
         name: `${currentEmployee.firstName} ${currentEmployee.lastName}`,
         designation: currentEmployee.designation,
         basicSalary: currentEmployee.basicSalary,
         status: currentEmployee.status
      } : null,
      history: messages.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n')
    };

    const aiResponseText = await askPayrollAssistant(userMessage.content, contextData);

    const aiMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'ai',
      content: aiResponseText
    };

    setMessages(prev => [...prev, aiMessage]);
    setIsLoading(false);
  };

  const handleSuggestion = (text: string) => {
    setInput(text);
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-4 rounded-full shadow-2xl hover:scale-105 transition-transform z-50 flex items-center justify-center"
      >
        <Bot size={28} />
      </button>
    );
  }

  return (
    <div className={`fixed z-50 bottom-6 right-6 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl rounded-2xl overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'w-[80vw] h-[80vh] sm:w-[600px]' : 'w-[350px] h-[500px] sm:w-[400px] sm:h-[600px]'}`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-4 flex items-center justify-between text-white drop-shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
            <Bot size={24} className="text-indigo-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide">NexPay AI Copilot</h3>
            <p className="text-xs text-slate-400 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span> Online</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <button onClick={() => setIsExpanded(!isExpanded)} className="hover:text-white transition">
            {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button onClick={() => setIsOpen(false)} className="hover:text-white transition">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-900/50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm ${
              msg.role === 'user'
                ? 'bg-indigo-600 text-white rounded-tr-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-100 dark:border-slate-700 rounded-tl-sm'
            }`}>
              {msg.role === 'ai' && (
                <div className="flex items-center gap-2 mb-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  <Sparkles size={12} /> NexPay AI
                </div>
              )}
              <div className="whitespace-pre-wrap leading-relaxed markdown-body">
                {msg.role === 'ai' ? (
                   <Markdown>{msg.content}</Markdown>
                ) : (
                   msg.content
                )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-white dark:bg-slate-800 text-slate-500 rounded-2xl rounded-tl-sm p-4 text-sm shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-indigo-500" /> Thinking...
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts */}
      {messages.length < 3 && !isLoading && (
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex gap-2 overflow-x-auto no-scrollbar">
            <button onClick={() => handleSuggestion("Calculate PAYE for ₦500,000")} className="whitespace-nowrap text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-full transition">Calculate PAYE</button>
            <button onClick={() => handleSuggestion("Show payroll summary for this month")} className="whitespace-nowrap text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-full transition">Payroll Summary</button>
            <button onClick={() => handleSuggestion("Explain pension contribution rules")} className="whitespace-nowrap text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-full transition">Pension Rules</button>
        </div>
      )}

      {/* Input Area */}
      <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about payroll..."
            className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-indigo-600 text-white p-2.5 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};
