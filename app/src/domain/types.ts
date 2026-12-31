/** All money is stored as whole paise. */
export type Paise = number;

export type ServiceId = 'ac' | 'ro' | 'pest' | 'car' | 'clean';
export type DriveStatus = 'OPEN' | 'LOCKED' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus = 'JOINED' | 'CONFIRMED' | 'IN_PROGRESS' | 'DONE' | 'PAID' | 'NO_SHOW' | 'CANCELLED';
export type Approval = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Tier { min: number; price: Paise }
export interface RateItem { id: string; name: string; price: Paise }

export interface Service {
  id: ServiceId;
  name: string;
  short: string;
  unit: string;
  description: string;
  includes: string[];
  minutes: number;
  /** How long one worker can be on site during a visit. */
  visitMinutes: number;
  soloPrice: Paise;
  tiers: Tier[];
  warrantyDays: number;
  repeatDays: number;
  extras: RateItem[];
  active: boolean;
}

export interface Society { id: string; name: string; area: string; code: string; flats: number; status: Approval }
export interface Worker { id: string; name: string; skill: string; services: ServiceId[]; status: Approval }
export interface Provider {
  id: string; name: string; services: ServiceId[]; status: Approval; workers: Worker[];
}

export interface User { name: string; phone: string; flat: string; societyId: string }

export interface Extra { id: string; name: string; price: Paise; status: Approval }

export interface Booking {
  id: string;
  name: string;
  flat: string;
  mine: boolean;
  qty: number;
  status: BookingStatus;
  joinedAt: number;
  slotStart?: number;
  workerId?: string;
  otp: string;
  extras: Extra[];
  rating?: number;
  review?: string;
  completedAt?: number;
}

export interface Drive {
  id: string;
  societyId: string;
  serviceId: ServiceId;
  startedBy: string;
  startsAt: number;
  cutoffAt: number;
  capacity: number;
  status: DriveStatus;
  tiers: Tier[];
  soloPrice: Paise;
  finalPrice?: Paise;
  providerId?: string;
  declinedBy: string[];
  cancelReason?: string;
  bookings: Booking[];
}

export type PaymentKind = 'DEPOSIT' | 'BALANCE' | 'REFUND';
export interface Payment {
  id: string; driveId: string; bookingId: string; kind: PaymentKind; amount: Paise; at: number; mine: boolean;
}

export interface Claim {
  id: string; driveId: string; bookingId: string; name: string; flat: string; mine: boolean;
  issue: string; at: number; status: 'OPEN' | 'REVISIT' | 'RESOLVED';
}

export interface Notice { id: string; title: string; body: string; at: number; read: boolean; link?: string }

export type Role = 'resident' | 'provider' | 'admin';
export type Theme = 'system' | 'light' | 'dark';

export interface State {
  version: number;
  user: User | null;
  role: Role;
  theme: Theme;
  providerId: string;
  services: Service[];
  societies: Society[];
  providers: Provider[];
  drives: Drive[];
  payments: Payment[];
  claims: Claim[];
  notices: Notice[];
}
