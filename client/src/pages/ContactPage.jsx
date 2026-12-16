import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { PLATEAU_ZONES_LGAS } from '../data/plateauVillages.js';

const ALL_PLATEAU_LGAS = Object.values(PLATEAU_ZONES_LGAS).flat();

const INITIAL_CONTACT_FORM = {
  fullName: '',
  phone: '',
  lga: '',
  topic: '',
  message: '',
};

const NAME_PATTERN = /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F\s'’.-]{1,99}$/;

function isValidNigerianPhone(raw) {
  const cleaned = String(raw || '').replace(/[\s()-]/g, '');
  return /^(\+?234|0)[789][01]\d{8}$/.test(cleaned);
}

function getZoneNameForLga(lga) {
  for (const [zoneName, lgas] of Object.entries(PLATEAU_ZONES_LGAS)) {
    if (lgas.includes(lga)) return zoneName;
  }
  return 'PADP Headquarters, Jos';
}

function generateInquiryRef() {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `PADP-INQ-${timePart}${randomPart}`;
}

export default function ContactPage({ onOpenAskAi }) {
  const { lang, t } = useLanguage();
  const [form, setForm] = useState(INITIAL_CONTACT_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const zonalOffices = t('contactPage.zonalOffices');
  const topics = t('contactPage.topics');

  const lgaGroups = useMemo(
    () => [
      {
        label: lang === 'ha' ? 'Yankin Arewa (Jos)' : 'Northern Zone (Jos)',
        lgas: PLATEAU_ZONES_LGAS['Northern Zone'],
      },
      {
        label: lang === 'ha' ? 'Yankin Tsakiya (Pankshin)' : 'Central Zone (Pankshin)',
        lgas: PLATEAU_ZONES_LGAS['Central Zone'],
      },
      {
        label: lang === 'ha' ? 'Yankin Kudu (Shendam)' : 'Southern Zone (Shendam)',
        lgas: PLATEAU_ZONES_LGAS['Southern Zone'],
      },
    ],
    [lang],
  );

  const validateField = (name, value) => {
    const trimmed = String(value || '').trim();
    if (name === 'fullName') {
      if (!trimmed) return t('contactPage.validation.fullNameRequired');
      if (trimmed.length < 2 || trimmed.length > 100 || !NAME_PATTERN.test(trimmed)) {
        return t('contactPage.validation.fullNameInvalid');
      }
      return '';
    }
    if (name === 'phone') {
      if (!trimmed) return t('contactPage.validation.phoneRequired');
      if (!isValidNigerianPhone(trimmed)) return t('contactPage.validation.phoneInvalid');
      return '';
    }
    if (name === 'lga') {
      if (!trimmed || !ALL_PLATEAU_LGAS.includes(trimmed)) {
        return t('contactPage.validation.lgaRequired');
      }
      return '';
    }
    if (name === 'topic') {
      if (!trimmed) return t('contactPage.validation.topicRequired');
      return '';
    }
    if (name === 'message') {
      if (trimmed.length < 10) return t('contactPage.validation.messageRequired');
      if (trimmed.length > 1000) return t('contactPage.validation.messageTooLong');
      return '';
    }
    return '';
  };

  const handleFieldChange = (name, value) => {
    const nextForm = { ...form, [name]: value };
    setForm(nextForm);
    if (touched[name] || errors[name]) {
      const msg = validateField(name, value);
      const nextErrors = { ...errors };
      if (msg) nextErrors[name] = msg;
      else delete nextErrors[name];
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length === 0) {
        setBannerError('');
      }
    }
  };

  const handleFieldBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const msg = validateField(name, form[name]);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[name] = msg;
      else delete next[name];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const fieldNames = ['fullName', 'phone', 'lga', 'topic', 'message'];
    const allTouched = fieldNames.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    const nextErrors = {};
    for (const key of fieldNames) {
      const msg = validateField(key, form[key]);
      if (msg) nextErrors[key] = msg;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setBannerError(t('contactPage.validation.banner'));
      const firstKey = fieldNames.find((k) => nextErrors[k]);
      if (firstKey) {
        document.getElementById(`contact-${firstKey}`)?.focus();
      }
      return;
    }

    setErrors({});
    setBannerError('');
    const routedZone = getZoneNameForLga(form.lga);
    const topicObj = topics.find((item) => item.value === form.topic);

    setConfirmation({
      refCode: generateInquiryRef(),
      fullName: form.fullName.trim(),
      lga: form.lga,
      topicLabel: topicObj ? topicObj.label : form.topic,
      routedZone,
    });
  };

  const handleReset = () => {
    setForm(INITIAL_CONTACT_FORM);
    setErrors({});
    setTouched({});
    setBannerError('');
    setConfirmation(null);
  };

  const getInputClass = (fieldName) =>
    `input-field mt-1.5 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 ${
      touched[fieldName] && errors[fieldName]
        ? 'border-red-600 focus:border-slate-900'
        : ''
    }`;

  return (
    <div>
      {/* PAGE HEADER */}
      <section className="bg-emerald-950 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              {t('contactPage.heroEyebrow')}
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              {t('contactPage.heroHeadline')}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-emerald-100 sm:text-lg">
              {t('contactPage.heroSubtitle')}
            </p>
          </div>
        </div>
      </section>

      {/* STATE HEADQUARTERS & ZONAL OFFICES */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {t('contactPage.officesEyebrow')}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {t('contactPage.officesHeading')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('contactPage.officesSubheading')}
            </p>
          </div>

          {/* PADP State Headquarters Featured Card */}
          <div className="mt-8 rounded-2xl border border-stone-200 bg-stone-50 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-800 text-white">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <span className="inline-flex rounded-md bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                  {t('contactPage.hqBadge')}
                </span>
                <h3 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                  {t('contactPage.hqName')}
                </h3>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {t('contactPage.hqAddressLabel')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {t('contactPage.hqAddress')}
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <Clock className="h-3.5 w-3.5" />
                  {t('contactPage.hqHoursLabel')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {t('contactPage.hqHours')}
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <Phone className="h-3.5 w-3.5" />
                  {t('contactPage.hqDeskLabel')}
                </p>
                <p className="mt-2 text-sm font-medium text-slate-800">
                  {t('contactPage.hqDeskPhone')}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span className="break-all">{t('contactPage.hqDeskEmail')}</span>
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <Smartphone className="h-3.5 w-3.5" />
                  {t('contactPage.hqUssdLabel')}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {t('contactPage.hqUssdValue')}
                </p>
                <p className="mt-1 text-xs text-slate-500">{t('footer.facebookLabel')}</p>
              </div>
            </div>

            <p className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{t('contactPage.hqPrivacyNote')}</span>
            </p>
          </div>

          {/* 3 Zonal Extension Office Cards */}
          <div className="mt-10">
            <h3 className="text-xl font-bold text-slate-900">{t('contactPage.zonalHeading')}</h3>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {zonalOffices.map((office) => (
                <article
                  key={office.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-lg font-bold text-slate-900">{office.name}</h4>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {office.lgas.length} LGAs
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                      <p>
                        <strong className="font-semibold text-slate-800">
                          {t('contactPage.zoneHqLabel')}
                        </strong>{' '}
                        {office.hq}
                      </p>
                      <p>
                        <strong className="font-semibold text-slate-800">
                          {t('contactPage.zoneHoursLabel')}
                        </strong>{' '}
                        {office.hours}
                      </p>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{office.focus}</p>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {t('contactPage.zoneLgasLabel')}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {office.lgas.map((lga) => (
                        <span
                          key={lga}
                          className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {lga}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DIRECT INQUIRY FORM + ASK AMA PROMPT */}
      <section className="bg-stone-50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Inquiry Form Column */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:col-span-8">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                {t('contactPage.formEyebrow')}
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {t('contactPage.formHeading')}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-slate-600">
                {t('contactPage.formSubheading')}
              </p>

              {confirmation ? (
                <div className="mt-7 space-y-5">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                    <div className="flex items-center gap-2.5 text-emerald-800">
                      <CheckCircle2 className="h-6 w-6 shrink-0" />
                      <h3 className="text-lg font-bold">
                        {t('contactPage.confirmation.heading')}
                      </h3>
                    </div>

                    <p className="mt-3 text-base leading-relaxed text-slate-700">
                      {t('contactPage.confirmation.body')}
                    </p>

                    <div className="mt-5 rounded-xl border border-emerald-200 bg-white px-5 py-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {t('contactPage.confirmation.refLabel')}
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-emerald-800">
                        {confirmation.refCode}
                      </p>
                      <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-600 sm:grid-cols-3">
                        <p>
                          <strong className="font-semibold text-slate-800">
                            {t('contactPage.confirmation.routedZoneLabel')}
                          </strong>{' '}
                          {confirmation.routedZone}
                        </p>
                        <p>
                          <strong className="font-semibold text-slate-800">
                            {t('contactPage.confirmation.lgaLabel')}
                          </strong>{' '}
                          {confirmation.lga}
                        </p>
                        <p>
                          <strong className="font-semibold text-slate-800">
                            {t('contactPage.confirmation.topicLabel')}
                          </strong>{' '}
                          {confirmation.topicLabel}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-secondary min-h-[46px] px-5 py-2.5 text-sm"
                  >
                    {t('contactPage.confirmation.sendAnother')}
                  </button>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit} className="mt-7 space-y-5">
                  {bannerError && (
                    <div
                      className="flex items-start gap-2.5 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                      role="alert"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{bannerError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-fullName"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        {t('contactPage.fields.fullName')}
                      </label>
                      <input
                        id="contact-fullName"
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) => handleFieldChange('fullName', e.target.value)}
                        onBlur={() => handleFieldBlur('fullName')}
                        aria-invalid={Boolean(touched.fullName && errors.fullName)}
                        placeholder={t('contactPage.fields.fullNamePlaceholder')}
                        className={getInputClass('fullName')}
                      />
                      {touched.fullName && errors.fullName && (
                        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        {t('contactPage.fields.phone')}
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => handleFieldChange('phone', e.target.value)}
                        onBlur={() => handleFieldBlur('phone')}
                        aria-invalid={Boolean(touched.phone && errors.phone)}
                        placeholder={t('contactPage.fields.phonePlaceholder')}
                        className={getInputClass('phone')}
                      />
                      {touched.phone && errors.phone && (
                        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-lga"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        {t('contactPage.fields.lga')}
                      </label>
                      <select
                        id="contact-lga"
                        required
                        value={form.lga}
                        onChange={(e) => handleFieldChange('lga', e.target.value)}
                        onBlur={() => handleFieldBlur('lga')}
                        aria-invalid={Boolean(touched.lga && errors.lga)}
                        className={getInputClass('lga')}
                      >
                        <option value="">{t('contactPage.fields.lgaPlaceholder')}</option>
                        {lgaGroups.map((group) => (
                          <optgroup key={group.label} label={group.label}>
                            {group.lgas.map((lgaName) => (
                              <option key={lgaName} value={lgaName}>
                                {lgaName}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {touched.lga && errors.lga && (
                        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                          {errors.lga}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        {t('contactPage.fields.topic')}
                      </label>
                      <select
                        id="contact-topic"
                        required
                        value={form.topic}
                        onChange={(e) => handleFieldChange('topic', e.target.value)}
                        onBlur={() => handleFieldBlur('topic')}
                        aria-invalid={Boolean(touched.topic && errors.topic)}
                        className={getInputClass('topic')}
                      >
                        <option value="">{t('contactPage.fields.topicPlaceholder')}</option>
                        {topics.map((topic) => (
                          <option key={topic.value} value={topic.value}>
                            {topic.label}
                          </option>
                        ))}
                      </select>
                      {touched.topic && errors.topic && (
                        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                          {errors.topic}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      {t('contactPage.fields.message')}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      value={form.message}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      onBlur={() => handleFieldBlur('message')}
                      aria-invalid={Boolean(touched.message && errors.message)}
                      placeholder={t('contactPage.fields.messagePlaceholder')}
                      className={getInputClass('message')}
                    />
                    {touched.message && errors.message && (
                      <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                    <p className="max-w-md text-xs leading-relaxed text-slate-500">
                      {t('contactPage.privacyFootnote')}
                    </p>
                    <button
                      type="submit"
                      className="btn-primary shrink-0 px-6 py-3 text-sm font-semibold"
                    >
                      <Send className="h-4 w-4 shrink-0" />
                      {t('contactPage.submitButton')}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Instant Crop Guidance (Ask Ama) Card */}
            <aside className="rounded-2xl bg-emerald-950 p-6 text-white sm:p-8 lg:col-span-4">
              <div className="flex items-center gap-3">
                <img
                  src="/ama-avatar.jpg"
                  alt=""
                  aria-hidden="true"
                  className="h-12 w-12 rounded-full border border-emerald-700 bg-stone-100 object-cover object-top"
                />
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
                  {t('contactPage.amaCard.eyebrow')}
                </p>
              </div>

              <h3 className="mt-4 text-xl font-bold leading-snug text-white">
                {t('contactPage.amaCard.heading')}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100">
                {t('contactPage.amaCard.body')}
              </p>

              <button
                type="button"
                onClick={onOpenAskAi}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-stone-100"
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-emerald-800" />
                {t('contactPage.amaCard.cta')}
              </button>

              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-800 bg-emerald-900 px-4 py-3 text-xs leading-relaxed text-emerald-100">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{t('contactPage.amaCard.ussdNote')}</span>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
