import { useState } from 'react';
import { COMMISSION_PERCENT } from './domain/catalog';
import * as L from './domain/logic';
import type { Approval, Booking, Drive, Service } from './domain/types';
import { useStore } from './store';
import { Badge, day, DriveBadge, Empty, Header, plural, rupees, ServiceIcon, Sheet, time, useConfirm } from './ui';

const tone = (a: Approval) => (a === 'APPROVED' ? 'good' : a === 'PENDING' ? 'warn' : 'bad');
const word = (a: Approval) => (a === 'APPROVED' ? 'Verified' : a === 'PENDING' ? 'Waiting' : 'Rejected');

function Switcher() {
  const { s, act } = useStore();
  return <label className="switcher">Viewing as<select value={s.providerId} onChange={(e) => act((x) => { x.providerId = e.target.value; })}>{s.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>;
}

export function Requests() {
  const { s, act } = useStore();
  const me = s.providers.find((p) => p.id === s.providerId)!;
  const list = s.drives.filter((d) => d.status === 'LOCKED' && L.canServe(me, d, L.getService(s, d.serviceId)));
  return (
    <>
      <Header title="Requests" /><Switcher />
      {me.status !== 'APPROVED' ? <Empty title="Verification pending"><p className="muted">Requests appear once the FlatOff team approves this business. You can do that from the Admin view.</p></Empty>
        : !list.length && <Empty title="No new requests"><p className="muted">Groups show up here once they close and match your services and team.</p></Empty>}
      <div className="grid">{list.map((d) => {
        const service = L.getService(s, d.serviceId);
        const total = L.liveBookings(d).reduce((n, b) => n + L.billTotal(d, b), 0);
        return (
          <article className="card" key={d.id}>
            <div className="row top"><ServiceIcon id={d.serviceId} /><div className="grow"><h3>{service.name}</h3><p className="muted">{day(d.startsAt)}, from {time(d.startsAt)}</p></div></div>
            <dl className="facts"><div><dt>Society</dt><dd>{s.societies.find((x) => x.id === d.societyId)!.name}</dd></div><div><dt>Homes</dt><dd>{L.homes(d)} ({plural(L.units(d), service.unit)})</dd></div><div><dt>Work</dt><dd>about {Math.ceil((L.units(d) * service.minutes) / 60)} hours in total</dd></div><div><dt>You earn</dt><dd><b>{rupees(total - L.commission(total))}</b></dd></div></dl>
            <p className="muted small">After {COMMISSION_PERCENT}% commission. Flat numbers are shared once you accept.</p>
            <div className="row stretch"><button className="btn ghost" onClick={() => act((x) => L.declineDrive(x, d.id, me.id, Date.now()), 'Request declined')}>Decline</button><button className="btn" onClick={() => act((x) => L.acceptDrive(x, d.id, me.id, Date.now()), 'Accepted. See your schedule.')}>Accept all {L.homes(d)}</button></div>
          </article>
        );
      })}</div>
    </>
  );
}

const JOB: Record<Booking['status'], ['good' | 'warn' | 'bad' | 'plain', string]> = {
  JOINED: ['plain', 'Joined'], CONFIRMED: ['plain', 'To do'], IN_PROGRESS: ['warn', 'Working'], DONE: ['good', 'Done, unpaid'],
  PAID: ['good', 'Paid'], NO_SHOW: ['bad', 'Not home'], CANCELLED: ['bad', 'Cancelled'],
};

function Job({ d, b }: { d: Drive; b: Booking }) {
  const { s, act } = useStore();
  const [open, setOpen] = useState(false);
  const [otp, setOtp] = useState('');
  const { confirm, node } = useConfirm();
  const service = L.getService(s, d.serviceId);
  const team = L.teamFor(s.providers.find((p) => p.id === d.providerId)!, d.serviceId);
  return (
    <li className="job">
      <div className="row between"><span><b>{b.flat}</b> {b.name}{b.mine && ' (you)'}<br /><span className="muted small">{b.slotStart && time(b.slotStart)} · {plural(b.qty, service.unit)}</span></span><Badge tone={JOB[b.status][0]}>{JOB[b.status][1]}</Badge></div>
      {b.status === 'CONFIRMED' && (
        <div className="row wrap">
          <select aria-label={`Worker for ${b.flat}`} value={b.workerId} onChange={(e) => act((x) => L.assignWorker(x, d.id, b.id, e.target.value))}>{team.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
          <button className="btn sm" onClick={() => act((x) => L.startJob(x, d.id, b.id, Date.now()))}>Start</button>
          <button className="btn ghost sm" onClick={() => confirm({ title: `Nobody home at ${b.flat}?`, body: 'The resident loses their deposit. This can’t be undone.', yes: 'Mark not home', run: () => act((x) => L.markNoShow(x, d.id, b.id, Date.now())) })}>Not home</button>
        </div>
      )}
      {b.status === 'IN_PROGRESS' && <button className="btn sm" onClick={() => setOpen(true)}>Finish or add extras</button>}
      {node}
      {open && b.status === 'IN_PROGRESS' && (
        <Sheet title={`${b.flat}, ${b.name}`} onClose={() => setOpen(false)}>
          <h3>Extra work</h3>
          {service.extras.map((e) => {
            const asked = b.extras.find((x) => x.name === e.name && x.status !== 'REJECTED');
            return <div className="row between line" key={e.id}><span>{e.name}<br /><span className="muted small">{rupees(e.price)}</span></span>{asked ? <Badge tone={asked.status === 'PENDING' ? 'warn' : 'good'}>{asked.status === 'PENDING' ? 'Waiting' : 'Approved'}</Badge> : <button className="btn ghost sm" onClick={() => act((x) => L.requestExtra(x, d.id, b.id, e.id, Date.now()), b.mine ? 'Sent to the resident for approval' : 'Approved by the resident')}>Request</button>}</div>;
          })}
          <form onSubmit={(e) => { e.preventDefault(); if (act((x) => L.finishJob(x, d.id, b.id, otp, Date.now()), 'Job finished')) setOpen(false); }}>
            <label>Resident’s 4-digit code<input className="otp" inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} /></label>
            <p className="note">Preview code: <b className="code">{b.otp}</b></p>
            <button className="btn">Finish job</button>
          </form>
        </Sheet>
      )}
    </li>
  );
}

export function Schedule() {
  const { s, act } = useStore();
  const { confirm, node } = useConfirm();
  const list = s.drives.filter((d) => d.providerId === s.providerId && ['ASSIGNED', 'IN_PROGRESS'].includes(d.status)).sort((a, b) => a.startsAt - b.startsAt);
  return (
    <>
      <Header title="Schedule" /><Switcher />
      {!list.length && <Empty title="No visits booked"><p className="muted">Accept a request and the flat-by-flat plan appears here.</p></Empty>}
      <div className="grid">{list.map((d) => (
        <article className="card" key={d.id}>
          <div className="row top"><ServiceIcon id={d.serviceId} /><div className="grow"><h3>{L.getService(s, d.serviceId).name}</h3><p className="muted">{day(d.startsAt)}, from {time(d.startsAt)}</p></div><DriveBadge status={d.status} /></div>
          <ul className="jobs">{[...L.liveBookings(d)].sort((a, b) => (a.slotStart ?? 0) - (b.slotStart ?? 0)).map((b) => <Job key={b.id} d={d} b={b} />)}</ul>
          {d.status === 'ASSIGNED' && <button className="link danger" onClick={() => confirm({ title: 'Withdraw from this visit?', body: 'The group goes back to waiting and another provider can take it.', yes: 'Withdraw', run: () => act((x) => L.declineDrive(x, d.id, s.providerId, Date.now()), 'You have withdrawn') })}>Withdraw from this visit</button>}
        </article>
      ))}</div>
      {node}
    </>
  );
}

export function Earnings() {
  const { s } = useStore();
  const mine = s.drives.filter((d) => d.providerId === s.providerId && L.driveRevenue(d) > 0);
  const total = mine.reduce((n, d) => n + L.driveRevenue(d), 0);
  return (
    <>
      <Header title="Earnings" /><Switcher />
      <div className="hero-card"><div><p>Your earnings</p><strong className="huge">{rupees(total - L.commission(total))}</strong><p>{rupees(total)} billed, {rupees(L.commission(total))} commission</p></div></div>
      <div className="grid">{mine.map((d) => { const r = L.driveRevenue(d); return <article className="card row" key={d.id}><ServiceIcon id={d.serviceId} /><span className="grow"><b>{L.getService(s, d.serviceId).name}</b><br /><span className="muted small">{day(d.startsAt)}, {plural(d.bookings.filter((b) => b.status === 'PAID').length, 'home')}</span></span><b>{rupees(r - L.commission(r))}</b></article>; })}</div>
      {!mine.length && <Empty title="Nothing earned yet"><p className="muted">Finished jobs appear here once they’re paid.</p></Empty>}
    </>
  );
}

export function Overview() {
  const { s, act } = useStore();
  const { confirm, node } = useConfirm();
  const [moving, setMoving] = useState<string | null>(null);
  const closed = s.drives.filter((d) => d.status !== 'OPEN');
  const reached = closed.filter((d) => d.finalPrice);
  const complete = s.drives.filter((d) => d.status === 'COMPLETED');
  const served = s.drives.flatMap((d) => d.bookings).filter((b) => b.status === 'PAID');
  const revenue = s.drives.reduce((n, d) => n + L.driveRevenue(d), 0);
  const ratings = served.filter((b) => b.rating).map((b) => b.rating!);
  const stats: [string, string][] = [
    ['Homes served', String(served.length)],
    ['Groups that filled', closed.length ? `${Math.round((reached.length / closed.length) * 100)}%` : '–'],
    ['Homes per finished group', complete.length ? (complete.reduce((n, d) => n + d.bookings.filter((b) => b.status === 'PAID').length, 0) / complete.length).toFixed(1) : '–'],
    ['Commission', rupees(L.commission(revenue))],
    ['Average rating', ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '–'],
    ['Open claims', String(s.claims.filter((c) => c.status !== 'RESOLVED').length)],
  ];
  const target = s.drives.find((d) => d.id === moving);
  return (
    <>
      <Header title="Overview" />
      <dl className="stats">{stats.map(([k, v]) => <div className="card" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <section><h2>All groups</h2><div className="grid">{s.drives.map((d) => (
        <article className="card" key={d.id}>
          <div className="row top"><ServiceIcon id={d.serviceId} /><div className="grow"><h3>{L.getService(s, d.serviceId).name}</h3><p className="muted small">{day(d.startsAt)}, {plural(L.homes(d), 'home')}{d.providerId && `, ${s.providers.find((p) => p.id === d.providerId)!.name}`}</p></div><DriveBadge status={d.status} /></div>
          {['OPEN', 'LOCKED', 'ASSIGNED'].includes(d.status) && <div className="row wrap">
            {d.status === 'LOCKED' && <button className="btn sm" onClick={() => setMoving(d.id)}>Assign provider</button>}
            {d.status === 'ASSIGNED' && <button className="btn ghost sm" onClick={() => { if (act((x) => L.declineDrive(x, d.id, d.providerId!, Date.now()))) setMoving(d.id); }}>Change provider</button>}
            <button className="btn ghost sm" onClick={() => confirm({ title: 'Cancel this group?', body: `All ${plural(L.homes(d), 'home')} will get a full refund. This can’t be undone.`, yes: 'Cancel and refund', run: () => act((x) => L.cancelDrive(x, d.id, 'Cancelled by the FlatOff team.', Date.now()), 'Cancelled and refunded') })}>Cancel and refund</button>
          </div>}
        </article>
      ))}</div>{!s.drives.length && <Empty title="No groups yet" />}</section>
      {node}
      {target && target.status === 'LOCKED' && <Sheet title="Assign a provider" onClose={() => setMoving(null)}>
        {s.providers.filter((p) => L.canServe(p, target, L.getService(s, target.serviceId))).map((p) => <button key={p.id} className="btn ghost" onClick={() => { act((x) => L.acceptDrive(x, target.id, p.id, Date.now()), 'Provider assigned'); setMoving(null); }}>{p.name}, {plural(L.teamFor(p, target.serviceId).length, 'trained worker')}</button>)}
        {!s.providers.some((p) => L.canServe(p, target, L.getService(s, target.serviceId))) && <p>No verified provider can take this whole group. Approve one under People, or cancel and refund.</p>}
      </Sheet>}
    </>
  );
}

function Approve({ status, onSet }: { status: Approval; onSet: (a: Approval) => void }) {
  return status === 'PENDING' ? <span className="row"><button className="btn ghost sm" onClick={() => onSet('REJECTED')}>Reject</button><button className="btn sm" onClick={() => onSet('APPROVED')}>Approve</button></span> : <Badge tone={tone(status)}>{word(status)}</Badge>;
}

export function People() {
  const { s, act } = useStore();
  return (
    <>
      <Header title="People" />
      <section><h2>Societies</h2><div className="grid">{s.societies.map((x) => <article className="card row between wrap" key={x.id}><span><b>{x.name}</b><br /><span className="muted small">{x.area}, {x.flats} flats, code {x.code}</span></span><Approve status={x.status} onSet={(a) => act((y) => { y.societies.find((z) => z.id === x.id)!.status = a; })} /></article>)}</div></section>
      <section><h2>Providers</h2><div className="grid">{s.providers.map((p) => (
        <article className="card" key={p.id}>
          <div className="row between wrap"><span><b>{p.name}</b><br /><span className="muted small">{plural(p.workers.length, 'worker')}: {p.services.map((x) => L.getService(s, x).short).join(', ')}</span></span><Approve status={p.status} onSet={(a) => act((y) => { y.providers.find((z) => z.id === p.id)!.status = a; })} /></div>
          {p.workers.map((w) => <div className="row between line wrap" key={w.id}><span>{w.name}<br /><span className="muted small">{w.skill}</span></span><Approve status={w.status} onSet={(a) => act((y) => { y.providers.find((z) => z.id === p.id)!.workers.find((z) => z.id === w.id)!.status = a; })} /></div>)}
        </article>
      ))}</div></section>
    </>
  );
}

function PriceForm({ service, onClose }: { service: Service; onClose: () => void }) {
  const { act } = useStore();
  const [solo, setSolo] = useState(String(service.soloPrice / 100));
  const [tiers, setTiers] = useState(service.tiers.map((t) => String(t.price / 100)));
  const num = (v: string) => Math.round(Number(v) * 100);
  return (
    <Sheet title={`${service.name} prices`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (act((x) => L.setTiers(x, service.id, num(solo), service.tiers.map((t, i) => ({ min: t.min, price: num(tiers[i]) }))), 'Prices saved')) onClose(); }}>
        <label>Solo price (₹)<input inputMode="decimal" value={solo} onChange={(e) => setSolo(e.target.value)} /></label>
        {service.tiers.map((t, i) => <label key={t.min}>{t.min}+ homes (₹)<input inputMode="decimal" value={tiers[i]} onChange={(e) => setTiers(tiers.map((v, k) => (k === i ? e.target.value : v)))} /></label>)}
        <p className="muted small">Groups already open keep the prices their residents joined with.</p>
        <button className="btn">Save prices</button>
      </form>
    </Sheet>
  );
}

export function Catalogue() {
  const { s, act } = useStore();
  const [edit, setEdit] = useState<Service | null>(null);
  return (
    <>
      <Header title="Services" />
      <div className="grid">{s.services.map((x) => (
        <article className="card" key={x.id}>
          <div className="row top"><ServiceIcon id={x.id} /><div className="grow"><h3>{x.name}</h3><p className="muted small">{x.minutes} min, {x.warrantyDays}-day warranty</p></div><Badge tone={x.active ? 'good' : 'plain'}>{x.active ? 'Live' : 'Paused'}</Badge></div>
          <table className="prices"><tbody><tr><td>Solo</td><td>{rupees(x.soloPrice)}</td></tr>{x.tiers.map((t) => <tr key={t.min}><td>{t.min}+ homes</td><td><b>{rupees(t.price)}</b></td></tr>)}</tbody></table>
          <div className="row stretch"><button className="btn ghost" onClick={() => act((y) => { const z = L.getService(y, x.id); z.active = !z.active; })}>{x.active ? 'Pause' : 'Resume'}</button><button className="btn" onClick={() => setEdit(x)}>Edit prices</button></div>
        </article>
      ))}</div>
      {edit && <PriceForm service={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

export function Claims() {
  const { s, act } = useStore();
  return (
    <>
      <Header title="Claims" />
      {!s.claims.length && <Empty title="No claims"><p className="muted">Warranty claims from residents land here.</p></Empty>}
      <div className="grid">{s.claims.map((c) => { const d = s.drives.find((x) => x.id === c.driveId)!; return (
        <article className="card" key={c.id}>
          <div className="row between"><b>{L.getService(s, d.serviceId).name}, {c.flat}</b><Badge tone={c.status === 'RESOLVED' ? 'good' : 'warn'}>{c.status === 'OPEN' ? 'New' : c.status === 'REVISIT' ? 'Revisit booked' : 'Resolved'}</Badge></div>
          <p>{c.issue}</p><p className="muted small">{c.name}, {day(c.at)}</p>
          {c.status !== 'RESOLVED' && <div className="row stretch">{c.status === 'OPEN' && <button className="btn" onClick={() => act((x) => L.updateClaim(x, c.id, 'REVISIT', Date.now()), 'Free revisit approved')}>Approve revisit</button>}<button className="btn ghost" onClick={() => act((x) => L.updateClaim(x, c.id, 'RESOLVED', Date.now()), 'Claim resolved')}>Mark resolved</button></div>}
        </article>); })}</div>
    </>
  );
}
