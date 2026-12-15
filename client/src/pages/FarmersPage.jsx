import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Sprout,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import VillageCombobox from '../components/VillageCombobox.jsx';
import { formatLgaDisplayName, getVillagesForLga } from '../data/plateauVillages.js';
import {
  OFFICER_FIELD_LABELS,
  OFFICER_FIELD_ORDER,
  extractServerFieldErrors,
  focusFirstInvalidField,
  formatValidationBannerMessage,
  getRegistrationInputClass,
  hasImmediateInvalidInput,
  normalizePhoneForValidation,
  validateOfficerRegistrationField,
  validateOfficerRegistrationForm,
} from '../utils/farmerRegistrationValidation.js';

const INITIAL_REGISTER_FORM = {
  full_name: '',
  phone: '',
  gender: 'Not Specified',
  primary_crops: '',
  farm_size_hectares: '',
  farmer_group: '',
  is_wia_member: false,
  is_contact_farmer: false,
  zone_id: '',
  block_id: '',
  cell_id: '',
  village_id: '',
  village_name_text: '',
};

const OFFICER_REG_FIELD_IDS = {
  full_name: 'officer-reg-full-name',
  phone: 'officer-reg-phone',
  gender: 'officer-reg-gender',
  farm_size_hectares: 'officer-reg-farm-size',
  primary_crops: 'officer-reg-crops',
  farmer_group: 'officer-reg-group',
  zone_id: 'officer-reg-zone',
  block_id: 'officer-reg-block',
  cell_id: 'officer-reg-cell',
  village_id: 'officer-reg-village',
  village_name_text: 'officer-reg-village-text',
};

