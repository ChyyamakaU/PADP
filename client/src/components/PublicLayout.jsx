import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Menu,
  ShieldCheck,
  Smartphone,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import AskPadpAiDrawer from './AskPadpAiDrawer.jsx';
import Modal from './Modal.jsx';
import StatusBadge from './StatusBadge.jsx';
import VillageCombobox from './VillageCombobox.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  formatLocalizedValidationBanner,
  translateValidationMessage,
} from '../i18n/translations.js';
import { formatLgaDisplayName, getVillagesForLga } from '../data/plateauVillages.js';
import {
  PUBLIC_FIELD_ORDER,
  extractServerFieldErrors,
  focusFirstInvalidField,
  getRegistrationInputClass,
  hasImmediateInvalidInput,
  normalizePhoneForValidation,
  validatePublicRegistrationField,
  validatePublicRegistrationForm,
} from '../utils/farmerRegistrationValidation.js';
import {
  createClientUuid,
  enqueueRecord,
  getOfflineReference,
} from '../lib/offlineSync';
import {
  formatAlreadyRegisteredNotice,
  isAlreadyRegisteredError,
} from '../lib/farmerNormalization';

const INITIAL_REG_FORM = {
  full_name: '',
  phone_number: '',
  gender: '',
  zone_id: '',
  block_id: '',
  village_name: '',
  primary_crop: '',
  farm_size_hectares: '',
  consent_given: false,
};

const PUBLIC_REG_FIELD_IDS = {
  full_name: 'public-reg-full-name',
  phone_number: 'public-reg-phone',
  zone_id: 'public-reg-zone',
  block_id: 'public-reg-block',
  village_name: 'public-reg-village',
  gender: 'public-reg-gender',
  primary_crop: 'public-reg-crops',
  farm_size_hectares: 'public-reg-farm-size',
  consent_given: 'public-reg-consent',
};

