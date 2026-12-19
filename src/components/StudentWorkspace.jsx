import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Activity,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  FileUp,
  FolderGit2,
  LogOut,
  RefreshCw,
  CheckCircle2,
  Clock,
  Send,
  Paperclip,
  Trash2,
  AlertCircle,
  Lock,
  ExternalLink,
  CalendarClock,
  IndianRupee,
  MessageSquare,
  Users,
  UserCheck,
  Mail,
  Sparkles,
  FileText,
  Video,
  Globe,
  X,
} from 'lucide-react';
import { COMPANY_INFO, formatINR, toTitleCaseName } from '../constants/company';
import { submitStudentInstruction, fetchStudentProject } from '../utils/studentPortalApi';
import {
  getNotificationPermission,
  requestNotificationPermission,
  playNotificationChime,
  showNativeNotification,
  isSoundEnabled,
  setSoundEnabled,
  setTabBadge,
  unlockNotificationAudio,
} from '../utils/browserNotifications';
import InvoiceView from './InvoiceView';

const MAX_FILES = 3;
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;
const ALLOWED_ACCEPT =
  '.pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.zip';

const REQUEST_CATEGORIES = [
  { id: 'instruction', label: 'Project Instruction', hint: 'Share requirements, abstract, or notes' },
  { id: 'revision', label: 'Change / Revision', hint: 'Request UI/feature edits or bug fixes' },
  { id: 'review_slot', label: 'Review / Viva Slot', hint: 'Request a demo or college review call' },
  { id: 'payment_update', label: 'Payment Proof', hint: 'Share installment UTR & screenshot' },
];

