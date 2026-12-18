import { jsPDF } from 'jspdf';
import { COMPANY_INFO, formatINR, formatPdfRs } from '../constants/company';

export const getInvoiceNumber = (receipt) => `INV-${receipt?.referenceCode || 'TM-000000'}`;

export const buildWhatsAppMessage = (receipt) => {
  const invoiceNo = getInvoiceNumber(receipt);
  const devNames = (receipt.selectedDevelopers || [])
    .map((d, idx) => `${d.name}${idx === 0 ? ' (Lead)' : ''}`)
    .join(', ');

  const groupLines = (receipt.studentGroup || [])
    .map(
      (s, idx) =>
        `${idx + 1}. ${s.name} | PRN: ${s.prn || '-'} | Roll: ${s.rollNo || '-'} | ${s.email} | ${s.phone}`
    )
    .join('\n');

  const academicParts = [
    receipt.academicDetails?.collegeName,
    receipt.academicDetails?.branch,
    receipt.academicDetails?.academicYear,
    receipt.academicDetails?.hodName ? `HOD: ${receipt.academicDetails.hodName}` : '',
    receipt.academicDetails?.guideName ? `Guide: ${receipt.academicDetails.guideName}` : '',
  ].filter(Boolean);

  const paymentStatus =
    receipt.remainingAmount === 0 && receipt.totalCost > 0
      ? 'FULLY PAID'
      : receipt.advancePaid > 0
      ? 'ADVANCE PAID'
      : 'PENDING';

  const deadlineText = receipt.deadline
    ? new Date(receipt.deadline).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Not specified';

  return [
    `*${COMPANY_INFO.name} - PROJECT INVOICE*`,
    `${COMPANY_INFO.location} | ${COMPANY_INFO.leaderRole}: ${COMPANY_INFO.leaderName}`,
    `Contact: ${COMPANY_INFO.phoneDisplay}`,
    '',
    `*Invoice No:* ${invoiceNo}`,
    `*Reference Code:* ${receipt.referenceCode}`,
    `*Status:* ${paymentStatus}`,
    `*Project Title:* ${receipt.projectTitle}`,
    `*Domain:* ${receipt.category || 'Other'}${receipt.techStack ? ` (${receipt.techStack})` : ''}`,
    `*Submission Deadline:* ${deadlineText}`,
    `*Developer(s):* ${devNames}`,
    academicParts.length ? `*Academic:* ${academicParts.join(' | ')}` : '',
    '',
    `*Student Group:*`,
    groupLines,
    '',
    `*Payment Summary:*`,
    `- Total Project Cost: ${formatINR(receipt.totalCost)}`,
    `- Advance Paid: ${formatINR(receipt.advancePaid)}`,
    `- *Remaining Balance: ${formatINR(receipt.remainingAmount)}*`,
    `- Mode: ${receipt.paymentDetails?.mode || 'Pending'}${
      receipt.paymentDetails?.transactionId ? ` (Ref: ${receipt.paymentDetails.transactionId})` : ''
    }`,
    '',
    `*Abstract:* ${receipt.description}`,
    receipt.expectedOutcome ? `*Expected Outcome:* ${receipt.expectedOutcome}` : '',
  ]
    .filter((line) => line !== '')
    .join('\n');
};

