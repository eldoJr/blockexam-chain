import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/ui';
import { AuthLayout } from './AuthLayout';

interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSubmit }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    setError(null);
    try {
      await onSubmit(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div data-reveal>
        <h1 className="text-3xl font-semibold text-ink">Sign in</h1>
        <p className="mt-2 text-sm text-ink-2">For exam boards, registrars, examiners and auditors</p>
      </div>

      <form data-reveal onSubmit={handleSubmit} className="mt-8 space-y-4" method="post" noValidate={false}>
        {error && (
          <div role="alert" className="flex items-start gap-s2 px-s3 py-s2 bg-negative-soft text-negative text-sm border-l-4 border-negative">
            <AlertCircle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
        <div>
          <label htmlFor="email" className="label">Work email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@university.ac.za"
            className="field h-10"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="current-password" className="label">Password</label>
            <a href="#reset" className="link text-xs">Forgot password</a>
          </div>
          <div className="relative">
            <input
              id="current-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field h-10 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-3 hover:text-ink transition-colors"
            >
              {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full !mt-6" loading={isLoading}>
          Sign in
        </Button>
      </form>

      <p data-reveal className="mt-6 text-xs text-ink-3">
        A one-time code is sent to your email after you sign in. Need access? Ask your institution's exam registrar.
      </p>
    </AuthLayout>
  );
};

export default LoginForm;
