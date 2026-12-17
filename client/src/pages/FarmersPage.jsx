import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cleanZoneName as cleanZone, formatTerritoryBadge } from '../utils/roles.js';
import Modal from '../components/Modal.jsx';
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
import {
  formatAlreadyRegisteredNotice,
  isAlreadyRegisteredError,
} from '../lib/farmerNormalization';
import {
  createClientUuid,
  enqueueRecord,
  getOfflineReference,
  getPendingFarmerRegistrations,
} from '../lib/offlineSync';

const INITIAL_REGISTER_FORM = {
  full_name: '',
  phone: '',
  gender: '',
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

function cleanZoneName(name) {
  if (!name) return '';
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

function getFarmerInitials(fullName) {
  const cleaned = String(fullName || '')
    .replace(/\b(dr|engr|hajiya|alhaji|mallam|mr|mrs|ms|prof|chief|ngo)\.?\s+/gi, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatSourceShort(source) {
  const key = String(source || '').toUpperCase();
  if (key === 'WEB_PUBLIC') return 'Web';
  if (key === 'USSD') return 'USSD';
  if (key === 'OFFICER_ASSISTED') return 'Officer';
  return source || 'Officer';
}

function formatSourceLong(source) {
  const key = String(source || '').toUpperCase();
  if (key === 'WEB_PUBLIC') return 'Web Registration';
  if (key === 'USSD') return 'USSD Self-Signup';
  if (key === 'OFFICER_ASSISTED') return 'Officer Assisted';
  return source || 'Officer Assisted';
}

function formatTimestamp(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function FarmersPage({ initialStatusFilter = '' }) {
  const { user, roleLevel, hasLevel } = useAuth();
  const isPm = hasLevel(1);
  const isBlockSupervisor = roleLevel === 3;
  const canVerify = hasLevel(1, 2, 3);

  // Data state
  const [farmers, setFarmers] = useState([]);
  const [geo, setGeo] = useState({ zones: [], blocks: [], cells: [], villages: [] });
  const [pendingFarmerRegistrations, setPendingFarmerRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [zoneFilter, setZoneFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [wiaOnly, setWiaOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersPopoverRef = useRef(null);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  // Close Filters popover on outside click or Escape
  useEffect(() => {
    if (!filtersOpen) return undefined;
    const onPointerDown = (event) => {
      if (filtersPopoverRef.current && !filtersPopoverRef.current.contains(event.target)) {
        setFiltersOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setFiltersOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [filtersOpen]);

  // Register Modal state
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState(INITIAL_REGISTER_FORM);
  const [registerError, setRegisterError] = useState('');
  const [registerNotice, setRegisterNotice] = useState('');
  const [registerFieldErrors, setRegisterFieldErrors] = useState({});
  const [registerTouched, setRegisterTouched] = useState({});
  const [registerSubmitting, setRegisterSubmitting] = useState(false);

  // Slide-Over Farmer Detail & Verification Drawer state
  const [selectedFarmer, setSelectedFarmer] = useState(null);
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

  // Escape & body scroll lock for slide-over drawer
  useEffect(() => {
    if (!selectedFarmer) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedFarmer(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [selectedFarmer]);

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

  // Fetch all farmers matching search, zone, source, and WIA so segmented status tab counts stay accurate
  const loadFarmers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        search: search.trim() || undefined,
        zone_id: isPm && zoneFilter ? zoneFilter : undefined,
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
  }, [search, isPm, zoneFilter, sourceFilter, wiaOnly]);

  useEffect(() => {
    loadGeography();
  }, [loadGeography]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFarmers();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadFarmers]);

  useEffect(() => {
    let active = true;
    const loadPendingRegistrations = async () => {
      try {
        const records = await getPendingFarmerRegistrations();
        if (active) {
          setPendingFarmerRegistrations(records);
        }
      } catch {
        // Keep the registry usable if IndexedDB is unavailable.
      }
    };
    loadPendingRegistrations();
    const handleSyncUpdated = () => {
      loadPendingRegistrations();
    };
    window.addEventListener('padp:sync-updated', handleSyncUpdated);
    return () => {
      active = false;
      window.removeEventListener('padp:sync-updated', handleSyncUpdated);
    };
  }, []);

  const blockById = useMemo(() => {
    const map = new Map();
    for (const block of geo.blocks) {
      map.set(String(block.id), block);
    }
    return map;
  }, [geo.blocks]);

  const statusCounts = useMemo(() => {
    let pending = 0;
    let verified = 0;
    for (const farmer of farmers) {
      const s = String(farmer.verification_status || '').toUpperCase();
      if (s === 'PENDING') pending += 1;
      else if (s === 'VERIFIED') verified += 1;
    }
    return {
      total: farmers.length,
      pending,
      verified,
    };
  }, [farmers]);

  const pendingFarmerCards = useMemo(
    () =>
      pendingFarmerRegistrations.map((record) => {
        const payload = record.payload || {};
        const zone = geo.zones.find((z) => String(z.id) === String(payload.zone_id));
        const block = geo.blocks.find((b) => String(b.id) === String(payload.block_id));
        return {
          id: `offline-${record.id}`,
          farmer_code: getOfflineReference(record),
          full_name: payload.full_name || 'Pending offline farmer',
          phone: payload.phone_number || payload.phone || '',
          gender: payload.gender || 'Not Specified',
          zone_id: payload.zone_id ?? null,
          zone_name: zone?.name || '',
          block_id: payload.block_id ?? null,
          block_name: block?.name || '',
          cell_id: payload.cell_id ?? null,
          village_name_text: payload.village_name || payload.village_name_text || '',
          primary_crops: payload.primary_crop || payload.primary_crops || '',
          farm_size_hectares: payload.farm_size_hectares ?? null,
          farmer_group: payload.farmer_group || null,
          is_wia_member: Boolean(payload.is_wia_member),
          registration_source: payload.registration_source || 'OFFICER_ASSISTED',
          verification_status: 'PENDING_SYNC',
          isPendingSync: true,
        };
      }),
    [pendingFarmerRegistrations, geo.zones, geo.blocks],
  );

  const displayedFarmers = useMemo(() => {
    const syncedFarmers = !statusFilter
      ? farmers
      : farmers.filter(
          (farmer) => String(farmer.verification_status || '').toUpperCase() === statusFilter,
        );
    return [...pendingFarmerCards, ...syncedFarmers];
  }, [farmers, statusFilter, pendingFarmerCards]);

  const activeExtraFilterCount = (sourceFilter ? 1 : 0) + (wiaOnly ? 1 : 0);

  const territoryPillLabel = useMemo(() => formatTerritoryBadge(user), [user]);

  // Open Register modal with locked defaults for non-Level-1 users
  const openRegisterModal = () => {
    setRegisterError('');
    setRegisterNotice('');
    setRegisterFieldErrors({});
    setRegisterTouched({});
    setRegisterForm({
      ...INITIAL_REGISTER_FORM,
      zone_id: !isPm && user?.zone_id ? String(user.zone_id) : geo.zones[0] ? String(geo.zones[0].id) : '',
      block_id: hasLevel(3, 4) && user?.block_id ? String(user.block_id) : '',
      cell_id: hasLevel(4) && user?.cell_id ? String(user.cell_id) : '',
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
    setRegisterNotice('');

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
    const clientUuid = createClientUuid();
    const capturedAt = new Date().toISOString();

    const isConnectivityFailure = (err) =>
      Boolean(
        err &&
          (err.isNetworkError ||
            err.name === 'TypeError' ||
            /failed to fetch|networkerror|network request failed/i.test(err.message || '')),
      );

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

      const selectedVillage = geo.villages.find(
        (v) => String(v.id) === String(payload.village_id),
      );
      const villageName = payload.village_name_text || selectedVillage?.name || '';
      const staffMetadata = {
        staff_id: user?.id ?? null,
        staff_name: user?.full_name ?? null,
        staff_role: user?.role ?? null,
        staff_email: user?.email ?? null,
        zone_id: user?.zone_id ?? null,
        block_id: user?.block_id ?? null,
        cell_id: user?.cell_id ?? null,
      };
      const offlinePayload = {
        ...payload,
        phone_number: payload.phone,
        village_name: villageName,
        primary_crop: payload.primary_crops,
        zone_id: payload.zone_id ?? user?.zone_id ?? null,
        block_id: payload.block_id ?? user?.block_id ?? null,
        cell_id: payload.cell_id ?? user?.cell_id ?? null,
        consent_given: true,
        registration_source: 'OFFICER_ASSISTED',
        staff_id: user?.id ?? null,
        staff_metadata: staffMetadata,
        client_uuid: clientUuid,
        captured_at: capturedAt,
      };

      const queueOfflineRegistration = async () => {
        let record;
        try {
          record = await enqueueRecord('farmer_registration', offlinePayload, {
            id: clientUuid,
            capturedAt,
          });
        } catch (queueErr) {
          if (queueErr?.code === 'DUPLICATE_OFFLINE_QUEUE') {
            setRegisterError(
              'Already saved in your offline queue: this farmer registration is already waiting to sync from this device.',
            );
            return;
          }
          throw queueErr;
        }
        setRegisterOpen(false);
        setRegisterNotice(
          `Farmer registration saved offline on this device (${getOfflineReference(record)}). It will sync automatically when internet returns.`,
        );
        setRegisterError('');
      };

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await queueOfflineRegistration();
        return;
      }

      await api.post('/farmers', {
        ...payload,
        client_uuid: clientUuid,
        captured_at: capturedAt,
      });
      setRegisterOpen(false);
      await loadFarmers();
    } catch (err) {
      if (isAlreadyRegisteredError(err)) {
        setRegisterFieldErrors({});
        setRegisterError(formatAlreadyRegisteredNotice(err));
        return;
      }

      if (isConnectivityFailure(err)) {
        try {
          await queueOfflineRegistration();
        } catch (queueErr) {
          setRegisterError(queueErr.message || 'Could not save farmer registration offline');
        }
        return;
      }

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

  // Open slide-over detail & verification drawer
  const openFarmerDrawer = (farmer) => {
    setVerifyError('');
    setSelectedFarmer(farmer);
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
      selectedFarmer
        ? geo.blocks.filter((b) => String(b.zone_id) === String(selectedFarmer.zone_id))
        : [],
    [geo.blocks, selectedFarmer],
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
    if (!selectedFarmer || !canVerify) return;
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
      await api.patch(`/farmers/${selectedFarmer.id}/verify`, payload);
      setSelectedFarmer(null);
      await loadFarmers();
    } catch (err) {
      setVerifyError(err.message || 'Failed to update farmer verification');
    } finally {
      setVerifySubmitting(false);
    }
  };

  const zoneLocked = !isPm && Boolean(user?.zone_id);
  const blockLocked = hasLevel(3, 4) && Boolean(user?.block_id);
  const cellLocked = hasLevel(4) && Boolean(user?.cell_id);

  const getFarmerLga = (farmer) => {
    const matchedBlock = farmer.block_id ? blockById.get(String(farmer.block_id)) : null;
    if (matchedBlock?.lga) return matchedBlock.lga;
    if (farmer.block_name) return farmer.block_name;
    if (farmer.village_name || farmer.village_name_text) {
      return farmer.village_name || farmer.village_name_text;
    }
    return '';
  };

  const getStatusPill = (status) => {
    const key = String(status || '').toUpperCase();
    if (key === 'VERIFIED') {
      return {
        label: 'Verified',
        className: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
      };
    }
    if (key === 'REJECTED') {
      return {
        label: 'Rejected',
        className: 'bg-rose-50 text-rose-700 border border-rose-200',
      };
    }
    if (key === 'PENDING_SYNC') {
      return {
        label: 'Pending Sync',
        className: 'bg-stone-100 text-slate-700 border border-slate-200',
      };
    }
    return {
      label: 'Pending',
      className: 'bg-stone-100 text-slate-700 border border-slate-200',
    };
  };

  const statusTabs = [
    { id: '', label: `All (${statusCounts.total})` },
    { id: 'PENDING', label: `Pending (${statusCounts.pending})` },
    { id: 'VERIFIED', label: `Verified (${statusCounts.verified})` },
  ];

  return (
    <div className="bg-stone-50">
      {/* SINGLE-ROW CANVAS TOOLBAR (NO OUTER WHITE BOX, NO DUPLICATE HEADING) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left Segmented Status Tabs */}
        <div
          className="inline-flex items-center rounded-xl border border-slate-200/80 bg-white p-1 text-xs font-semibold"
          role="tablist"
          aria-label="Filter farmers by verification status"
        >
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id || 'all'}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Compact Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search farmer, code, or crop..."
              className="w-56 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 sm:w-64"
            />
          </div>

          {/* Role-Scoped Territory Control */}
          {isPm ? (
            <select
              aria-label="Filter farmers by agricultural zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
            >
              <option value="">All Zones</option>
              {geo.zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {cleanZoneName(zone.name)}
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
              {territoryPillLabel}
            </span>
          )}

          {/* Secondary Filters Popover */}
          <div ref={filtersPopoverRef} className="relative">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100/70"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <span>Filters</span>
              {activeExtraFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-700 px-1 text-[10px] font-bold text-white">
                  {activeExtraFilterCount}
                </span>
              )}
            </button>

            {filtersOpen && (
              <div className="absolute right-0 z-30 mt-2 w-64 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
                <div>
                  <label
                    htmlFor="farmers-source-filter"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Source
                  </label>
                  <select
                    id="farmers-source-filter"
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-stone-50 px-3 py-2 text-sm font-medium text-slate-800 hover:border-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-0"
                  >
                    <option value="">All Sources</option>
                    <option value="WEB_PUBLIC">Web Registration</option>
                    <option value="OFFICER_ASSISTED">Officer Assisted</option>
                    <option value="USSD">USSD</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-stone-50 px-3.5 py-2.5 text-sm font-medium text-slate-700">
                  <span>WIA Only</span>
                  <input
                    type="checkbox"
                    checked={wiaOnly}
                    onChange={(e) => setWiaOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
                  />
                </label>

                {activeExtraFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceFilter('');
                      setWiaOnly(false);
                    }}
                    className="w-full rounded-xl bg-stone-100 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-200"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={openRegisterModal}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Register Farmer</span>
          </button>
        </div>
      </div>

      {registerNotice && (
        <div
          className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{registerNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setRegisterNotice('')}
            className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* AIRY INDIVIDUAL FARMER ROW CARDS (NO TABLE HEADERS, NO DIVIDER LINES) */}
      <div className="mt-5 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3.5 sm:w-[36%]">
                <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-stone-100" />
                <div className="space-y-2">
                  <div className="h-4 w-36 animate-pulse rounded bg-stone-200" />
                  <div className="h-3 w-28 animate-pulse rounded bg-stone-100" />
                </div>
              </div>
              <div className="space-y-2 sm:w-[38%]">
                <div className="h-4 w-44 animate-pulse rounded bg-stone-100" />
                <div className="h-3 w-36 animate-pulse rounded bg-stone-100" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-7 w-20 animate-pulse rounded-full bg-stone-100" />
                <div className="h-8 w-20 animate-pulse rounded-xl bg-stone-100" />
              </div>
            </div>
          ))
        ) : displayedFarmers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              No farmers match the current filters in your operational scope.
            </p>
            {(search || statusFilter || zoneFilter || activeExtraFilterCount > 0) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setZoneFilter('');
                  setSourceFilter('');
                  setWiaOnly(false);
                }}
                className="mt-4 rounded-xl border border-slate-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          displayedFarmers.map((farmer, idx) => {
            const initials = getFarmerInitials(farmer.full_name);
            const avatarTone =
              idx % 2 === 0 ? 'bg-stone-100 text-slate-700' : 'bg-emerald-50 text-emerald-700';
            const zoneLabel = cleanZoneName(farmer.zone_name);
            const lgaLabel = getFarmerLga(farmer);
            const statusPill = getStatusPill(farmer.verification_status);
            const isPending = String(farmer.verification_status || '').toUpperCase() === 'PENDING';
            const clusterOrSize = farmer.farmer_group
              ? farmer.farmer_group
              : farmer.farm_size_hectares !== null && farmer.farm_size_hectares !== undefined
                ? `${farmer.farm_size_hectares} ha`
                : farmer.gender && farmer.gender !== 'Not Specified'
                  ? farmer.gender
                  : '';

            return (
              <article
                key={farmer.id}
                role="button"
                tabIndex={0}
                onClick={() => openFarmerDrawer(farmer)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openFarmerDrawer(farmer);
                  }
                }}
                className="flex cursor-pointer flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 transition-colors hover:border-emerald-300/80 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 sm:flex-row sm:items-center"
              >
                {/* Left Identity */}
                <div className="flex min-w-0 items-center gap-3.5 sm:w-[36%]">
                  <span
                    aria-hidden="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarTone}`}
                  >
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{farmer.full_name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-600">
                        {farmer.farmer_code}
                      </span>{' '}
                      • {formatSourceShort(farmer.registration_source)}
                      {farmer.is_wia_member ? ' • WIA' : ''}
                    </p>
                  </div>
                </div>

                {/* Middle Territory & Crop Summary */}
                <div className="min-w-0 sm:w-[38%]">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {zoneLabel}
                    {lgaLabel ? ` • ${lgaLabel}` : ''}
                    {!farmer.block_id && (
                      <span className="ml-1.5 text-xs font-normal text-slate-400">
                        (Block/Cell unassigned)
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {farmer.primary_crops || 'Crops not listed'}
                    {clusterOrSize ? ` • ${clusterOrSize}` : ''}
                  </p>
                </div>

                {/* Right Status & Role-Scoped Action */}
                <div className="flex shrink-0 items-center justify-end gap-3">
                  {!canVerify && isPending ? (
                    <span className="rounded-full border border-slate-200 bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      Awaiting Block Verification
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPill.className}`}
                    >
                      {statusPill.label}
                    </span>
                  )}

                  {canVerify ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openFarmerDrawer(farmer);
                      }}
                      className={
                        isPending
                          ? 'rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800'
                          : 'rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50'
                      }
                    >
                      {isPending ? 'Verify' : 'Review'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openFarmerDrawer(farmer);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50"
                    >
                      View
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Officer-Assisted Registration Modal */}
      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register Farmer (Officer-Assisted)"
        subtitle={
          canVerify
            ? 'Registrations submitted by Block Supervisors, Zonal Managers, or HQ Admins are verified upon submission.'
            : 'Registrations submitted by VEAs enter the Block verification queue as PENDING.'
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
                Gender *
              </label>
              <select
                id="officer-reg-gender"
                required
                value={registerForm.gender}
                onChange={(e) => handleRegisterFieldChange('gender', e.target.value)}
                onBlur={() => validateRegisterField('gender', registerForm)}
                aria-invalid={Boolean(getRegisterFieldError('gender'))}
                aria-describedby={getRegisterFieldError('gender') ? 'officer-reg-gender-error' : undefined}
                className={getRegisterInputClass('gender')}
              >
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Prefer not to say">Prefer not to say</option>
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

          <div className="flex flex-wrap gap-5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={registerForm.is_wia_member}
                onChange={(e) =>
                  setRegisterForm((f) => ({ ...f, is_wia_member: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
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
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
              />
              Contact Farmer
            </label>
          </div>

          {/* Cascading Geography */}
          <div className="rounded-xl border border-stone-200 p-4">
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
                      {cleanZoneName(z.name)}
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

      {/* SLIDE-OVER FARMER DETAIL & VERIFICATION DRAWER (ZERO HORIZONTAL DIVIDERS) */}
      {selectedFarmer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="farmer-drawer-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedFarmer(null);
            }
          }}
        >
          <aside className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            {/* Solid Dark Emerald Drawer Header */}
            <div className="flex items-start justify-between gap-4 bg-emerald-700 px-6 py-5 text-white">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                  {getFarmerInitials(selectedFarmer.full_name)}
                </span>
                <div className="min-w-0">
                  <h2 id="farmer-drawer-title" className="truncate text-lg font-bold text-white">
                    {selectedFarmer.full_name}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-emerald-200">
                    {selectedFarmer.farmer_code} • {formatSourceLong(selectedFarmer.registration_source)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedFarmer(null)}
                aria-label="Close farmer details"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-emerald-100 transition-colors hover:bg-emerald-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Status & Membership Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const pill = getStatusPill(selectedFarmer.verification_status);
                  return (
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pill.className}`}>
                      {pill.label}
                    </span>
                  );
                })()}
                {selectedFarmer.is_wia_member && (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                    WIA Member
                  </span>
                )}
                {selectedFarmer.is_contact_farmer && (
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
                    Contact Farmer
                  </span>
                )}
              </div>

              {/* Contact, Geography & Farm Profile Card */}
              <div className="space-y-3.5 rounded-2xl bg-stone-50 p-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Phone Number
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">{selectedFarmer.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Geographic Hierarchy
                    </p>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {[
                        cleanZoneName(selectedFarmer.zone_name),
                        getFarmerLga(selectedFarmer) &&
                        getFarmerLga(selectedFarmer) !== selectedFarmer.block_name
                          ? `${getFarmerLga(selectedFarmer)} LGA`
                          : null,
                        selectedFarmer.block_name,
                        selectedFarmer.cell_name,
                        selectedFarmer.village_name || selectedFarmer.village_name_text,
                      ]
                        .filter(Boolean)
                        .join(' › ')}
                    </p>
                    {!selectedFarmer.block_id && (
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Block/Cell assignment pending supervisor review
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Primary Crops &amp; Farm Profile
                    </p>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {selectedFarmer.primary_crops || 'Not specified'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Gender: <strong className="text-slate-800">{selectedFarmer.gender || 'Not Specified'}</strong>
                      {' • '}
                      Farm Size:{' '}
                      <strong className="text-slate-800">
                        {selectedFarmer.farm_size_hectares !== null &&
                        selectedFarmer.farm_size_hectares !== undefined
                          ? `${selectedFarmer.farm_size_hectares} ha`
                          : 'Not specified'}
                      </strong>
                    </p>
                    {selectedFarmer.farmer_group && (
                      <p className="mt-1 text-xs text-slate-600">
                        Cluster / Cooperative:{' '}
                        <strong className="text-slate-800">{selectedFarmer.farmer_group}</strong>
                      </p>
                    )}
                  </div>
                </div>

                {(selectedFarmer.verified_by_name || selectedFarmer.verified_at) && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-white p-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <div className="text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">
                        Verified by {selectedFarmer.verified_by_name || 'PADP Supervisor'}
                      </p>
                      {selectedFarmer.verified_at && (
                        <p className="mt-0.5 text-slate-500">
                          {formatTimestamp(selectedFarmer.verified_at)}
                        </p>
                      )}
                      {selectedFarmer.verification_notes && (
                        <p className="mt-1.5 text-slate-700">{selectedFarmer.verification_notes}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Level 1, Level 2 & Level 3 Verification & Geography Assignment Form */}
              {canVerify ? (
                <form onSubmit={handleVerifySubmit} className="space-y-4">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-emerald-700" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Verify Farmer &amp; Assign Geography
                    </h3>
                  </div>

                  {verifyError && (
                    <div
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
                      role="alert"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{verifyError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Block</label>
                      <select
                        disabled={isBlockSupervisor}
                        value={verifyForm.block_id}
                        onChange={(e) =>
                          setVerifyForm((f) => ({
                            ...f,
                            block_id: e.target.value,
                            cell_id: '',
                            village_id: '',
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 disabled:bg-stone-100 disabled:text-slate-500"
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
                      <label className="block text-xs font-semibold text-slate-700">Cell</label>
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
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 disabled:bg-stone-100 disabled:text-slate-400"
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
                      <label className="block text-xs font-semibold text-slate-700">Village</label>
                      <select
                        disabled={!verifyForm.cell_id}
                        value={verifyForm.village_id}
                        onChange={(e) => {
                          const selected = verifyVillages.find(
                            (v) => String(v.id) === e.target.value,
                          );
                          setVerifyForm((f) => ({
                            ...f,
                            village_id: e.target.value,
                            village_name_text: selected ? selected.name : f.village_name_text,
                          }));
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0 disabled:bg-stone-100 disabled:text-slate-400"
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
                    <label className="block text-xs font-semibold text-slate-700">
                      Verification Decision *
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setVerifyForm((f) => ({ ...f, verification_status: 'VERIFIED' }))
                        }
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                          verifyForm.verification_status === 'VERIFIED'
                            ? 'border-emerald-700 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve (Verified)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setVerifyForm((f) => ({ ...f, verification_status: 'REJECTED' }))
                        }
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                          verifyForm.verification_status === 'REJECTED'
                            ? 'border-rose-600 bg-rose-50 text-rose-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
                        }`}
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Reject
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Verification Notes
                    </label>
                    <textarea
                      rows={3}
                      value={verifyForm.verification_notes}
                      onChange={(e) =>
                        setVerifyForm((f) => ({ ...f, verification_notes: e.target.value }))
                      }
                      placeholder="Document field confirmation or reason for rejection..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-0"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedFarmer(null)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-stone-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={verifySubmitting}
                      className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {verifySubmitting ? 'Saving...' : 'Save Decision'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-stone-50 p-4 text-xs leading-relaxed text-slate-600">
                    Verification and Block/Cell approval are managed by your Block Extension
                    Supervisor (Level 3), with Zonal Manager (Level 2) and HQ Admin (Level 1)
                    escalation override.
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedFarmer(null)}
                      className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
