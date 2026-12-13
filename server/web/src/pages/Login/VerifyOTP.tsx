import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui';
import { AuthLayout } from './AuthLayout';

interface VerifyOTPProps {
  email: string;
  onVerified: () => void;
  onBack: () => void;
}

const TTL = 300;

const mask = (email: string) => {
  const [user, domain] = email.split('@');
  if (!domain) return email;
  return `${user.slice(0, 2)}${'•'.repeat(Math.max(1, user.length - 2))}@${domain}`;
};

export const VerifyOTP: React.FC<VerifyOTPProps> = ({ email, onVerified, onBack }) => {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TTL);

  useEffect(() => {
    const t = setInterval(() => setTimeLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code) || timeLeft === 0) return;
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onVerified();
    }, 1000);
  };

  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, '0');

  return (
    <AuthLayout>
      <div data-reveal>
        <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink transition-colors">
          <ArrowLeft size={14} strokeWidth={1.75} /> Back
        </button>
        <h1 className="text-3xl font-medium text-ink">Check your email</h1>
        <p className="mt-2 text-sm text-ink-2">
          We sent a 6-digit code to <span className="text-ink">{mask(email)}</span>
        </p>
      </div>

      <form data-reveal onSubmit={handleSubmit} method="post" className="mt-8">
        <label htmlFor="otp" className="label">Verification code</label>
        <p id="otp-hint" className="text-xs text-ink-3 mb-2">
          {timeLeft > 0 ? (
            <>
              Expires in <span className="font-mono tabular-nums text-ink-2">{mm}:{ss}</span>
            </>
          ) : (
            <span className="text-negative">Code expired. Request a new one</span>
          )}
        </p>
        <input
          id="otp"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          aria-describedby="otp-hint"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          className="field h-12 px-4 font-mono text-[20px] tracking-[0.5em] placeholder:text-ink/20"
        />

        <Button type="submit" variant="primary" size="lg" className="w-full mt-6" loading={isLoading} disabled={code.length !== 6 || timeLeft === 0}>
          Verify and continue
        </Button>
      </form>

      <p data-reveal className="mt-6 text-sm text-ink-2">
        Didn't get it?{' '}
        <button
          type="button"
          className="link"
          onClick={() => {
            setTimeLeft(TTL);
            setCode('');
          }}
        >
          Send a new code
        </button>
      </p>
    </AuthLayout>
  );
};

export default VerifyOTP;
