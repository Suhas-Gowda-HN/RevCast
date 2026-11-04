import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api, setAuthToken } from '../api/client';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '../components/ui/TickerStrip';

export const Auth: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === 'true');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        const res = await api.register({ email, password });
        setAuthToken(res.access_token);
      } else {
        const res = await api.login({ email, password });
        setAuthToken(res.access_token);
      }
      navigate('/datasets');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col justify-between p-4 md:p-8">
      <header className="flex items-center justify-between max-w-5xl mx-auto w-full">
        <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink hover:text-signal">
          RevCast<span className="text-signal">.</span>
        </Link>
        <ThemeToggle />
      </header>

      <div className="max-w-md w-full mx-auto my-12 border border-rule bg-surface p-6 md:p-8 rounded-sm shadow-xs">
        <div className="border-b border-rule pb-4 mb-6">
          <span className="font-mono text-[10px] uppercase text-signal font-semibold tracking-wider block">
            {isSignUp ? "Account Registration" : "Terminal Login"}
          </span>
          <h2 className="font-display text-2xl font-bold text-ink mt-1">
            {isSignUp ? "Create RevCast Account" : "Sign In to Workspace"}
          </h2>
          <p className="text-xs text-ink-soft mt-1">
            Access your revenue histories, forecasting jobs, and model diagnostics.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 border border-loss/40 bg-loss/5 text-loss text-xs font-mono rounded-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
          <div>
            <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="analyst@firm.com"
              className="w-full px-3 py-2 border border-rule bg-paper text-ink rounded-xs focus:outline-none focus:border-signal"
            />
          </div>

          <div>
            <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3 py-2 border border-rule bg-paper text-ink rounded-xs focus:outline-none focus:border-signal"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-signal text-white font-semibold rounded-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 mt-2"
          >
            <span>{loading ? "Processing..." : isSignUp ? "Register Account" : "Access Terminal"}</span>
            <ArrowRight size={14} />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-rule/50 flex items-center justify-between text-xs font-mono text-ink-soft">
          <button
            type="button"
            onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
            className="text-signal hover:underline"
          >
            {isSignUp ? "Already registered? Sign In" : "New user? Create Account"}
          </button>
          <div className="flex items-center gap-1 text-[11px]">
            <ShieldCheck size={14} className="text-gain" />
            <span>Encrypted JWT</span>
          </div>
        </div>
      </div>

      <footer className="text-center font-mono text-xs text-ink-soft max-w-5xl mx-auto w-full pt-4 border-t border-rule/40">
        RevCast — Financial Editorial Revenue Platform
      </footer>
    </div>
  );
};
