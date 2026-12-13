const BADGE_STYLES = {
  // Farmer verification statuses
  VERIFIED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/25',
  PENDING: 'bg-harvest-50 text-harvest-700 ring-1 ring-inset ring-harvest-600/25',
  REJECTED: 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/25',

  // Support query statuses
  OPEN: 'bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-600/25',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  RESOLVED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/25',

  // Programme & advisory statuses
  ACTIVE: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/25',
  PUBLISHED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/25',
  PLANNED: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  DRAFT: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  COMPLETED: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-600/25',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',
  ARCHIVED: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',

  // Registration / query sources
  USSD: 'bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-600/25',
  OFFICER_ASSISTED: 'bg-padp-50 text-padp-800 ring-1 ring-inset ring-padp-600/25',
  OFFICER: 'bg-padp-50 text-padp-800 ring-1 ring-inset ring-padp-600/25',

  // Programme attendance
  ENROLLED: 'bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/25',
  ATTENDED: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/25',
  ABSENT: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25',

  // Roles
  PM: 'bg-padp-100 text-padp-900 ring-1 ring-inset ring-padp-700/25',
  ZONAL_SUPERVISOR: 'bg-sky-50 text-sky-900 ring-1 ring-inset ring-sky-600/25',
  FIELD_OFFICER: 'bg-harvest-50 text-harvest-700 ring-1 ring-inset ring-harvest-600/25',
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
      className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold ${style} ${className}`}
    >
      {text}
    </span>
  );
}