const REQUEST_STATUS_STYLES = {
  pending: { label: 'Pending Review', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  reviewed: { label: 'Reviewed', cls: 'bg-blue-50 text-blue-800 border-blue-200' },
  in_progress: { label: 'In Progress', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  extra_scope: { label: 'Extra Scope', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
};

const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const StudentWorkspace = ({ token, student, project, onProjectUpdate, onRefresh, refreshing, onLogout }) => {
  const [activeTab, setActiveTab] = useState('progress'); // 'progress' | 'instructions' | 'deliverables'

  const [category, setCategory] = useState('instruction');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [paidAmountClaimed, setPaidAmountClaimed] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Live Chrome + WhatsApp-style in-app notifications for students
  const [notifPermission, setNotifPermission] = useState(() => getNotificationPermission());
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastAlert, setToastAlert] = useState(null);
  const seenSnapshotRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    setTabBadge(unreadCount, 'R Tech Student Portal');
    return () => setTabBadge(0, 'R Tech Student Portal');
  }, [unreadCount]);

  const toggleSound = () => {
    unlockNotificationAudio();
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playNotificationChime(true);
  };

  const pushStudentAlert = ({ title, body, tab = 'progress', tag, incrementUnread = true }) => {
    playNotificationChime();
    if (incrementUnread) {
      setUnreadCount((c) => c + 1);
    }
    setToastAlert({ title, body, tab });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastAlert(null);
    }, 7500);
    showNativeNotification({
      title,
      body,
      tag: tag || `rtech-stu-${Date.now()}`,
      onClick: () => {
        setActiveTab(tab);
        setUnreadCount(0);
        setToastAlert(null);
      },
    });
  };

  const handleEnableAlerts = async () => {
    const result = await requestNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      pushStudentAlert({
        title: 'Live Alerts Enabled',
        body: 'You will get instant alerts whenever your developer team posts updates or changes status.',
        tab: 'progress',
        tag: 'rtech-stu-enabled',
      });
    }
  };

  // Seed initial snapshot & silently poll every 12s for live updates from TaskMatrix
  useEffect(() => {
    if (!token) return undefined;

    const buildSnapshot = (proj) => ({
      updateIds: new Set((proj?.studentUpdates || []).map((u) => u.id)),
      stage: proj?.academicStage || '',
      reqStatuses: Object.fromEntries(
        (proj?.studentRequests || []).map((r) => [r.id, r.status])
      ),
    });

    if (!seenSnapshotRef.current && project) {
      seenSnapshotRef.current = buildSnapshot(project);
    }

    const pollUpdates = async () => {
      try {
        const res = await fetchStudentProject(token);
        const fresh = res.data?.project;
        if (!fresh) return;

        const prev = seenSnapshotRef.current;
        if (prev) {
          const newUpdate = (fresh.studentUpdates || []).find(
            (u) => !prev.updateIds.has(u.id)
          );
          const stageChanged =
            prev.stage && fresh.academicStage && prev.stage !== fresh.academicStage;
          const changedReq = (fresh.studentRequests || []).find(
            (r) => prev.reqStatuses[r.id] && prev.reqStatuses[r.id] !== r.status
          );

          if (newUpdate) {
            pushStudentAlert({
              title: `${fresh.projectTitle || 'Project Update'}: ${newUpdate.title}`,
              body: newUpdate.message,
              tab: 'progress',
              tag: `rtech-upd-${newUpdate.id}`,
            });
          } else if (stageChanged) {
            const label =
              (fresh.stages || []).find((s) => s.id === fresh.academicStage)?.label ||
              fresh.academicStage;
            pushStudentAlert({
              title: `${fresh.projectTitle || 'Project'} Stage Updated`,
              body: `Your project moved to: ${label}`,
              tab: 'progress',
              tag: `rtech-stage-${fresh.academicStage}`,
            });
          } else if (changedReq) {
            const statusLabel =
              REQUEST_STATUS_STYLES[changedReq.status]?.label || changedReq.status;
            pushStudentAlert({
              title: `Request Status: ${statusLabel}`,
              body: `"${changedReq.subject}" was updated by R Tech Solutions.`,
              tab: 'instructions',
              tag: `rtech-req-${changedReq.id}-${changedReq.status}`,
            });
          }
        }

        seenSnapshotRef.current = buildSnapshot(fresh);
        onProjectUpdate(fresh);
      } catch {
        // Ignore transient network errors during background polling
      }
    };

    const interval = setInterval(pollUpdates, 12000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        pollUpdates();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [token]);

  const totalBytes = useMemo(
    () => files.reduce((sum, f) => sum + (f.size || 0), 0),
    [files]
  );

  const milestones = project?.progress?.milestones || [];
  const completedMilestones = milestones.filter((m) => m.completed).length;
  const milestonePercent =
    milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;

  const stages = project?.stages || [];
  const currentStageIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === project?.academicStage)
  );

  const deadlineDate = project?.deadline ? new Date(project.deadline) : null;
  const daysLeft = deadlineDate
    ? Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  const handleFilePick = (e) => {
    setFormError('');
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const merged = [...files, ...picked];
    if (merged.length > MAX_FILES) {
      setFormError(`You can attach up to ${MAX_FILES} documents per submission.`);
      return;
    }

    const bytes = merged.reduce((sum, f) => sum + (f.size || 0), 0);
    if (bytes > MAX_TOTAL_BYTES) {
      setFormError(
        'Combined attachments exceed 4 MB. Please remove a large file or share a Google Drive link instead.'
      );
      return;
    }

    setFiles(merged);
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitInstruction = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!subject.trim() || !message.trim()) {
      setFormError('Please enter both a subject and detailed instructions.');
      return;
    }

    const formData = new FormData();
    formData.append('category', category);
    formData.append('subject', subject.trim());
    formData.append('message', message.trim());
    if (driveLink.trim()) formData.append('driveLink', driveLink.trim());
    if (preferredSlot.trim()) formData.append('preferredSlot', preferredSlot.trim());
    if (transactionRef.trim()) formData.append('transactionRef', transactionRef.trim());
    if (paidAmountClaimed) formData.append('paidAmountClaimed', paidAmountClaimed);
    files.forEach((file) => formData.append('documents', file));

    setSubmitting(true);
    try {
      const res = await submitStudentInstruction(token, formData);
      if (res.data?.project) {
        onProjectUpdate(res.data.project);
      }
      setSubject('');
      setMessage('');
      setDriveLink('');
      setPreferredSlot('');
      setTransactionRef('');
      setPaidAmountClaimed('');
      setFiles([]);
      setFormSuccess(
        res.message ||
          'Sent! Your instructions and any attached files were emailed directly to R Tech Solutions.'
      );
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          'Could not submit your instruction right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputBaseClass =
    'w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-slate-50/70 border border-slate-300/90 text-sm font-medium text-slate-900 focus:bg-white focus:border-[#162467] focus:ring-4 focus:ring-[#162467]/10 outline-none transition-all placeholder:text-slate-400';

  return (
    <div className="space-y-6">
      {/* Workspace Hero Banner */}
      <section className="bg-gradient-to-br from-[#0F172A] via-[#162467] to-[#0F4C5C] text-white rounded-2xl p-6 sm:p-7 lg:p-8 shadow-sm space-y-6 relative overflow-hidden print:hidden">
        <div className="studio-grid-bg absolute inset-0 opacity-25 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/15 text-teal-200 text-xs font-bold uppercase tracking-wider">
                INV-{project?.referenceCode}
              </span>
              <span className="px-3 py-1 rounded-full bg-teal-400/20 text-teal-100 border border-teal-300/30 text-xs font-semibold">
                {project?.status === 'completed' ? 'Completed' : 'Active Project'}
              </span>
              {project?.category && (
                <span className="px-3 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-medium">
                  {project.category}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{project?.projectTitle}</h2>
            <p className="text-sm text-slate-200/90">
              Signed in as <strong className="text-white">{student?.name}</strong> ({student?.email} &bull;{' '}
              {student?.phone})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              title={soundOn ? 'Mute alert sound' : 'Unmute alert sound'}
              className={`min-h-[40px] w-10 rounded-xl border flex items-center justify-center transition-colors ${
                soundOn
                  ? 'bg-emerald-500/20 border-emerald-300/35 text-emerald-100 hover:bg-emerald-500/30'
                  : 'bg-white/10 border-white/15 text-slate-300 hover:bg-white/20'
              }`}
              aria-label={soundOn ? 'Mute notification sound' : 'Enable notification sound'}
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button
              type="button"
              onClick={async () => {
                unlockNotificationAudio();
                playNotificationChime(true);
                let perm = notifPermission;
                if (perm === 'default') {
                  perm = await requestNotificationPermission();
                  setNotifPermission(perm);
                }
                const nativeRes = await showNativeNotification({
                  title: 'R Tech Student Portal Test',
                  body: 'Chrome notifications & sound are working!',
                  tag: `rtech-test-${Date.now()}`,
                  url: '/',
                });
                const body =
                  perm === 'denied'
                    ? 'In-app sound works, but Chrome notifications are BLOCKED. Allow Notifications in the site settings (lock icon near URL).'
                    : perm === 'unsupported'
                      ? 'In-app sound works. Native notifications are not supported in this browser.'
                      : nativeRes?.shown
                        ? 'In-app alert, sound, and Chrome notification all fired!'
                        : 'In-app alert & sound fired!';
                pushStudentAlert({
                  title: perm === 'denied' ? 'Chrome Alerts Blocked' : 'Live Alert Test',
                  body,
                  tab: 'progress',
                  tag: `rtech-test-${Date.now()}`,
                  incrementUnread: false,
                });
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors"
            >
              Test Alert
            </button>
            {notifPermission === 'default' && (
              <button
                type="button"
                onClick={handleEnableAlerts}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-300/40 text-emerald-100 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <BellRing size={14} />
                Enable Alerts
              </button>
            )}
            {notifPermission === 'granted' && (
              <span className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-300/30 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5">
                <Bell size={13} />
                Alerts On
              </span>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-300/30 text-rose-100 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>

        {/* 3 Workspace Navigation Tabs */}
        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {[
            { id: 'progress', label: 'Live Progress & Updates', icon: Activity },
            { id: 'instructions', label: 'Instructions & Mail Upload', icon: FileUp },
            { id: 'deliverables', label: 'Deliverables & Invoice', icon: FolderGit2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  active
                    ? 'bg-white text-[#162467] shadow-sm'
                    : 'bg-white/10 text-slate-100 hover:bg-white/20 border border-white/10'
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: LIVE PROGRESS & UPDATES */}
      {activeTab === 'progress' && (
        <div className="space-y-5">
          {/* 6-Step Academic Stage Stepper */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">Academic Project Stage</h3>
                <p className="text-xs text-slate-500">
                  Live stage synced directly from your developer team in TaskMatrix
                </p>
              </div>
              {deadlineDate && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    daysLeft !== null && daysLeft < 5
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-cyan-50 text-teal-800 border border-cyan-100'
                  }`}
                >
                  Deadline: {deadlineDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {daysLeft !== null && daysLeft >= 0 ? ` (${daysLeft}d left)` : ''}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {stages.map((stage, idx) => {
                const isCompleted = idx < currentStageIndex || project?.academicStage === 'completed';
                const isCurrent = idx === currentStageIndex && project?.academicStage !== 'completed';
                return (
                  <div
                    key={stage.id}
                    className={`p-3 rounded-xl border text-left space-y-1 transition-all ${
                      isCurrent
                        ? 'bg-[#162467] text-white border-[#162467] shadow-sm'
                        : isCompleted
                        ? 'bg-teal-50/70 text-teal-900 border-teal-200'
                        : 'bg-[#f8fafc] text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase">Step {idx + 1}</span>
                      {isCompleted ? (
                        <CheckCircle2 size={13} className="text-[#0f766e]" />
                      ) : isCurrent ? (
                        <Sparkles size={13} className="text-cyan-300" />
                      ) : (
                        <Clock size={12} />
                      )}
                    </div>
                    <p className="text-xs font-bold leading-snug">{stage.label}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Milestones Done</span>
                <span className="text-slate-900 font-bold">
                  {completedMilestones}/{milestones.length} ({milestonePercent}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#162467] transition-all duration-500"
                  style={{ width: `${milestonePercent}%` }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Engineering Tasks</span>
                <span className="text-slate-900 font-bold">
                  {project?.progress?.completedTasks || 0}/{project?.progress?.totalTasks || 0} (
                  {project?.progress?.taskCompletionPercent || 0}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0f766e] transition-all duration-500"
                  style={{ width: `${project?.progress?.taskCompletionPercent || 0}%` }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">Remaining Balance</p>
                <p
                  className={`text-xl font-bold mt-0.5 ${
                    (project?.remainingAmount || 0) > 0 ? 'text-rose-600' : 'text-[#0f766e]'
                  }`}
                >
                  {formatINR(project?.remainingAmount || 0)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCategory('payment_update');
                  setActiveTab('instructions');
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold"
              >
                Update Payment
              </button>
            </div>
          </div>

          {/* Developer Updates Feed + Milestones */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare size={16} className="text-[#0f766e]" />
                  Developer Updates
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  {project?.studentUpdates?.length || 0} updates
                </span>
              </div>

              {!project?.studentUpdates?.length ? (
                <div className="p-6 rounded-xl bg-[#f8fafc] border border-slate-200/70 text-center text-xs text-slate-500">
                  Your developers haven&apos;t posted a status note yet. Need something specific?
                  Switch to <strong>Instructions &amp; Mail Upload</strong> to message them.
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {project.studentUpdates.map((upd) => (
                    <div
                      key={upd.id}
                      className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">{upd.title}</p>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {new Date(upd.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {upd.message}
                      </p>
                      <p className="text-[10px] font-semibold text-[#0f766e]">
                        Posted by {upd.authorName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
              <h3 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#162467]" />
                Milestones &amp; Assigned Team
              </h3>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {milestones.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-xl bg-[#f8fafc] border border-slate-200/70">
                    Milestones will appear here once your developer breaks down the project phases.
                  </p>
                ) : (
                  milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200/70"
                    >
                      <CheckCircle2
                        size={15}
                        className={m.completed ? 'text-[#0f766e] shrink-0' : 'text-slate-300 shrink-0'}
                      />
                      <span
                        className={`text-xs font-medium ${
                          m.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                        }`}
                      >
                        {m.text}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Assigned Developers
                </p>
                <div className="flex flex-wrap gap-2">
                  {(project?.selectedDevelopers || []).map((dev, idx) => (
                    <span
                      key={dev.name}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        idx === 0
                          ? 'bg-[#162467] text-white'
                          : 'bg-slate-100 text-slate-800 border border-slate-200'
                      }`}
                    >
                      <UserCheck size={12} />
                      {toTitleCaseName(dev.name)}
                      {idx === 0 ? ' (Lead)' : ''}
                    </span>
                  ))}
                </div>
              </div>

              {(project?.academicDetails?.hodName || project?.academicDetails?.guideName) && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs text-slate-700">
                  {project.academicDetails.hodName && (
                    <span className="px-3 py-1 rounded-xl bg-[#f8fafc] border border-slate-200 font-medium">
                      HOD: <strong className="text-slate-900">{project.academicDetails.hodName}</strong>
                    </span>
                  )}
                  {project.academicDetails.guideName && (
                    <span className="px-3 py-1 rounded-xl bg-[#f8fafc] border border-slate-200 font-medium">
                      Guide: <strong className="text-slate-900">{project.academicDetails.guideName}</strong>
                    </span>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users size={12} />
                  Registered Group ({project?.studentGroup?.length || 0})
                </p>
                <div className="flex flex-wrap gap-2">
                  {(project?.studentGroup || []).map((member, i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 rounded-xl bg-[#f8fafc] border border-slate-200 text-xs font-medium text-slate-700"
                    >
                      {member.name}
                      {(member.prn || member.rollNo) && (
                        <span className="text-slate-400 ml-1">
                          ({[member.prn ? `PRN ${member.prn}` : '', member.rollNo ? `Roll ${member.rollNo}` : ''].filter(Boolean).join(' • ')})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: INSTRUCTIONS & ZERO-STORAGE MAIL UPLOAD */}
      {activeTab === 'instructions' && (
        <div className="space-y-5">
          <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">
                  Send Project Instructions &amp; Documents
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Share instructions, base papers, diagrams, or PPT formats. Uploaded files are emailed
                  directly to R Tech Solutions and are <strong>not saved on the website</strong>.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-[#0f766e] text-[11px] font-semibold">
                <Mail size={12} />
                Direct Email Delivery
              </span>
            </div>

            <form onSubmit={handleSubmitInstruction} className="space-y-4">
              {/* Category Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {REQUEST_CATEGORIES.map((cat) => {
                  const selected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? 'bg-[#162467]/[0.05] border-[#162467] ring-1 ring-[#162467]/15'
                          : 'bg-[#f8fafc] border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">{cat.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{cat.hint}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inst-subject" className="block text-xs font-semibold text-slate-700">
                  Subject / Title *
                </label>
                <input
                  id="inst-subject"
                  type="text"
                  required
                  placeholder="e.g. Updated IEEE Base Paper & Module Changes for Review 1"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className={inputBaseClass}
                />
              </div>

              {category === 'review_slot' && (
                <div className="space-y-1.5">
                  <label htmlFor="preferred-slot" className="block text-xs font-semibold text-slate-700">
                    Preferred Date &amp; Time for Demo / Viva Review
                  </label>
                  <div className="relative">
                    <CalendarClock
                      size={14}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="preferred-slot"
                      type="text"
                      placeholder="e.g. Tomorrow 4:30 PM - 5:30 PM via Google Meet"
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className={`${inputBaseClass} pl-9`}
                    />
                  </div>
                </div>
              )}

              {category === 'payment_update' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-cyan-50/50 border border-cyan-100">
                  <div className="space-y-1.5">
                    <label htmlFor="paid-claim" className="block text-xs font-semibold text-slate-700">
                      Amount Paid Now (₹)
                    </label>
                    <div className="relative">
                      <IndianRupee
                        size={14}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-700"
                      />
                      <input
                        id="paid-claim"
                        type="number"
                        min="0"
                        placeholder={String(project?.remainingAmount || 1000)}
                        value={paidAmountClaimed}
                        onChange={(e) => setPaidAmountClaimed(e.target.value)}
                        className={`${inputBaseClass} pl-9 bg-white`}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="tx-ref" className="block text-xs font-semibold text-slate-700">
                      UPI / UTR Transaction Reference
                    </label>
                    <input
                      id="tx-ref"
                      type="text"
                      placeholder="e.g. UTR42901847123"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className={`${inputBaseClass} bg-white`}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="inst-message" className="block text-xs font-semibold text-slate-700">
                  Detailed Instructions / Changes Needed *
                </label>
                <textarea
                  id="inst-message"
                  rows={4}
                  required
                  placeholder="Write exact instructions, guide feedback, required fields/screens, or document format notes..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className={`${inputBaseClass} resize-y`}
                />
              </div>

              {/* Zero-Storage Email Attachment Dropzone */}
              <div className="p-4 rounded-xl border-2 border-dashed border-slate-200 bg-[#f8fafc] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Paperclip size={14} className="text-[#0f766e]" />
                      Attach Document(s) to Email (Optional)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      PDF, DOC/DOCX, PPT/PPTX, TXT, CSV, XLS/XLSX, PNG/JPG/WEBP, ZIP &bull; Max 3 files, 4 MB total
                    </p>
                  </div>

                  <label className="px-4 py-2 rounded-xl bg-[#162467] hover:bg-[#111c52] text-white text-xs font-semibold cursor-pointer transition-colors">
                    Choose File(s)
                    <input
                      type="file"
                      multiple
                      accept={ALLOWED_ACCEPT}
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                </div>

                {files.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {files.map((file, idx) => (
                        <div
                          key={`${file.name}-${idx}`}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800"
                        >
                          <FileText size={13} className="text-[#162467]" />
                          <span className="max-w-[180px] truncate">{file.name}</span>
                          <span className="text-[10px] text-slate-400">{formatFileSize(file.size)}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(idx)}
                            className="text-rose-500 hover:text-rose-700"
                            title="Remove file"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] font-semibold text-[#0f766e]">
                      Total selected: {formatFileSize(totalBytes)} / 4.00 MB (emailed directly, not stored)
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="drive-link" className="block text-xs font-semibold text-slate-700">
                  Google Drive / GitHub Link (Optional — for files larger than 4 MB)
                </label>
                <input
                  id="drive-link"
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={driveLink}
                  onChange={(e) => setDriveLink(e.target.value)}
                  className={inputBaseClass}
                />
              </div>

              {formError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-[#0f766e] hover:bg-[#0d655e] text-white font-semibold text-xs shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending to Mail...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Send Instruction &amp; Mail Docs
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Sent Instructions & Replies Log */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <h3 className="text-[15px] font-bold text-slate-900">
              Your Sent Instructions &amp; Team Replies ({project?.studentRequests?.length || 0})
            </h3>

            {!project?.studentRequests?.length ? (
              <p className="text-xs text-slate-500 p-6 rounded-xl bg-[#f8fafc] border border-slate-200/70 text-center">
                No instructions sent yet. Anything you send above is logged here for tracking.
              </p>
            ) : (
              <div className="space-y-3">
                {project.studentRequests.map((reqItem) => {
                  const effectiveStatus =
                    reqItem.status === 'pending' && reqItem.developerReply?.trim()
                      ? 'reviewed'
                      : reqItem.status;
                  const statusMeta =
                    REQUEST_STATUS_STYLES[effectiveStatus] || REQUEST_STATUS_STYLES.pending;
                  return (
                    <div
                      key={reqItem.id}
                      className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{reqItem.subject}</p>
                          <p className="text-[11px] text-slate-400">
                            Sent by {reqItem.submittedByName} &bull;{' '}
                            {new Date(reqItem.createdAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {reqItem.message}
                      </p>

                      {(reqItem.attachmentNames?.length > 0 || reqItem.driveLink) && (
                        <div className="flex flex-wrap gap-2">
                          {reqItem.attachmentNames?.map((name, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-teal-800"
                            >
                              <Paperclip size={11} />
                              Emailed: {name}
                            </span>
                          ))}
                          {reqItem.driveLink && (
                            <a
                              href={reqItem.driveLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-[#162467] hover:underline"
                            >
                              <ExternalLink size={11} />
                              External Link
                            </a>
                          )}
                        </div>
                      )}

                      {reqItem.developerReply && (
                        <div className="p-3 rounded-xl bg-white border border-teal-200/80 space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f766e]">
                            Reply from {reqItem.repliedByName || COMPANY_INFO.name}
                          </p>
                          <p className="text-xs text-slate-700">{reqItem.developerReply}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: DELIVERABLES & INVOICE */}
      {activeTab === 'deliverables' && (
        <div className="space-y-5">
          <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4 print:hidden">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">Deliverables Vault</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Links published by your developer team as milestones finish
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Live Demo */}
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-cyan-50 text-[#0f766e] flex items-center justify-center shrink-0">
                    <Globe size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Live Preview URL</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {project?.deliverables?.liveDemoUrl || 'Not published yet'}
                    </p>
                  </div>
                </div>
                {project?.deliverables?.liveDemoUrl && (
                  <a
                    href={project.deliverables.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#162467] text-white text-xs font-semibold shrink-0 flex items-center gap-1"
                  >
                    Open
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* GitHub Repo (respects full payment lock) */}
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-200/70 text-[#162467] flex items-center justify-center shrink-0">
                    {project?.deliverables?.githubLocked ? <Lock size={17} /> : <FolderGit2 size={17} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Source Code / GitHub</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {project?.deliverables?.githubLocked
                        ? `Unlocks once balance (${formatINR(project?.remainingAmount)}) is cleared`
                        : project?.deliverables?.githubUrl || 'Not published yet'}
                    </p>
                  </div>
                </div>
                {!project?.deliverables?.githubLocked && project?.deliverables?.githubUrl && (
                  <a
                    href={project.deliverables.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#162467] text-white text-xs font-semibold shrink-0 flex items-center gap-1"
                  >
                    Repo
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Docs / PPT */}
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-[#162467] flex items-center justify-center shrink-0">
                    <FileText size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Report / Synopsis / PPT</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {project?.deliverables?.docsUrl || 'Not published yet'}
                    </p>
                  </div>
                </div>
                {project?.deliverables?.docsUrl && (
                  <a
                    href={project.deliverables.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#162467] text-white text-xs font-semibold shrink-0 flex items-center gap-1"
                  >
                    Open
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Video Walkthrough */}
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Video size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Demo Video Walkthrough</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {project?.deliverables?.videoUrl || 'Not published yet'}
                    </p>
                  </div>
                </div>
                {project?.deliverables?.videoUrl && (
                  <a
                    href={project.deliverables.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#162467] text-white text-xs font-semibold shrink-0 flex items-center gap-1"
                  >
                    Watch
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </section>

          {project?.receipt && <InvoiceView receipt={project.receipt} hideReset />}
        </div>
      )}

      {/* WhatsApp-style In-App Floating Notification Banner (Top-Right) */}
      {toastAlert && (
        <div className="fixed top-4 right-4 z-[160] w-[calc(100vw-2rem)] max-w-sm bg-[#111b21] text-white border border-emerald-500/35 shadow-2xl rounded-2xl overflow-hidden print:hidden">
          <div className="h-1 bg-gradient-to-r from-[#25D366] via-[#128C7E] to-[#0f766e]" />
          <div className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#25D366]/20 border border-[#25D366]/40 text-[#25D366] flex items-center justify-center shrink-0">
              <BellRing size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#25D366]">
                  R Tech Solutions &bull; Just now
                </span>
                <button
                  type="button"
                  onClick={() => setToastAlert(null)}
                  className="text-slate-400 hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <X size={14} />
                </button>
              </div>
              <p className="text-xs font-bold text-white mt-0.5 truncate">{toastAlert.title}</p>
              <p className="text-xs text-slate-300 mt-0.5 line-clamp-2 leading-snug">
                {toastAlert.body}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab(toastAlert.tab || 'progress');
                  setUnreadCount(0);
                  setToastAlert(null);
                }}
                className="mt-2.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#25D366] hover:bg-[#1fb958] text-[#0b141a] text-[11px] font-bold transition-colors"
              >
                View Update &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentWorkspace;
