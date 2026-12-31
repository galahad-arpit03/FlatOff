import type { Provider, Service, Society } from './types';

const rs = (n: number) => n * 100;

export const DEPOSIT = rs(99);
export const COMMISSION_PERCENT = 12;
export const MIN_HOMES = 5;
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export const SERVICES: Service[] = [
  {
    id: 'ac', name: 'AC servicing', short: 'AC', unit: 'AC', minutes: 45, visitMinutes: 300,
    description: 'A full clean and cooling check for one split or window AC.',
    includes: ['Filter and coil cleaning', 'Drain pipe flush', 'Cooling and gas pressure check'],
    soloPrice: rs(599), tiers: [{ min: 5, price: rs(539) }, { min: 10, price: rs(489) }, { min: 20, price: rs(449) }],
    warrantyDays: 30, repeatDays: 120, active: true,
    extras: [{ id: 'gas', name: 'Gas top-up', price: rs(1200) }, { id: 'cap', name: 'Capacitor replacement', price: rs(450) }],
  },
  {
    id: 'ro', name: 'RO servicing', short: 'RO', unit: 'purifier', minutes: 30, visitMinutes: 300,
    description: 'Keeps your water purifier clean and flowing properly.',
    includes: ['Filter check and tank cleaning', 'TDS test before and after', 'Leak check'],
    soloPrice: rs(399), tiers: [{ min: 5, price: rs(359) }, { min: 10, price: rs(329) }, { min: 20, price: rs(299) }],
    warrantyDays: 30, repeatDays: 90, active: true,
    extras: [{ id: 'sed', name: 'Sediment filter', price: rs(250) }, { id: 'mem', name: 'RO membrane', price: rs(1400) }],
  },
  {
    id: 'pest', name: 'Pest control', short: 'Pest', unit: 'flat', minutes: 40, visitMinutes: 300,
    description: 'Cockroach and ant treatment for the kitchen and bathrooms.',
    includes: ['Gel and spray treatment', 'Kitchen, bathrooms and drains', 'Aftercare advice'],
    soloPrice: rs(899), tiers: [{ min: 5, price: rs(799) }, { min: 10, price: rs(729) }, { min: 20, price: rs(649) }],
    warrantyDays: 60, repeatDays: 180, active: true,
    extras: [{ id: 'bal', name: 'Balcony treatment', price: rs(199) }],
  },
  {
    id: 'car', name: 'Car wash', short: 'Car', unit: 'car', minutes: 30, visitMinutes: 300,
    description: 'An exterior wash and interior vacuum in your own parking spot.',
    includes: ['Foam wash and dry', 'Interior vacuum', 'Dashboard and glass wipe'],
    soloPrice: rs(349), tiers: [{ min: 5, price: rs(309) }, { min: 10, price: rs(279) }, { min: 20, price: rs(249) }],
    warrantyDays: 2, repeatDays: 14, active: true,
    extras: [{ id: 'wax', name: 'Wax polish', price: rs(299) }],
  },
  {
    id: 'clean', name: 'Deep cleaning', short: 'Clean', unit: 'flat', minutes: 180, visitMinutes: 540,
    description: 'Top-to-bottom cleaning of a 2 BHK flat.',
    includes: ['Kitchen degreasing', 'Bathroom descaling', 'Floors, fans and windows'],
    soloPrice: rs(3499), tiers: [{ min: 5, price: rs(3149) }, { min: 10, price: rs(2899) }, { min: 20, price: rs(2699) }],
    warrantyDays: 3, repeatDays: 180, active: true,
    extras: [{ id: 'sofa', name: 'Sofa shampoo (3 seats)', price: rs(699) }],
  },
];

export const SOCIETIES: Society[] = [
  { id: 's1', name: 'Palm Grove Heights', area: 'Sector 14', code: 'PALM14', flats: 200, status: 'APPROVED' },
  { id: 's2', name: 'Lakeview Residency', area: 'Lake Road', code: 'LAKE22', flats: 140, status: 'APPROVED' },
  { id: 's3', name: 'Sunrise Towers', area: 'Station Road', code: 'SUN108', flats: 320, status: 'PENDING' },
];

export const PROVIDERS: Provider[] = [
  {
    id: 'p1', name: 'CoolCare Services', services: ['ac', 'ro'], status: 'APPROVED',
    workers: [
      { id: 'w1', name: 'Ramesh K.', skill: 'AC technician', services: ['ac'], status: 'APPROVED' },
      { id: 'w2', name: 'Imran S.', skill: 'AC technician', services: ['ac'], status: 'APPROVED' },
      { id: 'w3', name: 'Manoj P.', skill: 'AC technician', services: ['ac'], status: 'APPROVED' },
      { id: 'w4', name: 'Gurpreet S.', skill: 'AC technician', services: ['ac'], status: 'APPROVED' },
      { id: 'w5', name: 'Joseph D.', skill: 'RO technician', services: ['ro'], status: 'APPROVED' },
      { id: 'w6', name: 'Lakshmi N.', skill: 'RO technician', services: ['ro'], status: 'APPROVED' },
    ],
  },
  {
    id: 'p2', name: 'FreshNest Home Care', services: ['pest', 'car', 'clean'], status: 'APPROVED',
    workers: [
      { id: 'w7', name: 'Vikas T.', skill: 'Pest control technician', services: ['pest'], status: 'APPROVED' },
      { id: 'w8', name: 'Rekha J.', skill: 'Pest control technician', services: ['pest'], status: 'APPROVED' },
      { id: 'w9', name: 'Salim A.', skill: 'Pest control technician', services: ['pest'], status: 'APPROVED' },
      { id: 'w10', name: 'Anwar H.', skill: 'Car care specialist', services: ['car'], status: 'APPROVED' },
      { id: 'w11', name: 'Dinesh V.', skill: 'Car care specialist', services: ['car'], status: 'APPROVED' },
      { id: 'w12', name: 'Sunita R.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w13', name: 'Mary F.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w14', name: 'Geeta B.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w15', name: 'Suresh L.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w16', name: 'Parveen Q.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w17', name: 'Bhavna C.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w18', name: 'Ajay W.', skill: 'Cleaning crew lead', services: ['clean'], status: 'APPROVED' },
      { id: 'w19', name: 'Deepa M.', skill: 'Cleaning crew lead', services: ['clean'], status: 'PENDING' },
    ],
  },
  {
    id: 'p3', name: 'QuickFix Partners', services: ['ac', 'pest'], status: 'PENDING',
    workers: [
      { id: 'w20', name: 'Karan B.', skill: 'Multi-service technician', services: ['ac', 'pest'], status: 'PENDING' },
    ],
  },
];

export const NEIGHBOURS = ['Asha', 'Rohan', 'Meera', 'Kabir', 'Nisha', 'Farhan', 'Divya', 'Joel', 'Ishaan', 'Tara', 'Sameer', 'Pooja',
  'Aditya', 'Zoya', 'Varun', 'Leela', 'Nikhil', 'Ritu', 'Arjun', 'Sana', 'Mohit', 'Kavya', 'Dev', 'Anita', 'Harsh', 'Priya', 'Yash', 'Neha',
  'Omkar', 'Swati'];
