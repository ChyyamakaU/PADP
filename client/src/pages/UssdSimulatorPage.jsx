import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Delete,
  Info,
  PhoneCall,
  PhoneOff,
  Radio,
  RefreshCw,
  Send,
  Signal,
  Smartphone,
} from 'lucide-react';
import { api } from '../api/client.js';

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
  const [phoneNumber, setPhoneNumber] = useState('08095550192');
  const [sessionId, setSessionId] = useState('');
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionTrail, setSessionTrail] = useState('');
  const [replyText, setReplyText] = useState('');
  const [screenMessage, setScreenMessage] = useState(
    `Press "Dial ${SERVICE_CODE}" above to begin a live PADP USSD session without internet data.`,
  );
  const [screenType, setScreenType] = useState('IDLE'); // IDLE | CON | END
  const [sending, setSending] = useState(false);
  const [simError, setSimError] = useState('');

  // Recent USSD gateway logs
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const loadLogs = useCallback(async () => {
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
  }, []);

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
      await loadLogs();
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
      setScreenMessage(`Session closed. Dial ${SERVICE_CODE} to start a new USSD session.`);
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

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">USSD Rural Access Simulator</h2>
        <p className="text-sm text-slate-500">
          Test offline 2G feature-phone farmer registration, extension help requests, status
          checks, and active programme discovery on{' '}
          <span className="font-mono font-semibold text-padp-800">{SERVICE_CODE}</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Interactive Rural Keypad Phone Simulator */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            {/* Phone Number + Dial / End Control */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="flex-1">
                <label
                  htmlFor="ussd-phone-input"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                >
                  Simulated Farmer Phone
                </label>
                <input
                  id="ussd-phone-input"
                  type="tel"
                  disabled={sessionActive}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="08095550192"
                  className="input-field mt-1 font-mono"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleDialOrEnd}
                  className={
                    sessionActive
                      ? 'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 sm:w-auto'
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
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{simError}</span>
              </div>
            )}

            {/* Feature Phone Bezel */}
            <div className="mx-auto mt-5 max-w-sm rounded-[2rem] border-4 border-slate-800 bg-slate-900 p-4 text-white shadow-2xl">
              {/* Speaker notch */}
              <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-slate-700" />

              {/* Status Bar */}
              <div className="flex items-center justify-between rounded-t-lg bg-slate-950 px-3 py-1.5 font-mono text-[10px] tracking-tight text-emerald-300">
                <span className="inline-flex items-center gap-1">
                  <Signal className="h-3 w-3" />
                  MTN / AIRTEL NG • 2G • NO DATA NEEDED
                </span>
              </div>

              {/* Green LCD Screen */}
              <div className="min-h-[210px] rounded-b-lg border border-emerald-700/50 bg-[#0e2d1f] p-3.5 font-mono text-xs leading-relaxed text-emerald-100 shadow-inner">
                <div className="mb-2 flex items-center justify-between border-b border-emerald-500/20 pb-1.5 text-[10px] text-emerald-300/90">
                  <span>{SERVICE_CODE}</span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-semibold uppercase">
                    {sending ? 'SENDING...' : screenType}
                  </span>
                </div>

                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-emerald-50">
                  {screenMessage}
                </pre>

                {sessionTrail && (
                  <p className="mt-3 border-t border-emerald-500/15 pt-1.5 text-[10px] text-emerald-300/70">
                    Trail: {sessionTrail}
                  </p>
                )}
              </div>

              {/* Reply Input + Send */}
              <form onSubmit={handleSendReply} className="mt-3.5 flex gap-2">
                <input
                  type="text"
                  disabled={!sessionActive || sending}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    sessionActive
                      ? 'Type menu # or text reply...'
                      : 'Dial *384*7237# to start'
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 font-mono text-xs text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={!sessionActive || !replyText}
                  onClick={handleBackspace}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-slate-300 hover:bg-slate-700 disabled:opacity-40"
                  title="Backspace"
                  aria-label="Backspace"
                >
                  <Delete className="h-4 w-4" />
                </button>
                <button
                  type="submit"
                  disabled={!sessionActive || sending || !replyText.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>

              {/* Clickable Rural Keypad (1-9, *, 0, #) */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {KEYPAD_KEYS.flat().map((key) => (
                  <button
                    key={key}
                    type="button"
                    disabled={!sessionActive || sending}
                    onClick={() => handleKeypadPress(key)}
                    className="rounded-xl border border-slate-700 bg-slate-800 py-2.5 font-mono text-sm font-bold text-slate-100 shadow-sm transition hover:bg-slate-700 active:scale-95 disabled:opacity-40"
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Gateway Guide + Recent Session Logs */}
        <div className="space-y-5 lg:col-span-7">
          {/* Gateway Guide Card */}
          <div className="rounded-2xl border border-padp-200 bg-padp-50/70 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-padp-700 text-white">
                <Info className="h-5 w-5" />
              </div>
              <div className="space-y-2 text-sm text-padp-950">
                <h3 className="font-bold">Live Africa&apos;s Talking USSD Engine</h3>
                <p className="text-xs leading-relaxed text-padp-900">
                  This simulator runs against the exact same server-side state machine as the live
                  telecom webhook (<code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">POST /api/ussd/callback</code>).
                  Every simulated farmer registration (Option <strong>1</strong>) and extension
                  help request (Option <strong>2</strong>) writes directly into Neon PostgreSQL and
                  logs an audit entry.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <span className="text-xs font-medium text-padp-800">
                    Tip: After completing Option 1, open <strong>Farmer Registry</strong> to
                    verify the newly registered USSD farmer and assign their Block/Cell.
                  </span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('farmers')}
                      className="inline-flex items-center gap-1 rounded-lg bg-padp-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-padp-800"
                    >
                      Open Farmer Registry
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent USSD Gateway Logs */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-padp-700" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Recent USSD Gateway Logs</h3>
                  <p className="text-xs text-slate-500">
                    Latest 40 USSD session interactions recorded in PostgreSQL.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={loadLogs}
                disabled={logsLoading}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {logsError && (
              <div className="m-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{logsError}</span>
              </div>
            )}

            <div className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto">
              {logsLoading && logs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Loading USSD gateway logs...
                </div>
              ) : logs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No USSD gateway logs recorded yet. Dial {SERVICE_CODE} on the simulator to begin.
                </div>
              ) : (
                logs.map((entry) => (
                  <div key={entry.id} className="p-4 text-xs hover:bg-slate-50/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Smartphone className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-mono font-semibold text-slate-900">
                          {entry.phone_number}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            entry.is_terminal
                              ? 'bg-slate-200 text-slate-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {entry.is_terminal ? 'END' : 'CON'}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(entry.created_at).toLocaleString('en-NG')}
                      </span>
                    </div>

                    <p className="mt-1.5 font-mono text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-500">Input: </span>
                      {entry.input_text ? entry.input_text : '(initial dial)'}
                    </p>

                    <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] leading-relaxed text-slate-800">
                      {entry.response_text}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
