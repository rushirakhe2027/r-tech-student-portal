import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  MessageCircle,
  Printer,
  Copy,
  Check,
  Phone,
  MapPin,
  UserCheck,
  RefreshCw,
  Send,
  ShieldCheck,
  Mail,
} from 'lucide-react';
import { COMPANY_INFO, formatINR } from '../constants/company';
import {
  getInvoiceNumber,
  buildWhatsAppMessage,
  downloadInvoicePdf,
  shareToWhatsAppGroup,
  openWhatsAppDirectToCeo,
} from '../utils/invoiceGenerator';

const InvoiceView = ({ receipt, onReset }) => {
  const [copied, setCopied] = useState(false);
  const [shareHint, setShareHint] = useState('');

  const invoiceNo = getInvoiceNumber(receipt);
  const paymentStatus =
    receipt.remainingAmount === 0 && receipt.totalCost > 0
      ? 'Fully Settled'
      : receipt.advancePaid > 0
      ? 'Advance Paid'
      : 'Payment Pending';

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppMessage(receipt));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleWhatsAppGroupShare = async () => {
    const result = await shareToWhatsAppGroup(receipt);
    if (result?.mode === 'whatsapp_web_and_pdf') {
      setShareHint(
        'Invoice PDF downloaded and WhatsApp opened — select your WhatsApp Group and attach the downloaded PDF if needed.'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Action Toolbar (Hidden in print/PDF export) */}
      <div className="bg-white rounded-3xl border border-slate-100 p-4 md:p-5 shadow-sm space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900 uppercase tracking-wide">
                Project Registered & Invoice Ready
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Download your invoice PDF or share directly to your WhatsApp group.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 flex items-center gap-2"
          >
            <RefreshCw size={13} />
            New Form
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleWhatsAppGroupShare}
            className="px-4 py-3 rounded-2xl bg-[#25D366] text-white font-black text-[10px] uppercase tracking-widest shadow-md hover:brightness-95 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <MessageCircle size={15} />
            Send to WhatsApp Group
          </button>

          <button
            type="button"
            onClick={() => downloadInvoicePdf(receipt)}
            className="px-4 py-3 rounded-2xl bg-[#121212] text-white font-black text-[10px] uppercase tracking-widest shadow-md hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Download size={15} />
            Download Invoice PDF
          </button>

          <button
            type="button"
            onClick={() => openWhatsAppDirectToCeo(receipt)}
            className="px-4 py-3 rounded-2xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest hover:bg-black active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Send size={14} />
            WhatsApp CEO ({COMPANY_INFO.phone})
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 px-3 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 flex items-center justify-center gap-1.5"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 px-3 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 flex items-center justify-center gap-1.5"
            >
              <Printer size={14} />
              Print
            </button>
          </div>
        </div>

        {shareHint && (
          <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3.5 py-2">
            {shareHint}
          </p>
        )}

        {receipt.emailNotification && (
          <div
            className={`flex items-start gap-2.5 text-[11px] font-semibold rounded-xl px-3.5 py-2.5 border ${
              receipt.emailNotification.studentsNotified?.length > 0 ||
              receipt.emailNotification.teamNotified?.length > 0
                ? 'text-emerald-800 bg-emerald-50/70 border-emerald-100'
                : 'text-amber-800 bg-amber-50/80 border-amber-100'
            }`}
          >
            <Mail size={14} className="mt-0.5 shrink-0" />
            <span>
              {receipt.emailNotification.studentsNotified?.length > 0 ||
              receipt.emailNotification.teamNotified?.length > 0
                ? `Email confirmation sent to ${[
                    ...(receipt.emailNotification.studentsNotified || []),
                    ...(receipt.emailNotification.teamNotified || []),
                  ].join(', ')}`
                : 'Invoice synced to TaskMatrix portal. Automated email dispatch requires SMTP/Gmail credentials on the backend.'}
            </span>
          </div>
        )}
      </div>

      {/* Printable Official Invoice Document */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden print:shadow-none print:rounded-none print:border-slate-300">
        {/* Company Header Band */}
        <div className="bg-[#121212] text-white p-6 md:p-8 flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[9px] font-black uppercase tracking-widest text-white/80">
              <ShieldCheck size={12} />
              Official Project Invoice
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight uppercase italic">
              {COMPANY_INFO.name}
            </h2>
            <p className="text-xs font-medium text-white/70">{COMPANY_INFO.tagline}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-white/80 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13} />
                {COMPANY_INFO.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone size={13} />
                {COMPANY_INFO.phoneDisplay}
              </span>
            </div>
            <p className="text-[11px] font-bold text-white/70">
              {COMPANY_INFO.leaderRole}: <span className="text-white">{COMPANY_INFO.leaderName}</span>
            </p>
          </div>

          <div className="md:text-right flex flex-col justify-between gap-3">
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-white/50">
                Invoice Number
              </p>
              <p className="text-xl font-black tracking-wider">{invoiceNo}</p>
              <p className="text-[11px] font-medium text-white/60 mt-1">
                Ref: {receipt.referenceCode}
              </p>
            </div>
            <div className="space-y-1">
              <span
                className={`inline-block px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                  receipt.remainingAmount === 0 && receipt.totalCost > 0
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-400 text-black'
                }`}
              >
                {paymentStatus}
              </span>
              <p className="text-[11px] text-white/60">
                Issued:{' '}
                {receipt.submittedAt
                  ? new Date(receipt.submittedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : new Date().toLocaleDateString('en-IN')}
              </p>
            </div>
          </div>
        </div>

        {/* Invoice Body */}
        <div className="p-6 md:p-8 space-y-7">
          {/* Project & Developer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Project Title & Scope
              </p>
              <h3 className="text-lg font-black text-slate-900">{receipt.projectTitle}</h3>
              <p className="text-xs font-semibold text-slate-600">
                Domain: <span className="text-slate-900">{receipt.category}</span>
                {receipt.techStack ? `  •  Tech: ${receipt.techStack}` : ''}
              </p>
              {receipt.deadline && (
                <p className="text-xs font-semibold text-slate-600">
                  Target Deadline:{' '}
                  <span className="text-slate-900">
                    {new Date(receipt.deadline).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </p>
              )}
              {(receipt.academicDetails?.collegeName ||
                receipt.academicDetails?.branch ||
                receipt.academicDetails?.academicYear) && (
                <p className="text-xs font-semibold text-slate-600">
                  College:{' '}
                  <span className="text-slate-900">
                    {[
                      receipt.academicDetails?.collegeName,
                      receipt.academicDetails?.branch,
                      receipt.academicDetails?.academicYear,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </span>
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Assigned Developer(s)
              </p>
              <div className="flex flex-wrap gap-2">
                {(receipt.selectedDevelopers || []).map((dev, i) => (
                  <span
                    key={dev.name}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                      i === 0
                        ? 'bg-[#121212] text-white'
                        : 'bg-slate-100 text-slate-800 border border-slate-200'
                    }`}
                  >
                    <UserCheck size={12} />
                    {dev.name}
                    {i === 0 && ' (Lead)'}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Billed To: Student Group Table */}
          <div className="space-y-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Billed To — Student Group ({receipt.studentGroup?.length || 0})
            </p>
            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="py-3 px-4 text-[9px] font-black uppercase tracking-widest text-slate-400">
                      #
                    </th>
                    <th className="py-3 px-4 text-[9px] font-black uppercase tracking-widest text-slate-400">
                      Student Name
                    </th>
                    <th className="py-3 px-4 text-[9px] font-black uppercase tracking-widest text-slate-400">
                      Email
                    </th>
                    <th className="py-3 px-4 text-[9px] font-black uppercase tracking-widest text-slate-400">
                      Phone No
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {(receipt.studentGroup || []).map((s, idx) => (
                    <tr key={idx}>
                      <td className="py-3 px-4 font-black text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-black text-slate-900">{s.name}</td>
                      <td className="py-3 px-4">{s.email}</td>
                      <td className="py-3 px-4">{s.phone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Summary Table */}
          <div className="rounded-3xl border border-slate-200 overflow-hidden">
            <div className="p-5 space-y-3 bg-slate-50/50">
              <div className="flex justify-between items-center text-xs font-bold text-slate-600">
                <span>Total Project Cost</span>
                <span className="text-sm font-black text-slate-900">
                  {formatINR(receipt.totalCost)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs font-bold text-slate-600">
                <span>
                  Advance Paid ({receipt.paymentDetails?.mode || 'Pending'}
                  {receipt.paymentDetails?.transactionId
                    ? ` • Ref: ${receipt.paymentDetails.transactionId}`
                    : ''}
                  )
                </span>
                <span className="text-sm font-black text-emerald-600">
                  - {formatINR(receipt.advancePaid)}
                </span>
              </div>
            </div>
            <div className="bg-[#121212] text-white px-5 py-4 flex justify-between items-center">
              <span className="text-xs font-black uppercase tracking-widest">
                Remaining Balance Due
              </span>
              <span className="text-xl font-black">{formatINR(receipt.remainingAmount)}</span>
            </div>
          </div>

          {/* Abstract & Expected Outcome */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                Project Description / Abstract
              </p>
              <p className="text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line">
                {receipt.description}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                Expected Outcome
              </p>
              <p className="text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line">
                {receipt.expectedOutcome || 'Not specified'}
              </p>
            </div>
          </div>

          {/* Authorized Footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[11px] font-semibold text-slate-500">
            <span>
              Synced with TaskMatrix Studio • {COMPANY_INFO.name} ({COMPANY_INFO.location})
            </span>
            <span className="font-bold text-slate-700">
              Authorized by {COMPANY_INFO.leaderName} ({COMPANY_INFO.leaderRole})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceView;
