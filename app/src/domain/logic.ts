import { COMMISSION_PERCENT, DAY, DEPOSIT, HOUR, MIN_HOMES, NEIGHBOURS } from './catalog';
import type { Booking, Drive, Notice, Paise, Payment, Provider, Service, ServiceId, State, Tier } from './types';

export class RuleError extends Error {}
const fail = (message: string): never => { throw new RuleError(message); };

let counter = 0;
export const uid = (prefix: string) =>
  `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- Reading ----------

export const liveBookings = (d: Drive) => d.bookings.filter((b) => b.status !== 'CANCELLED');
export const homes = (d: Drive) => liveBookings(d).length;
export const units = (d: Drive) => liveBookings(d).reduce((n, b) => n + b.qty, 0);
export const spotsLeft = (d: Drive) => Math.max(0, d.capacity - units(d));
export const myBooking = (d: Drive) => d.bookings.find((b) => b.mine && b.status !== 'CANCELLED');

export function tierFor(tiers: Tier[], count: number): Tier | undefined {
  return tiers.filter((t) => count >= t.min).sort((a, b) => b.min - a.min)[0];
}
export function nextTier(tiers: Tier[], count: number): Tier | undefined {
  return [...tiers].sort((a, b) => a.min - b.min).find((t) => t.min > count);
}
/** Price each home pays per unit right now. Below the minimum, the first tier is shown as the target. */
export function currentPrice(d: Drive): Paise {
  return d.finalPrice ?? tierFor(d.tiers, homes(d))?.price ?? d.tiers[0].price;
}
export const extrasTotal = (b: Booking) => b.extras.filter((e) => e.status === 'APPROVED').reduce((n, e) => n + e.price, 0);
export const billTotal = (d: Drive, b: Booking) => currentPrice(d) * b.qty + extrasTotal(b);
export const balanceDue = (d: Drive, b: Booking) => Math.max(0, billTotal(d, b) - DEPOSIT);
export const saving = (d: Drive, b: Booking) => (d.soloPrice - currentPrice(d)) * b.qty;

/** Verified workers who are trained for this service. */
export const teamFor = (p: Provider, serviceId: ServiceId) => p.workers.filter((w) => w.status === 'APPROVED' && w.services.includes(serviceId));
const providerCapacity = (p: Provider, service: Service) => teamFor(p, service.id).length * Math.floor(service.visitMinutes / service.minutes);

/** The most units one verified provider can finish in a single visit. */
export function capacityFor(service: Service, providers: Provider[]): number {
  return Math.max(0, ...providers.filter((p) => p.status === 'APPROVED' && p.services.includes(service.id)).map((p) => providerCapacity(p, service)));
}
export function canServe(p: Provider, d: Drive, service: Service): boolean {
  return p.status === 'APPROVED' && p.services.includes(d.serviceId) && !d.declinedBy.includes(p.id) && units(d) <= providerCapacity(p, service);
}
export const commission = (amount: Paise) => Math.round((amount * COMMISSION_PERCENT) / 100);
export function driveRevenue(d: Drive): Paise {
  return d.bookings.filter((b) => b.status === 'PAID').reduce((n, b) => n + billTotal(d, b), 0);
}
export function warrantyEnds(b: Booking, service: Service): number | undefined {
  return b.completedAt ? b.completedAt + service.warrantyDays * DAY : undefined;
}

export interface Reminder { service: Service; dueAt: number; due: boolean }
export function reminders(s: State, now: number): Reminder[] {
  const latest = new Map<ServiceId, number>();
  for (const d of s.drives) for (const b of d.bookings) {
    if (b.mine && b.completedAt) latest.set(d.serviceId, Math.max(latest.get(d.serviceId) ?? 0, b.completedAt));
  }
  return s.services.filter((x) => x.active && latest.has(x.id)).map((service) => {
    const dueAt = latest.get(service.id)! + service.repeatDays * DAY;
    return { service, dueAt, due: dueAt - now < 7 * DAY };
  }).sort((a, b) => a.dueAt - b.dueAt);
}

// ---------- Changing. Each action takes a private copy of the state and edits it. ----------

export const getDrive = (s: State, id: string): Drive => s.drives.find((d) => d.id === id) ?? fail('This group no longer exists.');
export const getService = (s: State, id: ServiceId): Service => s.services.find((x) => x.id === id)!;
const getBooking = (d: Drive, id: string): Booking => d.bookings.find((b) => b.id === id) ?? fail('This booking no longer exists.');

function notify(s: State, title: string, body: string, now: number, link?: string) {
  const n: Notice = { id: uid('n'), title, body, at: now, read: false, link };
  s.notices = [n, ...s.notices].slice(0, 60);
}
function pay(s: State, d: Drive, b: Booking, kind: Payment['kind'], amount: Paise, now: number) {
  if (amount > 0) s.payments.unshift({ id: uid('t'), driveId: d.id, bookingId: b.id, kind, amount, at: now, mine: b.mine });
}
/** Net amount held for one booking. */
export function paidFor(s: State, bookingId: string): Paise {
  return s.payments.filter((p) => p.bookingId === bookingId).reduce((n, p) => n + (p.kind === 'REFUND' ? -p.amount : p.amount), 0);
}
function refundAll(s: State, d: Drive, now: number) {
  for (const b of liveBookings(d)) {
    pay(s, d, b, 'REFUND', paidFor(s, b.id), now);
    b.status = 'CANCELLED';
  }
}
export const makeOtp = () => String(Math.floor(1000 + Math.random() * 9000));

export function newBooking(name: string, flat: string, mine: boolean, qty: number, now: number): Booking {
  return { id: uid('b'), name, flat, mine, qty, status: 'JOINED', joinedAt: now, otp: makeOtp(), extras: [] };
}

export function startDrive(s: State, serviceId: ServiceId, startsAt: number, qty: number, now: number): string {
  const user = s.user ?? fail('Sign in first.');
  const service = getService(s, serviceId);
  if (!service.active) fail('This service is paused right now.');
  if (startsAt - DAY < now + HOUR) fail('Pick a slot at least 25 hours away, so neighbours have time to join.');
  const capacity = capacityFor(service, s.providers);
  if (capacity < MIN_HOMES) fail('No verified provider can take this service right now.');
  const d: Drive = {
    id: uid('d'), societyId: user.societyId, serviceId, startedBy: user.name, startsAt, cutoffAt: startsAt - DAY, capacity,
    status: 'OPEN', tiers: structuredClone(service.tiers), soloPrice: service.soloPrice, declinedBy: [], bookings: [],
  };
  s.drives.unshift(d);
  joinDrive(s, d.id, qty, now);
  return d.id;
}

export function joinDrive(s: State, driveId: string, qty: number, now: number) {
  const user = s.user ?? fail('Sign in first.');
  const d = getDrive(s, driveId);
  if (d.status !== 'OPEN' || now >= d.cutoffAt) fail('This group has closed.');
  if (myBooking(d)) fail('You have already joined this group.');
  if (!Number.isInteger(qty) || qty < 1) fail('Choose at least one.');
  if (qty > spotsLeft(d)) fail(`Only ${spotsLeft(d)} left in this group.`);
  const b = newBooking(user.name, user.flat, true, qty, now);
  d.bookings.push(b);
  pay(s, d, b, 'DEPOSIT', DEPOSIT, now);
  notify(s, 'You’re in', `${getService(s, d.serviceId).name}: your spot is saved.`, now, `/drive/${d.id}`);
}

/** Demo helper: a neighbour joins. Returns how many joined. */
export function addNeighbours(s: State, driveId: string, count: number, now: number): number {
  const d = getDrive(s, driveId);
  if (d.status !== 'OPEN') fail('This group has closed.');
  const before = tierFor(d.tiers, homes(d));
  let added = 0;
  for (let i = 0; i < count && spotsLeft(d) > 0; i++) {
    const k = d.bookings.length;
    const flats = new Set(liveBookings(d).map((b) => b.flat));
    let n = k;
    let flat = '';
    do { flat = `${'ABCD'[n % 4]}-${(1 + (n * 3) % 12) * 100 + 1 + (n % 7)}`; n++; } while (flats.has(flat));
    const b = newBooking(NEIGHBOURS[k % NEIGHBOURS.length], flat, false, 1, now);
    d.bookings.push(b);
    pay(s, d, b, 'DEPOSIT', DEPOSIT, now);
    added++;
  }
  const after = tierFor(d.tiers, homes(d));
  if (after && after !== before && myBooking(d)) {
    notify(s, 'The price just dropped', `${homes(d)} homes joined. Everyone now pays ₹${after.price / 100}.`, now, `/drive/${d.id}`);
  }
  return added;
}

export function leaveDrive(s: State, driveId: string, now: number) {
  const d = getDrive(s, driveId);
  const b = myBooking(d) ?? fail('You are not in this group.');
  if (!['JOINED', 'CONFIRMED'].includes(b.status)) fail('This job has already started.');
  const free = d.status === 'OPEN' && now < d.cutoffAt;
  if (free) pay(s, d, b, 'REFUND', paidFor(s, b.id), now);
  b.status = 'CANCELLED';
  notify(s, 'Booking cancelled', free ? 'Your full deposit has been refunded.' : 'The group had closed, so the deposit is not refunded.', now, `/drive/${d.id}`);
  if (free && homes(d) === 0) { d.status = 'CANCELLED'; d.cancelReason = 'Everyone left the group.'; }
  if (!free) closeIfDone(s, d, now);
}

export function closeGroup(s: State, driveId: string, now: number) {
  const d = getDrive(s, driveId);
  if (d.status !== 'OPEN') fail('This group has already closed.');
  const mine = myBooking(d);
  const tier = tierFor(d.tiers, homes(d));
  if (!tier) {
    refundAll(s, d, now);
    d.status = 'CANCELLED';
    d.cancelReason = `Fewer than ${d.tiers[0].min} homes joined.`;
    if (mine) notify(s, 'Group didn’t fill', 'Not enough homes joined. Your deposit has been refunded.', now, `/drive/${d.id}`);
    return;
  }
  d.finalPrice = tier.price;
  d.status = 'LOCKED';
  for (const b of liveBookings(d)) b.status = 'CONFIRMED';
  if (mine) notify(s, 'Price locked', `${homes(d)} homes joined. Your final price is ₹${tier.price / 100}.`, now, `/drive/${d.id}`);
}

export function acceptDrive(s: State, driveId: string, providerId: string, now: number) {
  const d = getDrive(s, driveId);
  const p = s.providers.find((x) => x.id === providerId) ?? fail('Unknown provider.');
  const service = getService(s, d.serviceId);
  if (d.status !== 'LOCKED') fail('This group is not waiting for a provider.');
  if (!canServe(p, d, service)) fail('This provider cannot take the whole group.');
  const team = teamFor(p, service.id);
  d.providerId = p.id;
  d.status = 'ASSIGNED';
  // Each worker goes home to home; the next home goes to whoever is free first.
  const lanes = team.map(() => 0);
  for (const b of [...liveBookings(d)].sort((a, z) => a.flat.localeCompare(z.flat))) {
    const lane = lanes.indexOf(Math.min(...lanes));
    b.slotStart = d.startsAt + lanes[lane] * 60_000;
    lanes[lane] += b.qty * service.minutes;
    b.workerId = team[lane].id;
  }
  if (myBooking(d)) notify(s, 'Provider confirmed', `${p.name} will serve your whole group in one visit.`, now, `/drive/${d.id}`);
}

export function declineDrive(s: State, driveId: string, providerId: string, now: number) {
  const d = getDrive(s, driveId);
  if (d.status === 'LOCKED') { if (!d.declinedBy.includes(providerId)) d.declinedBy.push(providerId); return; }
  if (d.status !== 'ASSIGNED' || d.providerId !== providerId) fail('Work has already started.');
  d.declinedBy.push(providerId);
  unassign(d);
  if (myBooking(d)) notify(s, 'Finding a new provider', 'Your provider withdrew. Your price stays the same.', now, `/drive/${d.id}`);
}
function unassign(d: Drive) {
  d.providerId = undefined;
  d.status = 'LOCKED';
  for (const b of d.bookings) { b.workerId = undefined; b.slotStart = undefined; }
}

export function cancelDrive(s: State, driveId: string, reason: string, now: number) {
  const d = getDrive(s, driveId);
  if (!['OPEN', 'LOCKED', 'ASSIGNED'].includes(d.status)) fail('This group can no longer be cancelled.');
  const mine = myBooking(d);
  refundAll(s, d, now);
  d.status = 'CANCELLED';
  d.cancelReason = reason;
  if (mine) notify(s, 'Group cancelled', 'Your deposit has been refunded in full.', now, `/drive/${d.id}`);
}

export function assignWorker(s: State, driveId: string, bookingId: string, workerId: string) {
  const d = getDrive(s, driveId);
  const p = s.providers.find((x) => x.id === d.providerId) ?? fail('No provider yet.');
  if (!teamFor(p, d.serviceId).some((w) => w.id === workerId)) fail('Only verified workers trained for this service can be assigned.');
  const b = getBooking(d, bookingId);
  if (b.workerId === workerId) return;
  // Swap with whoever holds this worker's matching slot, so nobody is in two homes at once.
  const other = d.bookings.find((x) => x !== b && x.workerId === workerId && x.slotStart === b.slotStart && x.status === 'CONFIRMED');
  const end = (x: Booking) => x.slotStart! + x.qty * getService(s, d.serviceId).minutes * 60_000;
  const clash = d.bookings.some((x) => x !== b && x !== other && x.workerId === workerId && x.status !== 'CANCELLED' && x.slotStart! < end(b) && b.slotStart! < end(x));
  if (clash || (other && other.qty !== b.qty)) fail('That worker is busy in another flat at this time.');
  if (other) other.workerId = b.workerId;
  b.workerId = workerId;
}

export function startJob(s: State, driveId: string, bookingId: string, now: number) {
  const d = getDrive(s, driveId);
  const b = getBooking(d, bookingId);
  if (!['ASSIGNED', 'IN_PROGRESS'].includes(d.status) || b.status !== 'CONFIRMED') fail('This job cannot be started.');
  b.status = 'IN_PROGRESS';
  d.status = 'IN_PROGRESS';
  if (b.mine) notify(s, 'Work has started', 'Share your 4-digit code only when the job is finished.', now, `/drive/${d.id}`);
}

export function requestExtra(s: State, driveId: string, bookingId: string, itemId: string, now: number) {
  const d = getDrive(s, driveId);
  const b = getBooking(d, bookingId);
  const item = getService(s, d.serviceId).extras.find((e) => e.id === itemId) ?? fail('Not on the rate card.');
  if (b.status !== 'IN_PROGRESS') fail('Start the job first.');
  if (b.extras.some((e) => e.name === item.name && e.status !== 'REJECTED')) fail('This extra has already been requested.');
  // Sample neighbours approve straight away; the signed-in resident decides for themselves.
  b.extras.push({ id: uid('x'), name: item.name, price: item.price, status: b.mine ? 'PENDING' : 'APPROVED' });
  if (b.mine) notify(s, 'Approve extra work?', `${item.name} for ₹${item.price / 100}. Nothing is added unless you agree.`, now, `/drive/${d.id}`);
}

export function answerExtra(s: State, driveId: string, bookingId: string, extraId: string, yes: boolean) {
  const e = getBooking(getDrive(s, driveId), bookingId).extras.find((x) => x.id === extraId) ?? fail('Not found.');
  if (e.status !== 'PENDING') fail('You have already answered this.');
  e.status = yes ? 'APPROVED' : 'REJECTED';
}

export function finishJob(s: State, driveId: string, bookingId: string, otp: string, now: number) {
  const d = getDrive(s, driveId);
  const b = getBooking(d, bookingId);
  if (b.status !== 'IN_PROGRESS') fail('This job is not in progress.');
  if (b.extras.some((e) => e.status === 'PENDING')) fail('Extra work is still waiting for the resident’s answer.');
  if (b.otp !== otp.trim()) fail('That code doesn’t match. Ask the resident to check it.');
  b.status = 'DONE';
  b.completedAt = now;
  if (b.mine) notify(s, 'Job finished', 'Pay the balance to close your booking.', now, `/drive/${d.id}`);
  else { pay(s, d, b, 'BALANCE', balanceDue(d, b), now); b.status = 'PAID'; }
  closeIfDone(s, d, now);
}

export function markNoShow(s: State, driveId: string, bookingId: string, now: number) {
  const d = getDrive(s, driveId);
  const b = getBooking(d, bookingId);
  if (!['ASSIGNED', 'IN_PROGRESS'].includes(d.status) || b.status !== 'CONFIRMED') fail('This job cannot be marked as missed.');
  b.status = 'NO_SHOW';
  if (b.mine) notify(s, 'We missed you', 'Nobody was home, so the deposit was kept.', now, `/drive/${d.id}`);
  closeIfDone(s, d, now);
}

export function payBalance(s: State, driveId: string, now: number) {
  const d = getDrive(s, driveId);
  const b = myBooking(d) ?? fail('You are not in this group.');
  if (b.status !== 'DONE') fail('There is nothing to pay yet.');
  pay(s, d, b, 'BALANCE', balanceDue(d, b), now);
  b.status = 'PAID';
  const service = getService(s, d.serviceId);
  notify(s, 'Payment complete', `Your ${service.warrantyDays}-day warranty is active.`, now, `/drive/${d.id}`);
  closeIfDone(s, d, now);
}

function closeIfDone(s: State, d: Drive, now: number) {
  if (!['LOCKED', 'ASSIGNED', 'IN_PROGRESS'].includes(d.status)) return;
  const open = d.bookings.some((b) => ['CONFIRMED', 'IN_PROGRESS', 'DONE'].includes(b.status));
  if (open) return;
  const served = d.bookings.some((b) => b.status === 'PAID');
  d.status = served ? 'COMPLETED' : 'CANCELLED';
  if (!served) d.cancelReason = 'No homes were served.';
  else if (d.bookings.some((b) => b.mine && b.status === 'PAID')) notify(s, 'Group complete', `All ${d.bookings.filter((b) => b.status === 'PAID').length} homes are done.`, now, `/drive/${d.id}`);
}

export function rate(s: State, driveId: string, stars: number, review: string) {
  const b = myBooking(getDrive(s, driveId)) ?? fail('You are not in this group.');
  if (b.status !== 'PAID') fail('You can rate after paying.');
  if (stars < 1 || stars > 5) fail('Choose between 1 and 5 stars.');
  b.rating = stars;
  b.review = review.trim().slice(0, 300);
}

export function raiseClaim(s: State, driveId: string, issue: string, now: number) {
  const d = getDrive(s, driveId);
  const b = myBooking(d) ?? fail('You are not in this group.');
  const ends = warrantyEnds(b, getService(s, d.serviceId));
  if (b.status !== 'PAID' || !ends || now > ends) fail('The warranty is not active.');
  if (issue.trim().length < 10) fail('Tell us a little more, at least 10 characters.');
  if (s.claims.some((c) => c.bookingId === b.id && c.status !== 'RESOLVED')) fail('You already have an open claim for this booking.');
  s.claims.unshift({ id: uid('c'), driveId, bookingId: b.id, name: b.name, flat: b.flat, mine: true, issue: issue.trim().slice(0, 500), at: now, status: 'OPEN' });
}

export function updateClaim(s: State, claimId: string, status: 'REVISIT' | 'RESOLVED', now: number) {
  const c = s.claims.find((x) => x.id === claimId) ?? fail('Not found.');
  c.status = status;
  if (c.mine) notify(s, status === 'REVISIT' ? 'Free revisit approved' : 'Claim resolved',
    status === 'REVISIT' ? 'Your provider will come back at no charge.' : 'Your warranty claim is closed.', now, `/drive/${c.driveId}`);
}

export function setTiers(s: State, serviceId: ServiceId, soloPrice: Paise, tiers: Tier[]) {
  if (!tiers.every((t) => Number.isInteger(t.price) && t.price > DEPOSIT)) fail('Each price must be more than the ₹99 deposit.');
  let last = soloPrice;
  for (const t of tiers) { if (t.price >= last) fail('Each bigger group must get a lower price.'); last = t.price; }
  const service = getService(s, serviceId);
  service.soloPrice = soloPrice;
  service.tiers = tiers;
}

/** Closes every group whose cutoff has passed. Returns whether anything changed. */
export function runCutoffs(s: State, now: number): boolean {
  const late = s.drives.filter((d) => d.status === 'OPEN' && now >= d.cutoffAt);
  late.forEach((d) => closeGroup(s, d.id, now));
  return late.length > 0;
}

/** Demo helper: moves the resident's group to its next stage. */
export function advanceDemo(s: State, driveId: string, now: number) {
  const d = getDrive(s, driveId);
  const mine = myBooking(d);
  if (d.status === 'OPEN') return closeGroup(s, d.id, now);
  if (d.status === 'LOCKED') {
    const p = s.providers.find((x) => canServe(x, d, getService(s, d.serviceId)));
    return p ? acceptDrive(s, d.id, p.id, now) : cancelDrive(s, d.id, 'No provider was available.', now);
  }
  if (mine?.status === 'CONFIRMED') return startJob(s, d.id, mine.id, now);
  if (mine?.status === 'IN_PROGRESS') {
    if (mine.extras.some((e) => e.status === 'PENDING')) fail('Answer the extra work request first.');
    finishJob(s, d.id, mine.id, mine.otp, now);
    for (const b of d.bookings) {
      if (b.status === 'CONFIRMED') startJob(s, d.id, b.id, now);
      if (!b.mine && b.status === 'IN_PROGRESS') finishJob(s, d.id, b.id, b.otp, now);
    }
  }
}