function isPlainLeftClick(event) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export default function PublicLayout({
  currentPath = '/',
  onNavigate,
  onOpenPortal,
  zones = [],
  onRegistrationSuccess,
  registerOpen = false,
  onOpenRegister,
  onCloseRegister,
  askAiOpen = false,
  onOpenAskAi,
  onCloseAskAi,
  children,
}) {
  const { lang, setLang, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = t('nav.links');
  const regFieldLabels = t('registration.fieldLabels');

  // Public Web Farmer Registration Modal state
  const [regForm, setRegForm] = useState(INITIAL_REG_FORM);
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regError, setRegError] = useState('');
  const [regFieldErrors, setRegFieldErrors] = useState({});
  const [regTouched, setRegTouched] = useState({});
  const [regReceipt, setRegReceipt] = useState(null);

  const resetRegistrationState = () => {
    setRegError('');
    setRegFieldErrors({});
    setRegTouched({});
    setRegReceipt(null);
    setRegForm({
      ...INITIAL_REG_FORM,
      zone_id: zones[0] ? String(zones[0].id) : '',
    });
  };

  useEffect(() => {
    if (registerOpen) {
      resetRegistrationState();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registerOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentPath]);

  const selectedRegZone = useMemo(
    () => zones.find((z) => String(z.id) === String(regForm.zone_id)) || null,
    [zones, regForm.zone_id],
  );

  const selectedRegBlock = useMemo(
    () =>
      (selectedRegZone?.blocks || []).find((b) => String(b.id) === String(regForm.block_id)) ||
      null,
    [selectedRegZone, regForm.block_id],
  );

  const selectedRegLgaName = selectedRegBlock?.lga || selectedRegBlock?.name || '';
  const selectedRegLgaLabel = selectedRegLgaName ? formatLgaDisplayName(selectedRegLgaName) : '';

  const publicVillageOptions = useMemo(
    () =>
      selectedRegBlock
        ? getVillagesForLga(selectedRegLgaName, selectedRegBlock.villages || [])
        : [],
    [selectedRegBlock, selectedRegLgaName],
  );

  const getPublicValidationContext = (formSnapshot) => {
    const matchedZone = zones.find((z) => String(z.id) === String(formSnapshot.zone_id));
    const blocks = matchedZone?.blocks || [];
    const matchedBlock = blocks.find((b) => String(b.id) === String(formSnapshot.block_id)) || null;
    return {
      zones,
      blocks,
      selectedLgaName: matchedBlock?.lga || matchedBlock?.name || '',
      extraAllowedVillages: matchedBlock?.villages || [],
    };
  };

  const validateRegField = (fieldName, formSnapshot, clearedFields = []) => {
    const context = getPublicValidationContext(formSnapshot);
    const message = validatePublicRegistrationField(fieldName, formSnapshot, context);
    setRegTouched((prev) => (prev[fieldName] ? prev : { ...prev, [fieldName]: true }));

    const nextErrors = { ...regFieldErrors };
    for (const cleared of clearedFields) {
      delete nextErrors[cleared];
    }
    if (!message) {
      delete nextErrors[fieldName];
    } else {
      nextErrors[fieldName] = message;
    }
    setRegFieldErrors(nextErrors);

    if (regError) {
      const remainingKeys = Object.keys(nextErrors);
      setRegError(
        remainingKeys.length === 0
          ? ''
          : formatLocalizedValidationBanner(
              nextErrors,
              regFieldLabels,
              PUBLIC_FIELD_ORDER,
              lang,
              t('registration.fallbackValidationBanner'),
            ),
      );
    }
    return message;
  };

  const handleRegFieldChange = (fieldName, value) => {
    const nextForm =
      fieldName === 'zone_id'
        ? { ...regForm, zone_id: value, block_id: '', village_name: '' }
        : { ...regForm, [fieldName]: value };

    setRegForm(nextForm);

    const context = getPublicValidationContext(nextForm);

    if (fieldName === 'block_id') {
      const nextTouched = { ...regTouched, block_id: true };
      const nextErrors = { ...regFieldErrors };

      const blockMsg = validatePublicRegistrationField('block_id', nextForm, context);
      if (blockMsg) {
        nextErrors.block_id = blockMsg;
      } else {
        delete nextErrors.block_id;
      }

      if (nextForm.village_name.trim()) {
        nextTouched.village_name = true;
        const villageMsg = validatePublicRegistrationField('village_name', nextForm, context);
        if (villageMsg) {
          nextErrors.village_name = villageMsg;
        } else {
          delete nextErrors.village_name;
        }
      } else {
        delete nextErrors.village_name;
      }

      setRegTouched(nextTouched);
      setRegFieldErrors(nextErrors);

      if (regError) {
        const remainingKeys = Object.keys(nextErrors);
        setRegError(
          remainingKeys.length === 0
            ? ''
            : formatLocalizedValidationBanner(
                nextErrors,
                regFieldLabels,
                PUBLIC_FIELD_ORDER,
                lang,
                t('registration.fallbackValidationBanner'),
              ),
        );
      }
      return;
    }

    const clearedFields = fieldName === 'zone_id' ? ['block_id', 'village_name'] : [];
    const shouldValidateNow =
      Boolean(regTouched[fieldName]) ||
      Boolean(regFieldErrors[fieldName]) ||
      hasImmediateInvalidInput(fieldName, value, context);

    if (shouldValidateNow) {
      validateRegField(fieldName, nextForm, clearedFields);
    } else if (clearedFields.some((k) => regFieldErrors[k])) {
      const nextErrors = { ...regFieldErrors };
      for (const cleared of clearedFields) {
        delete nextErrors[cleared];
      }
      setRegFieldErrors(nextErrors);
    }
  };

  const getRegFieldError = (fieldName) =>
    regTouched[fieldName] && regFieldErrors[fieldName]
      ? translateValidationMessage(regFieldErrors[fieldName], lang)
      : '';

  const getRegInputClass = (fieldName) =>
    getRegistrationInputClass(Boolean(getRegFieldError(fieldName)), 'mt-1.5');

  const handlePublicRegister = async (event) => {
    event.preventDefault();
    setRegError('');

    const allTouched = PUBLIC_FIELD_ORDER.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setRegTouched(allTouched);

    const validationErrors = validatePublicRegistrationForm(
      regForm,
      getPublicValidationContext(regForm),
    );

    if (Object.keys(validationErrors).length > 0) {
      setRegFieldErrors(validationErrors);
      setRegError(
        formatLocalizedValidationBanner(
          validationErrors,
          regFieldLabels,
          PUBLIC_FIELD_ORDER,
          lang,
          t('registration.fallbackValidationBanner'),
        ),
      );
      focusFirstInvalidField(validationErrors, PUBLIC_REG_FIELD_IDS, PUBLIC_FIELD_ORDER);
      return;
    }

    setRegFieldErrors({});
    setRegSubmitting(true);

    const payload = {
      full_name: regForm.full_name.trim(),
      phone_number: normalizePhoneForValidation(regForm.phone_number),
      gender: regForm.gender,
      zone_id: Number(regForm.zone_id),
      block_id: regForm.block_id ? Number(regForm.block_id) : null,
      village_name: regForm.village_name.trim(),
      primary_crop: regForm.primary_crop.trim(),
      farm_size_hectares:
        regForm.farm_size_hectares === '' ? null : Number(regForm.farm_size_hectares),
      consent_given: regForm.consent_given,
    };
    const clientUuid = createClientUuid();
    const capturedAt = new Date().toISOString();

    const queueOfflineRegistration = async () => {
      let record;
      try {
        record = await enqueueRecord('farmer_registration', payload, {
          id: clientUuid,
          capturedAt,
        });
      } catch (queueErr) {
        if (queueErr?.code === 'DUPLICATE_OFFLINE_QUEUE') {
          setRegReceipt(null);
          setRegError(
            'Already saved in your offline queue: this farmer registration is already waiting to sync from this device.',
          );
          return;
        }
        throw queueErr;
      }
      setRegReceipt({
        offline: true,
        farmer_code: getOfflineReference(record),
        verification_status: 'OFFLINE',
        message:
          'Registration saved safely on this device. It will sync automatically once internet connection returns.',
      });
      setRegError('');
    };

    const isConnectivityFailure = (err) =>
      Boolean(
        err &&
          (err.isNetworkError ||
            err.name === 'TypeError' ||
            /failed to fetch|networkerror|network request failed/i.test(err.message || '')),
      );

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await queueOfflineRegistration();
        return;
      }

      const res = await api.post('/public/register', {
        ...payload,
        client_uuid: clientUuid,
        captured_at: capturedAt,
      });
      setRegReceipt(res);
      if (onRegistrationSuccess) {
        await onRegistrationSuccess();
      }
    } catch (err) {
      if (isConnectivityFailure(err)) {
        try {
          await queueOfflineRegistration();
        } catch (queueErr) {
          setRegError(queueErr.message || t('registration.fallbackSubmitError'));
        }
        return;
      }

      if (isAlreadyRegisteredError(err)) {
        setRegFieldErrors({});
        setRegError(formatAlreadyRegisteredNotice(err));
        return;
      }

      const serverErrors = extractServerFieldErrors(err);
      if (Object.keys(serverErrors).length > 0) {
        setRegFieldErrors(serverErrors);
        setRegTouched((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(serverErrors)) {
            next[key] = true;
          }
          return next;
        });
        setRegError(
          formatLocalizedValidationBanner(
            serverErrors,
            regFieldLabels,
            PUBLIC_FIELD_ORDER,
            lang,
            err.message || t('registration.fallbackValidationBanner'),
          ),
        );
        focusFirstInvalidField(serverErrors, PUBLIC_REG_FIELD_IDS, PUBLIC_FIELD_ORDER);
      } else {
        setRegError(err.message || t('registration.fallbackSubmitError'));
      }
    } finally {
      setRegSubmitting(false);
    }
  };

  const handleLinkClick = (event, href) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    setMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(href);
    }
  };

  const handlePortalLinkClick = (event) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    if (onOpenPortal) {
      onOpenPortal();
    }
  };

  const isNavLinkActive = (href) => {
    if (href === '/') return currentPath === '/';
    if (href === '/about') return currentPath === '/about';
    if (href === '/contact') return currentPath === '/contact';
    return false;
  };

  return (
    <div id="top" className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* CLEAN TOP NAVIGATION BAR — 5 LINKS + EN/HA SWITCHER + REGISTER CTA */}
      <header className="sticky top-0 z-40 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:gap-4 lg:px-8">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="flex shrink-0 items-center gap-3"
          >
            <img
              src="/partnerLogo/plateau%20state%20government.webp"
              alt="Plateau State Government"
              className="h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11"
            />
            <div className="min-w-0">
              <p className="text-xl font-bold leading-none tracking-tight text-slate-900">PADP</p>
              <p className="mt-0.5 whitespace-nowrap text-xs font-medium text-slate-500 lg:max-w-[170px] lg:truncate xl:max-w-none">
                {t('nav.brandSubtitle')}
              </p>
            </div>
          </a>

          <nav
            className="hidden items-center gap-4 lg:flex xl:gap-7"
            aria-label="Primary navigation"
          >
            {navLinks.map((link) => {
              const active = isNavLinkActive(link.href);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap text-[13px] transition xl:text-[15px] ${
                    active
                      ? 'font-semibold text-emerald-700'
                      : 'font-medium text-slate-700 hover:text-emerald-700'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div
              className="hidden shrink-0 items-center rounded-full border border-stone-200 bg-stone-100 p-0.5 sm:inline-flex"
              role="group"
              aria-label={t('nav.languageSwitcherAria')}
            >
              {[
                { code: 'en', label: 'EN', aria: 'English' },
                { code: 'ha', label: 'HA', aria: 'Hausa' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  aria-label={opt.aria}
                  aria-pressed={lang === opt.code}
                  className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition-colors xl:px-3 ${
                    lang === opt.code
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-700 hover:text-emerald-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenRegister}
              className="btn-primary hidden min-h-[42px] shrink-0 whitespace-nowrap px-4 py-2 text-sm sm:inline-flex xl:px-5"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              {t('nav.registerShort')}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-[46px] min-w-[46px] shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-slate-700 hover:bg-stone-50 lg:hidden"
              aria-label={t('nav.toggleMenuAria')}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="bg-stone-50 px-5 py-4 lg:hidden">
            <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
              {navLinks.map((link) => {
                const active = isNavLinkActive(link.href);
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link.href)}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-xl px-4 py-3 text-base transition ${
                      active
                        ? 'bg-emerald-50 font-semibold text-emerald-700'
                        : 'font-medium text-slate-800 hover:bg-white hover:text-emerald-700'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </nav>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
              <span className="text-sm font-medium text-slate-600">
                {lang === 'ha' ? 'Harshe' : 'Language'}
              </span>
              <div
                className="inline-flex shrink-0 items-center rounded-full border border-stone-200 bg-stone-100 p-0.5"
                role="group"
                aria-label={t('nav.languageSwitcherAria')}
              >
                {[
                  { code: 'en', label: 'EN', aria: 'English' },
                  { code: 'ha', label: 'HA', aria: 'Hausa' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    aria-label={opt.aria}
                    aria-pressed={lang === opt.code}
                    className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      lang === opt.code
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-700 hover:text-emerald-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenRegister) onOpenRegister();
                }}
                className="btn-primary w-full whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                {t('nav.registerFarmer')}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* CLEAN INSTITUTIONAL FOOTER */}
      <footer className="bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            {/* Column 1 — Brand */}
            <div className="lg:col-span-4">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="inline-flex items-center gap-3"
              >
                <img
                  src="/partnerLogo/plateau%20state%20government.webp"
                  alt="Plateau State Government"
                  className="h-10 w-10 shrink-0 object-contain"
                />
                <div>
                  <p className="text-lg font-bold text-white">PADP</p>
                  <p className="text-sm text-slate-400">{t('footer.brandSubtitle')}</p>
                </div>
              </a>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">
                {t('footer.tagline')}
              </p>
            </div>

            {/* Column 2 — Explore PADP */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                {t('footer.exploreHeading')}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => handleLinkClick(e, link.href)}
                      className="text-slate-400 transition hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3 — Office & Contact */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                {t('footer.officeHeading')}
              </h3>
              <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-400">
                <p className="font-semibold text-white">{t('footer.hqTitle')}</p>
                <p>{t('footer.hqAddress')}</p>
                <p>{t('footer.hqOffices')}</p>
              </div>
              <a
                href="https://www.facebook.com/adpjos/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-400 transition hover:text-emerald-300"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.77l-.44 2.91h-2.33V22c4.78-.76 8.43-4.92 8.43-9.94z" />
                </svg>
                {t('footer.facebookLabel')}
              </a>
            </div>

            {/* Column 4 — Administration */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                {t('footer.adminHeading')}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                {t('footer.adminDesc')}
              </p>
              <a
                href="/staff"
                onClick={handlePortalLinkClick}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-white hover:decoration-white"
              >
                {t('footer.staffPortal')}
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-12 text-sm leading-relaxed text-slate-400">
            <p className="max-w-4xl">
              <strong className="text-slate-300">{t('footer.noticeLabel')}</strong>{' '}
              {t('footer.noticeBody')}
            </p>
          </div>
        </div>
      </footer>

      {/* Public Web Farmer Registration Modal */}
      <Modal
        isOpen={registerOpen}
        onClose={onCloseRegister}
        title={t('registration.modalTitle')}
        subtitle={t('registration.modalSubtitle')}
        size="lg"
      >
        {regReceipt ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-center gap-2.5 text-emerald-700">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <h3 className="text-lg font-bold">{t('registration.receiptHeading')}</h3>
              </div>

              <p className="mt-3 text-base leading-relaxed text-slate-700">
                {regReceipt.offline
                  ? regReceipt.message
                  : lang === 'ha'
                    ? t('registration.receiptDefaultMessage')
                    : regReceipt.message || t('registration.receiptDefaultMessage')}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-white px-5 py-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {regReceipt.offline
                      ? 'Local Offline Reference'
                      : t('registration.referenceIdLabel')}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                    {regReceipt.farmer_code}
                  </p>
                </div>
                <StatusBadge
                  value={regReceipt.verification_status || 'PENDING'}
                  label={regReceipt.offline ? 'Saved Offline' : undefined}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={resetRegistrationState}
                className="btn-secondary min-h-[44px] px-4 py-2 text-sm"
              >
                {t('registration.registerAnother')}
              </button>
              <button
                type="button"
                onClick={onCloseRegister}
                className="btn-primary min-h-[44px] px-5 py-2 text-sm"
              >
                {t('registration.done')}
              </button>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={handlePublicRegister} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-700">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{t('registration.ussdFallbackNotice')}</span>
            </div>

            {regError && (
              <div
                className="flex items-start gap-2.5 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{regError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="public-reg-full-name"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.fullName')}
                </label>
                <input
                  id="public-reg-full-name"
                  type="text"
                  required
                  value={regForm.full_name}
                  onChange={(e) => handleRegFieldChange('full_name', e.target.value)}
                  onBlur={() => validateRegField('full_name', regForm)}
                  aria-invalid={Boolean(getRegFieldError('full_name'))}
                  aria-describedby={
                    getRegFieldError('full_name') ? 'public-reg-full-name-error' : undefined
                  }
                  placeholder={t('registration.fields.fullNamePlaceholder')}
                  className={getRegInputClass('full_name')}
                />
                {getRegFieldError('full_name') && (
                  <p
                    id="public-reg-full-name-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('full_name')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-phone"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.phone')}
                </label>
                <input
                  id="public-reg-phone"
                  type="tel"
                  required
                  value={regForm.phone_number}
                  onChange={(e) => handleRegFieldChange('phone_number', e.target.value)}
                  onBlur={() => validateRegField('phone_number', regForm)}
                  aria-invalid={Boolean(getRegFieldError('phone_number'))}
                  aria-describedby={
                    getRegFieldError('phone_number') ? 'public-reg-phone-error' : undefined
                  }
                  placeholder={t('registration.fields.phonePlaceholder')}
                  className={getRegInputClass('phone_number')}
                />
                {getRegFieldError('phone_number') && (
                  <p
                    id="public-reg-phone-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('phone_number')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-zone"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.zone')}
                </label>
                <select
                  id="public-reg-zone"
                  required
                  value={regForm.zone_id}
                  onChange={(e) => handleRegFieldChange('zone_id', e.target.value)}
                  onBlur={() => validateRegField('zone_id', regForm)}
                  aria-invalid={Boolean(getRegFieldError('zone_id'))}
                  aria-describedby={getRegFieldError('zone_id') ? 'public-reg-zone-error' : undefined}
                  className={getRegInputClass('zone_id')}
                >
                  <option value="">{t('registration.fields.zonePlaceholder')}</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                {getRegFieldError('zone_id') && (
                  <p
                    id="public-reg-zone-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('zone_id')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-block"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.block')}
                </label>
                <select
                  id="public-reg-block"
                  required
                  disabled={!selectedRegZone || !selectedRegZone.blocks?.length}
                  value={regForm.block_id}
                  onChange={(e) => handleRegFieldChange('block_id', e.target.value)}
                  onBlur={() => validateRegField('block_id', regForm)}
                  aria-invalid={Boolean(getRegFieldError('block_id'))}
                  aria-describedby={
                    getRegFieldError('block_id') ? 'public-reg-block-error' : undefined
                  }
                  className={getRegInputClass('block_id')}
                >
                  <option value="">{t('registration.fields.blockPlaceholder')}</option>
                  {(selectedRegZone?.blocks || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.lga ? `(${b.lga} ${t('registration.fields.lgaSuffix')})` : ''}
                    </option>
                  ))}
                </select>
                {getRegFieldError('block_id') && (
                  <p
                    id="public-reg-block-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('block_id')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-village"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.village')}
                </label>
                <VillageCombobox
                  id="public-reg-village"
                  required
                  disabled={!regForm.block_id}
                  value={regForm.village_name}
                  onChange={(val) => handleRegFieldChange('village_name', val)}
                  onBlur={() => validateRegField('village_name', regForm)}
                  options={publicVillageOptions}
                  lgaLabel={selectedRegLgaLabel}
                  disabledPlaceholder={t('registration.fields.villageDisabledPlaceholder')}
                  placeholder={
                    selectedRegLgaLabel
                      ? t('registration.fields.villagePlaceholderWithLga', {
                          lga: selectedRegLgaLabel,
                        })
                      : t('registration.fields.villagePlaceholder')
                  }
                  isInvalid={Boolean(getRegFieldError('village_name'))}
                  errorId="public-reg-village-error"
                  marginClass="mt-1.5"
                />
                {getRegFieldError('village_name') && (
                  <p
                    id="public-reg-village-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('village_name')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-gender"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.gender')}
                </label>
                <select
                  id="public-reg-gender"
                  required
                  value={regForm.gender}
                  onChange={(e) => handleRegFieldChange('gender', e.target.value)}
                  onBlur={() => validateRegField('gender', regForm)}
                  aria-invalid={Boolean(getRegFieldError('gender'))}
                  aria-describedby={
                    getRegFieldError('gender') ? 'public-reg-gender-error' : undefined
                  }
                  className={getRegInputClass('gender')}
                >
                  <option value="">
                    {t('registration.fields.genderOptions.Select gender')}
                  </option>
                  <option value="Female">{t('registration.fields.genderOptions.Female')}</option>
                  <option value="Male">{t('registration.fields.genderOptions.Male')}</option>
                  <option value="Prefer not to say">
                    {t('registration.fields.genderOptions.Prefer not to say')}
                  </option>
                </select>
                {getRegFieldError('gender') && (
                  <p
                    id="public-reg-gender-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('gender')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-crops"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.crops')}
                </label>
                <input
                  id="public-reg-crops"
                  type="text"
                  required
                  value={regForm.primary_crop}
                  onChange={(e) => handleRegFieldChange('primary_crop', e.target.value)}
                  onBlur={() => validateRegField('primary_crop', regForm)}
                  aria-invalid={Boolean(getRegFieldError('primary_crop'))}
                  aria-describedby={
                    getRegFieldError('primary_crop') ? 'public-reg-crops-error' : undefined
                  }
                  placeholder={t('registration.fields.cropsPlaceholder')}
                  className={getRegInputClass('primary_crop')}
                />
                {getRegFieldError('primary_crop') && (
                  <p
                    id="public-reg-crops-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('primary_crop')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="public-reg-farm-size"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t('registration.fields.farmSize')}
                </label>
                <input
                  id="public-reg-farm-size"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="10000"
                  value={regForm.farm_size_hectares}
                  onChange={(e) => handleRegFieldChange('farm_size_hectares', e.target.value)}
                  onBlur={() => validateRegField('farm_size_hectares', regForm)}
                  aria-invalid={Boolean(getRegFieldError('farm_size_hectares'))}
                  aria-describedby={
                    getRegFieldError('farm_size_hectares')
                      ? 'public-reg-farm-size-error'
                      : undefined
                  }
                  placeholder={t('registration.fields.farmSizePlaceholder')}
                  className={getRegInputClass('farm_size_hectares')}
                />
                {getRegFieldError('farm_size_hectares') && (
                  <p
                    id="public-reg-farm-size-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegFieldError('farm_size_hectares')}
                  </p>
                )}
              </div>
            </div>

            {/* NDPA 2023 Explicit Consent Checkbox */}
            <div>
              <div
                className={
                  getRegFieldError('consent_given')
                    ? 'rounded-xl border-2 border-red-600 bg-red-50/60 p-4'
                    : 'rounded-xl border border-stone-200 bg-stone-50 p-4'
                }
              >
                <label
                  className={`flex cursor-pointer items-start gap-3 text-sm leading-relaxed ${
                    getRegFieldError('consent_given') ? 'text-red-700' : 'text-slate-700'
                  }`}
                >
                  <input
                    id="public-reg-consent"
                    type="checkbox"
                    required
                    checked={regForm.consent_given}
                    onChange={(e) => handleRegFieldChange('consent_given', e.target.checked)}
                    onBlur={() => validateRegField('consent_given', regForm)}
                    aria-invalid={Boolean(getRegFieldError('consent_given'))}
                    aria-describedby={
                      getRegFieldError('consent_given') ? 'public-reg-consent-error' : undefined
                    }
                    className={`mt-1 h-4 w-4 shrink-0 rounded hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 ${
                      getRegFieldError('consent_given')
                        ? 'border-red-600 text-red-600'
                        : 'border-stone-300 text-emerald-700'
                    }`}
                  />
                  <span>
                    <strong
                      className={`inline-flex items-center gap-1 ${
                        getRegFieldError('consent_given') ? 'text-red-700' : 'text-slate-900'
                      }`}
                    >
                      <ShieldCheck
                        className={`h-4 w-4 ${
                          getRegFieldError('consent_given') ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      />
                      {t('registration.ndpaTitle')}
                    </strong>{' '}
                    {t('registration.ndpaBody')}
                  </span>
                </label>
              </div>
              {getRegFieldError('consent_given') && (
                <p
                  id="public-reg-consent-error"
                  className="mt-1.5 text-xs font-medium text-red-600"
                  role="alert"
                >
                  {getRegFieldError('consent_given')}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onCloseRegister}
                className="btn-secondary min-h-[44px] px-5 py-2 text-sm"
              >
                {t('registration.cancel')}
              </button>
              <button
                type="submit"
                disabled={regSubmitting}
                className="btn-primary min-h-[44px] px-6 py-2 text-sm"
              >
                {regSubmitting ? t('registration.submitting') : t('registration.submit')}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Ultra-Compact Floating Ask Ama Pill Launcher */}
      <button
        type="button"
        onClick={onOpenAskAi}
        className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-emerald-400/30 bg-emerald-700 py-1.5 pl-2 pr-4 text-white shadow-lg shadow-emerald-700/35 transition-all duration-200 hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
        aria-label={t('floatingAi.ariaLabel')}
      >
        <span className="relative shrink-0">
          <img
            src="/ama-avatar.jpg"
            alt=""
            aria-hidden="true"
            className="h-8 w-8 rounded-full bg-stone-100 object-cover object-top ring-2 ring-emerald-400/30"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-400 ring-[1.5px] ring-emerald-700"
          />
        </span>

        <span className="shrink-0 select-none text-sm font-semibold leading-none tracking-tight text-white">
          {t('floatingAi.label')}
        </span>
      </button>

      <AskPadpAiDrawer
        open={askAiOpen}
        onClose={onCloseAskAi}
        initialLanguage={lang}
        zones={zones}
      />
    </div>
  );
}
