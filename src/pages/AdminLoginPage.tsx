import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, ShieldAlert } from 'lucide-react';
import type { AdminUser } from '../types';
import { api, setAdminToken } from '../lib/api';

interface AdminLoginPageProps {
  onLoginSuccess: (admin: AdminUser, token: string) => void;
  currentAdmin: AdminUser | null;
}

export function AdminLoginPage({ onLoginSuccess, currentAdmin }: AdminLoginPageProps) {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState('mdrabbyislamsanny1@gmail.com');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentAdmin) {
      navigate('/admin', { replace: true });
      return;
    }
    api
      .getAdminAuthStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setOwnerEmail(res.ownerEmail);
        if (res.needsSetup) {
          setEmail(res.ownerEmail);
        }
      })
      .catch(() => {
        setError('সার্ভারের সাথে সংযোগ করা যায়নি।');
      })
      .finally(() => setChecking(false));
  }, [currentAdmin, navigate]);

  const handleClaimOwner = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    if (password.length < 8) {
      setError('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
      return;
    }
    if (password !== confirmPassword) {
      setError('পাসওয়ার্ড দুটি মিলছে না।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.claimOwner(email.trim(), password);
      setAdminToken(res.token);
      onLoginSuccess(res.admin, res.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ওনার অ্যাকাউন্ট সেটআপ ব্যর্থ হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.loginAdmin(email.trim(), password);
      setAdminToken(res.token);
      onLoginSuccess(res.admin, res.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ভুল ইমেইল অথবা পাসওয়ার্ড।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E8D9C5] rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block text-xl font-bold text-[#56351E]">
            রস ফ্যাক্টরি <span className="font-serif-en text-[#7A5840]">· Rosh Factory</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#56351E]">
            {needsSetup ? 'প্রাথমিক ওনার অ্যাকাউন্ট সেটআপ' : 'অ্যাডমিন লগইন'}
          </h1>
          <p className="mt-1 text-sm text-[#7A5840]">
            {needsSetup
              ? 'প্রথমবার ড্যাশবোর্ড ব্যবহারের জন্য আপনার ওনার পাসওয়ার্ড নির্ধারণ করুন।'
              : 'ড্যাশবোর্ড পরিচালনা করতে আপনার অ্যাডমিন তথ্য দিয়ে প্রবেশ করুন।'}
          </p>
        </div>

        {checking ? (
          <div className="py-10 text-center text-sm text-[#7A5840]">যাচাই করা হচ্ছে...</div>
        ) : needsSetup ? (
          <form onSubmit={handleClaimOwner} className="space-y-4">
            <div className="p-3 rounded-lg bg-[#FAF0DF] border border-[#E8D9C5] text-xs text-[#56351E] flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-[#244D35] shrink-0 mt-0.5" />
              <span>
                এককালীন ওনার সেটআপ: <strong>{ownerEmail}</strong>। পাসওয়ার্ড সেট করার পর এই সেটআপ রুট স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে।
              </span>
            </div>

            <div>
              <label htmlFor="claim-email" className="block text-sm font-medium text-[#56351E] mb-1">
                ওনার ইমেইল
              </label>
              <input
                id="claim-email"
                type="email"
                readOnly
                value={email}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FAF0DF]/50 text-sm text-[#56351E]"
              />
            </div>

            <div>
              <label htmlFor="claim-password" className="block text-sm font-medium text-[#56351E] mb-1">
                নতুন পাসওয়ার্ড (সর্বনিম্ন ৮ অক্ষর)
              </label>
              <input
                id="claim-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/40 text-sm text-[#56351E] focus:outline-none focus:border-[#244D35]"
              />
            </div>

            <div>
              <label htmlFor="claim-confirm" className="block text-sm font-medium text-[#56351E] mb-1">
                পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                id="claim-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/40 text-sm text-[#56351E] focus:outline-none focus:border-[#244D35]"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#244D35] hover:bg-[#1B3B28] text-[#FFF8ED] text-sm font-bold transition-colors cursor-pointer"
            >
              {submitting ? 'সংরক্ষণ হচ্ছে...' : 'ওনার পাসওয়ার্ড সেট ও লগইন করুন'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#56351E] mb-1">
                ইমেইল
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mdrabbyislamsanny1@gmail.com"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/40 text-sm text-[#56351E] focus:outline-none focus:border-[#244D35]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#56351E] mb-1">
                পাসওয়ার্ড
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/40 text-sm text-[#56351E] focus:outline-none focus:border-[#244D35]"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#244D35] hover:bg-[#1B3B28] text-[#FFF8ED] text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'যাচাই হচ্ছে...' : 'লগইন করুন'}</span>
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-[#E8D9C5] text-center">
          <Link to="/" className="text-xs font-medium text-[#7A5840] hover:text-[#56351E]">
            ← মূল স্টোরফ্রন্টে ফিরে যান
          </Link>
        </div>
      </div>
    </div>
  );
}
