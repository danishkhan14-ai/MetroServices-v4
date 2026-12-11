// The Gemini key lives only on the server (api/chat.ts). The browser just calls our own endpoint.
import { CONTACT_PHONE_PRETTY } from '../lib/config.ts';

const FALLBACK = `I am currently experiencing high traffic. Please call us on ${CONTACT_PHONE_PRETTY} and we will help you directly.`;

export interface ChatTurn { role: 'user' | 'bot'; text: string }

export const getGeminiResponse = async (prompt: string, history: ChatTurn[] = [], lang = 'en'): Promise<string> => {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, history: history.slice(-8), lang }),
    });
    if (!res.ok) return FALLBACK;
    const data = await res.json();
    return data.text || FALLBACK;
  } catch (error) {
    console.error('Assistant error:', error);
    return FALLBACK;
  }
};
