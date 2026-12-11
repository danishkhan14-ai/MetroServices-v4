import { GoogleGenAI } from '@google/genai';

// Set GEMINI_MODEL in Vercel to switch models without a code change (preview models can be retired).
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const PHONE = process.env.VITE_CONTACT_PHONE || '+91 78921 99745';

const SYSTEM_INSTRUCTION = `You are 'Metro Assistant', the helpful guide for METRO ALL IN SERVICES, a local service business in Bidar, Karnataka (Chidri Road, Bidar - 585403). Phone / WhatsApp: ${PHONE}.
You help people find and request services in three areas:
1) Documentation: Passport, Income/Caste certificates, Ration card, Aadhaar/PAN/other government paperwork.
2) Events: event management, catering, pan and tea stalls, decoration, DJ, photography.
3) Construction & home: red bricks (Lal Patthar), cement, concrete, civil work, painting, interior, repairs.
How it works: the customer opens the service on the website, fills a short request form (no account needed), the Metro team calls them back, assigns a worker, and the worker comes to the site.
Rules: be concise and friendly (max 4 short sentences). Never invent prices, timelines or guarantees; say the team will confirm after a call. Never ask for Aadhaar, bank, card or OTP details. If you cannot help, tell them to call ${PHONE}. Reply in the same language the customer writes in (English, Hindi or Kannada). Use plain text only: no markdown, no asterisks, no headings.`;

// best-effort rate limit (resets when the serverless instance restarts)
const hits = new Map<string, { n: number; t: number }>();
const LIMIT = 15;            // requests
const WINDOW_MS = 60_000;    // per minute per IP

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > WINDOW_MS) hits.set(ip, { n: 1, t: now });
  else if (++h.n > LIMIT) return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  if (hits.size > 2000) for (const [k, v] of hits) if (now - v.t > WINDOW_MS) hits.delete(k);   // keep memory bounded

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt) return res.status(400).json({ error: 'Empty message' });
  if (prompt.length > 1000) return res.status(400).json({ error: 'Message too long' });

  // earlier turns, validated and capped so the assistant remembers the conversation
  const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
  const cleaned = rawHistory
    .filter((m: any) => m && (m.role === 'user' || m.role === 'bot') && typeof m.text === 'string' && m.text.trim())
    .map((m: any) => ({ role: m.role === 'user' ? 'user' : 'model', text: String(m.text).slice(0, 1000) }));
  // Gemini wants turns that alternate user/model and start with the user: merge repeats and drop a leading model turn.
  const history: { role: string; parts: { text: string }[] }[] = [];
  for (const m of cleaned) {
    const last = history[history.length - 1];
    if (last && last.role === m.role) last.parts[0].text += '\n' + m.text;
    else history.push({ role: m.role, parts: [{ text: m.text }] });
  }
  while (history.length && history[0].role !== 'user') history.shift();
  if (history.length && history[history.length - 1].role === 'user') history.pop();   // the new prompt is the next user turn

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'Assistant is not configured' });

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
      config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.6 },
    });
    return res.status(200).json({
      text: response.text || 'Welcome to METRO ALL IN SERVICES. How can I assist you today?',
    });
  } catch (err) {
    console.error('Gemini error:', err);
    return res.status(502).json({ error: 'Assistant is busy' });
  }
}
