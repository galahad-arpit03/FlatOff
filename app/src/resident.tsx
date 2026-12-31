import { Bell, Check, ChevronRight, Phone, Plus, Share2, ShieldCheck, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { DEPOSIT } from './domain/catalog';
import * as L from './domain/logic';
import { slotOn } from './domain/seed';
import type { Drive, ServiceId, Theme } from './domain/types';
import { useStore } from './store';
import { day, DriveBadge, Empty, go, Header, nudge, plural, rupees, ServiceIcon, Sheet, Stepper, TierTrack, time, Tower, until, useConfirm } from './ui';

function DriveCard({ d }: { d: Drive }) {
  const { s } = useStore();
  const service = L.getService(s, d.serviceId);
  const top = d.tiers[d.tiers.length - 1].min;
  return (
    <a className="card drive" href={`#/drive/${d.id}`}>
      <div className="row top">
        <ServiceIcon id={d.serviceId} />
        <div className="grow"><h3>{service.name}</h3><p className="muted">{day(d.startsAt)}, {time(d.startsAt)}</p></div>
        <div className="price"><b>{rupees(L.currentPrice(d))}</b><s>{rupees(d.soloPrice)}</s></div>
      </div>
      <div className="track-bar"><span style={{ width: `${Math.min(100, (L.homes(d) / top) * 100)}%` }} /></div>
      <div className="row between small">
        <span>{d.status === 'OPEN' ? <><b>{plural(L.homes(d), 'home')}</b> · {nudge(d)}</> : nudge(d)}</span>
        {L.myBooking(d) ? <span className="badge good"><Check size={13} /> Joined</span> : d.status === 'OPEN' ? <span className="muted">{until(d.cutoffAt)}</span> : <DriveBadge status={d.status} />}
      </div>
    </a>
  );
}

const mySociety = (s: ReturnType<typeof useStore>['s']) => s.drives.filter((d) => d.societyId === s.user!.societyId);

export function Home() {
  const { s } = useStore();
  const open = mySociety(s).filter((d) => d.status === 'OPEN').sort((a, b) => a.cutoffAt - b.cutoffAt);
  const mine = mySociety(s).filter((d) => L.myBooking(d) && ['LOCKED', 'ASSIGNED', 'IN_PROGRESS'].includes(d.status));
  const due = L.reminders(s, Date.now()).filter((r) => r.due);
  const unread = s.notices.filter((n) => !n.read).length;
  const society = s.societies.find((x) => x.id === s.user!.societyId)!;
  return (
    <>
      <header className="head home-head">
        <div className="grow"><p className="muted">{society.name}</p><h1>Hi, {s.user!.name.split(' ')[0]}</h1></div>
        <a className="icon-btn" href="#/notices" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}><Bell />{unread > 0 && <i className="dot" />}</a>
      </header>
      {due.map((r) => (
        <a key={r.service.id} className="card remind row" href={`#/start/${r.service.id}`}><ServiceIcon id={r.service.id} /><span className="grow"><b>{r.service.name} is due again</b><br /><span className="muted">Start a group for {day(r.dueAt)}</span></span><ChevronRight /></a>
      ))}
      {mine.length > 0 && <section><h2>Coming up</h2><div className="grid">{mine.map((d) => <DriveCard key={d.id} d={d} />)}</div></section>}
      <section>
        <h2>Open in your society</h2>
        {open.length ? <div className="grid">{open.map((d) => <DriveCard key={d.id} d={d} />)}</div>
          : <div className="card"><p>No groups are open right now. Pick a service below and be the first.</p></div>}
      </section>
      <section>
        <h2>Start a group</h2>
        <div className="services">
          {s.services.filter((x) => x.active).map((x) => (
            <a key={x.id} href={`#/start/${x.id}`} className="card service"><ServiceIcon id={x.id} big /><b>{x.name}</b><span className="muted small">from {rupees(x.tiers[x.tiers.length - 1].price)}</span></a>
          ))}
        </div>
      </section>
    </>
  );
}

