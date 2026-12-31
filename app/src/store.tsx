import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { RuleError, runCutoffs } from './domain/logic';
import { emptyState, VERSION } from './domain/seed';
import type { State } from './domain/types';

const KEY = 'flatoff.state';

function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    if (raw?.version === VERSION && Array.isArray(raw.drives) && Array.isArray(raw.services)) {
      runCutoffs(raw, Date.now());
      return raw;
    }
  } catch { /* unreadable or blocked storage: start fresh */ }
  return emptyState();
}
function save(s: State) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: keep working in memory */ }
}

interface Store {
  s: State;
  toast: { text: string; bad: boolean; key: number } | null;
  /** Runs a change on a copy of the state. A broken rule shows its message and changes nothing. */
  act: (change: (s: State) => void, done?: string) => boolean;
  reset: () => void;
}
const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState(load);
  const [toast, setToast] = useState<Store['toast']>(null);
  const ref = useRef(s);

  const commit = useCallback((next: State) => { ref.current = next; setS(next); save(next); }, []);
  const say = useCallback((text: string, bad: boolean) => setToast({ text, bad, key: Date.now() }), []);

  const act = useCallback<Store['act']>((change, done) => {
    const copy = structuredClone(ref.current);
    try { change(copy); } catch (e) {
      if (!(e instanceof RuleError)) throw e;
      say(e.message, true);
      return false;
    }
    commit(copy);
    if (done) say(done, false);
    return true;
  }, [commit, say]);

  const reset = useCallback(() => { commit({ ...emptyState(), theme: ref.current.theme }); }, [commit]);

  useEffect(() => {
    const tick = () => {
      const copy = structuredClone(ref.current);
      if (runCutoffs(copy, Date.now())) commit(copy);
    };
    const timer = setInterval(tick, 30_000);
    const other = (e: StorageEvent) => { if (e.key === KEY) { const next = load(); ref.current = next; setS(next); } };
    addEventListener('storage', other);
    return () => { clearInterval(timer); removeEventListener('storage', other); };
  }, [commit]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const paint = () => {
      document.documentElement.dataset.theme = s.theme === 'system' ? (dark.matches ? 'dark' : 'light') : s.theme;
    };
    paint();
    dark.addEventListener('change', paint);
    return () => dark.removeEventListener('change', paint);
  }, [s.theme]);

  return <Ctx.Provider value={{ s, toast, act, reset }}>{children}</Ctx.Provider>;
}
