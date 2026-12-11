export enum ServiceCategory {
  SOCIAL = 'SOCIAL',
  EVENT = 'EVENT',
  HOME = 'HOME'
}

export const CATEGORY_SLUG: Record<ServiceCategory, 'social' | 'event' | 'home'> = {
  [ServiceCategory.SOCIAL]: 'social',
  [ServiceCategory.EVENT]: 'event',
  [ServiceCategory.HOME]: 'home',
};

export const SLUG_CATEGORY: Record<string, ServiceCategory> = {
  social: ServiceCategory.SOCIAL,
  event: ServiceCategory.EVENT,
  home: ServiceCategory.HOME,
};

export interface ServiceMeta {
  priceFrom: string;
  duration: string;
  rating: number;
  reviews: number;
}

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  icon: string;
  image?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  isTrending?: boolean;
  trendingRank?: number;
  isActive?: boolean;
  /** Indicative guidance only — the team confirms the real price on call. */
  meta?: ServiceMeta;
}

export type BookingStatus =
  | 'INQUIRY' | 'CONTACTED' | 'ASSIGNED' | 'ACCEPTED' | 'ON_THE_WAY' | 'REACHED' | 'COMPLETED' | 'CANCELLED';

export const ALL_STATUSES: BookingStatus[] = ['INQUIRY', 'CONTACTED', 'ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED', 'COMPLETED', 'CANCELLED'];
export const CLOSED_STATUSES: BookingStatus[] = ['COMPLETED', 'CANCELLED'];

// A row of public.bookings
export interface BookingRow {
  id: string;
  request_code: string;
  user_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  service_id: string | null;
  service_name: string;
  status: BookingStatus;
  worker_id: string | null;
  location: string | null;
  preferred_date: string | null;
  details: string | null;
  lat: number | null;
  lng: number | null;
  source: 'service' | 'contact';
  notes: string | null;          // instructions for the worker
  worker_note: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface WorkerRow {
  id: string;
  worker_code: string;
  full_name: string;
  phone: string;
  email: string | null;
  skill: string | null;
  area: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  notes: string | null;
  user_id: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  recipient_id: string;
  actor_role: 'user' | 'worker' | 'admin' | 'system';
  type: string;
  title: string;
  body: string | null;
  booking_id: string | null;
  is_read: boolean;
  created_at: string;
}

export type Theme = 'light' | 'dark';
