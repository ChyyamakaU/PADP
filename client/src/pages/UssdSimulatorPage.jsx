import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Database,
  Lock,
  PlayCircle,
  Radio,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import InteractiveUssdPhone, { USSD_SERVICE_CODE } from '../components/InteractiveUssdPhone.jsx';

const SIM_PRESETS = [
  { label: 'New Farmer SIM', number: '08095550192', display: '0809 555 0192' },
  { label: 'Existing Farmer SIM', number: '08062000101', display: '0806 200 0101' },
  { label: 'Pending USSD SIM', number: '08062000102', display: '0806 200 0102' },
];

export default function UssdSimulatorPage({ onNavigate }) {
  const { hasRole } = useAuth();
  const canViewGatewayLogs = hasRole('PM', 'ZONAL_SUPERVISOR');

  // Toggle between 'demo' (auto-playing preview) and 'live' (POST /api/ussd/simulate -> Neon PostgreSQL)
  const [simMode, setSimMode] = useState('demo');
  const [phoneNumber, setPhoneNumber] = useState('08095550192');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [simError, setSimError] = useState('');

  // Recent USSD gateway logs
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const loadLogs = useCallback(async () => {
    if (!canViewGatewayLogs) {
      setLogsLoading(false);
      return;
    }
    setLogsLoading(true);
    setLogsError('');
    try {
      const data = await api.get('/ussd/logs');
      setLogs(data.logs || []);
    } catch (err) {
      setLogsError(err.message || 'Failed to load recent USSD gateway logs');
    } finally {
      setLogsLoading(false);
    }
  }, [canViewGatewayLogs]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      {/* Editorial Header + Mode Toggle */}
      <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Offline Rural Access
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            USSD Phone Simulator
          </h2>
          <p className="mt-1.5 max-w-2xl text-base text-slate-600">
            Watch the auto-playing preview or switch to{' '}
            <strong className="text-slate-900">Live Database Mode</strong> to run{' '}
            <span className="font-mono font-semibold text-slate-900">{USSD_SERVICE_CODE}</span>{' '}
            directly against Neon PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSimMode('demo');
              setSimError('');
            }}
            className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              simMode === 'demo'
                ? 'bg-emerald-700 text-white'
                : 'border border-stone-300 bg-stone-50 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <PlayCircle className="h-4 w-4" />
            Auto-Play Preview
          </button>

          <button
            type="button"
            onClick={() => {
              setSimMode('live');
              setSimError('');
            }}
            className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              simMode === 'live'
                ? 'bg-emerald-800 text-white'
                : 'border border-stone-300 bg-stone-50 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <Database className="h-4 w-4" />
            Live Database Mode
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Realistic Auto-Playing & Interactive Smartphone */}
        <div className="flex flex-col items-center lg:col-span-5">
          <InteractiveUssdPhone
            key={simMode}
            mode={simMode}
            autoPlayDefault={simMode === 'demo'}
            phoneNumber={phoneNumber}
            onSessionStep={loadLogs}
            onError={setSimError}
            onDialogStateChange={setIsDialogOpen}
          />

          {simError && (
            <div className="mt-4 flex w-full max-w-[352px] items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{simError}</span>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Simulated Farmer SIM + Honest Notice + Role-Restricted Logs */}
        <div className="space-y-6 lg:col-span-7">
          {/* Simulated Farmer SIM Card */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Test Configuration
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">Simulated Farmer SIM</h3>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
                {simMode === 'live'
                  ? 'Live API (/api/ussd/simulate)'
                  : 'Auto-Play & Safe Preview'}
              </span>
            </div>

            <p className="mt-1.5 text-[15px] text-slate-600">
              Select a preset SIM or type any Nigerian phone number. In{' '}
              <strong>Live Database Mode</strong>, completing Option 1 creates a real{' '}
              <strong>PENDING</strong> farmer in PostgreSQL.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {SIM_PRESETS.map((preset) => {
                const isSelected = phoneNumber === preset.number;
                return (
                  <button
                    key={preset.number}
                    type="button"
                    disabled={isDialogOpen}
                    onClick={() => setPhoneNumber(preset.number)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 bg-stone-50 text-slate-700 hover:border-stone-300'
                    }`}
                  >
                    {preset.label}{' '}
                    <span className="font-mono text-[13px] text-slate-500">({preset.display})</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 max-w-sm">
              <label
                htmlFor="sim-phone-input"
                className="block text-sm font-semibold text-slate-700"
              >
                Active SIM Phone Number
              </label>
              <input
                id="sim-phone-input"
                type="tel"
                disabled={isDialogOpen}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="08095550192"
                className="input-field mt-1.5 font-mono"
              />
            </div>

            {/* Transparent Shortcode Notice (Cohesive Green & Neutral) */}
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-4 text-[15px] text-slate-800">
              <p className="font-semibold text-emerald-900">
                Demo Shortcode ({USSD_SERVICE_CODE}) • Ready for MTN/Airtel Activation via
                Africa&apos;s Talking
              </p>
              <p className="mt-1 text-slate-700">
                This simulator runs the live PADP USSD backend engine today, and will work offline
                on any GSM phone as soon as PADP activates its live telecom shortcode.
              </p>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('farmers')}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 underline decoration-emerald-700/40 underline-offset-4 hover:text-emerald-950"
                >
                  Open Farmer Registry to verify USSD signups
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Role-Restricted Recent USSD Gateway Logs */}
          {canViewGatewayLogs ? (
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <Radio className="h-5 w-5 text-emerald-700" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Recent USSD Gateway Logs
                    </h3>
                    <p className="text-sm text-slate-500">
                      Latest 40 live USSD sessions visible within your operational scope.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadLogs}
                  disabled={logsLoading}
                  className="btn-secondary min-h-[42px] px-4 py-2 text-sm"
                >
                  <RefreshCw className={`h-4 w-4 ${logsLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {logsError && (
                <div className="m-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{logsError}</span>
                </div>
              )}

              <div className="max-h-[440px] divide-y divide-stone-200 overflow-y-auto">
                {logsLoading && logs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Loading USSD gateway logs...
                  </div>
                ) : logs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No USSD gateway logs recorded in your scope yet. Switch to Live Database Mode
                    and dial {USSD_SERVICE_CODE} to record live sessions.
                  </div>
                ) : (
                  logs.map((entry) => (
                    <div key={entry.id} className="p-4 text-sm hover:bg-stone-50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-slate-400" />
                          <span className="font-mono text-[15px] font-semibold text-slate-900">
                            {entry.phone_number}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                              entry.is_terminal
                                ? 'bg-stone-200 text-slate-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {entry.is_terminal ? 'END' : 'CON'}
                          </span>
                        </div>
                        <span className="text-[13px] text-slate-500">
                          {new Date(entry.created_at).toLocaleString('en-NG')}
                        </span>
                      </div>

                      <p className="mt-1.5 font-mono text-[13px] text-slate-600">
                        <span className="font-semibold text-slate-500">Input: </span>
                        {entry.input_text ? entry.input_text : '(initial dial)'}
                      </p>

                      <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-[13px] leading-relaxed text-slate-800">
                        {entry.response_text}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-100 text-slate-700">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    USSD Gateway Logs Restricted (NDPA 2023)
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                    To protect farmer phone numbers and privacy under NDPA 2023, raw USSD gateway
                    logs are restricted to Zonal Supervisors (Level 2) and the Programme Manager
                    (Level 1). You can continue testing the interactive handset on the left.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
