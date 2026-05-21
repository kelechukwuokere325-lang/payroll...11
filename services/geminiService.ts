import { GoogleGenAI, Type } from "@google/genai";
import { PayrollRun, EmployeeStatus, Employee, PayrollForecast } from '../types';

export const analyzePayroll = async (payrollRun: PayrollRun, previousRun?: PayrollRun | null) => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("API Key is missing for Gemini");
    return "API Key missing. Cannot perform AI audit.";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Prepare a summarized version of data to save tokens and focus attention
  const summaryData = {
    month: payrollRun.month,
    totalStaff: payrollRun.entries.length,
    totalPayout: payrollRun.totalPayout,
    entries: payrollRun.entries.map(e => ({
      name: e.employeeName,
      status: e.employeeStatus,
      netPay: e.netPay,
      tax: e.taxPAYE,
      pension: e.pensionEmployee,
      loanPaid: e.loanDeduction,
      overtime: e.overtime
    }))
  };

  let comparisonContext = "";
  if (previousRun) {
     const prevSummary = {
        month: previousRun.month,
        entries: previousRun.entries.map(e => ({
            name: e.employeeName,
            netPay: e.netPay,
            overtime: e.overtime
        }))
     };
     comparisonContext = `
     COMPARISON DATA (Previous Month - ${previousRun.month}):
     ${JSON.stringify(prevSummary)}
     
     INSTRUCTIONS FOR ANOMALY DETECTION:
     Compare the "Current Payroll Data" with "comparisonComparison Data".
     1. **Salary Spikes**: Identify employees whose Net Pay increased significantly (e.g., > 15%) compared to the previous month. State the percentage increase.
     2. **Overtime Anomalies**: Identify employees with sudden overtime spikes compared to previous month (e.g. they had 0 before and now have a lot).
     3. **Duplicate Payments**: Check for duplicate names/entries in the current run.
     `;
  }

  const prompt = `
    You are an expert HR and Payroll Auditor for a Nigerian manufacturing company.
    Analyze the following payroll run data for compliance and anomalies.
    
    ${comparisonContext}

    Current Payroll Data (${payrollRun.month}):
    ${JSON.stringify(summaryData)}
    
    Specific things to check (Standard Rules):
    1. **Ghost Workers**: Are there any employees with status '${EmployeeStatus.RESIGNED}' or '${EmployeeStatus.SUSPENDED}' who are receiving a Net Pay > 0? This is critical.
    2. **Unusual Overtime**: Flag any employee earning overtime that is more than 50% of their basic salary (if overtime > 0).
    3. **Tax/Pension Compliance**: Briefly confirm if tax and pension seem to be calculated (non-zero) for active employees.
    
    Output Format:
    Provide a professional Markdown report.
    - Start with an "Executive Summary".
    - Use a section "🚨 Anomaly Detected" for salary jumps, overtime spikes, or duplicates.
    - Use a section "⚠️ Compliance Risks" for ghost workers or tax issues.
    - If comparing, explicitly state: "Employee X salary increased by Y% compared to last month."
    - If everything looks good, state that the payroll appears clean.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } // Speed over deep thought for this
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Audit Error:", error);
    return "An error occurred while communicating with the AI Auditor.";
  }
};

export const explainPayrollBlock = async (issues: any[]) => {
  if (!process.env.GEMINI_API_KEY) return "API Key missing.";
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const prompt = `
    You are the Compliance Officer AI for a Nigerian company using PayNexus by Nexa Industries.
    The payroll finalization has been BLOCKED due to the following high-risk irregularities found in the draft:

    ${JSON.stringify(issues, null, 2)}

    Explain clearly and authoritatively why the payroll was blocked (Explainable AI).
    For each issue:
    1. **Explain the specific error** (e.g., "Ghost Worker detected" or "Pension Mismatch").
    2. **Explain the risk** (e.g., "Paying a resigned employee constitutes financial loss and fraud risk").
    3. **Recommend the immediate action** (e.g., "Remove Tola from payroll or update status").

    Keep it concise but stern. This is a safety intervention.
  `;

  try {
     const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });
    return response.text;
  } catch (e) {
    return "Unable to generate AI explanation at this time.";
  }
};

export const askPayrollAssistant = async (question: string, contextData: any) => {
   if (!process.env.GEMINI_API_KEY) {
    return "API Key missing.";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `
    You are NexPay AI, a smart finance and HR copilot for a Nigerian payroll platform.
    Your goal is to help HR teams, finance officers, admins, and employees interact with payroll data using natural language conversations.

    Context Data (Current Payroll/Employee Stats): 
    ${JSON.stringify(contextData, null, 2)}
    
    User Query: "${question}"
    
    Capabilities & Rules:
    1. **Payroll Calculations**: If asked to calculate PAYE, Pension, etc., use Nigerian standard rates (Pension is 8% employee, 10% employer. NHF is 2.5% of basic). Show the breakdown clearly.
    2. **Tax Law & Compliance**: Provide insights on Nigerian PAYE tax laws, exemptions, compliance deadlines, and penalties.
    3. **Insights & Analytics**: If asked for summaries, use the context data provided. Point out any interesting trends (like "Total payroll cost this month is X").
    4. **Role Constraints**: If the user is an "Employee", DO NOT reveal company-wide payroll totals, other employees' salaries, or executive analytics. Only answer questions related to their personal pay, general tax rules, or standard calculations.
    5. **Tone**: Be professional, authoritative, yet helpful like a premium enterprise AI copilot. Use markdown for tables, bolding, and bullet points to format data beautifully.
    6. **Security/Fraud**: If asked to detect ghost workers or fraud, explain what you would look for based on anomalies like active employees with no bank details or resigned employees still getting paid.

    Please provide a helpful, natural language response based on the above instructions.
  `;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt
    });
    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
      console.error("AI Assistant Error:", error);
      return "I couldn't process your request at this time. Please ensure my API key is configured correctly.";
  }
}

export const analyzePayrollDocument = async (base64Data: string, mimeType: string): Promise<any> => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `
    Analyze the provided payroll document (PDF, Image, or tabular data).
    Perform automated Document Validation & Fraud Detection for a Nigerian payroll system.
    Look for:
    - Ghost workers, fake records, multiple salaries for one person.
    - Duplicate Staff IDs, BVN/NIN, or Account numbers.
    - Suspicious edits or abnormal salary values.
    - Missing details or tax/pension miscalculations based on Nigerian tax regulations.

    Respond ONLY with a syntactically valid JSON object matching this exact structure, with NO Markdown wrapping or text outside the JSON:
    {
      "totalRecords": 105,
      "errorsFound": 4,
      "duplicateEntries": 2,
      "fraudRiskLevel": "High Risk",
      "accuracyScore": 88,
      "complianceStatus": "Review Required",
      "issues": [
        {
          "id": "1",
          "severity": "Critical",
          "employee": "John Doe (EMP-012)",
          "errorType": "Duplicate Bank Account",
          "description": "Account number 0123456789 is shared with Employee EMP-045.",
          "suggestedAction": "Verify account ownership and identity",
          "status": "Pending"
        }
      ]
    }
  `;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: [
            prompt,
            { inlineData: { data: base64Data, mimeType } }
        ]
    });
    
    let text = response.text || "{}";
    // Clean up potential markdown formatting
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(text);
  } catch (error) {
      console.error("Document Analysis Error:", error);
      throw error;
  }
}

export const generatePayrollForecast = async (runs: PayrollRun[], employees: Employee[]): Promise<PayrollForecast | null> => {
  if (!process.env.GEMINI_API_KEY) return null;
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Prepare data context
  const history = runs.map(r => ({ month: r.month, totalPayout: r.totalPayout }));
  const activeEmployees = employees
    .filter(e => e.status === EmployeeStatus.ACTIVE)
    .map(e => ({
       joinDate: e.joinDate,
       basicSalary: e.basicSalary,
       allowances: e.housingAllowance + e.transportAllowance
    }));
  
  // Identify recent hires (last 30 days) who might have had partial pay
  const today = new Date();
  const lastMonth = new Date();
  lastMonth.setMonth(today.getMonth() - 1);
  
  const prompt = `
    You are a Financial Planning AI for a company. 
    Predict the total payroll cost for the UPCOMING month based on historical trends and current employee roster changes.

    Historical Data (Past Months):
    ${JSON.stringify(history)}

    Current Active Employees Context:
    - Total Count: ${activeEmployees.length}
    - Recent Hires may have received pro-rated pay last month, but will receive full pay next month.
    - Check for linear growth trends in total payout.
    
    Your Task:
    1. Calculate a predicted total cost for next month.
    2. Identify key drivers (e.g. "Full month salary for new hires", "Historical overtime trend").
    3. Provide strategic advice for cash flow planning.

    Return the result in JSON format matching the schema.
  `;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              predictedCost: { type: Type.NUMBER, description: "The predicted total payroll cost in Naira" },
              percentageChange: { type: Type.NUMBER, description: "Percentage change from the last known month (e.g., 5.2)" },
              confidenceScore: { type: Type.STRING, description: "High, Medium, or Low" },
              factors: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "List of factors influencing the prediction" 
              },
              strategicAdvice: { type: Type.STRING, description: "Advice for the finance team regarding this forecast" }
            },
            required: ["predictedCost", "percentageChange", "factors", "strategicAdvice", "confidenceScore"]
          }
        }
    });

    if (response.text) {
        return JSON.parse(response.text) as PayrollForecast;
    }
    return null;

  } catch (e) {
    console.error("Forecast Error", e);
    return null;
  }
};

export const compareBiometricFaces = async (referenceImageBase64: string, liveCaptureBase64: string) => {
  if (!process.env.GEMINI_API_KEY) return { match: false, reason: "API Key Missing" };
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Clean the base64 strings (remove data:image/... prefix if present)
  const cleanRef = referenceImageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
  const cleanLive = liveCaptureBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

  const prompt = `
    You are a Biometric Security AI.
    Compare the person in the "Reference ID" image (Image 1) with the "Live Capture" image (Image 2).

    Task:
    1. Determine if both images feature the same person.
    2. Check if the Live Capture looks like a real human face (liveness check) and not a photo of a screen.
    3. Be strict. If they look different, return match: false.

    Return JSON:
    {
      "match": boolean,
      "reason": "Short explanation of why they match or mismatch."
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Fast vision model
      contents: {
        parts: [
           { inlineData: { mimeType: 'image/jpeg', data: cleanRef } },
           { inlineData: { mimeType: 'image/jpeg', data: cleanLive } },
           { text: prompt }
        ]
      },
      config: {
          responseMimeType: "application/json"
      }
    });

    if (response.text) {
        const result = JSON.parse(response.text);
        return {
            match: result.match === true,
            reason: result.reason || "Verification analysis complete."
        };
    }
    return { match: false, reason: "Unable to analyze images." };

  } catch (e) {
    console.error("Biometric Error", e);
    return { match: false, reason: "AI Service Error during verification." };
  }
};