// Small line icons that inherit the text colour (they replace emoji so the interface keeps one visual language).
type P = { className?: string };
const base = { width: '1em', height: '1em', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
const cls = (c?: string) => `inline-block shrink-0 align-[-0.125em] ${c || ''}`;

export const LockIcon = ({ className }: P) => (
  <svg {...base} className={cls(className)}><rect x="4" y="11" width="16" height="10" rx="1" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);
export const AlertIcon = ({ className }: P) => (
  <svg {...base} className={cls(className)}><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17.5v.01" /></svg>
);
export const FolderIcon = ({ className }: P) => (
  <svg {...base} className={cls(className)}><path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6Z" /></svg>
);
export const CheckIcon = ({ className }: P) => (
  <svg {...base} className={cls(className)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const MegaphoneIcon = ({ className }: P) => (
  <svg {...base} className={cls(className)}><path d="M3 11v2a1 1 0 0 0 1 1h3l8 4V6L7 10H4a1 1 0 0 0-1 1Z" /><path d="M19 9a4 4 0 0 1 0 6" /></svg>
);
