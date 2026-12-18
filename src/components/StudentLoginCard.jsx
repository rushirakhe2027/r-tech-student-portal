import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import { requestStudentOtp, verifyStudentOtp } from '../utils/studentPortalApi';

const StudentLoginCard = ({
  initialEmail = '',
  initialPhone = '',
  onLoginSuccess,
  onSwitchToRegister,
}) => {
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [otp, setOtp] = useState('');
  const [projectHint, setProjectHint] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
    if (initialPhone) setPhone(initialPhone);
  }, [initialEmail, initialPhone]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setInfo('');

    if (!email.trim() || !phone.trim()) {
      setError('Please enter both your registered Email ID and Phone Number.');
      return;
    }

    setLoading(true);
    try {
      const res = await requestStudentOtp({
        email: email.trim(),
        phone: phone.trim(),
      });
      setProjectHint(res.data || null);
      setStep('otp');
      setCooldown(res.data?.cooldownSeconds || 45);
      setInfo(res.message || `6-digit OTP sent to ${email.trim()}.`);
    } catch (err) {
      if (err.response?.data?.retryAfterSeconds) {
        setCooldown(err.response.data.retryAfterSeconds);
        setStep('otp');
      }
      setError(
        err.response?.data?.message ||
          'Unable to send OTP right now. Check your registered Email and Phone.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit numeric OTP sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyStudentOtp({
        email: email.trim(),
        phone: phone.trim(),
        otp: cleanOtp,
      });
      onLoginSuccess({
        token: res.token,
        student: res.data?.student,
        project: res.data?.project,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'OTP verification failed. Please double-check the code or request a new one.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-4 py-3 rounded-xl bg-[#f8fafc] border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none transition-all placeholder:text-slate-400';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="bg-gradient-to-r from-[#162467] to-[#1e317a] text-white p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
            <ShieldCheck size={12} />
            1 Project Per Person &bull; Secure Access
          </div>
          <h2 className="text-xl font-bold tracking-tight">Student Project Workspace Login</h2>
          <p className="text-xs text-indigo-100/85">
            Sign in with your registered Email ID, Phone Number, and a 6-digit Email OTP to track
            progress, send instructions, or email project documents.
          </p>
        </div>
      </div>

      <div className="p-6 md:p-8 space-y-5">
        {step === 'credentials' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                  Registered Email ID *
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    placeholder="student@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-phone" className="block text-xs font-semibold text-slate-700">
                  Registered Phone Number *
                </label>
                <div className="relative">
                  <Phone
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="login-phone"
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#162467] transition-colors"
              >
                <UserPlus size={14} />
                New student? Register your project first
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-[#162467] hover:bg-[#111c52] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send Email OTP
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {projectHint && (
              <div className="p-4 rounded-xl bg-cyan-50/70 border border-cyan-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                    Matched Active Project
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {projectHint.projectTitle}
                  </p>
                </div>
                {projectHint.referenceCode && (
                  <span className="px-3 py-1 rounded-full bg-white border border-cyan-200 text-[#162467] text-xs font-bold">
                    {projectHint.referenceCode}
                  </span>
                )}
              </div>
            )}

            {info && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-teal-50 border border-teal-100 text-teal-800 text-xs font-semibold">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <span>{info}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="otp-code" className="block text-xs font-semibold text-slate-700">
                Enter 6-Digit Email OTP *
              </label>
              <div className="relative max-w-xs">
                <KeyRound
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  required
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#f8fafc] border border-slate-200 text-base font-bold tracking-[0.35em] text-slate-900 focus:bg-white focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setOtp('');
                    setError('');
                    setInfo('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft size={14} />
                  Change Email / Phone
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => handleRequestOtp()}
                  className="text-xs font-semibold text-[#0f766e] hover:underline disabled:text-slate-400 disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-[#0f766e] hover:bg-[#0d655e] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify &amp; Open Workspace
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default StudentLoginCard;
