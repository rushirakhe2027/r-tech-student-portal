export const COMPANY_INFO = {
  name: 'R TECH SOLUTIONS',
  tagline: 'Software Engineering & Academic Project Studio',
  location: 'Solapur, Maharashtra',
  phone: '7264002076',
  phoneDisplay: '+91 7264002076',
  whatsappNumber: '917264002076',
  leaderRole: 'CEO & Manager',
  leaderName: 'Rushikesh Rakhe',
};

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'https://task-matrix-backend.vercel.app/api/v1'
).replace(/\/$/, '');

export const DEFAULT_DEVELOPERS = [
  { id: 'rushikesh-rakhe', name: 'RUSHIKESH RAKHE', role: 'CEO & Lead Developer' },
  { id: 'pratik-gaikwad', name: 'PRATIK GAIKWAD', role: 'Developer' },
  { id: 'prem-sawant', name: 'PREM SAWANT', role: 'Developer' },
  { id: 'sumit-gaikwad', name: 'SUMIT GAIKWAD', role: 'Developer' },
];

export const DEFAULT_DOMAINS = [
  'Web Development',
  'AI / ML',
  'Mobile App',
  'IoT / Hardware',
  'Blockchain',
  'Cybersecurity',
  'Data Science',
  'Design',
  'Development',
  'Research',
  'Other',
];

export const DEFAULT_BRANCHES = [
  'Computer Science (CSE)',
  'Information Technology (IT)',
  'AI & Data Science (AIDS)',
  'Electronics & Telecom (ENTC)',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'MCA / BCA',
  'Other',
];

export const DEFAULT_YEARS = [
  'Final Year (BE / B.Tech)',
  'Third Year (TE)',
  'Second Year (SE)',
  'Diploma Final Year',
  'M.Tech / MCA',
  'Other',
];

export const DEFAULT_PAYMENT_MODES = ['UPI', 'Cash', 'Bank Transfer', 'Pending', 'Other'];

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

export const formatPdfRs = (amount) =>
  `Rs. ${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0)}`;
