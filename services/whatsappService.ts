import { Employee } from '../types';
import { formatCurrency } from './payrollUtils';
import { GoogleGenAI } from "@google/genai";

// Replace with your actual WhatsApp Cloud API configuration
const WHATSAPP_API_URL = "https://graph.facebook.com/v19.0/{phone_number_id}/messages";
const WHATSAPP_TOKEN = process.env.VITE_WHATSAPP_TOKEN || 'mock_token';
const PHONE_NUMBER_ID = process.env.VITE_WHATSAPP_PHONE_ID || 'mock_phone_id';

export const generateWhatsAppMessage = async (
  employee: Employee, 
  type: 'success' | 'failed' | 'processing' | 'summary' | 'advance',
  amount?: number,
  date?: string,
  reason?: string
): Promise<string> => {
  // Use Gemini to generate dynamic messages based on rules if an API key is present
  if (process.env.GEMINI_API_KEY) {
     const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
     
     const prompt = `
       You are a payroll notification system.
       Your job is to generate a clear, professional WhatsApp message for an employee.
       
       Rules:
       - Keep messages short and clear.
       - Always be polite and professional.
       - Include employee name, payroll status, amount, and date when available.
       - Do not include sensitive system data.
       - Format messages for WhatsApp readability (use line breaks, no long paragraphs).
       - Output ONLY the WhatsApp message text, nothing else.

       Employee Name: ${employee.firstName} ${employee.lastName}
       Message Type: ${type}
       Amount: ${amount ? formatCurrency(amount) : 'N/A'}
       Date: ${date || 'N/A'}
       Reason (if failed): ${reason || 'N/A'}
     `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });
      if (response.text) {
        return response.text;
      }
    } catch (e) {
      console.error("Error generating WhatsApp message with AI:", e);
      // Fallback to templates below
    }
  }

  // Template Callbacks
  const name = employee.firstName;
  const formattedAmount = amount ? formatCurrency(amount) : '';

  switch (type) {
    case 'success':
      return `Hello ${name} 👋\n\nYour salary has been successfully processed.\n\nAmount: ${formattedAmount}\nDate: ${date}\n\nRegards,\nPayroll Team`;
    case 'failed':
      return `Hello ${name} 👋\n\nWe could not process your salary payment.\n\nReason: ${reason || 'System error'}\n\nPlease contact HR or try again later.`;
    case 'processing':
      return `Hello ${name} 👋\n\nYour salary is currently being processed.\nYou will receive a confirmation once completed.\n\nRegards,\nPayroll Team`;
    case 'advance':
      return `Hello ${name} 👋\n\nYour salary advance request has been processed.\n\nAmount: ${formattedAmount}\nDate: ${date}\n\nRegards,\nPayroll Team`;
    case 'summary':
      return `Hello ${name} 👋\n\nHere is your salary breakdown summary for ${date}.\n\nNet Pay: ${formattedAmount}\n\nPlease check the portal for full details.`;
    default:
      return `Hello ${name},\n\nThis is a notification from the Payroll Team.`;
  }
};

export const sendWhatsAppNotification = async (
  employee: Employee, 
  message: string
): Promise<boolean> => {
  // Format phone number to international format, e.g. 07048063544 to 2347048063544
  // Assuming numbers starting with 0 get 234 prepended if Nigerian
  let phone = employee.phoneNumber || '';
  if (phone.startsWith('0')) {
    phone = '234' + phone.substring(1);
  } else if (phone.startsWith('+')) {
    phone = phone.substring(1);
  }

  const endpoint = WHATSAPP_API_URL.replace('{phone_number_id}', PHONE_NUMBER_ID);

  const payload = {
    messaging_product: "whatsapp",
    to: phone,
    type: "text",
    text: {
      body: message
    }
  };

  console.log(`[WhatsApp API Mock] Sending to ${phone}: \n${message}`);
  
  // In a real application, make a POST request to Meta Cloud API
  /*
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${WHATSAPP_TOKEN}\`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    return response.ok;
  } catch (error) {
    console.error("WhatsApp API Error:", error);
    return false;
  }
  */

  // Mocking delay and success for the preview environment
  return new Promise(resolve => setTimeout(() => resolve(true), 500));
};
