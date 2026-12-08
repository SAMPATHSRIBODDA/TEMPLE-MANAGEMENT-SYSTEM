// Single source of truth for legal / policy details shown across the site.
// Update the company, address and contact emails here and every policy page follows.

export const LEGAL = {
  company: "TIRTHA Technologies Pvt. Ltd.",
  brand: "TIRTHA",
  website: "https://tirtha.live",
  apiHost: "api.tirtha.live",
  address:
    "12th Floor, Prestige Tech Tower, Outer Ring Road, Bellandur, Bengaluru — 560103, Karnataka, India",
  jurisdiction: "Bengaluru, Karnataka, India",
  lastUpdated: "8 December 2026",
  emails: {
    privacy: "privacy@tirtha.in",
    legal: "legal@tirtha.in",
    billing: "billing@tirtha.in",
    support: "info@tirtha.in",
    security: "security@tirtha.in",
    grievance: "grievance@tirtha.in",
  },
  phone: "+91 98765 43210",
} as const;

export const LEGAL_PAGES: { label: string; href: string }[] = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Data Safety & Security", href: "/data-safety" },
  { label: "Refund & Cancellation", href: "/refund-policy" },
  { label: "Shipping & Delivery", href: "/shipping-policy" },
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "Account & Data Deletion", href: "/delete-account" },
];
