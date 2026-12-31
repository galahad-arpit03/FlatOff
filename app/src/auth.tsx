import { useState, type FormEvent } from 'react';
import { MIN_HOMES } from './domain/catalog';
import { makeOtp } from './domain/logic';
import { seedSociety } from './domain/seed';
import { useStore } from './store';
import { go, Tower } from './ui';

export function Welcome() {
  const { s, act } = useStore();
  const [step, setStep] = useState<'hello' | 'phone' | 'otp' | 'home'>('hello');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [flat, setFlat] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const next = (e: FormEvent, problem: string | false, run: () => void) => {
    e.preventDefault();
    setErr(problem || '');
    if (!problem) run();
  };
  const society = s.societies.find((x) => x.code === code.trim().toUpperCase() && x.status === 'APPROVED');

  if (step === 'hello') {
    return (
      <main className="welcome">
        <div className="welcome-art"><Tower lit={15} total={28} /></div>
        <div className="welcome-copy">
          <img src="./logo.svg" alt="" width="56" height="56" />
          <h1>More flats.<br />More off.</h1>
          <p>Book home services with your neighbours. One visit for the whole group, one lower price for everyone. It takes {MIN_HOMES} homes to get started.</p>
          <button className="btn sun" onClick={() => setStep('phone')}>Get started</button>
        </div>
      </main>
    );
  }
  return (
    <main className="auth">
      <img src="./logo.svg" alt="FlatOff" width="48" height="48" />
      {step === 'phone' && (
        <form noValidate onSubmit={(e) => next(e, !/^[6-9]\d{9}$/.test(phone) && 'Enter a 10-digit Indian mobile number.', () => { setSent(makeOtp()); setStep('otp'); })}>
          <h1>What’s your number?</h1>
          <p className="muted">This is a preview, so no SMS is sent and the number stays on this device. Any valid number works.</p>
          <label>Mobile number
            <span className="prefix"><span>+91</span><input autoFocus inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} aria-invalid={!!err} /></span>
          </label>
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn">Get code</button>
        </form>
      )}
      {step === 'otp' && (
        <form noValidate onSubmit={(e) => next(e, otp !== sent && 'That code doesn’t match.', () => setStep('home'))}>
          <h1>Enter the code</h1>
          <p className="muted">Your preview code is <b className="code" data-testid="otp">{sent}</b></p>
          <label>4-digit code<input autoFocus className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} aria-invalid={!!err} /></label>
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn">Continue</button>
          <button type="button" className="link" onClick={() => { setStep('phone'); setOtp(''); setErr(''); }}>Change number</button>
        </form>
      )}
      {step === 'home' && (
        <form noValidate onSubmit={(e) => next(e,
          name.trim().length < 2 ? 'Enter your name.' : !flat.trim() ? 'Enter your flat number.' : !society && 'We don’t know that invite code. Try PALM14.',
          () => {
            const user = { name: name.trim(), phone, flat: flat.trim().toUpperCase(), societyId: society!.id };
            act((d) => { d.user = user; d.role = 'resident'; if (!d.drives.length) seedSociety(d, user, Date.now()); });
            go('');
          })}>
          <h1>Find your society</h1>
          <label>Your name<input autoFocus autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Flat number<input placeholder="B-204" maxLength={10} value={flat} onChange={(e) => setFlat(e.target.value)} /></label>
          <label>Society invite code<input autoCapitalize="characters" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} /></label>
          {society ? <p className="found">{society.name}, {society.area}</p>
            : <button type="button" className="link" onClick={() => setCode('PALM14')}>No code? Use the sample society, PALM14</button>}
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn">Join society</button>
        </form>
      )}
    </main>
  );
}
