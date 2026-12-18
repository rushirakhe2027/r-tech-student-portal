import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  UserPlus,
  Trash2,
  Users,
  IndianRupee,
  FolderKanban,
  GraduationCap,
  Calendar,
  FileText,
  Target,
  CreditCard,
  AlertCircle,
  Code2,
  Mail,
  Phone,
  User,
  MapPin,
  CheckCircle2,
  Building2,
  Check,
  LogIn,
  ClipboardEdit,
  LayoutDashboard,
  KeyRound,
  ArrowLeft,
  ShieldCheck,
  Hash,
  UserCheck,
} from 'lucide-react';
import {
  COMPANY_INFO,
  API_BASE_URL,
  DEFAULT_DEVELOPERS,
  DEFAULT_DOMAINS,
  DEFAULT_BRANCHES,
  DEFAULT_YEARS,
  DEFAULT_PAYMENT_MODES,
  toTitleCaseName,
  formatINR,
} from './constants/company';
import InvoiceView from './components/InvoiceView';
import StudentLoginCard from './components/StudentLoginCard';
import StudentWorkspace from './components/StudentWorkspace';
import {
  getStoredStudentToken,
  setStoredStudentToken,
  fetchStudentProject,
  requestRegistrationOtp,
  submitStudentRegistration,
} from './utils/studentPortalApi';

const RECEIPT_STORAGE_KEY = 'rtech_student_invoice_receipt';

const SECTION_TABS = [
  { id: 'developers', label: 'Developers', icon: Users },
  { id: 'project', label: 'Project & College', icon: GraduationCap },
  { id: 'group', label: 'Group Members', icon: UserPlus },
  { id: 'cost', label: 'Cost & Advance', icon: CreditCard },
  { id: 'abstract', label: 'Abstract', icon: FileText },
];

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

const emptyMember = () => ({ name: '', email: '', phone: '', prn: '', rollNo: '' });

