const BADGE_STYLES = {
  // Farmer verification statuses
  VERIFIED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
  PENDING: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20',
  REJECTED: 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/20',

  // Support query statuses
  OPEN: 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/20',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20',
  RESOLVED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',

  // Programme & advisory statuses
  ACTIVE: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
  PUBLISHED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
  PLANNED: 'bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-600/20',
  DRAFT: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  COMPLETED: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-600/20',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',
  ARCHIVED: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',

  // Registration / query sources
  USSD: 'bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-600/20',
  OFFICER_ASSISTED: 'bg-padp-50 text-padp-800 ring-1 ring-inset ring-padp-600/20',
  OFFICER: 'bg-padp-50 text-padp-800 ring-1 ring-inset ring-padp-600/20',

  // Programme attendance
  ENROLLED: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20',
  ATTENDED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
  ABSENT: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',

  // Roles
  PM: 'bg-padp-100 text-padp-900 ring-1 ring-inset ring-padp-700/25',
  ZONAL_SUPERVISOR: 'bg-sky-50 text-sky-900 ring-1 ring-inset ring-sky-600/25',
  FIELD_OFFICER: 'bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-600/25',
};

const LABELS = {
  OFFICER_ASSISTED: 'Officer Assisted',
  IN_PROGRESS: 'In Progress',
  ZONAL_SUPERVISOR: 'Zonal Supervisor',
  FIELD_OFFICER: 'Field Officer',
  PM: 'Programme Manager',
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
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${style} ${className}`}
    >
      {text}
    </span>
  );
}
