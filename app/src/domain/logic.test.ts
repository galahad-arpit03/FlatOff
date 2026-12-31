import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, DEPOSIT, HOUR } from './catalog';
import * as L from './logic';
import { emptyState, seedSociety, slotOn } from './seed';
import type { State } from './types';

const now = new Date(2027, 3, 10, 12).getTime();
let s: State;
const start = (qty = 1) => L.startDrive(s, 'ac', slotOn(now, 3, 10), qty, now);
const get = (id: string) => L.getDrive(s, id);
const net = () => s.payments.reduce((n, p) => n + (p.kind === 'REFUND' ? -p.amount : p.amount), 0);

beforeEach(() => {
  s = emptyState();
  s.user = { name: 'Me', phone: '9876543210', flat: 'B-204', societyId: 's1' };
});

describe('pricing', () => {
  it.each([[4, undefined], [5, 53900], [9, 53900], [10, 48900], [19, 48900], [20, 44900], [50, 44900]])('%i homes', (n, price) => {
    expect(L.tierFor(s.services[0].tiers, n)?.price).toBe(price);
  });
  it('counts homes, not units, towards a tier', () => {
    const id = start(5);
    expect(L.homes(get(id))).toBe(1);
    L.closeGroup(s, id, now);
    expect(get(id).status).toBe('CANCELLED');
  });
  it('rejects tiers that do not get cheaper', () => {
    expect(() => L.setTiers(s, 'ac', 59900, [{ min: 5, price: 50000 }, { min: 10, price: 50000 }])).toThrow(L.RuleError);
  });
  it('keeps the price of open groups when the catalogue changes', () => {
    const id = start();
    L.setTiers(s, 'ac', 69900, [{ min: 5, price: 60000 }, { min: 10, price: 55000 }, { min: 20, price: 52000 }]);
    expect(L.currentPrice(get(id))).toBe(53900);
  });
});

describe('joining and leaving', () => {
  it('never exceeds capacity', () => {
    const id = start(3);
    L.addNeighbours(s, id, 500, now);
    expect(L.units(get(id))).toBe(get(id).capacity);
    expect(get(id).capacity).toBe(24);
    expect(new Set(get(id).bookings.map((b) => b.flat)).size).toBe(get(id).bookings.length);
  });
  it('blocks joining twice, after cutoff, and beyond the spots left', () => {
    const id = start();
    expect(() => L.joinDrive(s, id, 1, now)).toThrow('already joined');
    L.leaveDrive(s, id, now);
    const id2 = start();
    get(id2).bookings = [];
    expect(() => L.joinDrive(s, id2, 99, now)).toThrow('Only 24');
    expect(() => L.joinDrive(s, id2, 1, get(id2).cutoffAt)).toThrow('closed');
  });
  it('refunds before cutoff and keeps the deposit after', () => {
    const a = start(); L.leaveDrive(s, a, now);
    expect(net()).toBe(0);
    expect(get(a).status).toBe('CANCELLED');
    const b = start(); L.addNeighbours(s, b, 6, now); L.closeGroup(s, b, now);
    const price = get(b).finalPrice;
    L.leaveDrive(s, b, now);
    expect(get(b).finalPrice).toBe(price);
    expect(net()).toBe(7 * DEPOSIT);
  });
  it('needs a slot with time for neighbours to join', () => {
    expect(() => L.startDrive(s, 'ac', now + DAY, 1, now)).toThrow('25 hours');
  });
});

describe('cutoff', () => {
  it('cancels and refunds small groups', () => {
    const id = start(); L.addNeighbours(s, id, 3, now);
    expect(L.runCutoffs(s, get(id).cutoffAt)).toBe(true);
    expect(get(id).status).toBe('CANCELLED');
    expect(net()).toBe(0);
  });
  it('locks full groups at one price', () => {
    const id = start(); L.addNeighbours(s, id, 19, now);
    L.runCutoffs(s, get(id).cutoffAt);
    expect(get(id)).toMatchObject({ status: 'LOCKED', finalPrice: 44900 });
  });
});