export function Start({ id }: { id: string }) {
  const { s, act } = useStore();
  const service = s.services.find((x) => x.id === id && x.active);
  const [offset, setOffset] = useState(4);
  const [hour, setHour] = useState(10);
  const [qty, setQty] = useState(1);
  const [paying, setPaying] = useState(false);
  if (!service) return <><Header title="Start a group" back="" /><Empty title="This service is paused"><a className="btn" href="#/">Back to home</a></Empty></>;
  const now = Date.now();
  const startsAt = slotOn(now, offset, hour);
  const similar = mySociety(s).filter((d) => d.serviceId === service.id && d.status === 'OPEN');
  const capacity = L.capacityFor(service, s.providers);
  const confirm = () => {
    let made = '';
    if (act((d) => { made = L.startDrive(d, service.id, startsAt, qty, Date.now()); }, 'Group started. Now invite your neighbours.')) go(`drive/${made}`);
    else setPaying(false);
  };
  return (
    <>
      <Header title={service.name} back="" />
      <div className="two">
        <div>
          <p className="lead">{service.description}</p>
          <ul className="ticks">{service.includes.map((x) => <li key={x}><Check size={18} />{x}</li>)}</ul>
          <div className="card">
            <h2>What you’ll pay</h2>
            <table className="prices"><tbody>
              <tr><td>On your own</td><td><s>{rupees(service.soloPrice)}</s></td></tr>
              {service.tiers.map((t) => <tr key={t.min}><td>{t.min}+ homes</td><td><b>{rupees(t.price)}</b></td></tr>)}
            </tbody></table>
            <p className="muted small">Per {service.unit}. Everyone pays the same final price. Includes a {service.warrantyDays}-day warranty.</p>
          </div>
        </div>
        <div>
          {similar.length > 0 && <section><h2>Already open</h2><p className="muted">Joining gets everyone to a lower price sooner.</p>{similar.map((d) => <DriveCard key={d.id} d={d} />)}</section>}
          <form className="card" onSubmit={(e) => { e.preventDefault(); setPaying(true); }}>
            <h2>{similar.length ? 'Or start your own' : 'Choose a slot'}</h2>
            <fieldset><legend>Day</legend><div className="chips scroll">
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <button type="button" key={n} aria-pressed={offset === n} onClick={() => setOffset(n)}>{day(slotOn(now, n, 10))}</button>)}
            </div></fieldset>
            <fieldset><legend>Team arrives at</legend><div className="chips">
              {[8, 10, 12, 14].map((h) => <button type="button" key={h} aria-pressed={hour === h} onClick={() => setHour(h)}>{time(slotOn(now, 2, h))}</button>)}
            </div></fieldset>
            <div className="row between"><span>How many {service.unit}s?</span><Stepper label={`Number of ${service.unit}s`} value={qty} max={Math.min(5, capacity)} onChange={setQty} /></div>
            <button className="btn">Start this group</button>
          </form>
        </div>
      </div>
      {paying && <Deposit qty={qty} unit={service.unit} onClose={() => setPaying(false)} onPay={confirm} />}
    </>
  );
}

function Deposit({ qty, unit, onClose, onPay }: { qty: number; unit: string; onClose: () => void; onPay: () => void }) {
  return (
    <Sheet title="Save your spot" onClose={onClose}>
      <div className="row between big-row"><span>Deposit for {plural(qty, unit)}</span><b>{rupees(DEPOSIT)}</b></div>
      <ul className="ticks">
        <li><Check size={18} />Taken off your final bill</li>
        <li><Check size={18} />Refunded in full if you leave before the group closes</li>
        <li><Check size={18} />Refunded in full if too few homes join</li>
      </ul>
      <p className="note">Preview mode: no real money moves.</p>
      <button className="btn" onClick={onPay}>Pay {rupees(DEPOSIT)} (simulated)</button>
    </Sheet>
  );
}

const STAGES = ['Group open', 'Price locked', 'Provider confirmed', 'Work done', 'Paid'];
function stage(d: Drive) {
  const b = L.myBooking(d);
  if (b?.status === 'PAID') return 5;
  if (b?.status === 'DONE') return 4;
  if (['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'].includes(d.status)) return 3;
  return d.status === 'LOCKED' ? 2 : 1;
}

