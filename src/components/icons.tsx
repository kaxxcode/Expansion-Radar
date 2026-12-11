// Minimal stroke icons (16px), so there is no icon dependency to install.
type P = { className?: string };
const I = ({ d, className = "size-4" }: { d: string } & P) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d={d} />
  </svg>
);
export const IconOverview = (p: P) => <I {...p} d="M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z" />;
export const IconProspects = (p: P) => <I {...p} d="M2.5 4h11M2.5 8h11M2.5 12h7" />;
export const IconOutreach = (p: P) => <I {...p} d="M2 3.5h12v9H2zM2 4l6 4.5L14 4" />;
export const IconData = (p: P) => <I {...p} d="M8 2c3.3 0 5.5.9 5.5 2s-2.2 2-5.5 2-5.5-.9-5.5-2S4.7 2 8 2zM2.5 4v8c0 1.1 2.2 2 5.5 2s5.5-.9 5.5-2V4M2.5 8c0 1.1 2.2 2 5.5 2s5.5-.9 5.5-2" />;
export const IconBook = (p: P) => <I {...p} d="M3 2.5h7.5a2 2 0 012 2v9H5a2 2 0 01-2-2zM3 11.5a2 2 0 012-2h7.5" />;
export const IconSearch = (p: P) => <I {...p} d="M7 12A5 5 0 107 2a5 5 0 000 10zM14 14l-3.5-3.5" />;
export const IconX = (p: P) => <I {...p} d="M4 4l8 8M12 4l-8 8" />;
export const IconCopy = (p: P) => <I {...p} d="M5.5 5.5h7v7h-7zM10.5 5.5v-2h-7v7h2" />;
export const IconCheck = (p: P) => <I {...p} d="M3 8.5l3 3 7-7" />;
export const IconExternal = (p: P) => <I {...p} d="M9 2.5h4.5V7M13.5 2.5L7.5 8.5M11.5 9.5v4h-9v-9h4" />;
export const IconChevronDown = (p: P) => <I {...p} d="M4 6l4 4 4-4" />;
export const IconChevronUp = (p: P) => <I {...p} d="M4 10l4-4 4 4" />;
export const IconUpload = (p: P) => <I {...p} d="M8 10.5V2.5M5 5.5l3-3 3 3M2.5 10.5v3h11v-3" />;
export const IconDownload = (p: P) => <I {...p} d="M8 2.5v8M5 7.5l3 3 3-3M2.5 10.5v3h11v-3" />;
export const IconPlus = (p: P) => <I {...p} d="M8 3v10M3 8h10" />;
export const IconTrash = (p: P) => <I {...p} d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9" />;
export const IconRefresh = (p: P) => <I {...p} d="M13 3v3.5H9.5M3 13V9.5h3.5M12.6 6.5A5 5 0 003.7 5M3.4 9.5a5 5 0 008.9 1.5" />;
export const IconFilter = (p: P) => <I {...p} d="M2.5 3.5h11l-4.2 5v4l-2.6 1v-5z" />;
export const IconArrowRight = (p: P) => <I {...p} d="M3 8h10M9 4l4 4-4 4" />;
