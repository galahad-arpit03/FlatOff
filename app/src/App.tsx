import { CalendarCheck, ClipboardList, House, Inbox, LayoutDashboard, ShieldAlert, Tags, User, Users, Wallet, type LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Welcome } from './auth';
import type { Role } from './domain/types';
import { Bookings, DrivePage, Home, Notices, Profile, Start } from './resident';
import { Catalogue, Claims, Earnings, Overview, People, Requests, Schedule } from './staff';
import { useStore } from './store';
import { go, useRoute } from './ui';

const NAV: Record<Role, [string, string, LucideIcon][]> = {
  resident: [['', 'Home', House], ['bookings', 'Bookings', CalendarCheck], ['profile', 'Profile', User]],
  provider: [['', 'Requests', Inbox], ['schedule', 'Schedule', ClipboardList], ['earnings', 'Earnings', Wallet]],
  admin: [['', 'Overview', LayoutDashboard], ['people', 'People', Users], ['services', 'Services', Tags], ['claims', 'Claims', ShieldAlert]],
};

function Page({ role, route }: { role: Role; route: string[] }) {
  const [a = '', b = ''] = route;
  if (role === 'provider') return a === 'schedule' ? <Schedule /> : a === 'earnings' ? <Earnings /> : <Requests />;
  if (role === 'admin') return a === 'people' ? <People /> : a === 'services' ? <Catalogue /> : a === 'claims' ? <Claims /> : <Overview />;
  switch (a) {
    case 'start': return <Start key={b} id={b} />;
    case 'drive': return <DrivePage key={b} id={b} />;
    case 'bookings': return <Bookings />;
    case 'notices': return <Notices />;
    case 'profile': return <Profile />;
    default: return <Home />;
  }
}

export function App() {
  const { s, toast, act } = useStore();
  const route = useRoute();
  const at = route[0] ?? '';
  const area = useRef<HTMLDivElement>(null);
  // Re-opening the popover puts messages above any open sheet.
  useEffect(() => {
    const el = area.current;
    if (!el?.showPopover) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (toast) el.showPopover();
  }, [toast]);
  const message = <div ref={area} popover="manual" className="toast-area" role="status" aria-live="polite">{toast && <div key={toast.key} className={`toast ${toast.bad ? 'bad' : ''}`}>{toast.text}</div>}</div>;
  if (!s.user) return <><Welcome />{message}</>;
  return (
    <div className="shell">
      <nav aria-label="Main">
        <a className="brand" href="#/"><img src="./logo.svg" alt="" width="36" height="36" />FlatOff</a>
        {NAV[s.role].map(([path, label, Icon]) => <a key={path} href={`#/${path}`} aria-current={at === path || (path === '' && ['drive', 'start', 'notices'].includes(at)) ? 'page' : undefined}><Icon size={23} strokeWidth={1.9} /><span>{label}</span></a>)}
      </nav>
      <div className="body">
        {s.role !== 'resident' && <div className="role-bar"><span>{s.role === 'provider' ? 'Provider view' : 'Admin view'}</span><button onClick={() => { act((x) => { x.role = 'resident'; }); go('profile'); }}>Back to resident</button></div>}
        <main><Page role={s.role} route={route} /></main>
      </div>
      {message}
    </div>
  );
}
