import React from 'react';

const BrandMark = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="rtechBrandGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0F172A" />
        <stop offset="58%" stopColor="#162467" />
        <stop offset="100%" stopColor="#0F766E" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill="url(#rtechBrandGrad)" />
    <path
      d="M18 18H35.5C42.4 18 47 22 47 27.8C47 32.1 44.3 35.3 39.8 36.7L47.5 47H39.1L32.3 37.6H25.2V47H18V18ZM25.2 24.1V31.8H34.7C38.1 31.8 39.8 30.3 39.8 27.9C39.8 25.6 38.1 24.1 34.7 24.1H25.2Z"
      fill="#FFFFFF"
    />
    <circle cx="48" cy="17" r="4" fill="#2DD4BF" />
  </svg>
);

export default BrandMark;
