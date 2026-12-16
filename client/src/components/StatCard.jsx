const ACCENT_CLASSES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-700/15',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-700/15',
  amber: 'bg-stone-100 text-slate-700 ring-stone-400/20',
  sky: 'bg-slate-100 text-slate-700 ring-slate-400/20',
  violet: 'bg-emerald-50 text-emerald-700 ring-emerald-700/15',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/15',
};

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'green' }) {
  const accentStyle = ACCENT_CLASSES[accent] || ACCENT_CLASSES.green;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-stone-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          {subtitle && <p className="mt-2 text-sm leading-snug text-slate-600">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${accentStyle}`}
          >
            <Icon className="h-6 w-6" />
          </div>
        )}
      </div>
    </div>
  );
}