export function DrivePage({ id }: { id: string }) {
  const { s, act } = useStore();
  const { confirm, node } = useConfirm();
  const [sheet, setSheet] = useState<'join' | 'pay' | 'claim' | null>(null);
  const [qty, setQty] = useState(1);
  const [issue, setIssue] = useState('');
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState('');
  const d = s.drives.find((x) => x.id === id && x.societyId === s.user!.societyId);
  if (!d) return <><Header title="Group" back="" /><Empty title="We can’t find this group"><p className="muted">It may belong to another society.</p><a className="btn" href="#/">Back to home</a></Empty></>;
  const service = L.getService(s, d.serviceId);
  const b = L.myBooking(d);
  const provider = s.providers.find((p) => p.id === d.providerId);
  const worker = provider?.workers.find((w) => w.id === b?.workerId);
  const claim = s.claims.find((c) => c.bookingId === b?.id);
  const ends = b && L.warrantyEnds(b, service);
  const society = s.societies.find((x) => x.id === d.societyId)!;
  const n = L.homes(d);
  const next = L.nextTier(d.tiers, n);
  const share = `${service.name} at ${society.name}, ${day(d.startsAt)}. ${plural(n, 'home')} joined so far. ${next && d.status === 'OPEN' ? `${next.min - n} more and we all pay ${rupees(next.price)} instead of ${rupees(d.soloPrice)}. ` : ''}Join on FlatOff with code ${society.code}: https://galahad-arpit03.github.io/FlatOff/app/`;
  const at = stage(d);
  return (
    <>
      <Header title={service.name} back="" action={<DriveBadge status={d.status} />} />
      <div className="two">
        <div>
          <div className="hero-card">
            <div className="grow">
              <p>{d.status === 'OPEN' ? 'Price right now' : 'Final price'}</p>
              <strong className="huge">{rupees(L.currentPrice(d))}</strong>
              <p>per {service.unit}, instead of <s>{rupees(d.soloPrice)}</s></p>
              <p className="pill">{d.status === 'CANCELLED' ? 'Group cancelled' : nudge(d)}</p>
            </div>
            <Tower lit={d.status === 'CANCELLED' ? 0 : n} />
          </div>
          {d.status === 'CANCELLED' ? <div className="card"><h2>This group was cancelled</h2><p>{d.cancelReason} Every deposit from before the cancellation was refunded.</p></div> : <TierTrack drive={d} />}
          <dl className="card facts">
            <div><dt>Visit</dt><dd>{day(d.startsAt)}, from {time(d.startsAt)}</dd></div>
            {d.status === 'OPEN' && <div><dt>Group closes</dt><dd>{day(d.cutoffAt)}, {time(d.cutoffAt)}</dd></div>}
            <div><dt>Started by</dt><dd>{d.startedBy}</dd></div>
            {d.status === 'OPEN' && <div><dt>Spots left</dt><dd>{L.spotsLeft(d)}</dd></div>}
            <div><dt>Warranty</dt><dd>{service.warrantyDays} days</dd></div>
            {provider && <div><dt>Provider</dt><dd>{provider.name}</dd></div>}
          </dl>
        </div>
        <div>
          {!b && d.status === 'OPEN' && (
            <div className="card cta">
              <div className="row between"><span>How many {service.unit}s?</span><Stepper label={`Number of ${service.unit}s`} value={qty} max={Math.min(5, L.spotsLeft(d))} onChange={setQty} /></div>
              <button className="btn" disabled={L.spotsLeft(d) < 1} onClick={() => setSheet('join')}>{L.spotsLeft(d) < 1 ? 'Group is full' : `Join for ${rupees(DEPOSIT)} deposit`}</button>
            </div>
          )}
          {b && d.status !== 'CANCELLED' && (
            <div className="card">
              <h2>Your booking</h2>
              {b.status === 'NO_SHOW' ? <p>Nobody was home for this visit, so the deposit was kept.</p> : (
                <ol className="stages">{STAGES.map((x, i) => <li key={x} className={i < at ? 'done' : ''} aria-current={i === at - 1 ? 'step' : undefined}><i>{i < at && <Check size={13} />}</i>{x}</li>)}</ol>
              )}
              {b.slotStart && ['CONFIRMED', 'IN_PROGRESS'].includes(b.status) && <p><b>{time(b.slotStart)}</b> is your time slot{worker && <>, with <b>{worker.name}</b></>}.</p>}
              {worker && <p className="row small"><ShieldCheck size={18} /> {worker.skill}, verified</p>}
              {['CONFIRMED', 'IN_PROGRESS'].includes(b.status) && d.providerId && <div className="otp-box"><span>Completion code<br /><span className="small muted">Share it only when the job is finished</span></span><b className="code">{b.otp}</b></div>}
              {b.extras.map((e) => (
                <div key={e.id} className="extra">
                  <div className="row between"><span>{e.name}</span><b>{rupees(e.price)}</b></div>
                  {e.status === 'PENDING' ? <div className="row stretch"><button className="btn ghost" onClick={() => act((x) => L.answerExtra(x, d.id, b.id, e.id, false), 'Extra work declined')}>No thanks</button><button className="btn" onClick={() => act((x) => L.answerExtra(x, d.id, b.id, e.id, true), 'Extra work approved')}>Approve</button></div>
                    : <p className="muted small">{e.status === 'APPROVED' ? 'Approved by you' : 'Declined, not charged'}</p>}
                </div>
              ))}
              {['DONE', 'PAID'].includes(b.status) && (
                <table className="prices"><tbody>
                  <tr><td>{service.name} × {b.qty}</td><td>{rupees(L.currentPrice(d) * b.qty)}</td></tr>
                  {L.extrasTotal(b) > 0 && <tr><td>Approved extras</td><td>{rupees(L.extrasTotal(b))}</td></tr>}
                  <tr><td>Deposit paid</td><td>−{rupees(DEPOSIT)}</td></tr>
                  <tr className="sum"><td>{b.status === 'PAID' ? 'Balance paid' : 'Balance due'}</td><td>{rupees(L.balanceDue(d, b))}</td></tr>
                  <tr className="saved"><td>You saved</td><td>{rupees(L.saving(d, b))}</td></tr>
                </tbody></table>
              )}
              {b.status === 'DONE' && <button className="btn" onClick={() => setSheet('pay')}>Pay {rupees(L.balanceDue(d, b))}</button>}
              {b.status === 'PAID' && !b.rating && (
                <form className="rate" onSubmit={(e: FormEvent) => { e.preventDefault(); act((x) => L.rate(x, d.id, stars, review), 'Thanks for rating'); }}>
                  <fieldset><legend>How was it?</legend><div className="stars">{[1, 2, 3, 4, 5].map((x) => <button type="button" key={x} aria-label={plural(x, 'star')} aria-pressed={stars === x} className={x <= stars ? 'on' : ''} onClick={() => setStars(x)}><Star /></button>)}</div></fieldset>
                  {stars > 0 && <><label>Anything to add? (optional)<textarea maxLength={300} rows={2} value={review} onChange={(e) => setReview(e.target.value)} /></label><button className="btn">Send rating</button></>}
                </form>
              )}
              {b.rating && <p>You rated this {b.rating} out of 5.</p>}
              {ends && b.status === 'PAID' && (
                <div className="warranty"><ShieldCheck /><div className="grow"><b>Warranty until {day(ends)}</b>
                  {claim && <p className="small">{claim.status === 'OPEN' ? 'Your claim is being reviewed.' : claim.status === 'REVISIT' ? 'Free revisit approved.' : 'Your last claim was resolved.'}</p>}
                  {(!claim || claim.status === 'RESOLVED') && Date.now() < ends && <button className="link" onClick={() => setSheet('claim')}>Something wrong? Make a claim</button>}
                </div></div>
              )}
            </div>
          )}
          {b && d.status === 'OPEN' && <a className="btn sun" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(share)}`}><Share2 size={19} /> Invite on WhatsApp</a>}
          {n > 0 && d.status !== 'CANCELLED' && (
            <div className="card"><h2>{plural(n, 'home')} in</h2><div className="people">{L.liveBookings(d).slice(0, 14).map((x) => <span key={x.id} className={x.mine ? 'me' : ''}>{x.mine ? 'You' : x.name}</span>)}{n > 14 && <span>+{n - 14}</span>}</div></div>
          )}
          {b && ['OPEN', 'LOCKED', 'ASSIGNED', 'IN_PROGRESS'].includes(d.status) && b.status !== 'DONE' && b.status !== 'PAID' && b.status !== 'NO_SHOW' && (
            <div className="demo">
              <h2>Preview controls</h2>
              <p className="small">There’s no live society behind this preview, so you play the neighbours and the provider.</p>
              <div className="row wrap">
                {d.status === 'OPEN' && <><button className="btn ghost sm" disabled={!L.spotsLeft(d)} onClick={() => act((x) => { L.addNeighbours(x, d.id, 1, Date.now()); })}><Plus size={16} /> 1 neighbour</button>
                  <button className="btn ghost sm" disabled={!L.spotsLeft(d)} onClick={() => act((x) => { L.addNeighbours(x, d.id, 5, Date.now()); })}><Plus size={16} /> 5 neighbours</button></>}
                <button className="btn ghost sm" onClick={() => act((x) => L.advanceDemo(x, d.id, Date.now()))}>
                  {d.status === 'OPEN' ? 'Close the group now' : d.status === 'LOCKED' ? 'Assign a provider' : b.status === 'CONFIRMED' ? 'Start my job' : 'Finish my job'}
                </button>
              </div>
            </div>
          )}
          {b && ['JOINED', 'CONFIRMED'].includes(b.status) && (
            <button className="link danger" onClick={() => confirm({
              title: 'Leave this group?', yes: 'Leave group', run: () => act((x) => L.leaveDrive(x, d.id, Date.now())),
              body: d.status === 'OPEN' ? `Your ${rupees(DEPOSIT)} deposit will be refunded in full.` : `The group has closed, so your ${rupees(DEPOSIT)} deposit won’t be refunded.`,
            })}>Leave this group</button>
          )}
        </div>
      </div>
      {node}
      {sheet === 'join' && <Deposit qty={qty} unit={service.unit} onClose={() => setSheet(null)} onPay={() => { act((x) => L.joinDrive(x, d.id, qty, Date.now()), 'You’re in'); setSheet(null); }} />}
      {sheet === 'pay' && b && <Sheet title="Pay the balance" onClose={() => setSheet(null)}><div className="row between big-row"><span>{service.name}</span><b>{rupees(L.balanceDue(d, b))}</b></div><p className="note">Preview mode: no real money moves.</p><button className="btn" onClick={() => { act((x) => L.payBalance(x, d.id, Date.now()), 'Paid. Your warranty is active.'); setSheet(null); }}>Pay {rupees(L.balanceDue(d, b))} (simulated)</button></Sheet>}
      {sheet === 'claim' && <Sheet title="Make a warranty claim" onClose={() => setSheet(null)}><form onSubmit={(e) => { e.preventDefault(); if (act((x) => L.raiseClaim(x, d.id, issue, Date.now()), 'Claim sent')) { setSheet(null); setIssue(''); } }}><label>What went wrong?<textarea autoFocus rows={4} maxLength={500} value={issue} onChange={(e) => setIssue(e.target.value)} /></label><button className="btn">Send claim</button></form></Sheet>}
    </>
  );
}

export function Bookings() {
  const { s } = useStore();
  const mine = s.drives.filter((d) => d.bookings.some((b) => b.mine));
  const active = mine.filter((d) => L.myBooking(d) && !['PAID', 'NO_SHOW'].includes(L.myBooking(d)!.status));
  const past = mine.filter((d) => !active.includes(d));
  return (
    <>
      <Header title="Bookings" />
      {!mine.length && <Empty title="No bookings yet"><p className="muted">Join a group in your society and it will show up here.</p><a className="btn" href="#/">See open groups</a></Empty>}
      {active.length > 0 && <section><h2>Active</h2><div className="grid">{active.map((d) => <DriveCard key={d.id} d={d} />)}</div></section>}
      {past.length > 0 && <section><h2>Past</h2><div className="grid">{past.map((d) => (
        <a key={d.id} className="card row" href={`#/drive/${d.id}`}><ServiceIcon id={d.serviceId} /><span className="grow"><b>{L.getService(s, d.serviceId).name}</b><br /><span className="muted small">{day(d.startsAt)}</span></span>{L.myBooking(d)?.status === 'PAID' ? <span className="badge good">Paid</span> : <span className="badge plain">{L.myBooking(d) ? 'Missed' : 'Cancelled'}</span>}</a>
      ))}</div></section>}
    </>
  );
}

