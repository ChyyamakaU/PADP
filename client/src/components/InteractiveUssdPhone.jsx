import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryFull,
  CheckCircle2,
  ChevronRight,
  Delete,
  Loader2,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Signal,
} from 'lucide-react';
import { api } from '../api/client.js';

export const USSD_SERVICE_CODE = '*384*7237#';

const DIALER_KEYS = [
  { key: '1', sub: '' },
  { key: '2', sub: 'ABC' },
  { key: '3', sub: 'DEF' },
  { key: '4', sub: 'GHI' },
  { key: '5', sub: 'JKL' },
  { key: '6', sub: 'MNO' },
  { key: '7', sub: 'PQRS' },
  { key: '8', sub: 'TUV' },
  { key: '9', sub: 'WXYZ' },
  { key: '*', sub: '' },
  { key: '0', sub: '+' },
  { key: '#', sub: '' },
];

const DEMO_CATEGORIES = [
  'Pest & Disease Diagnostics',
  'Agronomic & Crop Advice',
  'Post-Harvest Handling',
  'Extension Visit Request',
];

const QUICK_JUMP_FEATURES = [
  { key: '1', label: '1. Register' },
  { key: '2', label: '2. Extension Help' },
  { key: '3', label: '3. Check Status' },
  { key: '4', label: '4. Programmes' },
];

const AUTO_SEQUENCE = [
  { kind: 'dialer', duration: 1700 },
  { kind: 'running', duration: 600 },
  { kind: 'trail', trail: '', highlightOption: '1', duration: 2200 },
  { kind: 'trail', trail: '1', typedPreview: 'Musa Gyang', duration: 2100 },
  { kind: 'trail', trail: '1*Musa Gyang', highlightOption: '1', duration: 2000 },
  { kind: 'trail', trail: '1*Musa Gyang*1', typedPreview: 'Heipang', duration: 2000 },
  { kind: 'trail', trail: '1*Musa Gyang*1*Heipang', typedPreview: 'Irish Potato', duration: 2100 },
  { kind: 'trail', trail: '1*Musa Gyang*1*Heipang*Irish Potato', duration: 3600 },
];

function createSessionId() {
  return `SIM-${Date.now().toString(36).toUpperCase()}`;
}

