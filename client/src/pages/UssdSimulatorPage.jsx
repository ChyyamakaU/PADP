import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Delete,
  Info,
  Lock,
  Phone,
  PhoneCall,
  PhoneOff,
  Radio,
  RefreshCw,
  Send,
  Signal,
  Smartphone,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const KEYPAD_KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['*', '0', '#'],
];

const SERVICE_CODE = '*384*7237#';

function createSessionId() {
  return `SIM-${Date.now().toString(36).toUpperCase()}`;
}

export default function UssdSimulatorPage({ onNavigate }) {
  const { hasRole } = useAuth();
  const canViewGatewayLogs = hasRole('PM', 'ZONAL_SUPERVISOR');

  const [phoneNumber, setPhoneNumber] = useState('08095550192');
  const [sessionId, setSessionId] = useState('');
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionTrail, setSessionTrail] = useState('');
  const [replyText, setReplyText] = useState('');
  const [screenMessage, setScreenMessage] = useState(
    `Tap "Dial ${SERVICE_CODE}" above to open the live PADP USSD menu.`,
  );
  const [screenType, setScreenType] = useState('IDLE'); // IDLE | CON | END
  const [sending, setSending] = useState(false);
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

  const sendUssdPayload = async ({ nextSessionId, nextText }) => {
    setSending(true);
    setSimError('');
    try {
      const res = await api.post('/ussd/simulate', {
        sessionId: nextSessionId,
        phoneNumber: phoneNumber.trim(),
        serviceCode: SERVICE_CODE,
        text: nextText,
      });

      setScreenMessage(res.message || res.raw);
      setScreenType(res.type || (res.raw?.startsWith('END') ? 'END' : 'CON'));
      setSessionTrail(nextText);
      setReplyText('');
      setSessionActive(res.type === 'CON');
      if (canViewGatewayLogs) {
        await loadLogs();
      }
    } catch (err) {
      setSimError(err.message || 'USSD gateway call failed');
    } finally {
      setSending(false);
    }
  };

  const handleDialOrEnd = async () => {
    if (sessionActive) {
      setSessionActive(false);
      setSessionTrail('');
      setReplyText('');
      setScreenType('IDLE');
      setScreenMessage(`Session closed. Tap "Dial ${SERVICE_CODE}" to start a new USSD session.`);
      return;
    }

    if (!phoneNumber.trim()) {
      setSimError('Enter a Nigerian phone number before dialing.');
      return;
    }

    const freshSession = createSessionId();
    setSessionId(freshSession);
    await sendUssdPayload({ nextSessionId: freshSession, nextText: '' });
  };

  const handleSendReply = async (e) => {
    if (e) e.preventDefault();
    if (!sessionActive || sending) return;
    const trimmed = replyText.trim();
    if (!trimmed) return;

    const nextText = sessionTrail ? `${sessionTrail}*${trimmed}` : trimmed;
    await sendUssdPayload({ nextSessionId: sessionId || createSessionId(), nextText });
  };

  const handleKeypadPress = (digit) => {
    setReplyText((prev) => `${prev}${digit}`);
  };

  const handleBackspace = () => {
    setReplyText((prev) => prev.slice(0, -1));
  };

  const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      {/* Header + Honest Demo Shortcode Transparency */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">USSD Mobile Simulator</h2>
            <p className="mt-1 text-[15px] text-slate-600">
              This interactive simulator runs the live PADP USSD backend engine today, and will
              work offline on any GSM phone as soon as PADP activates its live telecom shortcode.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-50 px-3.5 py-1.5 text-[13px] font-bold text-harvest-700 ring-1 ring-inset ring-harvest-600/25">
            <Phone className="h-4 w-4 text-harvest-600" />
            Demo Shortcode • Ready for MTN/Airtel Activation via Africa&apos;s Talking
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Modern Smartphone / Feature-Phone USSD Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-[#E7E5DF] bg-white p-5 shadow-sm">
            {/* Phone Number + Dial / End Control */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <label
                  htmlFor="ussd-phone-input"
                  className="block text-[13px] font-bold text-slate-700"
                >
                  Simulated Farmer Phone Number
                </label>
                <input
                  id="ussd-phone-input"
                  type="tel"
                  disabled={sessionActive}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="08095550192"
                  className="input-field mt-1.5 font-mono"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleDialOrEnd}
                  className={
                    sessionActive
                      ? 'inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-rose-700 sm:w-auto'
                      : 'btn-primary w-full sm:w-auto'
                  }
                >
                  {sessionActive ? (
                    <>
                      <PhoneOff className="h-4 w-4" />
                      End
                    </>
                  ) : (
                    <>
                      <PhoneCall className="h-4 w-4" />
                      Dial {SERVICE_CODE}
                    </>
                  )}
                </button>
              </div>
            </div>

            {simError && (
              <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{simError}</span>
              </div>
            )}

            {/* Sleek Matte Slate Phone Frame */}
            <div className="mx-auto mt-6 max-w-[360px] rounded-[2.5rem] border-[6px] border-slate-800 bg-slate-900 p-3.5 shadow-2xl">
              {/* Ear speaker */}
              <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-slate-700" />

              {/* Modern Phone Screen — Soft Dimmed Wallpaper behind White USSD Dialog */}
              <div className="overflow-hidden rounded-[1.6rem] bg-gradient-to-b from-slate-800 via-slate-700/95 to-slate-800">
                {/* Modern Status Bar */}
                <div className="flex items-center justify-between border-b border-white/10 bg-slate-900/60 px-4 py-2 text-[12px] font-semibold text-slate-200">
                  <span>{currentTime}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Signal className="h-3.5 w-3.5 text-emerald-400" />
                    <span>2G / GSM • No Data Needed</span>
                    <BatteryCharging className="h-4 w-4 text-emerald-400" />
                  </span>
                </div>

                {/* Dimmed Wallpaper Area with Centered Modern White USSD System Dialog */}
                <div className="flex min-h-[290px] flex-col justify-center p-4">
                  <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl ring-1 ring-black/10">
                    {/* Dialog Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <p className="text-[13px] font-bold text-padp-700">
                        PADP USSD Service • {SERVICE_CODE}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                          screenType === 'CON'
                            ? 'bg-padp-50 text-padp-700'
                            : screenType === 'END'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-harvest-50 text-harvest-700'
                        }`}
                      >
                        {sending ? 'Sending...' : screenType}
                      </span>
                    </div>

                    {/* Crisp Dark Readable Menu Text */}
                    <div className="mt-3.5 whitespace-pre-line text-[15px] leading-relaxed text-slate-800">
                      {screenMessage}
                    </div>

                    {sessionTrail && (
                      <p className="mt-3 rounded-lg bg-[#FAF9F5] px-2.5 py-1.5 font-mono text-[13px] text-slate-500">
                        Session trail: {sessionTrail}
                      </p>
                    )}

                    {/* Inline Input & Cancel/Send Actions */}
                    <form onSubmit={handleSendReply} className="mt-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          disabled={!sessionActive || sending}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={
                            sessionActive
                              ? 'Type option number or text...'
                              : 'Dial *384*7237# to start'
                          }
                          className="block min-h-[44px] w-full border-b-2 border-slate-300 bg-transparent px-1 py-2 text-[15px] text-slate-900 placeholder-slate-400 transition focus:border-padp-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        {sessionActive && replyText && (
                          <button
                            type="button"
                            onClick={handleBackspace}
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            aria-label="Delete last character"
                            title="Backspace"
                          >
                            <Delete className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={!sessionActive && !replyText}
                          onClick={() => {
                            if (sessionActive) {
                              handleDialOrEnd();
                            } else {
                              setReplyText('');
                            }
                          }}
                          className="min-h-[42px] rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!sessionActive || sending || !replyText.trim()}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-padp-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-padp-700 disabled:opacity-40"
                        >
                          <Send className="h-4 w-4" />
                          Send
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>

              {/* Sleek Soft-Gray Numeric Quick-Tap Keypad */}
              <div className="mt-4 rounded-2xl bg-slate-800/80 p-3">
                <p className="mb-2 text-center text-[12px] font-medium text-slate-400">
                  Quick-Tap Keypad (or type directly above)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {KEYPAD_KEYS.flat().map((key) => (
                    <button
                      key={key}
                      type="button"
                      disabled={!sessionActive || sending}
                      onClick={() => handleKeypadPress(key)}
                      className="min-h-[46px] rounded-xl bg-slate-100 font-mono text-lg font-bold text-slate-900 shadow-sm transition hover:bg-white active:scale-95 disabled:opacity-35"
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Quick Test Guide & Live Gateway Logs */}
        <div className="space-y-5 lg:col-span-7">
          {/* Quick Test Guide Card */}
          <div className="rounded-3xl border border-padp-200 bg-padp-50/70 p-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-padp-600 text-white shadow-sm">
                <Info className="h-5 w-5" />
              </div>
              <div className="space-y-2.5">
                <h3 className="text-base font-bold text-slate-900">
                  How to Test the Live PADP USSD Engine
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Every step in this simulator invokes the exact same state machine used by the
                  Africa&apos;s Talking webhook (
                  <code className="rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-semibold text-padp-800 ring-1 ring-padp-200">
                    POST /api/ussd/callback
                  </code>
                  ). Completing Option <strong>1</strong> registers a new farmer in PostgreSQL as{' '}
                  <strong>PENDING</strong>; completing Option <strong>2</strong> logs an{' '}
                  <strong>OPEN</strong> support query.
                </p>
                {onNavigate && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('farmers')}
                      className="btn-primary min-h-[42px] px-4 py-2 text-sm"
                    >
                      Open Farmer Registry to Verify Signups
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Recent USSD Gateway Logs (PM & Zonal Supervisor Only) */}
          {canViewGatewayLogs ? (
            <div className="overflow-hidden rounded-3xl border border-[#E7E5DF] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5DF] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <Radio className="h-5 w-5 text-padp-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Recent USSD Gateway Logs</h3>
                    <p className="text-sm text-slate-500">
                      Latest 40 USSD session interactions visible within your operational scope.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadLogs}
                  disabled={logsLoading}
                  className="btn-secondary min-h-[40px] px-3.5 py-1.5 text-sm"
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

              <div className="max-h-[540px] divide-y divide-[#E7E5DF] overflow-y-auto">
                {logsLoading && logs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Loading USSD gateway logs...
                  </div>
                ) : logs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No USSD gateway logs recorded in your scope yet. Tap Dial {SERVICE_CODE} on the
                    simulator to begin.
                  </div>
                ) : (
                  logs.map((entry) => (
                    <div key={entry.id} className="p-4 text-sm hover:bg-[#FAF9F5]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-slate-400" />
                          <span className="font-mono text-[15px] font-semibold text-slate-900">
                            {entry.phone_number}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${
                              entry.is_terminal
                                ? 'bg-slate-200 text-slate-800'
                                : 'bg-padp-100 text-padp-800'
                            }`}
                          >
                            {entry.is_terminal ? 'END' : 'CON'}
                          </span>
                        </div>
                        <span className="text-[13px] text-slate-500">
                          {new Date(entry.created_at).toLocaleString('en-NG')}
                        </span>
                      </div>

                      <p className="mt-2 font-mono text-[13px] text-slate-600">
                        <span className="font-semibold text-slate-500">Input: </span>
                        {entry.input_text ? entry.input_text : '(initial dial)'}
                      </p>

                      <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] p-3 font-mono text-[13px] leading-relaxed text-slate-800">
                        {entry.response_text}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#E7E5DF] bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-harvest-50 text-harvest-700 ring-1 ring-inset ring-harvest-600/20">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    USSD Gateway Logs Restricted (NDPA 2023)
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                    To protect farmer phone numbers and privacy under NDPA 2023, raw USSD gateway
                    logs are restricted to Zonal Supervisors (Level 2) and the Programme Manager
                    (Level 1). You can continue testing the interactive simulator on the left.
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
