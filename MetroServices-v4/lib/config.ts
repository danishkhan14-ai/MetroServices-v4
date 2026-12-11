// One place for business details. Override with env vars (see .env.example).
const env = import.meta.env as Record<string, string | undefined>;

export const CONTACT_PHONE = env.VITE_CONTACT_PHONE || '+917892199745';
export const CONTACT_PHONE_PRETTY = CONTACT_PHONE.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
export const WHATSAPP_NUMBER = CONTACT_PHONE.replace(/\D/g, '');          // 917892199745
export const CONTACT_EMAIL = env.VITE_CONTACT_EMAIL || 'ilyasahmed933@gmail.com';
export const SITE_URL = (env.VITE_SITE_URL || 'https://metroservices.vercel.app').replace(/\/$/, '');
export const ADDRESS = 'Chidri Road, Bidar - 585403, Karnataka';
export const BRAND = 'METRO ALL IN SERVICES';

export const waLink = (text: string, number: string = WHATSAPP_NUMBER) =>
  `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export const mapsLink = (location?: string | null, lat?: number | null, lng?: number | null) => {
  if (lat != null && lng != null) return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  if (location) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
  return '';
};

// Indian mobile numbers: keep digits, add 91 if the user typed a 10-digit number.
export const toWaNumber = (phone: string) => {
  const d = phone.replace(/\D/g, '');
  return d.length === 10 ? `91${d}` : d;
};
