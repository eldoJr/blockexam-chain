import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, KeyRound } from 'lucide-react';
import { Button } from '../../components/ui';
import { AuthLayout } from './AuthLayout';
import type { Challenge } from './Login';

interface VerifyOTPProps {
  challenge: Challenge;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack: () => void;
}

const secondsLeft = (iso: string) => Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 1000));

export const VerifyOTP: React.FC<VerifyOTPProps> = ({ challenge, onVerify, onResend, onBack }) => {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(() => secondsLeft(challenge.expiresAt));

  useEffect(() => {
    const t = setInterval(() => setTimeLeft(secondsLeft(challenge.expiresAt)), 1000);
    return () => clearInterval(t);
  }, [challenge.expiresAt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code) || timeLeft === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      await onVerify(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
      setCode('');
      setIsLoading(false);
    }
  };

  const resend = async () => {
    setError(null);
    setCode('');
    try {
      await onResend();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a new code');
    }
  };

  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, '0');

  return (
    <AuthLayout>
      <div data-reveal>
        <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink transition-colors">
          <ArrowLeft size={14} strokeWidth={1.75} /> Back
        </button>
        <h1 className="text-3xl font-semibold text-ink">Check your email</h1>
        <p className="mt-2 text-sm text-ink-2">
          We sent a 6-digit code to <span className="text-ink">{challenge.emailHint}</span>
        </p>
      </div>

      {challenge.devCode && (
        <div data-reveal className="mt-6 flex items-center justify-between gap-s3 px-s3 py-s2 border border-line-strong bg-canvas">
          <span className="flex items-center gap-s2 text-sm text-ink-2">
            <KeyRound size={16} strokeWidth={1.5} className="text-ink-3" /> Demo mode code
          </span>
          <button type="button" onClick={() => setCode(challenge.devCode!)} className="font-mono text-base font-semibold tracking-[0.2em] text-ink link no-underline">
            {challenge.devCode}
          </button>
        </div>
      )}

      <form data-reveal onSubmit={handleSubmit} method="post" className="mt-6">
        {error && (
          <div role="alert" className="mb-s3 flex items-start gap-s2 px-s3 py-s2 bg-negative-soft text-negative text-sm border-l-4 border-negative">
            <AlertCircle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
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
          autoFocus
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
        <button type="button" className="link" onClick={resend}>
          Send a new code
        </button>
      </p>
    </AuthLayout>
  );
};

export default VerifyOTP;
