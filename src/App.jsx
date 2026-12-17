import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  UserCheck,
  Plus,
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
} from 'lucide-react';
import {
  COMPANY_INFO,
  API_BASE_URL,
  DEFAULT_DEVELOPERS,
  DEFAULT_DOMAINS,
  DEFAULT_BRANCHES,
  DEFAULT_YEARS,
  DEFAULT_PAYMENT_MODES,
  formatINR,
} from './constants/company';
import InvoiceView from './components/InvoiceView';

const RECEIPT_STORAGE_KEY = 'rtech_student_invoice_receipt';

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

const emptyMember = () => ({ name: '', email: '', phone: '' });

function App() {
  const [meta, setMeta] = useState({
    developers: DEFAULT_DEVELOPERS,
    domains: DEFAULT_DOMAINS,
    branches: DEFAULT_BRANCHES,
    academicYears: DEFAULT_YEARS,
    paymentModes: DEFAULT_PAYMENT_MODES,
  });

  const [selectedDevelopers, setSelectedDevelopers] = useState([]);
  const [projectTitle, setProjectTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [techStack, setTechStack] = useState('');
  const [deadline, setDeadline] = useState('');

  const [collegeName, setCollegeName] = useState('');
  const [branch, setBranch] = useState('Computer Science (CSE)');
  const [academicYear, setAcademicYear] = useState('Final Year (BE / B.Tech)');

  const [groupMembers, setGroupMembers] = useState([emptyMember()]);

  const [totalCost, setTotalCost] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [transactionId, setTransactionId] = useState('');

  const [description, setDescription] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');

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
    let active = true;
    axios
      .get(`${API_BASE_URL}/intake/meta`)
      .then((res) => {
        if (active && res.data?.data) {
          setMeta((prev) => ({
            developers: res.data.data.developers?.length
              ? res.data.data.developers
              : prev.developers,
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

  const toggleDeveloper = (devName) => {
    setSelectedDevelopers((prev) =>
      prev.includes(devName) ? prev.filter((n) => n !== devName) : [...prev, devName]
    );
  };

  const handleMemberChange = (index, field, value) => {
    setGroupMembers((prev) =>
      prev.map((member, i) => (i === index ? { ...member, [field]: value } : member))
    );
  };

  const handleAddMember = () => setGroupMembers((prev) => [...prev, emptyMember()]);

  const handleRemoveMember = (index) => {
    if (groupMembers.length <= 1) return;
    setGroupMembers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedDevelopers.length === 0) {
      setError('Please select at least one developer.');
      return;
    }
    if (!projectTitle.trim()) {
      setError('Please enter your Project Title.');
      return;
    }
    if (isOverpaid) {
      setError('Advance Paid cannot exceed Total Project Cost.');
      return;
    }
    if (!description.trim()) {
      setError('Please enter your Project Description / Abstract.');
      return;
    }
    if (!expectedOutcome.trim()) {
      setError('Please specify the Expected Outcome.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        projectTitle: projectTitle.trim(),
        selectedDevelopers,
        groupMembers: groupMembers.map((m) => ({
          name: m.name.trim(),
          email: m.email.trim(),
          phone: m.phone.trim(),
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
        category,
        techStack: techStack.trim(),
        deadline: deadline || undefined,
      };

      const res = await axios.post(`${API_BASE_URL}/intake/submit`, payload);
      const createdReceipt = res.data?.data?.receipt;
      setReceipt(createdReceipt);
      try {
        sessionStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(createdReceipt));
      } catch {
        // Ignore storage errors
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to submit project details right now. Please verify your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setSelectedDevelopers([]);
    setProjectTitle('');
    setCategory('Web Development');
    setTechStack('');
    setDeadline('');
    setCollegeName('');
    setBranch('Computer Science (CSE)');
    setAcademicYear('Final Year (BE / B.Tech)');
    setGroupMembers([emptyMember()]);
    setTotalCost('');
    setAdvancePaid('');
    setPaymentMode('UPI');
    setTransactionId('');
    setDescription('');
    setExpectedOutcome('');
    setError('');
    try {
      sessionStorage.removeItem(RECEIPT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 py-6 md:py-10 px-4 md:px-6 selection:bg-black selection:text-white">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* R TECH SOLUTIONS Header (Standalone Portal — Zero TaskMatrix Links) */}
        <header className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-5 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 print:hidden">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#121212] text-white flex items-center justify-center font-black text-lg shadow-lg shrink-0">
              R
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-black tracking-tight uppercase italic text-slate-900">
                  {COMPANY_INFO.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[9px] font-black uppercase tracking-widest">
                  Student Portal
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {COMPANY_INFO.tagline}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold text-slate-600 mt-2">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="text-slate-400" />
                  {COMPANY_INFO.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 size={12} className="text-slate-400" />
                  {COMPANY_INFO.leaderRole}: {COMPANY_INFO.leaderName}
                </span>
              </div>
            </div>
          </div>

          <a
            href={`tel:${COMPANY_INFO.phone}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#121212] text-white text-xs font-black tracking-wider shadow-md hover:scale-[1.02] active:scale-95 transition-all shrink-0"
          >
            <Phone size={14} />
            +91 {COMPANY_INFO.phone}
          </a>
        </header>

        {receipt ? (
          <InvoiceView receipt={receipt} onReset={handleReset} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Select Developer(s) */}
            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-7 bg-[#121212] rounded-full" />
                  <div>
                    <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                      Select Developer(s) *
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Pick one or multiple developers assigned to your project
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-slate-500">
                  {selectedDevelopers.length} Selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {meta.developers.map((dev) => {
                  const selectedIdx = selectedDevelopers.indexOf(dev.name);
                  const isSelected = selectedIdx !== -1;
                  const isPrimary = selectedIdx === 0;

                  return (
                    <button
                      key={dev.id || dev.name}
                      type="button"
                      onClick={() => toggleDeveloper(dev.name)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#121212] border-[#121212] text-white shadow-lg'
                          : 'bg-slate-50/70 border-slate-100 text-slate-900 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                            isSelected
                              ? 'bg-white text-black'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {getInitials(dev.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black tracking-wide truncate">{dev.name}</p>
                          <p
                            className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${
                              isSelected ? 'text-white/60' : 'text-slate-400'
                            }`}
                          >
                            {isPrimary
                              ? 'Primary Lead'
                              : isSelected
                              ? 'Co-Developer'
                              : dev.role || 'Developer'}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <UserCheck size={13} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. Project & Academic Info */}
            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-1 h-7 bg-[#121212] rounded-full" />
                <div>
                  <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                    Project & Academic Details
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Project title, domain, college details, and target deadline
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="project-title"
                    className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1"
                  >
                    Project Title *
                  </label>
                  <div className="relative">
                    <FolderKanban
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="project-title"
                      type="text"
                      required
                      placeholder="e.g. Smart Attendance & Campus Management System"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                      Project Domain
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                    >
                      {meta.domains.map((domain) => (
                        <option key={domain} value={domain}>
                          {domain}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                      Tech Stack (Optional)
                    </label>
                    <div className="relative">
                      <Code2
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        placeholder="e.g. React, Node.js, Python"
                        value={techStack}
                        onChange={(e) => setTechStack(e.target.value)}
                        className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                      Submission Deadline
                    </label>
                    <div className="relative">
                      <Calendar
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                      College / Institute Name
                    </label>
                    <div className="relative">
                      <GraduationCap
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        placeholder="e.g. WIT / Orchid Solapur"
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                      Branch / Department
                    </label>
                    <select
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                    >
                      {meta.branches.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                      Academic Year
                    </label>
                    <select
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                    >
                      {meta.academicYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Group Details */}
            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-7 bg-[#121212] rounded-full" />
                  <div>
                    <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                      Group Details *
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Name, Email & Phone Number (1 student by default, add more as needed)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-4 py-2.5 rounded-xl bg-[#121212] text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md"
                >
                  <Plus size={14} />
                  Add Another Student
                </button>
              </div>

              <div className="space-y-4">
                {groupMembers.map((member, index) => (
                  <div
                    key={index}
                    className="p-4 md:p-5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-slate-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                          Student #{index + 1}
                          {index === 0 ? ' (Group Leader)' : ''}
                        </span>
                      </div>

                      {groupMembers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-500 hover:text-rose-700 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          Student Name *
                        </label>
                        <div className="relative">
                          <User
                            size={14}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Full Name"
                            value={member.name}
                            onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                            className="w-full pl-9 pr-3 py-3 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-black outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          Email Address *
                        </label>
                        <div className="relative">
                          <Mail
                            size={14}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            type="email"
                            required
                            placeholder="student@college.edu"
                            value={member.email}
                            onChange={(e) => handleMemberChange(index, 'email', e.target.value)}
                            className="w-full pl-9 pr-3 py-3 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-black outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          Phone No *
                        </label>
                        <div className="relative">
                          <Phone
                            size={14}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            type="tel"
                            required
                            placeholder="+91 98765 43210"
                            value={member.phone}
                            onChange={(e) => handleMemberChange(index, 'phone', e.target.value)}
                            className="w-full pl-9 pr-3 py-3 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-black outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Total Cost, Advance Paid & Auto-Calculated Remaining Amount */}
            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-1 h-7 bg-[#121212] rounded-full" />
                <div>
                  <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                    Project Cost & Advance Payment *
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Remaining balance calculates automatically for your invoice
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="total-cost"
                    className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1"
                  >
                    Total Cost (₹) *
                  </label>
                  <div className="relative">
                    <IndianRupee
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="total-cost"
                      type="number"
                      min="0"
                      step="1"
                      required
                      placeholder="e.g. 5000"
                      value={totalCost}
                      onChange={(e) => setTotalCost(e.target.value)}
                      className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-sm font-black text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="advance-paid"
                    className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1"
                  >
                    Advance Paid (₹) *
                  </label>
                  <div className="relative">
                    <IndianRupee
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500"
                    />
                    <input
                      id="advance-paid"
                      type="number"
                      min="0"
                      step="1"
                      required
                      placeholder="e.g. 2000"
                      value={advancePaid}
                      onChange={(e) => setAdvancePaid(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border text-sm font-black text-slate-900 focus:bg-white outline-none ${
                        isOverpaid
                          ? 'border-rose-400 focus:ring-2 focus:ring-rose-500'
                          : 'border-slate-200/80 focus:ring-2 focus:ring-emerald-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#121212] text-white space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-white/50">
                      Auto-Calculated Remaining Amount
                    </p>
                    <p className="text-2xl md:text-3xl font-black tracking-tight mt-0.5">
                      {isOverpaid ? 'Invalid Amount' : formatINR(remainingAmount)}
                    </p>
                  </div>

                  <span
                    className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest w-fit ${
                      isOverpaid
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                        : remainingAmount === 0 && numericTotal > 0
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                    }`}
                  >
                    {isOverpaid
                      ? 'Advance Exceeds Total'
                      : remainingAmount === 0 && numericTotal > 0
                      ? 'Fully Settled'
                      : `${paidPercentage}% Paid`}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isOverpaid ? 'bg-rose-500' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${paidPercentage}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                    Payment Mode
                  </label>
                  <div className="relative">
                    <CreditCard
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                    >
                      {meta.paymentModes.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                    UPI / Transaction Reference ID
                  </label>
                  <input
                    type="text"
                    placeholder={
                      numericAdvance > 0
                        ? 'Enter UPI Ref / UTR / Receipt No.'
                        : 'Optional if advance is ₹0'
                    }
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>
            </section>

            {/* 5. Abstract & Expected Outcome */}
            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-1 h-7 bg-[#121212] rounded-full" />
                <div>
                  <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                    Project Description / Abstract & Expected Outcome *
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Describe your idea and expected final deliverables
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="project-abstract"
                  className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-1.5"
                >
                  <FileText size={12} />
                  Project Description / Abstract *
                </label>
                <textarea
                  id="project-abstract"
                  required
                  rows={4}
                  placeholder="Describe the problem statement, core features, and workflow..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none resize-y placeholder:text-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="expected-outcome"
                  className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-1.5"
                >
                  <Target size={12} />
                  Expected Outcome *
                </label>
                <textarea
                  id="expected-outcome"
                  required
                  rows={3}
                  placeholder="What working output, modules, or deliverables do you expect?"
                  value={expectedOutcome}
                  onChange={(e) => setExpectedOutcome(e.target.value)}
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none resize-y placeholder:text-slate-400"
                />
              </div>
            </section>

            {error && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-8">
              <p className="text-[11px] font-semibold text-slate-400">
                After submitting, you will immediately receive your{' '}
                <span className="text-slate-700 font-bold">{COMPANY_INFO.name}</span> invoice to
                send in our WhatsApp group.
              </p>

              <button
                type="submit"
                disabled={submitting || isOverpaid}
                className="w-full sm:w-auto px-9 py-4 rounded-2xl bg-[#121212] text-white font-black text-xs uppercase tracking-[0.18em] shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none flex items-center justify-center gap-2.5 shrink-0"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Generating Invoice...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    Submit & Generate Invoice
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <footer className="text-center text-[10px] font-bold uppercase tracking-widest text-slate-400 pb-6 print:hidden">
          {COMPANY_INFO.name} • {COMPANY_INFO.location} • {COMPANY_INFO.leaderRole}:{' '}
          {COMPANY_INFO.leaderName} • {COMPANY_INFO.phoneDisplay}
        </footer>
      </div>
    </div>
  );
}

export default App;