function App() {
  const [meta, setMeta] = useState({
    developers: DEFAULT_DEVELOPERS,
    domains: DEFAULT_DOMAINS,
    branches: DEFAULT_BRANCHES,
    academicYears: DEFAULT_YEARS,
    paymentModes: DEFAULT_PAYMENT_MODES,
  });

  const [activeSection, setActiveSection] = useState('developers');
  const sectionRefs = {
    developers: useRef(null),
    project: useRef(null),
    group: useRef(null),
    cost: useRef(null),
    abstract: useRef(null),
  };

  const [selectedDevelopers, setSelectedDevelopers] = useState([]);
  const [projectTitle, setProjectTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [techStack, setTechStack] = useState('');
  const [deadline, setDeadline] = useState('');

  const [collegeName, setCollegeName] = useState('');
  const [branch, setBranch] = useState('Computer Science (CSE)');
  const [academicYear, setAcademicYear] = useState('Final Year (BE / B.Tech)');
  const [hodName, setHodName] = useState('');
  const [guideName, setGuideName] = useState('');

  const [groupMembers, setGroupMembers] = useState([emptyMember()]);

  const [totalCost, setTotalCost] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [transactionId, setTransactionId] = useState('');

  const [description, setDescription] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');

  const [portalMode, setPortalMode] = useState(() =>
    getStoredStudentToken() ? 'workspace' : 'register'
  );
  const [studentToken, setStudentToken] = useState(() => getStoredStudentToken());
  const [studentUser, setStudentUser] = useState(null);
  const [studentProject, setStudentProject] = useState(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [loginPrefill, setLoginPrefill] = useState({ email: '', phone: '' });
  const [duplicateConflict, setDuplicateConflict] = useState(false);

  const [regOtpStep, setRegOtpStep] = useState(false);
  const [regOtp, setRegOtp] = useState('');
  const [regOtpMeta, setRegOtpMeta] = useState(null);
  const [regOtpCooldown, setRegOtpCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(() => {
    try {
      const saved = sessionStorage.getItem(RECEIPT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!studentToken) return;
    let active = true;
    setLoadingWorkspace(true);
    fetchStudentProject(studentToken)
      .then((res) => {
        if (!active) return;
        setStudentUser(res.data?.student || null);
        setStudentProject(res.data?.project || null);
        setPortalMode('workspace');
      })
      .catch(() => {
        if (!active) return;
        setStoredStudentToken('');
        setStudentToken('');
        setStudentUser(null);
        setStudentProject(null);
        setPortalMode('login');
      })
      .finally(() => {
        if (active) setLoadingWorkspace(false);
      });
    return () => {
      active = false;
    };
  }, [studentToken]);

  useEffect(() => {
    if (regOtpCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setRegOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [regOtpCooldown]);

  useEffect(() => {
    let active = true;
    axios
      .get(`${API_BASE_URL}/intake/meta`)
      .then((res) => {
        if (active && res.data?.data) {
          const remoteDevs = res.data.data.developers?.length
            ? res.data.data.developers.map((dev, idx) => ({
                ...dev,
                displayName: toTitleCaseName(dev.name),
                role: idx === 0 ? 'Lead Developer' : dev.role || 'Developer',
              }))
            : null;
          setMeta((prev) => ({
            developers: remoteDevs || prev.developers,
            domains: res.data.data.domains?.length ? res.data.data.domains : prev.domains,
            branches: res.data.data.branches?.length ? res.data.data.branches : prev.branches,
            academicYears: res.data.data.academicYears?.length
              ? res.data.data.academicYears
              : prev.academicYears,
            paymentModes: res.data.data.paymentModes?.length
              ? res.data.data.paymentModes
              : prev.paymentModes,
          }));
        }
      })
      .catch(() => {
        // Fallback metadata already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const numericTotal = Number(totalCost) || 0;
  const numericAdvance = Number(advancePaid) || 0;
  const isOverpaid = numericAdvance > numericTotal;
  const remainingAmount = useMemo(
    () => Math.max(0, numericTotal - numericAdvance),
    [numericTotal, numericAdvance]
  );
  const paidPercentage = useMemo(() => {
    if (numericTotal <= 0) return 0;
    return Math.min(100, Math.round((numericAdvance / numericTotal) * 100));
  }, [numericTotal, numericAdvance]);

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    const el = sectionRefs[sectionId]?.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleDeveloper = (devName) => {
    setActiveSection('developers');
    setSelectedDevelopers((prev) =>
      prev.includes(devName) ? prev.filter((n) => n !== devName) : [...prev, devName]
    );
  };

  const handleMemberChange = (index, field, value) => {
    setGroupMembers((prev) =>
      prev.map((member, i) => (i === index ? { ...member, [field]: value } : member))
    );
  };

  const handleAddMember = () => {
    setActiveSection('group');
    setGroupMembers((prev) => [...prev, emptyMember()]);
  };

  const handleRemoveMember = (index) => {
    if (groupMembers.length <= 1) return;
    setGroupMembers((prev) => prev.filter((_, i) => i !== index));
  };

  const buildRegistrationPayload = () => ({
    projectTitle: projectTitle.trim(),
    selectedDevelopers,
    groupMembers: groupMembers.map((m) => ({
      name: m.name.trim(),
      email: m.email.trim(),
      phone: m.phone.trim(),
      prn: m.prn.trim(),
      rollNo: m.rollNo.trim(),
    })),
    totalCost: numericTotal,
    advancePaid: numericAdvance,
    paymentMode,
    transactionId: transactionId.trim(),
    description: description.trim(),
    expectedOutcome: expectedOutcome.trim(),
    collegeName: collegeName.trim(),
    branch,
    academicYear,
    hodName: hodName.trim(),
    guideName: guideName.trim(),
    category,
    techStack: techStack.trim(),
    deadline: deadline || undefined,
  });

  const handleRequestRegistrationOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setDuplicateConflict(false);

    if (selectedDevelopers.length === 0) {
      setError('Please select at least one developer.');
      scrollToSection('developers');
      return;
    }
    if (!projectTitle.trim()) {
      setError('Please enter your Project Title.');
      scrollToSection('project');
      return;
    }
    if (isOverpaid) {
      setError('Advance Paid cannot exceed Total Project Cost.');
      scrollToSection('cost');
      return;
    }
    if (!description.trim()) {
      setError('Please enter your Project Description / Abstract.');
      scrollToSection('abstract');
      return;
    }
    if (!expectedOutcome.trim()) {
      setError('Please specify the Expected Outcome.');
      scrollToSection('abstract');
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildRegistrationPayload();
      const res = await requestRegistrationOtp(payload);
      setRegOtpMeta(res.data || { email: groupMembers[0]?.email?.trim(), projectTitle: projectTitle.trim() });
      setRegOtpStep(true);
      setRegOtpCooldown(res.data?.cooldownSeconds || 45);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.response?.data?.code === 'ONE_PROJECT_PER_PERSON') {
        setDuplicateConflict(true);
      }
      if (err.response?.data?.retryAfterSeconds) {
        setRegOtpCooldown(err.response.data.retryAfterSeconds);
        setRegOtpStep(true);
      }
      setError(
        err.response?.data?.message ||
          'Unable to send verification OTP right now. Please verify your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRegistrationAndSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setDuplicateConflict(false);

    const cleanOtp = regOtp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification OTP sent to your email.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitStudentRegistration({
        ...buildRegistrationPayload(),
        otp: cleanOtp,
      });
      const createdReceipt = res.data?.receipt;
      setReceipt(createdReceipt);
      setRegOtpStep(false);
      setRegOtp('');
      setRegOtpMeta(null);

      if (res.token && res.data?.project) {
        setStoredStudentToken(res.token);
        setStudentToken(res.token);
        setStudentUser(res.data?.student || null);
        setStudentProject(res.data?.project || null);
      }

      try {
        sessionStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(createdReceipt));
      } catch {
        // Ignore storage errors
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.response?.data?.code === 'ONE_PROJECT_PER_PERSON') {
        setDuplicateConflict(true);
      }
      setError(
        err.response?.data?.message ||
          'OTP verification or project registration failed. Please double-check your code and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenStudentLogin = (prefillEmail = '', prefillPhone = '') => {
    setLoginPrefill({
      email: prefillEmail || groupMembers[0]?.email || '',
      phone: prefillPhone || groupMembers[0]?.phone || '',
    });
    setPortalMode(studentProject ? 'workspace' : 'login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = ({ token, student, project }) => {
    setStoredStudentToken(token);
    setStudentToken(token);
    setStudentUser(student || null);
    setStudentProject(project || null);
    setPortalMode('workspace');
  };

  const handleRefreshWorkspace = async () => {
    if (!studentToken) return;
    setLoadingWorkspace(true);
    try {
      const res = await fetchStudentProject(studentToken);
      setStudentUser(res.data?.student || null);
      setStudentProject(res.data?.project || null);
    } catch {
      setStoredStudentToken('');
      setStudentToken('');
      setStudentUser(null);
      setStudentProject(null);
      setPortalMode('login');
    } finally {
      setLoadingWorkspace(false);
    }
  };

  const handleLogoutWorkspace = () => {
    setStoredStudentToken('');
    setStudentToken('');
    setStudentUser(null);
    setStudentProject(null);
    setPortalMode('login');
  };

  const handleReset = () => {
    setReceipt(null);
    setActiveSection('developers');
    setSelectedDevelopers([]);
    setProjectTitle('');
    setCategory('Web Development');
    setTechStack('');
    setDeadline('');
    setCollegeName('');
    setBranch('Computer Science (CSE)');
    setAcademicYear('Final Year (BE / B.Tech)');
    setHodName('');
    setGuideName('');
    setGroupMembers([emptyMember()]);
    setTotalCost('');
    setAdvancePaid('');
    setPaymentMode('UPI');
    setTransactionId('');
    setDescription('');
    setExpectedOutcome('');
    setError('');
    setDuplicateConflict(false);
    setRegOtpStep(false);
    setRegOtp('');
    setRegOtpMeta(null);
    try {
      sessionStorage.removeItem(RECEIPT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const inputBaseClass =
    'w-full py-2.5 rounded-xl bg-[#f8fafc] border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none transition-all placeholder:text-slate-400';

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900 py-6 md:py-9 px-4 md:px-6 selection:bg-[#162467] selection:text-white">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* R Tech Solutions Header Card */}
        <header className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 md:px-7 md:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#162467] text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
              R
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {COMPANY_INFO.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-600 border border-cyan-100 text-[10px] font-bold uppercase tracking-wider">
                  Student Portal
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{COMPANY_INFO.tagline}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500 mt-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={12} className="text-teal-600" />
                  {COMPANY_INFO.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 size={12} className="text-slate-400" />
                  {COMPANY_INFO.leaderRole}: {COMPANY_INFO.leaderName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-1 rounded-full bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setPortalMode('register')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  portalMode === 'register'
                    ? 'bg-[#162467] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardEdit size={13} />
                Register Project
              </button>
              <button
                type="button"
                onClick={() =>
                  setPortalMode(studentToken && studentProject ? 'workspace' : 'login')
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  portalMode === 'login' || portalMode === 'workspace'
                    ? 'bg-[#0f766e] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {studentToken && studentProject ? (
                  <>
                    <LayoutDashboard size={13} />
                    My Workspace
                  </>
                ) : (
                  <>
                    <LogIn size={13} />
                    Student Login
                  </>
                )}
              </button>
            </div>

            <a
              href={`tel:${COMPANY_INFO.phone}`}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-[#162467] text-xs font-semibold hover:bg-slate-100 transition-colors shrink-0"
            >
              <Phone size={13} className="text-[#162467]" />
              +91 {COMPANY_INFO.phone}
            </a>
          </div>
        </header>

        {portalMode === 'workspace' ? (
          loadingWorkspace && !studentProject ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-[#162467]/20 border-t-[#162467] rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">
                Loading your live R Tech project workspace...
              </p>
            </div>
          ) : studentProject ? (
            <StudentWorkspace
              token={studentToken}
              student={studentUser}
              project={studentProject}
              onProjectUpdate={setStudentProject}
              onRefresh={handleRefreshWorkspace}
              refreshing={loadingWorkspace}
              onLogout={handleLogoutWorkspace}
            />
          ) : (
            <StudentLoginCard
              initialEmail={loginPrefill.email}
              initialPhone={loginPrefill.phone}
              onLoginSuccess={handleLoginSuccess}
              onSwitchToRegister={() => setPortalMode('register')}
            />
          )
        ) : portalMode === 'login' ? (
          <StudentLoginCard
            initialEmail={loginPrefill.email}
            initialPhone={loginPrefill.phone}
            onLoginSuccess={handleLoginSuccess}
            onSwitchToRegister={() => setPortalMode('register')}
          />
        ) : receipt ? (
          <InvoiceView
            receipt={receipt}
            onReset={handleReset}
            onOpenPortalLogin={() =>
              handleOpenStudentLogin(
                receipt.studentGroup?.[0]?.email || '',
                receipt.studentGroup?.[0]?.phone || ''
              )
            }
          />
        ) : regOtpStep ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="bg-gradient-to-r from-[#162467] to-[#1e317a] text-white p-6 md:p-7 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                <ShieldCheck size={12} />
                Step 2 of 2 &bull; Email Verification
              </div>
              <h2 className="text-xl font-bold tracking-tight">
                Verify Email OTP to Register Project
              </h2>
              <p className="text-xs text-indigo-100/85">
                We sent a 6-digit verification code to{' '}
                <strong className="text-white">
                  {regOtpMeta?.email || groupMembers[0]?.email}
                </strong>{' '}
                for <strong>{regOtpMeta?.projectTitle || projectTitle}</strong>.
              </p>
            </div>

            <form onSubmit={handleVerifyRegistrationAndSubmit} className="p-6 md:p-8 space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="reg-otp-input" className="block text-xs font-semibold text-slate-700">
                  Enter 6-Digit Email OTP *
                </label>
                <div className="relative max-w-xs">
                  <KeyRound
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="reg-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    required
                    placeholder="123456"
                    value={regOtp}
                    onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#f8fafc] border border-slate-200 text-base font-bold tracking-[0.35em] text-slate-900 focus:bg-white focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  {duplicateConflict && (
                    <button
                      type="button"
                      onClick={() => handleOpenStudentLogin()}
                      className="px-3.5 py-2 rounded-lg bg-[#162467] text-white text-xs font-semibold shrink-0 hover:bg-[#111c52]"
                    >
                      Go to Student Login &rarr;
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setRegOtpStep(false);
                      setRegOtp('');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft size={14} />
                    Edit Form Details
                  </button>

                  <button
                    type="button"
                    disabled={regOtpCooldown > 0 || submitting}
                    onClick={() => handleRequestRegistrationOtp()}
                    className="text-xs font-semibold text-[#0f766e] hover:underline disabled:text-slate-400 disabled:no-underline"
                  >
                    {regOtpCooldown > 0 ? `Resend OTP in ${regOtpCooldown}s` : 'Resend OTP'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-[#0f766e] hover:bg-[#0d655e] text-white font-semibold text-xs shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying &amp; Registering...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      Verify OTP &amp; Generate Invoice
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            {/* 5-Pill Section Navigation Bar */}
            <nav
              aria-label="Form sections"
              className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
            >
              {SECTION_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => scrollToSection(tab.id)}
                    className={`px-3.5 py-2.5 rounded-full text-xs font-semibold border transition-all flex items-center justify-center gap-2 ${
                      isActive
                        ? 'bg-[#162467] text-white border-[#162467] shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200/90 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Icon size={13} className={isActive ? 'text-white' : 'text-slate-500'} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <form onSubmit={handleRequestRegistrationOtp} className="space-y-5">
              {/* 1. Select Developer(s) */}
              <section
                ref={sectionRefs.developers}
                onFocusCapture={() => setActiveSection('developers')}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 scroll-mt-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-bold text-slate-900">
                      Select Developer(s) *
                    </h2>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      Pick one or multiple developers assigned to your project
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600">
                    {selectedDevelopers.length} Selected
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {meta.developers.map((dev) => {
                    const selectedIdx = selectedDevelopers.indexOf(dev.name);
                    const isSelected = selectedIdx !== -1;
                    const isPrimary = selectedIdx === 0;
                    const displayName = dev.displayName || toTitleCaseName(dev.name);

                    return (
                      <button
                        key={dev.id || dev.name}
                        type="button"
                        onClick={() => toggleDeveloper(dev.name)}
                        className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#162467]/[0.04] border-[#162467] ring-1 ring-[#162467]/15'
                            : 'bg-white border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isSelected
                                ? 'bg-[#162467] text-white border-[#162467]'
                                : 'bg-slate-50 border-slate-200 text-[#162467]'
                            }`}
                          >
                            {getInitials(displayName)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {displayName}
                              </p>
                              {isPrimary && (
                                <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-100 text-[10px] font-semibold">
                                  Lead
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                              {isPrimary
                                ? 'Primary Lead'
                                : isSelected
                                ? 'Co-Developer'
                                : dev.role || 'Developer'}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center border-2 shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#0f766e] border-[#0f766e] text-white'
                              : 'border-slate-400 bg-white'
                          }`}
                        >
                          {isSelected && <Check size={11} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Project & Academic Details */}
              <section
                ref={sectionRefs.project}
                onFocusCapture={() => setActiveSection('project')}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 scroll-mt-4"
              >
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900">
                    Project & Academic Details
                  </h2>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Project title, domain, college details, and target deadline
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="project-title"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Project Title *
                    </label>
                    <div className="relative">
                      <FolderKanban
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="project-title"
                        name="projectTitle"
                        type="text"
                        required
                        placeholder="e.g. Smart Attendance & Campus Management System"
                        value={projectTitle}
                        onChange={(e) => setProjectTitle(e.target.value)}
                        className={`${inputBaseClass} pl-10 pr-4`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="project-domain"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Project Domain
                      </label>
                      <select
                        id="project-domain"
                        name="category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={`${inputBaseClass} px-3.5 cursor-pointer`}
                      >
                        {meta.domains.map((domain) => (
                          <option key={domain} value={domain}>
                            {domain}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="tech-stack"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Tech Stack (Optional)
                      </label>
                      <div className="relative">
                        <Code2
                          size={14}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="tech-stack"
                          name="techStack"
                          type="text"
                          placeholder="e.g. React, Node.js, Python"
                          value={techStack}
                          onChange={(e) => setTechStack(e.target.value)}
                          className={`${inputBaseClass} pl-9 pr-3.5`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="submission-deadline"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Submission Deadline
                      </label>
                      <div className="relative">
                        <Calendar
                          size={14}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          id="submission-deadline"
                          name="deadline"
                          type="date"
                          value={deadline}
                          onChange={(e) => setDeadline(e.target.value)}
                          className={`${inputBaseClass} pl-9 pr-3.5`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="college-name"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        College / Institute Name
                      </label>
                      <div className="relative">
                        <GraduationCap
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="college-name"
                          name="collegeName"
                          type="text"
                          placeholder="e.g. WIT / Orchid Solapur"
                          value={collegeName}
                          onChange={(e) => setCollegeName(e.target.value)}
                          className={`${inputBaseClass} pl-10 pr-3.5`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="academic-branch"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Branch / Department
                      </label>
                      <select
                        id="academic-branch"
                        name="branch"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className={`${inputBaseClass} px-3.5 cursor-pointer`}
                      >
                        {meta.branches.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="academic-year"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Academic Year
                      </label>
                      <select
                        id="academic-year"
                        name="academicYear"
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className={`${inputBaseClass} px-3.5 cursor-pointer`}
                      >
                        {meta.academicYears.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="hod-name"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        HOD Name *
                      </label>
                      <div className="relative">
                        <UserCheck
                          size={14}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="hod-name"
                          name="hodName"
                          type="text"
                          required
                          placeholder="e.g. Prof. / Dr. A. B. Patil"
                          value={hodName}
                          onChange={(e) => setHodName(e.target.value)}
                          className={`${inputBaseClass} pl-10 pr-3.5`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="guide-name"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Project Guide Name *
                      </label>
                      <div className="relative">
                        <UserCheck
                          size={14}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="guide-name"
                          name="guideName"
                          type="text"
                          required
                          placeholder="e.g. Prof. S. K. Deshmukh"
                          value={guideName}
                          onChange={(e) => setGuideName(e.target.value)}
                          className={`${inputBaseClass} pl-10 pr-3.5`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. Group Details */}
              <section
                ref={sectionRefs.group}
                onFocusCapture={() => setActiveSection('group')}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 scroll-mt-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-bold text-slate-900">Group Details *</h2>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      Name, email &amp; phone number (1 student by default, add more as needed)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-[#0d655e] text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <UserPlus size={14} />
                    Add Another Student
                  </button>
                </div>

                <div className="space-y-3.5">
                  {groupMembers.map((member, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Users size={14} className="text-teal-700" />
                          <span className="text-xs font-bold text-slate-800">
                            Student #{index + 1}
                            {index === 0 ? ' (Group Leader)' : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {index === 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-cyan-100/80 text-cyan-700 text-[10px] font-semibold">
                              Primary Contact
                            </span>
                          )}
                          {groupMembers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(index)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 size={13} />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        <div className="space-y-1">
                          <label
                            htmlFor={`student-name-${index}`}
                            className="block text-[11px] font-semibold text-slate-600"
                          >
                            Student Name *
                          </label>
                          <div className="relative">
                            <User
                              size={13}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id={`student-name-${index}`}
                              name={`studentName_${index}`}
                              type="text"
                              required
                              placeholder="Full Name"
                              value={member.name}
                              onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`student-email-${index}`}
                            className="block text-[11px] font-semibold text-slate-600"
                          >
                            Email Address *
                          </label>
                          <div className="relative">
                            <Mail
                              size={13}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id={`student-email-${index}`}
                              name={`studentEmail_${index}`}
                              type="email"
                              required
                              placeholder="student@college.edu"
                              value={member.email}
                              onChange={(e) => handleMemberChange(index, 'email', e.target.value)}
                              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`student-phone-${index}`}
                            className="block text-[11px] font-semibold text-slate-600"
                          >
                            Phone No *
                          </label>
                          <div className="relative">
                            <Phone
                              size={13}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id={`student-phone-${index}`}
                              name={`studentPhone_${index}`}
                              type="tel"
                              required
                              placeholder="+91 98765 43210"
                              value={member.phone}
                              onChange={(e) => handleMemberChange(index, 'phone', e.target.value)}
                              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                          <label
                            htmlFor={`student-prn-${index}`}
                            className="block text-[11px] font-semibold text-slate-600"
                          >
                            PRN No *
                          </label>
                          <div className="relative">
                            <Hash
                              size={13}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id={`student-prn-${index}`}
                              name={`studentPrn_${index}`}
                              type="text"
                              required
                              placeholder="e.g. 2023012345678"
                              value={member.prn}
                              onChange={(e) => handleMemberChange(index, 'prn', e.target.value)}
                              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`student-roll-${index}`}
                            className="block text-[11px] font-semibold text-slate-600"
                          >
                            Roll No *
                          </label>
                          <div className="relative">
                            <Hash
                              size={13}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                              id={`student-roll-${index}`}
                              name={`studentRollNo_${index}`}
                              type="text"
                              required
                              placeholder="e.g. 42 / A-18"
                              value={member.rollNo}
                              onChange={(e) => handleMemberChange(index, 'rollNo', e.target.value)}
                              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. Project Cost & Advance Payment */}
              <section
                ref={sectionRefs.cost}
                onFocusCapture={() => setActiveSection('cost')}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 scroll-mt-4"
              >
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900">
                    Project Cost &amp; Advance Payment *
                  </h2>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Remaining balance calculates automatically for your invoice
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="total-cost"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Total Cost (₹) *
                    </label>
                    <div className="relative">
                      <IndianRupee
                        size={14}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="total-cost"
                        name="totalCost"
                        type="number"
                        min="0"
                        step="1"
                        required
                        placeholder="e.g. 5000"
                        value={totalCost}
                        onChange={(e) => setTotalCost(e.target.value)}
                        className={`${inputBaseClass} pl-9 pr-4 font-semibold`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="advance-paid"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Advance Paid (₹) *
                    </label>
                    <div className="relative">
                      <IndianRupee
                        size={14}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-600"
                      />
                      <input
                        id="advance-paid"
                        name="advancePaid"
                        type="number"
                        min="0"
                        step="1"
                        required
                        placeholder="e.g. 2000"
                        value={advancePaid}
                        onChange={(e) => setAdvancePaid(e.target.value)}
                        className={`w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#f8fafc] border text-xs font-semibold text-slate-800 focus:bg-white outline-none transition-all placeholder:text-slate-400 ${
                          isOverpaid
                            ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-slate-200 focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/10'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Deep Navy Remaining Amount Card */}
                <div className="p-5 rounded-xl bg-gradient-to-r from-[#162467] to-[#1e317a] text-white space-y-3 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200/80">
                        Auto-Calculated Remaining Amount
                      </p>
                      <p className="text-2xl font-bold tracking-tight mt-0.5">
                        {isOverpaid ? 'Invalid Amount' : formatINR(remainingAmount)}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold w-fit ${
                        isOverpaid
                          ? 'bg-rose-500/25 text-rose-200 border border-rose-300/30'
                          : remainingAmount === 0 && numericTotal > 0
                          ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-300/30'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {isOverpaid
                        ? 'Advance Exceeds Total'
                        : remainingAmount === 0 && numericTotal > 0
                        ? 'Fully Settled'
                        : `${paidPercentage}% Paid`}
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isOverpaid ? 'bg-rose-400' : 'bg-teal-400'
                      }`}
                      style={{ width: `${paidPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="payment-mode"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Payment Mode
                    </label>
                    <select
                      id="payment-mode"
                      name="paymentMode"
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      className={`${inputBaseClass} px-3.5 cursor-pointer`}
                    >
                      {meta.paymentModes.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="transaction-id"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      UPI / Transaction Reference ID
                    </label>
                    <input
                      id="transaction-id"
                      name="transactionId"
                      type="text"
                      placeholder={
                        numericAdvance > 0
                          ? 'Enter UPI Ref / UTR / Receipt No.'
                          : 'Optional if advance is ₹0'
                      }
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className={`${inputBaseClass} px-3.5`}
                    />
                  </div>
                </div>
              </section>

              {/* 5. Abstract & Expected Outcome */}
              <section
                ref={sectionRefs.abstract}
                onFocusCapture={() => setActiveSection('abstract')}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 scroll-mt-4"
              >
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900">
                    Project Description / Abstract &amp; Expected Outcome *
                  </h2>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Describe your idea and expected final deliverables
                  </p>
                </div>

                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium leading-relaxed">
                  <AlertCircle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-bold">Important Note:</strong> Please make sure your
                    Abstract and Expected Outcome are accurate and match exactly what was discussed
                    with the R Tech Solutions team — this description appears on your official
                    invoice and defines the scope we will build.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="project-abstract"
                    className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <FileText size={13} className="text-teal-700" />
                    Project Description / Abstract *
                  </label>
                  <textarea
                    id="project-abstract"
                    name="description"
                    required
                    rows={4}
                    placeholder="Describe the problem statement, core features, and workflow..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-[#f8fafc] border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none resize-y placeholder:text-slate-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="expected-outcome"
                    className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <Target size={13} className="text-teal-700" />
                    Expected Outcome *
                  </label>
                  <textarea
                    id="expected-outcome"
                    name="expectedOutcome"
                    required
                    rows={3}
                    placeholder="What working output, modules, or deliverables do you expect?"
                    value={expectedOutcome}
                    onChange={(e) => setExpectedOutcome(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-[#f8fafc] border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#162467] focus:ring-2 focus:ring-[#162467]/10 outline-none resize-y placeholder:text-slate-400"
                  />
                </div>
              </section>

              {error && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  {duplicateConflict && (
                    <button
                      type="button"
                      onClick={() => handleOpenStudentLogin()}
                      className="px-3.5 py-2 rounded-lg bg-[#162467] text-white text-xs font-semibold shrink-0 hover:bg-[#111c52]"
                    >
                      Go to Student Login &rarr;
                    </button>
                  )}
                </div>
              )}

              {/* Bottom Submit Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-slate-600">
                  We&apos;ll email a quick 6-digit OTP to verify{' '}
                  <strong className="font-bold text-slate-900">Student #1</strong> before generating
                  your <strong className="font-bold text-slate-900">{COMPANY_INFO.name}</strong>{' '}
                  invoice.
                </p>

                <button
                  type="submit"
                  disabled={submitting || isOverpaid}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#162467] hover:bg-[#111c52] text-white font-semibold text-xs shadow-sm active:scale-[0.99] transition-all disabled:opacity-60 disabled:pointer-events-none flex items-center justify-center gap-2 shrink-0"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending Verification OTP...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={15} />
                      Verify Email OTP &amp; Register
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}

        <footer className="text-center text-[11px] font-medium text-slate-400 pb-4 pt-1 print:hidden">
          {COMPANY_INFO.name} &bull; {COMPANY_INFO.location} &bull; {COMPANY_INFO.leaderRole}:{' '}
          {COMPANY_INFO.leaderName} &bull; +91 {COMPANY_INFO.phone}
        </footer>
      </div>
    </div>
  );
}

export default App;