describe('service day', () => {
  const ready = () => {
    const id = start(2); L.addNeighbours(s, id, 9, now); L.closeGroup(s, id, now); L.acceptDrive(s, id, 'p1', now);
    return id;
  };
  it('schedules everyone within the visit using verified workers only', () => {
    const id = start(); L.addNeighbours(s, id, 25, now); L.closeGroup(s, id, now); L.acceptDrive(s, id, 'p1', now);
    const all = get(id).bookings;
    const visits = all.map((b) => `${b.workerId}@${b.slotStart}`);
    expect(new Set(visits).size).toBe(all.length);
    for (const b of all) {
      expect(L.teamFor(s.providers[0], 'ac').map((w) => w.id)).toContain(b.workerId);
      expect(b.slotStart! + 45 * 60_000).toBeLessThanOrEqual(get(id).startsAt + 5 * HOUR);
    }
  });
  it('swaps workers without double-booking and refuses untrained ones', () => {
    const id = ready(); const other = get(id).bookings.filter((b) => b.qty === 1);
    const a = other[0]; const twin = other.find((b) => b !== a && b.slotStart === a.slotStart)!;
    const [x, y] = [a.workerId!, twin.workerId!];
    L.assignWorker(s, id, a.id, y);
    expect([a.workerId, twin.workerId]).toEqual([y, x]);
    expect(() => L.assignWorker(s, id, a.id, 'w5')).toThrow('trained');
  });
  it('can serve every price tier for every service', () => {
    for (const x of s.services) expect(L.capacityFor(x, s.providers), x.name).toBeGreaterThanOrEqual(20);
  });
  it('blocks unverified providers', () => {
    const id = start(); L.addNeighbours(s, id, 6, now); L.closeGroup(s, id, now);
    expect(() => L.acceptDrive(s, id, 'p3', now)).toThrow(L.RuleError);
  });
  it('needs the right code and an answer on extras', () => {
    const id = ready(); const b = L.myBooking(get(id))!;
    L.startJob(s, id, b.id, now);
    L.requestExtra(s, id, b.id, 'gas', now);
    expect(() => L.finishJob(s, id, b.id, b.otp, now)).toThrow('waiting');
    L.answerExtra(s, id, b.id, b.extras[0].id, true);
    expect(() => L.finishJob(s, id, b.id, 'nope', now)).toThrow('match');
    L.finishJob(s, id, b.id, b.otp, now);
    expect(L.balanceDue(get(id), b)).toBe(48900 * 2 + 120000 - DEPOSIT);
  });
  it('does not charge for rejected extras', () => {
    const id = ready(); const b = L.myBooking(get(id))!;
    L.startJob(s, id, b.id, now); L.requestExtra(s, id, b.id, 'gas', now);
    L.answerExtra(s, id, b.id, b.extras[0].id, false);
    expect(L.billTotal(get(id), b)).toBe(48900 * 2);
  });
  it('runs start to finish, with payments matching the bills', () => {
    const id = ready();
    L.advanceDemo(s, id, now); L.advanceDemo(s, id, now);
    expect(get(id).status).toBe('IN_PROGRESS');
    L.payBalance(s, id, now);
    expect(get(id).status).toBe('COMPLETED');
    expect(net()).toBe(L.driveRevenue(get(id)));
    L.rate(s, id, 5, 'Great');
    L.raiseClaim(s, id, 'It is leaking again', now);
    expect(() => L.raiseClaim(s, id, 'It is leaking again', now)).toThrow('already');
    expect(L.reminders(s, now + 115 * DAY)[0].due).toBe(true);
  });
  it('refuses claims after the warranty', () => {
    const id = ready(); L.advanceDemo(s, id, now); L.advanceDemo(s, id, now); L.payBalance(s, id, now);
    expect(() => L.raiseClaim(s, id, 'It is leaking again', now + 31 * DAY)).toThrow('warranty');
  });
  it('goes back to waiting when the provider withdraws, at the same price', () => {
    const id = ready(); L.declineDrive(s, id, 'p1', now);
    expect(get(id)).toMatchObject({ status: 'LOCKED', finalPrice: 48900 });
    expect(() => L.acceptDrive(s, id, 'p1', now)).toThrow(L.RuleError);
  });
  it('refunds everyone when cancelled', () => {
    const id = ready(); L.cancelDrive(s, id, 'x', now);
    expect(net()).toBe(0);
  });
  it('completes when the last home is a no-show', () => {
    const id = ready(); const d = get(id);
    const [last, ...rest] = d.bookings;
    for (const b of rest) { L.startJob(s, id, b.id, now); L.finishJob(s, id, b.id, b.otp, now); }
    L.markNoShow(s, id, last.id, now);
    expect(d.status).toBe('COMPLETED');
  });
});

it('seeds a consistent society', () => {
  seedSociety(s, s.user!, now);
  expect(s.drives.map((d) => d.status)).toEqual(['OPEN', 'OPEN', 'OPEN', 'LOCKED', 'COMPLETED']);
  expect(s.drives.every((d) => L.units(d) <= d.capacity)).toBe(true);
});

it('shows the same prices on the website as in the app', () => {
  const file = readFileSync('../website/assets/prices.js', 'utf8');
  const site = JSON.parse(file.slice(file.indexOf('{'), file.lastIndexOf('}') + 1));
  for (const x of s.services) {
    expect(site[x.name]).toEqual({ solo: x.soloPrice / 100, tiers: Object.fromEntries(x.tiers.map((t) => [t.min, t.price / 100])), warranty: x.warrantyDays });
  }
});