export function Notices() {
  const { s, act } = useStore();
  return (
    <>
      <Header title="Notifications" back="" action={s.notices.some((n) => !n.read) ? <button className="link" onClick={() => act((x) => { x.notices.forEach((n) => { n.read = true; }); })}>Mark all read</button> : undefined} />
      {!s.notices.length && <Empty title="Nothing new" />}
      <div className="list">{s.notices.map((n) => (
        <button key={n.id} className={`card notice ${n.read ? '' : 'new'}`} onClick={() => { act((x) => { x.notices.find((y) => y.id === n.id)!.read = true; }); if (n.link) go(n.link.slice(1)); }}>
          <b>{n.title}</b><span>{n.body}</span><small className="muted">{day(n.at)}, {time(n.at)}</small>
        </button>
      ))}</div>
    </>
  );
}

export function Profile() {
  const { s, act, reset } = useStore();
  const { confirm, node } = useConfirm();
  const society = s.societies.find((x) => x.id === s.user!.societyId)!;
  let saved = 0;
  for (const d of s.drives) { const b = L.myBooking(d); if (b?.status === 'PAID') saved += L.saving(d, b); }
  const payments = s.payments.filter((p) => p.mine);
  const upcoming = L.reminders(s, Date.now());
  const names: Record<ServiceId, string> = Object.fromEntries(s.services.map((x) => [x.id, x.name])) as Record<ServiceId, string>;
  return (
    <>
      <Header title="Profile" />
      <div className="two">
        <div>
          <div className="hero-card"><div><p>{s.user!.name}, {s.user!.flat}</p><strong className="huge">{rupees(saved)}</strong><p>saved with your neighbours</p></div></div>
          <dl className="card facts"><div><dt>Society</dt><dd>{society.name}</dd></div><div><dt>Invite code</dt><dd><b>{society.code}</b></dd></div><div><dt>Mobile</dt><dd className="row"><Phone size={15} />+91 {s.user!.phone}</dd></div></dl>
          {upcoming.length > 0 && <div className="card"><h2>Next due</h2>{upcoming.map((r) => <div className="row between line" key={r.service.id}><span>{r.service.name}</span><span className="muted">{day(r.dueAt)}</span></div>)}</div>}
          <div className="card"><h2>Payments</h2>{!payments.length && <p className="muted">Deposits, balances and refunds will appear here.</p>}
            {payments.slice(0, 12).map((p) => <div className="row between line" key={p.id}><span>{p.kind === 'REFUND' ? 'Refund' : p.kind === 'DEPOSIT' ? 'Deposit' : 'Balance'}<br /><span className="muted small">{names[s.drives.find((d) => d.id === p.driveId)!.serviceId]}, {day(p.at)}</span></span><b>{p.kind === 'REFUND' ? '+' : ''}{rupees(p.amount)}</b></div>)}</div>
        </div>
        <div>
          <div className="card"><h2>See the other side</h2><p className="muted">Try the same groups as a service provider or as the FlatOff team.</p><div className="row stretch"><button className="btn ghost" onClick={() => { act((x) => { x.role = 'provider'; }); go(''); }}>Provider</button><button className="btn ghost" onClick={() => { act((x) => { x.role = 'admin'; }); go(''); }}>Admin</button></div></div>
          <div className="card"><h2>Appearance</h2><div className="chips">{(['system', 'light', 'dark'] as Theme[]).map((t) => <button key={t} aria-pressed={s.theme === t} onClick={() => act((x) => { x.theme = t; })}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div></div>
          <div className="card"><h2>About this preview</h2><p className="muted">Everything here is stored on this device only. Neighbours, providers, codes and payments are simulated until live bookings open.</p><button className="link danger" onClick={() => confirm({ title: 'Clear all preview data?', body: 'This signs you out and removes every booking on this device. It can’t be undone.', yes: 'Clear and sign out', run: () => { reset(); go(''); } })}>Clear data and sign out</button></div>
        </div>
      </div>
      {node}
    </>
  );
}
