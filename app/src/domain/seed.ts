import { DAY, HOUR, PROVIDERS, SERVICES, SOCIETIES } from './catalog';
import { acceptDrive, addNeighbours, capacityFor, closeGroup, finishJob, startJob } from './logic';
import type { Drive, ServiceId, State, User } from './types';

export const VERSION = 1;

export function slotOn(now: number, daysAhead: number, hour: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

export function emptyState(): State {
  return {
    version: VERSION, user: null, role: 'resident', theme: 'system', providerId: 'p1',
    services: structuredClone(SERVICES), societies: structuredClone(SOCIETIES), providers: structuredClone(PROVIDERS),
    drives: [], payments: [], claims: [], notices: [],
  };
}

/** Fills a society with sample groups so every screen has something to show. */
export function seedSociety(s: State, user: User, now: number) {
  const add = (serviceId: ServiceId, startsAt: number, joined: number, startedBy: string): Drive => {
    const service = s.services.find((x) => x.id === serviceId)!;
    const d: Drive = {
      id: `sample-${serviceId}-${s.drives.length}`, societyId: user.societyId, serviceId, startedBy, startsAt, cutoffAt: startsAt - DAY,
      capacity: capacityFor(service, s.providers), status: 'OPEN', tiers: structuredClone(service.tiers), soloPrice: service.soloPrice,
      declinedBy: [], bookings: [],
    };
    s.drives.push(d);
    addNeighbours(s, d.id, joined, now - 5 * HOUR);
    return d;
  };
  add('ac', slotOn(now, 4, 10), 17, 'Asha');
  add('ro', slotOn(now, 6, 11), 7, 'Asha');
  add('car', slotOn(now, 3, 8), 3, 'Asha');
  closeGroup(s, add('ac', slotOn(now, 2, 9), 12, 'Asha').id, now);

  const past = add('pest', slotOn(now, -9, 10), 11, 'Asha');
  closeGroup(s, past.id, past.cutoffAt);
  acceptDrive(s, past.id, 'p2', past.cutoffAt + HOUR);
  for (const b of past.bookings) {
    startJob(s, past.id, b.id, b.slotStart!);
    finishJob(s, past.id, b.id, b.otp, b.slotStart! + 40 * 60_000);
  }
  s.notices = [{
    id: 'welcome', title: 'Welcome to FlatOff', body: 'Three groups are open in your society. Join one, or start your own.', at: now, read: false,
  }];
}
