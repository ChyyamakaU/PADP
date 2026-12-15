const BADGE_STYLES = {
  // Farmer verification statuses
  VERIFIED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  PENDING: 'bg-stone-100 text-slate-700 ring-1 ring-inset ring-stone-400/30',
  REJECTED: 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/25',

  // Support query & AI escalation statuses
  OPEN: 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/25',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  IN_REVIEW: 'bg-sky-50 text-sky-800 border border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',

  // Programme & advisory statuses
  ACTIVE: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  PUBLISHED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  PLANNED: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  DRAFT: 'bg-stone-100 text-slate-700 ring-1 ring-inset ring-stone-500/20',
  COMPLETED: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-600/25',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',
  ARCHIVED: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',

  // Registration / query sources
  USSD: 'bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-700/25',
  WEB_PUBLIC: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  OFFICER_ASSISTED: 'bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-500/20',
  OFFICER: 'bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-500/20',

  // Programme attendance
  ENROLLED: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  ATTENDED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  ABSENT: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25',

  // Roles
  PM: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  HQ_ADMIN: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  PROGRAMME_MANAGER: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/20',
  ZONAL_SUPERVISOR: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  ZONAL_MANAGER: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  BLOCK_SUPERVISOR: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-600/25',
  FIELD_OFFICER: 'bg-stone-100 text-slate-800 ring-1 ring-inset ring-stone-500/25',
  VEA: 'bg-stone-100 text-slate-800 ring-1 ring-inset ring-stone-500/25',
};

const LABELS = {
  OFFICER_ASSISTED: 'Officer Assisted',
  WEB_PUBLIC: 'Web Registration',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  PM: 'HQ Admin / PM',
  HQ_ADMIN: 'HQ Admin',
  PROGRAMME_MANAGER: 'Programme Manager',
  ZONAL_SUPERVISOR: 'Zonal Supervisor',
  ZONAL_MANAGER: 'Zonal Manager',
  BLOCK_SUPERVISOR: 'Block Supervisor',
  FIELD_OFFICER: 'Field Officer (VEA)',
  VEA: 'Field Officer (VEA)',
  USSD: 'USSD',
};

export default function StatusBadge({ value, label, className = '' }) {
  const key = String(value || '').toUpperCase();
  const style =
    BADGE_STYLES[key] || 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20';
  const text =
    label ||
    LABELS[key] ||
    key
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold ${style} ${className}`}
    >
      {text}
    </span>
  );
}