export default function FarmersPage({ initialStatusFilter = '' }) {
  const { user, hasRole } = useAuth();
  const isPm = hasRole('PM');
  const canVerify = hasRole('PM', 'ZONAL_SUPERVISOR');

  // Data state
  const [farmers, setFarmers] = useState([]);
  const [geo, setGeo] = useState({ zones: [], blocks: [], cells: [], villages: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [sourceFilter, setSourceFilter] = useState('');
  const [wiaOnly, setWiaOnly] = useState(false);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  // Register Modal state
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState(INITIAL_REGISTER_FORM);
  const [registerError, setRegisterError] = useState('');
  const [registerFieldErrors, setRegisterFieldErrors] = useState({});
  const [registerTouched, setRegisterTouched] = useState({});
  const [registerSubmitting, setRegisterSubmitting] = useState(false);

  // Verify Modal state
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyForm, setVerifyForm] = useState({
    verification_status: 'VERIFIED',
    verification_notes: '',
    block_id: '',
    cell_id: '',
    village_id: '',
    village_name_text: '',
  });
  const [verifyError, setVerifyError] = useState('');
  const [verifySubmitting, setVerifySubmitting] = useState(false);

  const loadGeography = useCallback(async () => {
    try {
      const data = await api.get('/geography/tree');
      setGeo({
        zones: data.zones || [],
        blocks: data.blocks || [],
        cells: data.cells || [],
        villages: data.villages || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load geography hierarchy');
    }
  }, []);

  const loadFarmers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        source: sourceFilter || undefined,
        wia: wiaOnly ? 'true' : undefined,
      };
      const data = await api.get('/farmers', params);
      setFarmers(data.farmers || []);
    } catch (err) {
      setError(err.message || 'Failed to load farmer registry');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter, wiaOnly]);

  useEffect(() => {
    loadGeography();
  }, [loadGeography]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFarmers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadFarmers]);

  // Open Register modal with locked defaults for non-PM users
  const openRegisterModal = () => {
    setRegisterError('');
    setRegisterFieldErrors({});
    setRegisterTouched({});
    setRegisterForm({
      ...INITIAL_REGISTER_FORM,
      zone_id: !isPm && user?.zone_id ? String(user.zone_id) : geo.zones[0] ? String(geo.zones[0].id) : '',
      block_id: user?.role === 'FIELD_OFFICER' && user?.block_id ? String(user.block_id) : '',
      cell_id: user?.role === 'FIELD_OFFICER' && user?.cell_id ? String(user.cell_id) : '',
    });
    setRegisterOpen(true);
  };

  // Cascading options for Register modal
  const regBlocks = useMemo(
    () => geo.blocks.filter((b) => String(b.zone_id) === String(registerForm.zone_id)),
    [geo.blocks, registerForm.zone_id],
  );
  const regCells = useMemo(
    () => geo.cells.filter((c) => String(c.block_id) === String(registerForm.block_id)),
    [geo.cells, registerForm.block_id],
  );
  const regVillages = useMemo(
    () => geo.villages.filter((v) => String(v.cell_id) === String(registerForm.cell_id)),
    [geo.villages, registerForm.cell_id],
  );

  const selectedOfficerBlock = useMemo(
    () => regBlocks.find((b) => String(b.id) === String(registerForm.block_id)) || null,
    [regBlocks, registerForm.block_id],
  );
  const selectedOfficerLgaName = selectedOfficerBlock?.lga || selectedOfficerBlock?.name || '';
  const selectedOfficerLgaLabel = selectedOfficerLgaName
    ? formatLgaDisplayName(selectedOfficerLgaName)
    : '';

  const officerVillageOptions = useMemo(() => {
    if (!selectedOfficerBlock) return [];
    const blockDbVillages = geo.villages
      .filter((v) => String(v.block_id) === String(selectedOfficerBlock.id))
      .map((v) => v.name);
    return getVillagesForLga(selectedOfficerLgaName, blockDbVillages);
  }, [selectedOfficerBlock, selectedOfficerLgaName, geo.villages]);

  const getOfficerValidationContext = (formSnapshot) => {
    const blocks = geo.blocks.filter((b) => String(b.zone_id) === String(formSnapshot.zone_id));
    const matchedBlock = blocks.find((b) => String(b.id) === String(formSnapshot.block_id)) || null;
    const blockDbVillages = matchedBlock
      ? geo.villages
          .filter((v) => String(v.block_id) === String(matchedBlock.id))
          .map((v) => v.name)
      : [];
    return {
      zones: geo.zones,
      blocks,
      cells: geo.cells.filter((c) => String(c.block_id) === String(formSnapshot.block_id)),
      villages: geo.villages.filter((v) => String(v.cell_id) === String(formSnapshot.cell_id)),
      selectedLgaName: matchedBlock?.lga || matchedBlock?.name || '',
      extraAllowedVillages: blockDbVillages,
    };
  };

  const validateRegisterField = (fieldName, formSnapshot, clearedFields = []) => {
    const message = validateOfficerRegistrationField(
      fieldName,
      formSnapshot,
      getOfficerValidationContext(formSnapshot),
    );
    setRegisterTouched((prev) => (prev[fieldName] ? prev : { ...prev, [fieldName]: true }));

    const nextErrors = { ...registerFieldErrors };
    for (const cleared of clearedFields) {
      delete nextErrors[cleared];
    }
    if (!message) {
      delete nextErrors[fieldName];
    } else {
      nextErrors[fieldName] = message;
    }
    setRegisterFieldErrors(nextErrors);

    if (registerError) {
      const remainingKeys = Object.keys(nextErrors);
      setRegisterError(
        remainingKeys.length === 0
          ? ''
          : formatValidationBannerMessage(nextErrors, OFFICER_FIELD_LABELS, OFFICER_FIELD_ORDER),
      );
    }
    return message;
  };

  const handleRegisterFieldChange = (fieldName, value) => {
    let nextForm;
    let clearedFields = [];
    if (fieldName === 'zone_id') {
      nextForm = {
        ...registerForm,
        zone_id: value,
        block_id: '',
        cell_id: '',
        village_id: '',
        village_name_text: '',
      };
      clearedFields = ['block_id', 'cell_id', 'village_id', 'village_name_text'];
    } else if (fieldName === 'block_id') {
      nextForm = { ...registerForm, block_id: value, cell_id: '', village_id: '' };
      clearedFields = ['cell_id', 'village_id'];
    } else if (fieldName === 'cell_id') {
      nextForm = { ...registerForm, cell_id: value, village_id: '' };
      clearedFields = ['village_id'];
    } else if (fieldName === 'village_id') {
      const selected = regVillages.find((v) => String(v.id) === value);
      nextForm = {
        ...registerForm,
        village_id: value,
        village_name_text: selected ? selected.name : registerForm.village_name_text,
      };
    } else {
      nextForm = { ...registerForm, [fieldName]: value };
    }

    setRegisterForm(nextForm);

    const context = getOfficerValidationContext(nextForm);

    if (fieldName === 'block_id') {
      const nextTouched = { ...registerTouched, block_id: true };
      const nextErrors = { ...registerFieldErrors };
      delete nextErrors.cell_id;
      delete nextErrors.village_id;

      const blockMsg = validateOfficerRegistrationField('block_id', nextForm, context);
      if (blockMsg) {
        nextErrors.block_id = blockMsg;
      } else {
        delete nextErrors.block_id;
      }

      if (nextForm.village_name_text.trim()) {
        nextTouched.village_name_text = true;
        const villageMsg = validateOfficerRegistrationField(
          'village_name_text',
          nextForm,
          context,
        );
        if (villageMsg) {
          nextErrors.village_name_text = villageMsg;
        } else {
          delete nextErrors.village_name_text;
        }
      } else {
        delete nextErrors.village_name_text;
      }

      setRegisterTouched(nextTouched);
      setRegisterFieldErrors(nextErrors);

      if (registerError) {
        const remainingKeys = Object.keys(nextErrors);
        setRegisterError(
          remainingKeys.length === 0
            ? ''
            : formatValidationBannerMessage(nextErrors, OFFICER_FIELD_LABELS, OFFICER_FIELD_ORDER),
        );
      }
      return;
    }

    const shouldValidateNow =
      Boolean(registerTouched[fieldName]) ||
      Boolean(registerFieldErrors[fieldName]) ||
      hasImmediateInvalidInput(fieldName, value, context);

    if (shouldValidateNow) {
      validateRegisterField(fieldName, nextForm, clearedFields);
    } else if (clearedFields.some((k) => registerFieldErrors[k])) {
      const nextErrors = { ...registerFieldErrors };
      for (const cleared of clearedFields) {
        delete nextErrors[cleared];
      }
      setRegisterFieldErrors(nextErrors);
    }

    if (
      fieldName === 'village_id' &&
      (registerTouched.village_name_text || registerFieldErrors.village_name_text)
    ) {
      validateRegisterField('village_name_text', nextForm);
    }
  };

  const getRegisterFieldError = (fieldName) =>
    registerTouched[fieldName] && registerFieldErrors[fieldName]
      ? registerFieldErrors[fieldName]
      : '';

  const getRegisterInputClass = (fieldName) =>
    getRegistrationInputClass(Boolean(getRegisterFieldError(fieldName)), 'mt-1');

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setRegisterError('');

    const allTouched = OFFICER_FIELD_ORDER.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setRegisterTouched(allTouched);

    const validationErrors = validateOfficerRegistrationForm(
      registerForm,
      getOfficerValidationContext(registerForm),
    );

    if (Object.keys(validationErrors).length > 0) {
      setRegisterFieldErrors(validationErrors);
      setRegisterError(
        formatValidationBannerMessage(
          validationErrors,
          OFFICER_FIELD_LABELS,
          OFFICER_FIELD_ORDER,
        ),
      );
      focusFirstInvalidField(validationErrors, OFFICER_REG_FIELD_IDS, OFFICER_FIELD_ORDER);
      return;
    }

    setRegisterFieldErrors({});
    setRegisterSubmitting(true);

    try {
      const payload = {
        full_name: registerForm.full_name.trim(),
        phone: normalizePhoneForValidation(registerForm.phone),
        gender: registerForm.gender,
        primary_crops: registerForm.primary_crops.trim(),
        farm_size_hectares:
          registerForm.farm_size_hectares === '' ? null : Number(registerForm.farm_size_hectares),
        farmer_group: registerForm.farmer_group.trim() || null,
        is_wia_member: Boolean(registerForm.is_wia_member),
        is_contact_farmer: Boolean(registerForm.is_contact_farmer),
        zone_id: registerForm.zone_id ? Number(registerForm.zone_id) : null,
        block_id: registerForm.block_id ? Number(registerForm.block_id) : null,
        cell_id: registerForm.cell_id ? Number(registerForm.cell_id) : null,
        village_id: registerForm.village_id ? Number(registerForm.village_id) : null,
        village_name_text: registerForm.village_name_text.trim() || null,
      };

      await api.post('/farmers', payload);
      setRegisterOpen(false);
      await loadFarmers();
    } catch (err) {
      const serverErrors = extractServerFieldErrors(err);
      if (Object.keys(serverErrors).length > 0) {
        setRegisterFieldErrors(serverErrors);
        setRegisterTouched((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(serverErrors)) {
            next[key] = true;
          }
          return next;
        });
        setRegisterError(
          formatValidationBannerMessage(
            serverErrors,
            OFFICER_FIELD_LABELS,
            OFFICER_FIELD_ORDER,
            err.message || 'Please correct the highlighted registration fields.',
          ),
        );
        focusFirstInvalidField(serverErrors, OFFICER_REG_FIELD_IDS, OFFICER_FIELD_ORDER);
      } else {
        setRegisterError(err.message || 'Could not register farmer');
      }
    } finally {
      setRegisterSubmitting(false);
    }
  };

  // Open Verify modal
  const openVerifyModal = (farmer) => {
    setVerifyError('');
    setVerifyTarget(farmer);
    setVerifyForm({
      verification_status: farmer.verification_status === 'REJECTED' ? 'REJECTED' : 'VERIFIED',
      verification_notes: farmer.verification_notes || '',
      block_id: farmer.block_id ? String(farmer.block_id) : '',
      cell_id: farmer.cell_id ? String(farmer.cell_id) : '',
      village_id: farmer.village_id ? String(farmer.village_id) : '',
      village_name_text: farmer.village_name_text || farmer.village_name || '',
    });
  };

  const verifyBlocks = useMemo(
    () =>
      verifyTarget
        ? geo.blocks.filter((b) => String(b.zone_id) === String(verifyTarget.zone_id))
        : [],
    [geo.blocks, verifyTarget],
  );
  const verifyCells = useMemo(
    () => geo.cells.filter((c) => String(c.block_id) === String(verifyForm.block_id)),
    [geo.cells, verifyForm.block_id],
  );
  const verifyVillages = useMemo(
    () => geo.villages.filter((v) => String(v.cell_id) === String(verifyForm.cell_id)),
    [geo.villages, verifyForm.cell_id],
  );

  const handleVerifySubmit = async (event) => {
    event.preventDefault();
    if (!verifyTarget) return;
    setVerifyError('');
    setVerifySubmitting(true);

    try {
      const payload = {
        verification_status: verifyForm.verification_status,
        verification_notes: verifyForm.verification_notes.trim() || null,
        block_id: verifyForm.block_id ? Number(verifyForm.block_id) : null,
        cell_id: verifyForm.cell_id ? Number(verifyForm.cell_id) : null,
        village_id: verifyForm.village_id ? Number(verifyForm.village_id) : null,
        village_name_text: verifyForm.village_name_text.trim() || null,
      };
      await api.patch(`/farmers/${verifyTarget.id}/verify`, payload);
      setVerifyTarget(null);
      await loadFarmers();
    } catch (err) {
      setVerifyError(err.message || 'Failed to update farmer verification');
    } finally {
      setVerifySubmitting(false);
    }
  };

  const zoneLocked = !isPm && Boolean(user?.zone_id);
  const blockLocked = user?.role === 'FIELD_OFFICER' && Boolean(user?.block_id);
  const cellLocked = user?.role === 'FIELD_OFFICER' && Boolean(user?.cell_id);

  return (
    <div className="space-y-5">
      {/* Header & Primary Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Farmer Registry</h2>
          <p className="text-sm text-slate-500">
            Officer-assisted and USSD-registered farmers scoped strictly to your operational
            territory.
          </p>
        </div>

        <button type="button" onClick={openRegisterModal} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          Register Farmer
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-[#E7E5DF] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, PADP code, phone, crop, or group..."
              className="input-field pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by verification status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field"
            >
              <option value="">All Statuses</option>
              <option value="VERIFIED">Verified</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by registration source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="input-field"
            >
              <option value="">All Sources</option>
              <option value="OFFICER_ASSISTED">Officer Assisted</option>
              <option value="WEB_PUBLIC">Web Registration</option>
              <option value="USSD">USSD Self-Signup</option>
            </select>
          </div>

          <div className="flex items-center md:col-span-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E7E5DF] bg-[#FAF9F5] px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={wiaOnly}
                onChange={(e) => setWiaOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-padp-700 focus:ring-padp-600"
              />
              <span>WIA Only</span>
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Registry Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E7E5DF] px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Users className="h-4 w-4 text-padp-700" />
            <span>
              {loading ? 'Loading farmers...' : `${farmers.length} farmer${farmers.length === 1 ? '' : 's'} shown`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E7E5DF] text-left text-sm">
            <thead className="bg-[#FAF9F5] text-sm font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Farmer</th>
                <th className="px-4 py-3">Geographic Hierarchy</th>
                <th className="px-4 py-3">Crops &amp; Profile</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                {canVerify && <th className="px-5 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5DF] bg-white">
              {loading ? (
                <tr>
                  <td colSpan={canVerify ? 6 : 5} className="px-5 py-10 text-center text-sm text-slate-500">
                    Fetching farmer records...
                  </td>
                </tr>
              ) : farmers.length === 0 ? (
                <tr>
                  <td colSpan={canVerify ? 6 : 5} className="px-5 py-10 text-center text-sm text-slate-500">
                    No farmers match the current filters in your operational scope.
                  </td>
                </tr>
              ) : (
                farmers.map((farmer) => {
                  const villageLabel = farmer.village_name || farmer.village_name_text;
                  const geoParts = [
                    farmer.zone_name,
                    farmer.block_name,
                    farmer.cell_name,
                    villageLabel,
                  ].filter(Boolean);

                  return (
                    <tr key={farmer.id} className="align-top hover:bg-[#FAF9F5]/80">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{farmer.full_name}</p>
                        <p className="mt-0.5 font-mono text-sm text-padp-700">
                          {farmer.farmer_code}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                          <Phone className="h-3 w-3" />
                          {farmer.phone}
                        </p>
                        {(farmer.is_wia_member || farmer.is_contact_farmer) && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {farmer.is_wia_member && (
                              <span className="inline-flex items-center rounded-full bg-fuchsia-50 px-2 py-0.5 text-[13px] font-semibold text-fuchsia-800 ring-1 ring-inset ring-fuchsia-600/20">
                                WIA Member
                              </span>
                            )}
                            {farmer.is_contact_farmer && (
                              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[13px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                                Contact Farmer
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-1.5 text-sm text-slate-700">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{geoParts.join(' › ')}</span>
                        </div>
                        {!farmer.block_id && (
                          <p className="mt-1 text-[13px] font-medium text-slate-600">
                            Block/Cell assignment pending
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-1.5 text-sm font-medium text-slate-800">
                          <Sprout className="mt-0.5 h-3.5 w-3.5 shrink-0 text-padp-600" />
                          <span>{farmer.primary_crops}</span>
                        </div>
                        {farmer.farmer_group && (
                          <p className="mt-1 text-sm text-slate-500">{farmer.farmer_group}</p>
                        )}
                        <p className="mt-0.5 text-sm text-slate-400">
                          {farmer.gender}
                          {farmer.farm_size_hectares !== null && farmer.farm_size_hectares !== undefined
                            ? ` • ${farmer.farm_size_hectares} ha`
                            : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge value={farmer.registration_source} />
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge value={farmer.verification_status} />
                        {farmer.verified_by_name && (
                          <p className="mt-1 text-[13px] text-slate-400">
                            by {farmer.verified_by_name}
                          </p>
                        )}
                      </td>

                      {canVerify && (
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openVerifyModal(farmer)}
                            className={
                              farmer.verification_status === 'PENDING'
                                ? 'btn-primary px-3 py-1.5 text-sm'
                                : 'btn-secondary px-3 py-1.5 text-sm'
                            }
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {farmer.verification_status === 'PENDING' ? 'Verify' : 'Review'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Officer-Assisted Registration Modal */}
      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register Farmer (Officer-Assisted)"
        subtitle={
          canVerify
            ? 'Registrations submitted by Supervisors or the Programme Manager are automatically verified.'
            : 'Registrations submitted by Field Officers enter the verification queue as PENDING.'
        }
      >
        <form noValidate onSubmit={handleRegisterSubmit} className="space-y-4">
          {registerError && (
            <div
              className="flex items-start gap-2.5 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{registerError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="officer-reg-full-name" className="block text-sm font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                id="officer-reg-full-name"
                type="text"
                required
                value={registerForm.full_name}
                onChange={(e) => handleRegisterFieldChange('full_name', e.target.value)}
                onBlur={() => validateRegisterField('full_name', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('full_name'))}
                aria-describedby={getRegisterFieldError('full_name') ? 'officer-reg-full-name-error' : undefined}
                placeholder="e.g. Ngo Talatu Dung"
                className={getRegisterInputClass('full_name')}
              />
              {getRegisterFieldError('full_name') && (
                <p id="officer-reg-full-name-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegisterFieldError('full_name')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="officer-reg-phone" className="block text-sm font-semibold text-slate-700">
                Phone Number * (Nigerian format)
              </label>
              <input
                id="officer-reg-phone"
                type="tel"
                required
                value={registerForm.phone}
                onChange={(e) => handleRegisterFieldChange('phone', e.target.value)}
                onBlur={() => validateRegisterField('phone', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('phone'))}
                aria-describedby={getRegisterFieldError('phone') ? 'officer-reg-phone-error' : undefined}
                placeholder="08031234567 or +2348031234567"
                className={getRegisterInputClass('phone')}
              />
              {getRegisterFieldError('phone') && (
                <p id="officer-reg-phone-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegisterFieldError('phone')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="officer-reg-gender" className="block text-sm font-semibold text-slate-700">
                Gender
              </label>
              <select
                id="officer-reg-gender"
                value={registerForm.gender}
                onChange={(e) => handleRegisterFieldChange('gender', e.target.value)}
                onBlur={() => validateRegisterField('gender', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('gender'))}
                aria-describedby={getRegisterFieldError('gender') ? 'officer-reg-gender-error' : undefined}
                className={getRegisterInputClass('gender')}
              >
                <option value="Not Specified">Not Specified</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
              {getRegisterFieldError('gender') && (
                <p id="officer-reg-gender-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegisterFieldError('gender')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="officer-reg-farm-size" className="block text-sm font-semibold text-slate-700">
                Farm Size (Hectares)
              </label>
              <input
                id="officer-reg-farm-size"
                type="number"
                step="0.05"
                min="0.05"
                max="10000"
                value={registerForm.farm_size_hectares}
                onChange={(e) => handleRegisterFieldChange('farm_size_hectares', e.target.value)}
                onBlur={() => validateRegisterField('farm_size_hectares', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('farm_size_hectares'))}
                aria-describedby={
                  getRegisterFieldError('farm_size_hectares') ? 'officer-reg-farm-size-error' : undefined
                }
                placeholder="e.g. 2.5"
                className={getRegisterInputClass('farm_size_hectares')}
              />
              {getRegisterFieldError('farm_size_hectares') && (
                <p id="officer-reg-farm-size-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegisterFieldError('farm_size_hectares')}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="officer-reg-crops" className="block text-sm font-semibold text-slate-700">
                Primary Crops *
              </label>
              <input
                id="officer-reg-crops"
                type="text"
                required
                value={registerForm.primary_crops}
                onChange={(e) => handleRegisterFieldChange('primary_crops', e.target.value)}
                onBlur={() => validateRegisterField('primary_crops', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('primary_crops'))}
                aria-describedby={getRegisterFieldError('primary_crops') ? 'officer-reg-crops-error' : undefined}
                placeholder="e.g. Irish Potato, Maize, Acha, Vegetables"
                className={getRegisterInputClass('primary_crops')}
              />
              {getRegisterFieldError('primary_crops') && (
                <p id="officer-reg-crops-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegisterFieldError('primary_crops')}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="officer-reg-group" className="block text-sm font-semibold text-slate-700">
                Farmer Group / Cooperative
              </label>
              <input
                id="officer-reg-group"
                type="text"
                value={registerForm.farmer_group}
                onChange={(e) => handleRegisterFieldChange('farmer_group', e.target.value)}
                onBlur={() => validateRegisterField('farmer_group', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('farmer_group'))}
                aria-describedby={getRegisterFieldError('farmer_group') ? 'officer-reg-group-error' : undefined}
                placeholder="e.g. Heipang Women Potato Growers"
                className={getRegisterInputClass('farmer_group')}
              />
              {getRegisterFieldError('farmer_group') && (
                <p id="officer-reg-group-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                  {getRegisterFieldError('farmer_group')}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] px-4 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={registerForm.is_wia_member}
                onChange={(e) =>
                  setRegisterForm((f) => ({ ...f, is_wia_member: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-padp-700 focus:ring-padp-600"
              />
              Women in Agriculture (WIA) Member
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={registerForm.is_contact_farmer}
                onChange={(e) =>
                  setRegisterForm((f) => ({ ...f, is_contact_farmer: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-padp-700 focus:ring-padp-600"
              />
              Contact Farmer
            </label>
          </div>

          {/* Cascading Geography */}
          <div className="rounded-xl border border-[#E7E5DF] p-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              PADP Geographic Assignment
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="officer-reg-zone" className="block text-sm font-semibold text-slate-700">
                  Zone *
                </label>
                <select
                  id="officer-reg-zone"
                  required
                  disabled={zoneLocked}
                  value={registerForm.zone_id}
                  onChange={(e) => handleRegisterFieldChange('zone_id', e.target.value)}
                  onBlur={() => validateRegisterField('zone_id', registerForm)}
                  aria-invalid={Boolean(getRegisterFieldError('zone_id'))}
                  aria-describedby={getRegisterFieldError('zone_id') ? 'officer-reg-zone-error' : undefined}
                  className={getRegisterInputClass('zone_id')}
                >
                  <option value="">Select zone</option>
                  {geo.zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                {getRegisterFieldError('zone_id') && (
                  <p id="officer-reg-zone-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegisterFieldError('zone_id')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="officer-reg-block" className="block text-sm font-semibold text-slate-700">
                  Block
                </label>
                <select
                  id="officer-reg-block"
                  disabled={blockLocked || !registerForm.zone_id}
                  value={registerForm.block_id}
                  onChange={(e) => handleRegisterFieldChange('block_id', e.target.value)}
                  onBlur={() => validateRegisterField('block_id', registerForm)}
                  aria-invalid={Boolean(getRegisterFieldError('block_id'))}
                  aria-describedby={getRegisterFieldError('block_id') ? 'officer-reg-block-error' : undefined}
                  className={getRegisterInputClass('block_id')}
                >
                  <option value="">Select block</option>
                  {regBlocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                {getRegisterFieldError('block_id') && (
                  <p id="officer-reg-block-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegisterFieldError('block_id')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="officer-reg-cell" className="block text-sm font-semibold text-slate-700">
                  Cell
                </label>
                <select
                  id="officer-reg-cell"
                  disabled={cellLocked || !registerForm.block_id}
                  value={registerForm.cell_id}
                  onChange={(e) => handleRegisterFieldChange('cell_id', e.target.value)}
                  onBlur={() => validateRegisterField('cell_id', registerForm)}
                  aria-invalid={Boolean(getRegisterFieldError('cell_id'))}
                  aria-describedby={getRegisterFieldError('cell_id') ? 'officer-reg-cell-error' : undefined}
                  className={getRegisterInputClass('cell_id')}
                >
                  <option value="">Select cell</option>
                  {regCells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {getRegisterFieldError('cell_id') && (
                  <p id="officer-reg-cell-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegisterFieldError('cell_id')}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="officer-reg-village" className="block text-sm font-semibold text-slate-700">
                  Village
                </label>
                <select
                  id="officer-reg-village"
                  disabled={!registerForm.cell_id}
                  value={registerForm.village_id}
                  onChange={(e) => handleRegisterFieldChange('village_id', e.target.value)}
                  onBlur={() => validateRegisterField('village_id', registerForm)}
                  aria-invalid={Boolean(getRegisterFieldError('village_id'))}
                  aria-describedby={
                    getRegisterFieldError('village_id') ? 'officer-reg-village-error' : undefined
                  }
                  className={getRegisterInputClass('village_id')}
                >
                  <option value="">Select village</option>
                  {regVillages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                {getRegisterFieldError('village_id') && (
                  <p id="officer-reg-village-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {getRegisterFieldError('village_id')}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="officer-reg-village-text" className="block text-sm font-semibold text-slate-700">
                  Community / Village Name (LGA-Scoped Search)
                </label>
                <VillageCombobox
                  id="officer-reg-village-text"
                  disabled={!registerForm.block_id}
                  value={registerForm.village_name_text}
                  onChange={(val) => handleRegisterFieldChange('village_name_text', val)}
                  onBlur={() => validateRegisterField('village_name_text', registerForm)}
                  options={officerVillageOptions}
                  lgaLabel={selectedOfficerLgaLabel}
                  disabledPlaceholder="Select an LGA / Block first"
                  placeholder={
                    selectedOfficerLgaLabel
                      ? `Search or select community in ${selectedOfficerLgaLabel}`
                      : 'Search or select village / community'
                  }
                  isInvalid={Boolean(getRegisterFieldError('village_name_text'))}
                  errorId="officer-reg-village-text-error"
                  marginClass="mt-1"
                />
                {getRegisterFieldError('village_name_text') && (
                  <p
                    id="officer-reg-village-text-error"
                    className="mt-1.5 text-xs font-medium text-red-600"
                    role="alert"
                  >
                    {getRegisterFieldError('village_name_text')}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4">
            <button
              type="button"
              onClick={() => setRegisterOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={registerSubmitting} className="btn-primary">
              {registerSubmitting ? 'Saving...' : 'Register Farmer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Verify & Assign Geography Modal */}
      <Modal
        isOpen={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title="Verify Farmer & Assign Geography"
        subtitle={
          verifyTarget
            ? `${verifyTarget.full_name} (${verifyTarget.farmer_code}) • ${verifyTarget.zone_name}`
            : ''
        }
      >
        {verifyTarget && (
          <form onSubmit={handleVerifySubmit} className="space-y-4">
            {verifyError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{verifyError}</span>
              </div>
            )}

            <div className="rounded-xl border border-[#E7E5DF] bg-[#FAF9F5] p-4 text-sm text-slate-600">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{verifyTarget.phone}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge value={verifyTarget.registration_source} />
                  <StatusBadge value={verifyTarget.verification_status} />
                </div>
              </div>
              <p className="mt-2">
                <strong>Primary Crops:</strong> {verifyTarget.primary_crops}
              </p>
              {verifyTarget.village_name_text && (
                <p className="mt-1">
                  <strong>Reported Community:</strong> {verifyTarget.village_name_text}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">Block</label>
                <select
                  value={verifyForm.block_id}
                  onChange={(e) =>
                    setVerifyForm((f) => ({
                      ...f,
                      block_id: e.target.value,
                      cell_id: '',
                      village_id: '',
                    }))
                  }
                  className="input-field mt-1"
                >
                  <option value="">Unassigned</option>
                  {verifyBlocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Cell</label>
                <select
                  disabled={!verifyForm.block_id}
                  value={verifyForm.cell_id}
                  onChange={(e) =>
                    setVerifyForm((f) => ({
                      ...f,
                      cell_id: e.target.value,
                      village_id: '',
                    }))
                  }
                  className="input-field mt-1"
                >
                  <option value="">Unassigned</option>
                  {verifyCells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Village</label>
                <select
                  disabled={!verifyForm.cell_id}
                  value={verifyForm.village_id}
                  onChange={(e) => {
                    const selected = verifyVillages.find((v) => String(v.id) === e.target.value);
                    setVerifyForm((f) => ({
                      ...f,
                      village_id: e.target.value,
                      village_name_text: selected ? selected.name : f.village_name_text,
                    }));
                  }}
                  className="input-field mt-1"
                >
                  <option value="">Unassigned</option>
                  {verifyVillages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Verification Decision *
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setVerifyForm((f) => ({ ...f, verification_status: 'VERIFIED' }))
                  }
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    verifyForm.verification_status === 'VERIFIED'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/20'
                      : 'border-[#E7E5DF] bg-white text-slate-600 hover:bg-[#FAF9F5]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve (VERIFIED)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setVerifyForm((f) => ({ ...f, verification_status: 'REJECTED' }))
                  }
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    verifyForm.verification_status === 'REJECTED'
                      ? 'border-rose-600 bg-rose-50 text-rose-800 ring-2 ring-rose-600/20'
                      : 'border-[#E7E5DF] bg-white text-slate-600 hover:bg-[#FAF9F5]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Reject (REJECTED)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Verification Notes
              </label>
              <textarea
                rows={3}
                value={verifyForm.verification_notes}
                onChange={(e) =>
                  setVerifyForm((f) => ({ ...f, verification_notes: e.target.value }))
                }
                placeholder="Document field confirmation or reason for rejection..."
                className="input-field mt-1"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E7E5DF] pt-4">
              <button
                type="button"
                onClick={() => setVerifyTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={verifySubmitting} className="btn-primary">
                {verifySubmitting ? 'Saving...' : 'Save Decision'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