function getFormattedClock() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function parseUssdScreen(message) {
  const lines = String(message || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const headerLines = [];
  const options = [];

  for (const line of lines) {
    const match = line.match(/^(\d+)\.\s+(.+)$/);
    if (match) {
      options.push({ key: match[1], label: match[2] });
    } else {
      headerLines.push(line);
    }
  }

  return {
    headerText: headerLines.join('\n'),
    options,
  };
}

function getSuggestionChips(promptText) {
  const lower = String(promptText || '').toLowerCase();
  if (lower.includes('full name')) {
    return ['Musa Gyang', 'Ngo Talatu Pam', 'Grace Longs'];
  }
  if (lower.includes('village') || lower.includes('community')) {
    return ['Heipang', 'Mangu Halle', 'Yelwa'];
  }
  if (lower.includes('crop')) {
    return ['Irish Potato, Maize', 'Acha, Vegetables', 'Rice, Maize'];
  }
  if (lower.includes('description') || lower.includes('issue') || lower.includes('request')) {
    return ['Leaf spots on Irish potato', 'Need VEA visit for maize plot', 'Acha drying guidance'];
  }
  return [];
}

function runLocalUssdFlow(text, { phoneNumber, zones, programmes }) {
  const cleanZones =
    zones && zones.length > 0
      ? zones
      : [
          { name: 'Northern Zone (Demo)' },
          { name: 'Central Zone (Demo)' },
          { name: 'Southern Zone (Demo)' },
        ];

  const activeProgs =
    programmes && programmes.length > 0
      ? programmes.filter((p) => p.status === 'ACTIVE').slice(0, 3)
      : [
          { title: 'WIA Post-Harvest Processing Clinic', zone_name: 'Northern Zone (Demo)' },
          { title: 'Irish Potato Ridge-Spacing Demo Plot', zone_name: 'Central Zone (Demo)' },
        ];

  const raw = String(text || '').trim();
  const parts = raw === '' ? [] : raw.split('*').map((s) => s.trim());

  if (parts.length === 0) {
    return {
      type: 'CON',
      message: [
        'Welcome to PADP (Plateau State)',
        '1. Register as a Farmer',
        '2. Request Extension Visit / Help',
        '3. Check My Registration Status',
        '4. Active PADP Programmes',
      ].join('\n'),
    };
  }

  const root = parts[0];

  if (root === '1') {
    if (parts.length === 1) {
      return { type: 'CON', message: 'Farmer Registration\nEnter your Full Name:' };
    }
    if (parts.length === 2) {
      const zoneLines = cleanZones.map((z, idx) => `${idx + 1}. ${z.name}`).join('\n');
      return { type: 'CON', message: `Select your Agricultural Zone:\n${zoneLines}` };
    }
    if (parts.length === 3) {
      return { type: 'CON', message: 'Enter your Village or Community name:' };
    }
    if (parts.length === 4) {
      return {
        type: 'CON',
        message: 'Enter your Primary Crop(s) (e.g., Irish Potato, Maize, Acha):',
      };
    }
    const zoneIdx = Math.max(0, Math.min(cleanZones.length - 1, Number(parts[2]) - 1));
    const chosenZone = cleanZones[zoneIdx]?.name || 'Northern Zone (Demo)';
    return {
      type: 'END',
      message: `Registration received for ${parts[1]}!\nPADP ID: PADP-PL-DEMO92\nStatus: PENDING verification in ${chosenZone}.`,
    };
  }

  if (root === '2') {
    if (parts.length === 1) {
      const zoneLines = cleanZones.map((z, idx) => `${idx + 1}. ${z.name}`).join('\n');
      return {
        type: 'CON',
        message: `Request Extension Help\nSelect your Agricultural Zone:\n${zoneLines}`,
      };
    }
    if (parts.length === 2) {
      const catLines = DEMO_CATEGORIES.map((c, idx) => `${idx + 1}. ${c}`).join('\n');
      return { type: 'CON', message: `Select Issue Category:\n${catLines}` };
    }
    if (parts.length === 3) {
      return {
        type: 'CON',
        message: 'Enter a short description of your farm issue or visit request:',
      };
    }
    const zoneIdx = Math.max(0, Math.min(cleanZones.length - 1, Number(parts[1]) - 1));
    const chosenZone = cleanZones[zoneIdx]?.name || 'Northern Zone (Demo)';
    return {
      type: 'END',
      message: `Help request logged!\nRef: QRY-DEMO48.\nA ${chosenZone} Village Extension Agent will follow up soon.`,
    };
  }

  if (root === '3') {
    return {
      type: 'END',
      message: `PADP Farmer Status (${phoneNumber}):\nID: PADP-PL-DEMO01\nStatus: VERIFIED\nZone: Northern Zone (Demo)`,
    };
  }

  if (root === '4') {
    const list = activeProgs
      .map((p, idx) => `${idx + 1}. ${p.title} (${p.zone_name || 'State-wide'})`)
      .join('\n');
    return {
      type: 'END',
      message: `Active PADP Programmes:\n${list}`,
    };
  }

  return {
    type: 'END',
    message: 'Invalid selection. Please dial *384*7237# again.',
  };
}

export default function InteractiveUssdPhone({
  mode = 'demo', // 'demo' | 'live'
  autoPlayDefault = true,
  phoneNumber = '08095550192',
  zones = [],
  programmes = [],
  onSessionStep,
  onError,
  onDialogStateChange,
  darkBackdrop = false,
}) {
  const [clock, setClock] = useState(getFormattedClock);

  // Auto-play state (automatically paused whenever user interacts or switches to live DB mode)
  const [isAutoPlaying, setIsAutoPlaying] = useState(() => autoPlayDefault && mode === 'demo');
  const [autoStepIdx, setAutoStepIdx] = useState(0);
  const [autoHighlightOption, setAutoHighlightOption] = useState(null);

  // Interactive phone state: 'dialer' | 'running' | 'con' | 'end' | 'mmi_error'
  const [phoneState, setPhoneState] = useState('dialer');
  const [dialedNumber, setDialedNumber] = useState(USSD_SERVICE_CODE);
  const [sessionId, setSessionId] = useState('');
  const [sessionTrail, setSessionTrail] = useState('');
  const [dialogMessage, setDialogMessage] = useState('');
  const [replyText, setReplyText] = useState('');

  const replyInputRef = useRef(null);
  const isDialogOpen = phoneState !== 'dialer';

  // Pause auto-play whenever switching into live database mode
  useEffect(() => {
    if (mode === 'live') {
      setIsAutoPlaying(false);
      setAutoHighlightOption(null);
    }
  }, [mode]);

  useEffect(() => {
    onDialogStateChange?.(isDialogOpen && !isAutoPlaying);
  }, [isDialogOpen, isAutoPlaying, onDialogStateChange]);

  useEffect(() => {
    const id = setInterval(() => setClock(getFormattedClock()), 30000);
    return () => clearInterval(id);
  }, []);

  // Auto-play driver (runs strictly client-side so it never spams the live DB)
  useEffect(() => {
    if (!isAutoPlaying) {
      setAutoHighlightOption(null);
      return undefined;
    }

    const step = AUTO_SEQUENCE[autoStepIdx % AUTO_SEQUENCE.length];

    if (step.kind === 'dialer') {
      setPhoneState('dialer');
      setDialedNumber(USSD_SERVICE_CODE);
      setDialogMessage('');
      setReplyText('');
      setSessionTrail('');
      setAutoHighlightOption(null);
    } else if (step.kind === 'running') {
      setPhoneState('running');
      setAutoHighlightOption(null);
    } else if (step.kind === 'trail') {
      const outcome = runLocalUssdFlow(step.trail, { phoneNumber, zones, programmes });
      setDialogMessage(outcome.message);
      setSessionTrail(step.trail);
      setPhoneState(outcome.type === 'END' ? 'end' : 'con');
      setReplyText(step.typedPreview || '');
      setAutoHighlightOption(step.highlightOption || null);
    }

    const timer = setTimeout(() => {
      setAutoStepIdx((prev) => (prev + 1) % AUTO_SEQUENCE.length);
    }, step.duration);

    return () => clearTimeout(timer);
  }, [isAutoPlaying, autoStepIdx, phoneNumber, zones, programmes]);

  const parsedScreen = useMemo(() => parseUssdScreen(dialogMessage), [dialogMessage]);
  const hasMenuOptions = parsedScreen.options.length > 0;
  const suggestionChips = useMemo(
    () => (hasMenuOptions ? [] : getSuggestionChips(parsedScreen.headerText)),
    [hasMenuOptions, parsedScreen.headerText],
  );

  useEffect(() => {
    if (!isAutoPlaying && phoneState === 'con' && !hasMenuOptions && replyInputRef.current) {
      replyInputRef.current.focus();
    }
  }, [isAutoPlaying, phoneState, hasMenuOptions, dialogMessage]);

  const executeInteractiveStep = useCallback(
    async ({ nextSessionId, nextText }) => {
      setIsAutoPlaying(false);
      setAutoHighlightOption(null);
      setPhoneState('running');
      onError?.('');
      const startedAt = Date.now();

      try {
        let res;
        if (mode === 'live') {
          res = await api.post('/ussd/simulate', {
            sessionId: nextSessionId,
            phoneNumber: phoneNumber.trim(),
            serviceCode: USSD_SERVICE_CODE,
            text: nextText,
          });
          const elapsed = Date.now() - startedAt;
          if (elapsed < 300) {
            await new Promise((r) => setTimeout(r, 300 - elapsed));
          }
        } else {
          await new Promise((r) => setTimeout(r, 320));
          res = runLocalUssdFlow(nextText, { phoneNumber, zones, programmes });
        }

        const isEnd = res.type === 'END' || String(res.raw || '').startsWith('END');
        setDialogMessage(res.message || res.raw);
        setSessionTrail(nextText);
        setReplyText('');
        setPhoneState(isEnd ? 'end' : 'con');

        if (mode === 'live') {
          onSessionStep?.(res);
        }
      } catch (err) {
        onError?.(err.message || 'Could not reach the PADP USSD gateway.');
        setDialogMessage('Connection problem or network error. Please try again.');
        setPhoneState('mmi_error');
      }
    },
    [mode, phoneNumber, zones, programmes, onError, onSessionStep],
  );

  const handleDialKey = (key) => {
    setIsAutoPlaying(false);
    if (phoneState !== 'dialer') return;
    setDialedNumber((prev) => (prev.length < 20 ? `${prev}${key}` : prev));
  };

  const handleDialBackspace = () => {
    setIsAutoPlaying(false);
    if (phoneState !== 'dialer') return;
    setDialedNumber((prev) => prev.slice(0, -1));
  };

  const handleCallPress = async () => {
    setIsAutoPlaying(false);
    const code = dialedNumber.trim();
    if (!code) return;

    if (mode === 'live' && !phoneNumber.trim()) {
      onError?.('Enter a valid Simulated Farmer SIM number before dialing.');
      return;
    }

    if (code !== USSD_SERVICE_CODE) {
      setPhoneState('running');
      await new Promise((r) => setTimeout(r, 300));
      setDialogMessage('Connection problem or invalid MMI code.');
      setPhoneState('mmi_error');
      return;
    }

    const freshSession = createSessionId();
    setSessionId(freshSession);
    await executeInteractiveStep({ nextSessionId: freshSession, nextText: '' });
  };

  const handleOptionTap = async (optionKey) => {
    // Tapping a menu option on the screen pauses auto-play and jumps immediately into that feature
    setIsAutoPlaying(false);
    setAutoHighlightOption(null);
    const activeSession = sessionId || createSessionId();
    if (!sessionId) setSessionId(activeSession);
    const nextText = sessionTrail ? `${sessionTrail}*${optionKey}` : optionKey;
    await executeInteractiveStep({ nextSessionId: activeSession, nextText });
  };

  const handleQuickJump = async (rootOptionKey) => {
    setIsAutoPlaying(false);
    setAutoHighlightOption(null);
    const freshSession = createSessionId();
    setSessionId(freshSession);
    await executeInteractiveStep({ nextSessionId: freshSession, nextText: rootOptionKey });
  };

  const handleSendReply = async (e) => {
    if (e) e.preventDefault();
    setIsAutoPlaying(false);
    if (phoneState !== 'con') return;
    const trimmed = replyText.trim();
    if (!trimmed) return;

    const nextText = sessionTrail ? `${sessionTrail}*${trimmed}` : trimmed;
    await executeInteractiveStep({ nextSessionId: sessionId || createSessionId(), nextText });
  };

  const handleRestartMainMenu = async () => {
    setIsAutoPlaying(false);
    const freshSession = createSessionId();
    setSessionId(freshSession);
    await executeInteractiveStep({ nextSessionId: freshSession, nextText: '' });
  };

  const handleDismissToDialer = () => {
    setIsAutoPlaying(false);
    setPhoneState('dialer');
    setDialogMessage('');
    setReplyText('');
    setSessionTrail('');
    onError?.('');
  };

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
    } else {
      setAutoStepIdx(0);
      setIsAutoPlaying(true);
    }
  };

  const handleRestart = () => {
    if (isAutoPlaying) {
      setAutoStepIdx(0);
    } else {
      handleRestartMainMenu();
    }
  };

  return (
    <div className="flex w-full flex-col items-center">
      {/* REAL PHYSICAL SMARTPHONE HARDWARE SHELL */}
      <div className="relative w-full max-w-[352px]">
        {/* Physical Side Buttons */}
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-[98px] h-6 w-[3px] rounded-l-sm bg-slate-600"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-[142px] h-11 w-[3px] rounded-l-sm bg-slate-600"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-[198px] h-11 w-[3px] rounded-l-sm bg-slate-600"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[3px] top-[156px] h-16 w-[3px] rounded-r-sm bg-slate-600"
        />

        {/* Metallic Outer Frame */}
        <div className="rounded-[46px] bg-gradient-to-b from-slate-700 via-slate-900 to-slate-800 p-[10px] shadow-[0_28px_70px_-15px_rgba(15,23,42,0.42)] ring-1 ring-white/15">
          {/* Inner Black Bezel */}
          <div className="rounded-[38px] bg-black p-[4px]">
            {/* Phone Screen Canvas */}
            <div className="relative flex h-[624px] flex-col overflow-hidden rounded-[34px] bg-gradient-to-b from-stone-50 via-white to-emerald-50/40 text-slate-900">
              {/* Dynamic Island */}
              <div className="pointer-events-none absolute left-1/2 top-2.5 z-20 flex h-[22px] w-[92px] -translate-x-1/2 items-center justify-between rounded-full bg-black px-3">
                <span className="h-1 w-8 rounded-full bg-slate-800" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-900 ring-1 ring-slate-700" />
              </div>

              {/* Status Bar */}
              <div className="flex items-center justify-between px-5 pb-2 pt-3 text-[12px] font-semibold text-slate-900">
                <span>{clock}</span>
                <div className="flex items-center gap-1.5 text-slate-800">
                  <Signal className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="text-[11px] font-bold">2G</span>
                  <BatteryFull className="h-4 w-4 text-slate-900" />
                </div>
              </div>

              {/* DIALER SCREEN */}
              <div className="flex flex-1 flex-col justify-between px-5 pb-3 pt-4">
                <div className="flex min-h-[76px] flex-col justify-center border-b border-stone-200 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 overflow-x-auto text-center">
                      {dialedNumber ? (
                        <span className="font-mono text-[26px] font-bold tracking-wider text-slate-900">
                          {dialedNumber}
                        </span>
                      ) : (
                        <span className="text-base font-medium text-slate-400">
                          Enter {USSD_SERVICE_CODE}
                        </span>
                      )}
                    </div>
                    {dialedNumber && (
                      <button
                        type="button"
                        onClick={handleDialBackspace}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-stone-100 hover:text-slate-900"
                        aria-label="Backspace"
                      >
                        <Delete className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-center text-[12px] font-medium text-slate-500">
                    {mode === 'live'
                      ? `Live SIM: ${phoneNumber}`
                      : '2G GSM • No Internet Data Needed'}
                  </p>
                </div>

                {/* Circular Tactile Dialer Keypad */}
                <div className="mx-auto my-auto grid w-full max-w-[258px] grid-cols-3 gap-x-4 gap-y-3 py-1">
                  {DIALER_KEYS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleDialKey(item.key)}
                      className="flex h-[62px] w-[62px] flex-col items-center justify-center justify-self-center rounded-full bg-white text-slate-900 ring-1 ring-stone-200 transition hover:bg-stone-50 active:scale-95 active:bg-stone-200"
                    >
                      <span className="text-[23px] font-semibold leading-none">{item.key}</span>
                      {item.sub ? (
                        <span className="mt-1 text-[10px] font-semibold tracking-widest text-slate-400">
                          {item.sub}
                        </span>
                      ) : (
                        <span className="mt-1 h-[11px]" />
                      )}
                    </button>
                  ))}
                </div>

                {/* Green Circular Call Button */}
                <div className="flex flex-col items-center pb-1 pt-1">
                  <div className="relative flex items-center justify-center">
                    {phoneState === 'dialer' && dialedNumber.trim() === USSD_SERVICE_CODE && (
                      <span
                        aria-hidden="true"
                        className="absolute h-16 w-16 animate-ping rounded-full bg-emerald-500/35"
                      />
                    )}
                    <button
                      type="button"
                      disabled={!dialedNumber.trim() || (isDialogOpen && !isAutoPlaying)}
                      onClick={handleCallPress}
                      className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-700 text-white shadow-md transition hover:bg-emerald-800 active:scale-95 disabled:opacity-40"
                      aria-label="Call PADP USSD"
                    >
                      <Phone className="h-7 w-7 fill-current" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Home Indicator */}
              <div className="flex justify-center pb-2.5 pt-1">
                <span className="h-1 w-28 rounded-full bg-slate-300" />
              </div>

              {/* NATIVE OS USSD POPUP OVERLAY */}
              {isDialogOpen && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 px-3.5 backdrop-blur-[2px]">
                  {/* Running Loader */}
                  {phoneState === 'running' && (
                    <div className="flex w-full items-center gap-3.5 rounded-2xl bg-white px-5 py-5 shadow-2xl ring-1 ring-black/10">
                      <Loader2 className="h-6 w-6 shrink-0 animate-spin text-emerald-700" />
                      <p className="text-[15px] font-semibold text-slate-800">
                        USSD code running...
                      </p>
                    </div>
                  )}

                  {/* Interactive CON Menu / Free-Text Input */}
                  {phoneState === 'con' && (
                    <div className="flex max-h-[500px] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10">
                      <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] font-bold tracking-wide text-emerald-800">
                            PADP • {USSD_SERVICE_CODE}
                          </span>
                          {isAutoPlaying && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Auto
                            </span>
                          )}
                        </div>
                        {sessionTrail && (
                          <button
                            type="button"
                            onClick={handleRestartMainMenu}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-slate-600 transition hover:bg-stone-200/70 hover:text-slate-900"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restart
                          </button>
                        )}
                      </div>

                      <div className="overflow-y-auto px-4 py-4">
                        {parsedScreen.headerText && (
                          <p className="whitespace-pre-line text-[15px] font-semibold leading-snug text-slate-900">
                            {parsedScreen.headerText}
                          </p>
                        )}

                        {hasMenuOptions ? (
                          <div className="mt-3 space-y-2">
                            {parsedScreen.options.map((opt) => {
                              const isHighlighted = isAutoPlaying && autoHighlightOption === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => handleOptionTap(opt.key)}
                                  className={`group flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98] ${
                                    isHighlighted
                                      ? 'border-emerald-700 bg-emerald-50 ring-2 ring-emerald-600/25'
                                      : 'border-stone-200 bg-stone-50 hover:border-emerald-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                                      {opt.key}
                                    </span>
                                    <span className="text-[14px] font-semibold leading-snug text-slate-800 group-hover:text-emerald-900">
                                      {opt.label}
                                    </span>
                                  </div>
                                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <form onSubmit={handleSendReply} className="mt-3">
                            <input
                              ref={replyInputRef}
                              type="text"
                              value={replyText}
                              onFocus={() => setIsAutoPlaying(false)}
                              onChange={(e) => {
                                setIsAutoPlaying(false);
                                setReplyText(e.target.value);
                              }}
                              placeholder="Type your answer..."
                              className="block w-full border-b-2 border-emerald-700 bg-transparent px-0.5 py-2 text-[15px] text-slate-900 placeholder-slate-400 focus:outline-none"
                            />

                            {suggestionChips.length > 0 && (
                              <div className="mt-3">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                  Tap a sample reply:
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {suggestionChips.map((chip) => (
                                    <button
                                      key={chip}
                                      type="button"
                                      onClick={() => {
                                        setIsAutoPlaying(false);
                                        setReplyText(chip);
                                        replyInputRef.current?.focus();
                                      }}
                                      className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
                                    >
                                      {chip}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="mt-4 flex items-center justify-end gap-3 border-t border-stone-100 pt-3">
                              <button
                                type="button"
                                onClick={handleDismissToDialer}
                                className="rounded-lg px-3 py-1.5 text-sm font-bold text-slate-600 hover:bg-stone-100"
                              >
                                CANCEL
                              </button>
                              <button
                                type="submit"
                                disabled={!replyText.trim()}
                                className="rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-40"
                              >
                                SEND
                              </button>
                            </div>
                          </form>
                        )}
                      </div>

                      {hasMenuOptions && (
                        <div className="flex items-center justify-between border-t border-stone-200 bg-white px-4 py-2.5">
                          <span className="text-[12px] text-slate-500">
                            {isAutoPlaying ? 'Click any option to take control' : 'Tap an option'}
                          </span>
                          <button
                            type="button"
                            onClick={handleDismissToDialer}
                            className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-stone-100"
                          >
                            CANCEL
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* END Confirmation or Invalid MMI */}
                  {(phoneState === 'end' || phoneState === 'mmi_error') && (
                    <div className="w-full rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-black/10">
                      {phoneState === 'end' && (
                        <div className="mb-2.5 flex items-center gap-2 text-emerald-700">
                          <CheckCircle2 className="h-5 w-5 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider">
                            Session Complete
                          </span>
                        </div>
                      )}
                      <div className="max-h-[280px] overflow-y-auto whitespace-pre-line text-[15px] leading-relaxed text-slate-900">
                        {dialogMessage}
                      </div>

                      <div className="mt-5 flex items-center justify-end gap-2">
                        {phoneState === 'end' && (
                          <button
                            type="button"
                            onClick={handleRestartMainMenu}
                            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-stone-100"
                          >
                            Main Menu
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDismissToDialer}
                          className="rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-bold text-white hover:bg-emerald-800"
                        >
                          OK
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SIMPLE CONTROLS & QUICK FEATURE JUMP BUTTONS BELOW PHONE */}
      <div className="mt-5 w-full max-w-[360px] space-y-3">
        <div className="flex items-center justify-center gap-2.5">
          {mode === 'demo' && (
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                darkBackdrop
                  ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                  : 'border-stone-300 bg-white text-slate-800 hover:border-stone-400'
              }`}
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause Auto-Play
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Resume Auto-Play
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleRestart}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              darkBackdrop
                ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                : 'border-stone-300 bg-white text-slate-800 hover:border-stone-400'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            Restart
          </button>
        </div>

        {/* Direct Jump Feature Buttons */}
        <div className="grid grid-cols-2 gap-2">
          {QUICK_JUMP_FEATURES.map((feat) => (
            <button
              key={feat.key}
              type="button"
              onClick={() => handleQuickJump(feat.key)}
              className={`min-h-[42px] rounded-xl border px-3 py-2 text-sm font-medium transition ${
                darkBackdrop
                  ? 'border-emerald-400/25 bg-emerald-900/60 text-emerald-50 hover:border-emerald-300 hover:bg-emerald-800/80'
                  : 'border-stone-200 bg-white text-slate-700 hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              {feat.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
