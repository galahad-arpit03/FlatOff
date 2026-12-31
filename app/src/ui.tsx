import { AirVent, Bug, Car, ChevronLeft, Droplets, Sparkles, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { currentPrice, homes, nextTier } from './domain/logic';
import type { Drive, DriveStatus, Paise, ServiceId } from './domain/types';

export const ICONS: Record<ServiceId, LucideIcon> = { ac: AirVent, ro: Droplets, pest: Bug, car: Car, clean: Sparkles };
export const rupees = (p: Paise) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const day = (t: number) => new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const time = (t: number) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
export function until(t: number, now = Date.now()) {
  const h = Math.floor((t - now) / 3_600_000);
  if (h < 0) return 'closed';
  if (h < 1) return 'closes within the hour';
  return h < 48 ? `closes in ${h} hr` : `closes in ${Math.floor(h / 24)} days`;
}
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const go = (path: string) => { location.hash = path; };
export function useRoute(): string[] {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [parts, set] = useState(read);
  useEffect(() => {
    const on = () => { set(read()); scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return parts;
}

const LABEL: Record<DriveStatus, [string, string]> = {
  OPEN: ['Open', 'good'], LOCKED: ['Price locked', 'warn'], ASSIGNED: ['Provider confirmed', 'warn'],
  IN_PROGRESS: ['In progress', 'warn'], COMPLETED: ['Completed', 'plain'], CANCELLED: ['Cancelled', 'bad'],
};
export const DriveBadge = ({ status }: { status: DriveStatus }) => <span className={`badge ${LABEL[status][1]}`}>{LABEL[status][0]}</span>;
export const Badge = ({ tone = 'plain', children }: { tone?: 'good' | 'warn' | 'bad' | 'plain'; children: ReactNode }) => <span className={`badge ${tone}`}>{children}</span>;

export function ServiceIcon({ id, big }: { id: ServiceId; big?: boolean }) {
  const I = ICONS[id];
  return <span className={`svc ${big ? 'big' : ''}`} aria-hidden="true"><I size={big ? 28 : 22} strokeWidth={1.9} /></span>;
}

export function Header({ title, back, action }: { title: string; back?: string; action?: ReactNode }) {
  return (
    <header className="head">
      {back !== undefined && <a className="icon-btn" href={`#/${back}`} aria-label="Back"><ChevronLeft /></a>}
      <h1>{title}</h1>
      {action}
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><img src="./logo.svg" alt="" width="52" height="52" /><h2>{title}</h2>{children}</div>;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet-in">
        <div className="sheet-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button></div>
        {children}
      </div>
    </dialog>
  );
}

export function Stepper({ value, max, label, onChange }: { value: number; max: number; label: string; onChange: (n: number) => void }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="One less">−</button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="One more">+</button>
    </div>
  );
}

/** The building fills with lit windows as homes join. */
export function Tower({ lit, total = 24 }: { lit: number; total?: number }) {
  return (
    <div className="tower" role="img" aria-label={`${plural(lit, 'home')} joined`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < lit ? 'on' : ''} style={{ order: total - i }} />)}
    </div>
  );
}

export function TierTrack({ drive }: { drive: Drive }) {
  const n = homes(drive);
  const top = drive.tiers[drive.tiers.length - 1].min;
  return (
    <div className="track">
      <div className="track-bar"><span style={{ width: `${Math.min(100, (n / top) * 100)}%` }} /></div>
      <ol>
        {drive.tiers.map((t) => (
          <li key={t.min} className={n >= t.min ? 'hit' : ''}><b>{rupees(t.price)}</b><span>{t.min}+ homes</span></li>
        ))}
      </ol>
    </div>
  );
}

export function nudge(d: Drive): string {
  const n = homes(d);
  if (d.status !== 'OPEN') return `${plural(n, 'home')} · ${rupees(currentPrice(d))} each`;
  const next = nextTier(d.tiers, n);
  if (!next) return 'Best price unlocked';
  const need = next.min - n;
  return n < d.tiers[0].min ? `${need} more to confirm at ${rupees(next.price)}` : `${need} more for ${rupees(next.price)}`;
}

export function useConfirm() {
  const [ask, setAsk] = useState<{ title: string; body: string; yes: string; run: () => void } | null>(null);
  const node = ask && (
    <Sheet title={ask.title} onClose={() => setAsk(null)}>
      <p className="muted">{ask.body}</p>
      <div className="row stretch">
        <button className="btn ghost" onClick={() => setAsk(null)}>Go back</button>
        <button className="btn danger" onClick={() => { ask.run(); setAsk(null); }}>{ask.yes}</button>
      </div>
    </Sheet>
  );
  return { confirm: setAsk, node };
}
