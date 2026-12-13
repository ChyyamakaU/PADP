const ACCENT_CLASSES = {
  green: 'bg-padp-50 text-padp-600 ring-padp-600/20',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-harvest-50 text-harvest-600 ring-harvest-600/25',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'green' }) {
  const accentStyle = ACCENT_CLASSES[accent] || ACCENT_CLASSES.green;

  return (
    <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm transition hover:border-padp-600/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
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
