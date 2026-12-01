import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { Mail, Lock, ArrowRight, Loader2, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import api from '../../services/api';

export const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore(state => state.login);
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        const { user, accessToken, refreshToken } = res.data.data;
        login(user, accessToken, refreshToken);
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please verify credentials or contact administration.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-7">
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#C69A45] mb-1">
          Authorized Access
        </span>
        <h3 className="text-2xl font-bold text-[#49332C] dark:text-[#FAF7EF] tracking-tight">Welcome back</h3>
        <p className="text-sm text-[#49332C]/70 dark:text-[#FAF7EF]/75 mt-1">Sign in with your TIRTHA admin credentials.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="bg-[#FAF7EF] border border-[#652D27]/30 text-[#652D27] p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#652D27] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p>{error}</p>
              {(error.toLowerCase().includes('not registered') || error.toLowerCase().includes('website') || error.toLowerCase().includes('subscribe')) && (
                <a
                  href="https://tirtha.live"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-bold text-[#652D27] underline hover:text-[#C69A45]"
                >
                  Explore SaaS Plans & Subscribe on Official Website →
                </a>
              )}
            </div>
          </div>
        )}
        <div>
          <label className="input-label">Email address</label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Mail className="h-4.5 w-4.5 text-[#C69A45]" />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field pl-11"
              placeholder="admin@tirtha.in"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-semibold text-[#49332C] dark:text-[#FAF7EF]">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-[#652D27] hover:text-[#C69A45] transition-colors">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Lock className="h-4.5 w-4.5 text-[#C69A45]" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field pl-11 pr-11"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#49332C]/60 hover:text-[#652D27] cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        <div className="flex items-center">
          <input
            id="remember-me"
            name="remember-me"
            type="checkbox"
            className="h-4 w-4 rounded border-[#EDE2CF] text-[#652D27] focus:ring-[#C69A45]"
          />
          <label htmlFor="remember-me" className="ml-2 block text-sm text-[#49332C]/80 dark:text-[#FAF7EF]/85">
            Remember me for 30 days
          </label>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 flex justify-center items-center rounded-xl bg-[#652D27] px-4 py-2 text-sm font-bold text-[#FAF7EF] shadow-md hover:bg-[#49332C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C69A45] transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-2 cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="animate-spin h-5 w-5" />
          ) : (
            <>
              Sign in <ArrowRight className="ml-2 h-4 w-4 text-[#C69A45]" />
            </>
          )}
        </button>

        <div className="pt-2 text-center text-xs text-[#49332C]/70">
          <span>Sanctuary not onboarded yet? </span>
          <a
            href="https://tirtha.live"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-[#652D27] hover:text-[#C69A45] underline"
          >
            Subscribe on Official Website
          </a>
        </div>
      </form>
    </div>
  );
};
