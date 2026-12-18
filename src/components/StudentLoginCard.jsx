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
  Activity,
  FileUp,
  FolderGit2,
  FileText,
  MapPin,
  Building2,
} from 'lucide-react';
import { COMPANY_INFO } from '../constants/company';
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
    'w-full min-h-[46px] pl-11 pr-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-300/90 text-sm font-medium text-slate-900 focus:bg-white focus:border-[#162467] focus:ring-4 focus:ring-[#162467]/10 outline-none transition-all placeholder:text-slate-400';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      {/* Left Studio Trust & Workspace Overview Panel */}
      <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#162467] to-[#0F4C5C] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
        <div className="studio-grid-bg absolute inset-0 opacity-30 pointer-events-none" />
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
            <ShieldCheck size={13} />
            Verified Student Workspace
          </div>

          <div className="space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              Track your project live with {COMPANY_INFO.name}
            </h2>
            <p className="text-sm text-slate-200/90 leading-relaxed">
              Every student has one dedicated project workspace linked to their registered email
              and phone number — protected by a 6-digit email verification code.
            </p>
          </div>

          <div className="space-y-3.5 pt-2">
            {[
              {
                icon: Activity,
                title: 'Live Milestones & Stage Sync',
                desc: 'See real-time build updates straight from our engineering board.',
              },
              {
                icon: FileUp,
                title: 'Direct-to-Mail Document Upload',
                desc: 'Send base papers, formats & instructions straight to our team inbox.',
              },
              {
                icon: FolderGit2,
                title: 'Deliverables & Official PDF Invoices',
                desc: 'Access live demo previews, code repositories & payment receipts anytime.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.07] border border-white/10"
                >
                  <div className="w-9 h-9 rounded-lg bg-teal-400/15 border border-teal-300/25 text-teal-200 flex items-center justify-center shrink-0">
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Building2 size={13} className="text-teal-300" />
            {COMPANY_INFO.leaderRole}: <strong className="text-white">{COMPANY_INFO.leaderName}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={13} className="text-teal-300" />
            {COMPANY_INFO.location}
          </span>
        </div>
      </div>

      {/* Right Login / OTP Verification Form */}
      <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
        <div className="max-w-xl w-full mx-auto space-y-6">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f766e]">
              {step === 'credentials' ? 'Step 1 of 2 • Student Identity' : 'Step 2 of 2 • Email Verification'}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {step === 'credentials' ? 'Sign in to your project workspace' : 'Enter 6-digit verification code'}
            </h3>
            <p className="text-sm text-slate-500">
              {step === 'credentials'
                ? 'Enter the exact Email ID and Phone Number used during project registration.'
                : `We emailed a one-time 6-digit code to ${email.trim()} (valid for 10 minutes).`}
            </p>
          </div>

          {step === 'credentials' ? (
            <form onSubmit={handleRequestOtp} className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                    Registered Email ID *
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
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
                      size={16}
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
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onSwitchToRegister}
                  className="inline-flex items-center justify-center sm:justify-start gap-2 text-sm font-semibold text-slate-600 hover:text-[#162467] transition-colors py-2"
                >
                  <UserPlus size={15} />
                  New student? Register project
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[46px] px-6 py-3 rounded-xl bg-[#162467] hover:bg-[#111c52] text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Send Email OTP
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              {projectHint && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#162467]/10 text-[#162467] flex items-center justify-center shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Matched Active Project
                      </p>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {projectHint.projectTitle}
                      </p>
                    </div>
                  </div>
                  {projectHint.referenceCode && (
                    <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[#162467] text-xs font-bold">
                      {projectHint.referenceCode}
                    </span>
                  )}
                </div>
              )}

              {info && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs sm:text-sm font-medium">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                  <span>{info}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="otp-code" className="block text-xs font-semibold text-slate-700">
                  6-Digit Email OTP *
                </label>
                <div className="relative max-w-sm">
                  <KeyRound
                    size={16}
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
                    className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-xl bg-slate-50/70 border border-slate-300 text-lg font-bold tracking-[0.35em] text-slate-900 focus:bg-white focus:border-[#162467] focus:ring-4 focus:ring-[#162467]/10 outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('credentials');
                      setOtp('');
                      setError('');
                      setInfo('');
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft size={15} />
                    Change Email / Phone
                  </button>

                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => handleRequestOtp()}
                    className="text-sm font-semibold text-[#0f766e] hover:underline disabled:text-slate-400 disabled:no-underline"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[46px] px-6 py-3 rounded-xl bg-[#0f766e] hover:bg-[#0d655e] text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify &amp; Open Workspace
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentLoginCard;