export const createInvoicePdfDocument = (receipt) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const invoiceNo = getInvoiceNumber(receipt);
  const submittedDate = receipt.submittedAt
    ? new Date(receipt.submittedAt).toLocaleString('en-IN')
    : new Date().toLocaleString('en-IN');

  const ensureSpace = (needed = 16) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  // Header Banner (Deep Navy Brand Color)
  doc.setFillColor(22, 36, 103);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(COMPANY_INFO.upperName || COMPANY_INFO.name, margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(200, 205, 215);
  doc.text(`${COMPANY_INFO.location}  |  Contact: ${COMPANY_INFO.phoneDisplay}`, margin, 22);
  doc.text(`${COMPANY_INFO.leaderRole}: ${COMPANY_INFO.leaderName}`, margin, 28);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PROJECT INVOICE', pageWidth - margin, 15, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 225, 235);
  doc.text(`Invoice: ${invoiceNo}`, pageWidth - margin, 22, { align: 'right' });
  doc.text(`Date: ${submittedDate}`, pageWidth - margin, 28, { align: 'right' });

  let y = 48;

  // Project & Developer Summary Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 30, 3, 3, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('PROJECT TITLE', margin + 5, y + 7);
  doc.text('ASSIGNED DEVELOPER(S)', margin + contentWidth / 2 + 2, y + 7);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  const titleLines = doc.splitTextToSize(receipt.projectTitle || '-', contentWidth / 2 - 8);
  doc.text(titleLines.slice(0, 2), margin + 5, y + 14);

  const devText = (receipt.selectedDevelopers || [])
    .map((d, i) => `${d.name}${i === 0 ? ' (Lead)' : ''}`)
    .join(', ');
  const devLines = doc.splitTextToSize(devText || '-', contentWidth / 2 - 6);
  doc.setFontSize(9.5);
  doc.text(devLines.slice(0, 2), margin + contentWidth / 2 + 2, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const metaLine = [
    `Domain: ${receipt.category || 'Other'}`,
    receipt.techStack ? `Stack: ${receipt.techStack}` : null,
    receipt.deadline
      ? `Deadline: ${new Date(receipt.deadline).toLocaleDateString('en-IN')}`
      : null,
  ]
    .filter(Boolean)
    .join('   |   ');
  doc.text(metaLine, margin + 5, y + 25);

  y += 38;

  // Academic Details
  const academicParts = [
    receipt.academicDetails?.collegeName,
    receipt.academicDetails?.branch,
    receipt.academicDetails?.academicYear,
    receipt.academicDetails?.hodName ? `HOD: ${receipt.academicDetails.hodName}` : '',
    receipt.academicDetails?.guideName ? `Guide: ${receipt.academicDetails.guideName}` : '',
  ].filter(Boolean);
  if (academicParts.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('ACADEMIC DETAILS', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const acadLines = doc.splitTextToSize(academicParts.join('  •  '), contentWidth);
    acadLines.forEach((line) => {
      doc.text(line, margin, y);
      y += 4.5;
    });
    y += 5;
  }

  // Billed To: Student Group
  ensureSpace(26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`BILLED TO — STUDENT GROUP (${receipt.studentGroup?.length || 0})`, margin, y);
  y += 4;

  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(8);
  doc.text('#', margin + 3, y + 5.5);
  doc.text('STUDENT NAME', margin + 10, y + 5.5);
  doc.text('PRN / ROLL', margin + 58, y + 5.5);
  doc.text('EMAIL', margin + 98, y + 5.5);
  doc.text('PHONE NO', margin + 148, y + 5.5);
  y += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  (receipt.studentGroup || []).forEach((student, idx) => {
    ensureSpace(10);
    doc.setTextColor(15, 23, 42);
    doc.text(String(idx + 1), margin + 3, y + 3);
    doc.text(doc.splitTextToSize(student.name || '', 45)[0] || '', margin + 10, y + 3);
    doc.text(
      doc.splitTextToSize(`${student.prn || '-'} / ${student.rollNo || '-'}`, 37)[0] || '',
      margin + 58,
      y + 3
    );
    doc.text(doc.splitTextToSize(student.email || '', 47)[0] || '', margin + 98, y + 3);
    doc.text(student.phone || '', margin + 148, y + 3);
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + 5.5, pageWidth - margin, y + 5.5);
    y += 8;
  });

  y += 6;

  // Payment Breakdown Table
  ensureSpace(44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('PAYMENT & COST SUMMARY', margin, y);
  y += 4;

  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, 'S');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Total Project Cost', margin + 5, y + 8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(formatPdfRs(receipt.totalCost), pageWidth - margin - 5, y + 8, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const advanceLabel = `Advance Paid (${receipt.paymentDetails?.mode || 'Pending'}${
    receipt.paymentDetails?.transactionId ? ` • Ref: ${receipt.paymentDetails.transactionId}` : ''
  })`;
  doc.text(advanceLabel, margin + 5, y + 16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105);
  doc.text(`- ${formatPdfRs(receipt.advancePaid)}`, pageWidth - margin - 5, y + 16, {
    align: 'right',
  });

  doc.setFillColor(22, 36, 103);
  doc.rect(margin, y + 22, contentWidth, 12, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('REMAINING BALANCE DUE', margin + 5, y + 30);
  doc.text(formatPdfRs(receipt.remainingAmount), pageWidth - margin - 5, y + 30, {
    align: 'right',
  });

  y += 44;

  // Abstract & Expected Outcome
  if (receipt.description) {
    ensureSpace(24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('PROJECT DESCRIPTION / ABSTRACT', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const absLines = doc.splitTextToSize(receipt.description, contentWidth);
    absLines.forEach((line) => {
      ensureSpace(6);
      doc.text(line, margin, y);
      y += 4.5;
    });
    y += 5;
  }

  if (receipt.expectedOutcome) {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('EXPECTED OUTCOME', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const outLines = doc.splitTextToSize(receipt.expectedOutcome, contentWidth);
    outLines.forEach((line) => {
      ensureSpace(6);
      doc.text(line, margin, y);
      y += 4.5;
    });
  }

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 18, pageWidth - margin, pageHeight - 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${COMPANY_INFO.name}  •  ${COMPANY_INFO.location}  •  ${COMPANY_INFO.leaderRole}: ${COMPANY_INFO.leaderName}  •  ${COMPANY_INFO.phoneDisplay}`,
    pageWidth / 2,
    pageHeight - 11,
    { align: 'center' }
  );

  return doc;
};

export const downloadInvoicePdf = (receipt) => {
  const doc = createInvoicePdfDocument(receipt);
  const fileName = `R-Tech-Invoice-${receipt?.referenceCode || 'Student'}.pdf`;
  doc.save(fileName);
  return fileName;
};

export const shareToWhatsAppGroup = async (receipt) => {
  const message = buildWhatsAppMessage(receipt);
  const doc = createInvoicePdfDocument(receipt);
  const fileName = `R-Tech-Invoice-${receipt?.referenceCode || 'Student'}.pdf`;
  const pdfBlob = doc.output('blob');
  const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

  // On mobile devices supporting native file sharing, attach the PDF directly so user picks WhatsApp Group
  if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
    try {
      await navigator.share({
        title: `${COMPANY_INFO.name} Invoice ${getInvoiceNumber(receipt)}`,
        text: message,
        files: [pdfFile],
      });
      return { mode: 'native_file_share' };
    } catch (err) {
      if (err?.name === 'AbortError') return { mode: 'cancelled' };
    }
  }

  // Desktop / fallback: download PDF invoice AND open WhatsApp Group message selector
  doc.save(fileName);
  const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  return { mode: 'whatsapp_web_and_pdf' };
};

export const openWhatsAppDirectToCeo = (receipt) => {
  const message = buildWhatsAppMessage(receipt);
  const waUrl = `https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
};
