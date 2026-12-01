import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, User, Lock, Hash, Clock, AlertCircle, Loader2, Building2, Wallet, Ticket } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';

function mapBackendRole(roleName?: string): 'Admin' | 'Accountant' | 'Counter' {
  if (roleName === 'Super Admin' || roleName === 'Temple Admin') return 'Admin';
  if (roleName === 'Accountant') return 'Accountant';
  return 'Counter';
}

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'Counter' as 'Admin' | 'Accountant' | 'Counter',
    shift: 'Morning',
    counter: 'Counter 1',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: formData.username.trim(),
        password: formData.password,
      });

      const payload = res.data?.data;
      if (!payload?.user || !payload?.accessToken) {
        setErrorMsg('Invalid response from server.');
        return;
      }

      const backendRoleName = payload.user?.role?.name;
      const mappedRole = mapBackendRole(backendRoleName);

      login(
        {
          id: payload.user._id,
          name: `${payload.user.firstName || ''} ${payload.user.lastName || ''}`.trim() || payload.user.email,
          email: payload.user.email,
          role: mappedRole,
          backendRole: backendRoleName,
          templeId: payload.user.templeId?._id || payload.user.templeId || null,
        },
        mappedRole === 'Counter' ? formData.shift : undefined,
        mappedRole === 'Counter' ? formData.counter : undefined,
        {
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        }
      );

      navigate('/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Unable to sign in. Verify email, password, and server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-5 text-center">
        <h2 className="text-2xl font-bold text-[#49332C] mb-1">Welcome Back</h2>
        <p className="text-xs text-[#49332C]/70">
          {formData.role === 'Admin'
            ? 'Temple Administrator — Full Temple Operations & Management'
            : formData.role === 'Accountant'
            ? 'Temple Accountant — Ledgers, Cashbook & Financial Audits'
            : 'Counter Cashier — Daily Seva, Darshan & Counter Billing'}
        </p>
      </div>

      {/* Role Selection Tabs for Temple Admin, Accountant & Counter Staff */}
      <div className="mb-5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#652D27] mb-2 text-center">
          Select Your Login Role
        </label>
        <div className="p-1 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] grid grid-cols-3 gap-1 shadow-inner">
          <button
            type="button"
            onClick={() => setFormData({ ...formData, role: 'Admin' })}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              formData.role === 'Admin'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-md ring-2 ring-[#C69A45]/40'
                : 'text-[#49332C]/75 hover:text-[#652D27] hover:bg-white/80'
            }`}
          >
            <Building2 className={`w-4 h-4 shrink-0 ${formData.role === 'Admin' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`} />
            <span>Temple Admin</span>
          </button>

          <button
            type="button"
            onClick={() => setFormData({ ...formData, role: 'Accountant' })}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              formData.role === 'Accountant'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-md ring-2 ring-[#C69A45]/40'
                : 'text-[#49332C]/75 hover:text-[#652D27] hover:bg-white/80'
            }`}
          >
            <Wallet className={`w-4 h-4 shrink-0 ${formData.role === 'Accountant' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`} />
            <span>Accountant</span>
          </button>

          <button
            type="button"
            onClick={() => setFormData({ ...formData, role: 'Counter' })}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              formData.role === 'Counter'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-md ring-2 ring-[#C69A45]/40'
                : 'text-[#49332C]/75 hover:text-[#652D27] hover:bg-white/80'
            }`}
          >
            <Ticket className={`w-4 h-4 shrink-0 ${formData.role === 'Counter' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`} />
            <span>Counter POS</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FAF0DB] border border-[#C69A45]/50 text-[#652D27] text-xs flex items-start gap-2.5">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 text-[#652D27] mt-0.5" />
          <div className="flex-1">
            <span className="font-bold block leading-relaxed">{errorMsg}</span>
            {(errorMsg.toLowerCase().includes('not registered') || errorMsg.toLowerCase().includes('website') || errorMsg.toLowerCase().includes('subscribe')) && (
              <a
                href="https://tirtha.live"
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 font-bold text-[#652D27] underline hover:text-[#C69A45]"
              >
                Onboard Temple & Subscribe on Official Website →
              </a>
            )}
            {errorMsg.toLowerCase().includes('suspended') && (
              <p className="mt-1 text-[11px] text-[#49332C]/80">
                Please contact Super Admin to verify compliance and reactivate terminal access.
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#652D27] mb-1">
            {formData.role === 'Admin'
              ? 'Admin Email'
              : formData.role === 'Accountant'
              ? 'Accountant Email'
              : 'Counter Staff Email'}
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-[#C69A45] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              className="pl-9 w-full rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] px-3.5 py-2.5 text-sm focus:border-[#652D27] outline-none"
              placeholder={
                formData.role === 'Admin'
                  ? 'templeadmin@gmail.com'
                  : formData.role === 'Accountant'
                  ? 'accountant@tirtha.in'
                  : 'counter@tirtha.in'
              }
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#652D27]">Password</label>
            <Link to="/forgot-password" className="text-xs text-[#652D27] hover:underline font-medium">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="h-4 w-4 text-[#C69A45] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              required
              className="pl-9 w-full rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] px-3.5 py-2.5 text-sm focus:border-[#652D27] outline-none"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
        </div>

        {formData.role === 'Counter' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#652D27] mb-1">Shift</label>
              <div className="relative">
                <Clock className="h-4 w-4 text-[#C69A45] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  className="pl-9 w-full rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] px-3 py-2 text-sm outline-none"
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                >
                  <option>Morning</option>
                  <option>Afternoon</option>
                  <option>Night</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#652D27] mb-1">Counter</label>
              <div className="relative">
                <Hash className="h-4 w-4 text-[#C69A45] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  className="pl-9 w-full rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] px-3 py-2 text-sm outline-none"
                  value={formData.counter}
                  onChange={(e) => setFormData({ ...formData, counter: e.target.value })}
                >
                  <option>Counter 1</option>
                  <option>Counter 2</option>
                  <option>Counter 3</option>
                  <option>Counter 4</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex justify-center items-center py-2.5 px-4 rounded-xl shadow-sm text-[#FAF7EF] bg-[#652D27] hover:bg-[#49332C] font-bold text-sm transition-all disabled:opacity-60 cursor-pointer"
        >
          {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <LogIn className="h-4 w-4 mr-2 text-[#C69A45]" />}
          Sign In
        </button>

        <div className="pt-2 text-center text-xs text-[#49332C]/70">
          <span>Temple not registered yet? </span>
          <a
            href="https://tirtha.live"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-[#652D27] hover:text-[#C69A45] underline"
          >
            Subscribe to a SaaS plan on our website
          </a>
        </div>
      </form>
    </div>
  );
}
