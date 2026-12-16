import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, query, withTransaction } from '../config/db.js';
import { ensureNewsReady } from '../services/newsBootstrap.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.resolve(__dirname, '../../sql/schema.sql');

const TABLES_IN_DROP_ORDER = [
  'ai_escalation_cases',
  'ai_diagnosis_cases',
  'audit_logs',
  'news',
  'ussd_logs',
  'programme_enrollments',
  'programmes',
  'advisories',
  'farmer_queries',
  'extension_visits',
  'farmers',
  'users',
  'villages',
  'cells',
  'blocks',
  'zones',
  'departments',
];

async function dropAllTables() {
  console.log('Reset flag detected: dropping existing tables...');
  await withTransaction(async (client) => {
    for (const table of TABLES_IN_DROP_ORDER) {
      await client.query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
    }
  });
  console.log('Existing tables dropped.');
}

async function applySchema() {
  const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
  await query(schemaSql);
  console.log('Database schema applied cleanly.');
}

async function seedDemoData() {
  const { rows: existingZones } = await query('SELECT COUNT(*)::int AS count FROM zones;');
  if (existingZones[0].count > 0) {
    console.log(`Database already seeded (${existingZones[0].count} zones found). Skipping seed.`);
    return false;
  }

  console.log('Seeding Plateau State demo data...');
  const passwordHash = await bcrypt.hash('PadpDemo2026!', 12);

  await withTransaction(async (client) => {
    // 1. Seed 7 HQ Departments reporting to the PM
    const departmentsData = [
      {
        name: 'Directorate of Extension',
        code: 'EXT',
        description: 'Coordinates zonal extension delivery, Village Extension Agents (VEAs), and Women in Agriculture (WIA) outreach.',
      },
      {
        name: 'Divisional Technical Services',
        code: 'DTS',
        description: 'Provides specialist agronomy, crop protection, livestock advisory, and technical diagnostics.',
      },
      {
        name: 'Agricultural Engineering',
        code: 'ENG',
        description: 'Supports land conservation, irrigation layout design, rural farm access, and post-harvest processing structures.',
      },
      {
        name: 'Research & Development',
        code: 'RND',
        description: 'Manages on-farm adaptive trials, crop demonstrations, and collaboration with agricultural research institutes.',
      },
      {
        name: 'Finance',
        code: 'FIN',
        description: 'Oversees programme budgeting, financial controls, and compliance reporting.',
      },
      {
        name: 'Environmental Services',
        code: 'ENV',
        description: 'Guides climate-smart farming practices, watershed stewardship, and soil erosion control.',
      },
      {
        name: 'Administration',
        code: 'ADM',
        description: 'Manages human resources, headquarters coordination, records, and executive support for the Programme Manager.',
      },
    ];

    const deptByCode = {};
    for (const dept of departmentsData) {
      const res = await client.query(
        `INSERT INTO departments (name, code, description)
         VALUES ($1, $2, $3)
         RETURNING id, code;`,
        [dept.name, dept.code, dept.description],
      );
      deptByCode[res.rows[0].code] = res.rows[0].id;
    }

    // 2. Seed 3 Demo Zones
    const zonesData = [
      {
        name: 'Northern Zone (Demo)',
        code: 'ZN-NORTH',
        headquarters_town: 'Barkin Ladi',
        is_demo: true,
      },
      {
        name: 'Central Zone (Demo)',
        code: 'ZN-CENTRAL',
        headquarters_town: 'Pankshin',
        is_demo: true,
      },
      {
        name: 'Southern Zone (Demo)',
        code: 'ZN-SOUTH',
        headquarters_town: 'Shendam',
        is_demo: true,
      },
    ];

    const zoneByCode = {};
    for (const zone of zonesData) {
      const res = await client.query(
        `INSERT INTO zones (name, code, headquarters_town, is_demo)
         VALUES ($1, $2, $3, $4)
         RETURNING id, code;`,
        [zone.name, zone.code, zone.headquarters_town, zone.is_demo],
      );
      zoneByCode[res.rows[0].code] = res.rows[0].id;
    }

    // 3. Seed 6 Plateau Blocks
    const blocksData = [
      { zoneCode: 'ZN-NORTH', name: 'Barkin Ladi', code: 'BLK-BLD', lga: 'Barkin Ladi' },
      { zoneCode: 'ZN-NORTH', name: 'Jos South', code: 'BLK-JSS', lga: 'Jos South' },
      { zoneCode: 'ZN-CENTRAL', name: 'Mangu', code: 'BLK-MNG', lga: 'Mangu' },
      { zoneCode: 'ZN-CENTRAL', name: 'Pankshin', code: 'BLK-PNK', lga: 'Pankshin' },
      { zoneCode: 'ZN-SOUTH', name: 'Shendam', code: 'BLK-SHD', lga: 'Shendam' },
      { zoneCode: 'ZN-SOUTH', name: 'Langtang North', code: 'BLK-LTN', lga: 'Langtang North' },
    ];

    const blockByCode = {};
    for (const block of blocksData) {
      const res = await client.query(
        `INSERT INTO blocks (zone_id, name, code, lga)
         VALUES ($1, $2, $3, $4)
         RETURNING id, code;`,
        [zoneByCode[block.zoneCode], block.name, block.code, block.lga],
      );
      blockByCode[res.rows[0].code] = res.rows[0].id;
    }

    // 4. Seed 8 Cells
    const cellsData = [
      { blockCode: 'BLK-BLD', name: 'Heipang', code: 'CELL-HPG' },
      { blockCode: 'BLK-BLD', name: 'Gashish', code: 'CELL-GSH' },
      { blockCode: 'BLK-JSS', name: 'Vom', code: 'CELL-VOM' },
      { blockCode: 'BLK-MNG', name: 'Mangu Halle', code: 'CELL-MHL' },
      { blockCode: 'BLK-MNG', name: 'Bokkos', code: 'CELL-BKS' },
      { blockCode: 'BLK-PNK', name: 'Wokkos', code: 'CELL-WKS' },
      { blockCode: 'BLK-SHD', name: 'Yelwa', code: 'CELL-YLW' },
      { blockCode: 'BLK-LTN', name: 'Pil-Gani', code: 'CELL-PLG' },
    ];

    const cellByCode = {};
    for (const cell of cellsData) {
      const res = await client.query(
        `INSERT INTO cells (block_id, name, code)
         VALUES ($1, $2, $3)
         RETURNING id, code;`,
        [blockByCode[cell.blockCode], cell.name, cell.code],
      );
      cellByCode[res.rows[0].code] = res.rows[0].id;
    }

    // 5. Seed Villages under each Cell
    const villagesData = [
      { cellCode: 'CELL-HPG', name: 'Kassa' },
      { cellCode: 'CELL-HPG', name: 'Ban' },
      { cellCode: 'CELL-GSH', name: 'Kakuru' },
      { cellCode: 'CELL-GSH', name: 'Ropp' },
      { cellCode: 'CELL-VOM', name: 'Vwang' },
      { cellCode: 'CELL-VOM', name: 'Kuru' },
      { cellCode: 'CELL-MHL', name: 'Halle' },
      { cellCode: 'CELL-MHL', name: 'Kerang' },
      { cellCode: 'CELL-BKS', name: 'Daffo' },
      { cellCode: 'CELL-BKS', name: 'Mushere' },
      { cellCode: 'CELL-WKS', name: 'Wokkos Central' },
      { cellCode: 'CELL-WKS', name: 'Fier' },
      { cellCode: 'CELL-YLW', name: 'Yelwa Market' },
      { cellCode: 'CELL-YLW', name: 'Kalong' },
      { cellCode: 'CELL-PLG', name: 'Pil-Gani Central' },
      { cellCode: 'CELL-PLG', name: 'Gazum' },
    ];

    const villageByKey = {};
    for (const village of villagesData) {
      const res = await client.query(
        `INSERT INTO villages (cell_id, name)
         VALUES ($1, $2)
         RETURNING id, name;`,
        [cellByCode[village.cellCode], village.name],
      );
      villageByKey[`${village.cellCode}:${village.name}`] = res.rows[0].id;
    }

    // 6. Seed 4-Tier Demo Accounts (password: PadpDemo2026!)
    const usersData = [
      {
        full_name: 'Dr. Bitrus Gyang Pam',
        email: 'pm@padp.demo',
        phone: '+2348031001001',
        role: 'PM',
        job_title: 'Programme Manager (HQ)',
        department_id: deptByCode.ADM,
        zone_id: null,
        block_id: null,
        cell_id: null,
      },
      {
        full_name: 'Engr. Hauwa Danjuma',
        email: 'zonal.north@padp.demo',
        phone: '+2348031001002',
        role: 'ZONAL_MANAGER',
        job_title: 'Zonal Manager (Northern Zone)',
        department_id: deptByCode.EXT,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: null,
        cell_id: null,
      },
      {
        full_name: 'Engr. Nankpak Goar',
        email: 'zonal.central@padp.demo',
        phone: '+2348031001003',
        role: 'ZONAL_SUPERVISOR',
        job_title: 'Zonal Supervisor (Central Zone)',
        department_id: deptByCode.EXT,
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: null,
        cell_id: null,
      },
      {
        full_name: 'Mr. Dung Pam Gyang',
        email: 'bes.barkinladi@padp.demo',
        phone: '+2348031001005',
        role: 'BLOCK_SUPERVISOR',
        job_title: 'Block Supervisor (Barkin Ladi)',
        department_id: deptByCode.EXT,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: null,
      },
      {
        full_name: 'Mrs. Talatu Dalyop',
        email: 'vea.gashish@padp.demo',
        phone: '+2348031001006',
        role: 'VEA',
        job_title: 'VEA (Gashish Cell)',
        department_id: deptByCode.EXT,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-GSH'],
      },
      {
        full_name: 'Chuwang Davou Dalyop',
        email: 'officer.heipang@padp.demo',
        phone: '+2348031001004',
        role: 'VEA',
        job_title: 'VEA (Heipang Cell)',
        department_id: deptByCode.EXT,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-HPG'],
      },
    ];

    const userByEmail = {};
    for (const user of usersData) {
      const res = await client.query(
        `INSERT INTO users (
           full_name, email, phone, password_hash, role, job_title,
           department_id, zone_id, block_id, cell_id, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
         RETURNING id, email;`,
        [
          user.full_name,
          user.email,
          user.phone,
          passwordHash,
          user.role,
          user.job_title,
          user.department_id,
          user.zone_id,
          user.block_id,
          user.cell_id,
        ],
      );
      userByEmail[res.rows[0].email] = res.rows[0].id;
    }

    const pmId = userByEmail['pm@padp.demo'];
    const northSupId = userByEmail['zonal.north@padp.demo'];
    const centralSupId = userByEmail['zonal.central@padp.demo'];
    const besBarkinLadiId = userByEmail['bes.barkinladi@padp.demo'];
    const gashishOfficerId = userByEmail['vea.gashish@padp.demo'];
    const heipangOfficerId = userByEmail['officer.heipang@padp.demo'];

    // 7. Seed 8 Demo Farmers across all 3 zones
    const farmersData = [
      {
        farmer_code: 'PADP-N-0001',
        full_name: 'Ngo Talatu Dung',
        phone: '+2348062000101',
        gender: 'Female',
        is_wia_member: true,
        farmer_group: 'Heipang Women Potato Growers',
        is_contact_farmer: true,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-HPG'],
        village_id: villageByKey['CELL-HPG:Kassa'],
        village_name_text: 'Kassa',
        primary_crops: 'Irish Potato, Cabbage, Carrots',
        farm_size_hectares: 2.4,
        registration_source: 'OFFICER_ASSISTED',
        verification_status: 'VERIFIED',
        verification_notes: 'Farm plot inspected and group leadership confirmed during cell visit.',
        verified_by: northSupId,
        verified_at: '2026-04-10T09:30:00Z',
        registered_by: heipangOfficerId,
      },
      {
        farmer_code: 'PADP-N-0002',
        full_name: 'Dalyop Pam Chollom',
        phone: '+2348062000102',
        gender: 'Male',
        is_wia_member: false,
        farmer_group: 'Gashish Highland Farmers Association',
        is_contact_farmer: false,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-GSH'],
        village_id: villageByKey['CELL-GSH:Kakuru'],
        village_name_text: 'Kakuru',
        primary_crops: 'Irish Potato, Maize, Tomatoes',
        farm_size_hectares: 3.1,
        registration_source: 'USSD',
        verification_status: 'PENDING',
        verification_notes: null,
        verified_by: null,
        verified_at: null,
        registered_by: null,
      },
      {
        farmer_code: 'PADP-N-0003',
        full_name: 'Ladi Gyang Bot',
        phone: '+2348062000103',
        gender: 'Female',
        is_wia_member: true,
        farmer_group: 'Vom WIA Horticulture Cooperative',
        is_contact_farmer: true,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-JSS'],
        cell_id: cellByCode['CELL-VOM'],
        village_id: villageByKey['CELL-VOM:Vwang'],
        village_name_text: 'Vwang',
        primary_crops: 'Vegetables, Tomatoes, Green Beans',
        farm_size_hectares: 1.75,
        registration_source: 'OFFICER_ASSISTED',
        verification_status: 'VERIFIED',
        verification_notes: 'Verified by Northern Zone office.',
        verified_by: northSupId,
        verified_at: '2026-04-12T11:15:00Z',
        registered_by: heipangOfficerId,
      },
      {
        farmer_code: 'PADP-C-0004',
        full_name: 'Sunday Dakup Mwansat',
        phone: '+2348062000104',
        gender: 'Male',
        is_wia_member: false,
        farmer_group: 'Mangu Halle Maize & Potato Cluster',
        is_contact_farmer: true,
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: blockByCode['BLK-MNG'],
        cell_id: cellByCode['CELL-MHL'],
        village_id: villageByKey['CELL-MHL:Halle'],
        village_name_text: 'Halle',
        primary_crops: 'Maize, Irish Potato',
        farm_size_hectares: 4.5,
        registration_source: 'OFFICER_ASSISTED',
        verification_status: 'VERIFIED',
        verification_notes: 'Contact farmer hosting Central Zone demo ridges.',
        verified_by: centralSupId,
        verified_at: '2026-04-14T10:00:00Z',
        registered_by: centralSupId,
      },
      {
        farmer_code: 'PADP-C-0005',
        full_name: 'Grace Mangut Longs',
        phone: '+2348062000105',
        gender: 'Female',
        is_wia_member: true,
        farmer_group: 'Bokkos Women Acha Growers',
        is_contact_farmer: false,
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: blockByCode['BLK-MNG'],
        cell_id: cellByCode['CELL-BKS'],
        village_id: villageByKey['CELL-BKS:Daffo'],
        village_name_text: 'Daffo',
        primary_crops: 'Acha, Irish Potato, Vegetables',
        farm_size_hectares: 2.0,
        registration_source: 'USSD',
        verification_status: 'PENDING',
        verification_notes: null,
        verified_by: null,
        verified_at: null,
        registered_by: null,
      },
      {
        farmer_code: 'PADP-C-0006',
        full_name: 'Kefas Gokum Fwangmun',
        phone: '+2348062000106',
        gender: 'Male',
        is_wia_member: false,
        farmer_group: 'Wokkos Upland Crop Producers',
        is_contact_farmer: false,
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: blockByCode['BLK-PNK'],
        cell_id: cellByCode['CELL-WKS'],
        village_id: villageByKey['CELL-WKS:Wokkos Central'],
        village_name_text: 'Wokkos Central',
        primary_crops: 'Acha, Maize, Groundnut',
        farm_size_hectares: 2.8,
        registration_source: 'OFFICER_ASSISTED',
        verification_status: 'VERIFIED',
        verification_notes: 'Confirmed during Pankshin block outreach.',
        verified_by: centralSupId,
        verified_at: '2026-04-16T14:20:00Z',
        registered_by: centralSupId,
      },
      {
        farmer_code: 'PADP-S-0007',
        full_name: 'Hauwa Iliya Shendam',
        phone: '+2348062000107',
        gender: 'Female',
        is_wia_member: true,
        farmer_group: 'Yelwa Women Rice Processors',
        is_contact_farmer: true,
        zone_id: zoneByCode['ZN-SOUTH'],
        block_id: blockByCode['BLK-SHD'],
        cell_id: cellByCode['CELL-YLW'],
        village_id: villageByKey['CELL-YLW:Yelwa Market'],
        village_name_text: 'Yelwa Market',
        primary_crops: 'Rice, Maize, Vegetables',
        farm_size_hectares: 3.6,
        registration_source: 'OFFICER_ASSISTED',
        verification_status: 'VERIFIED',
        verification_notes: 'Verified by HQ review team for Southern Zone onboarding.',
        verified_by: pmId,
        verified_at: '2026-04-18T08:45:00Z',
        registered_by: pmId,
      },
      {
        farmer_code: 'PADP-S-0008',
        full_name: 'Ponfa Nanbol Lar',
        phone: '+2348062000108',
        gender: 'Male',
        is_wia_member: false,
        farmer_group: 'Pil-Gani Cereal Farmers Union',
        is_contact_farmer: false,
        zone_id: zoneByCode['ZN-SOUTH'],
        block_id: blockByCode['BLK-LTN'],
        cell_id: cellByCode['CELL-PLG'],
        village_id: villageByKey['CELL-PLG:Pil-Gani Central'],
        village_name_text: 'Pil-Gani Central',
        primary_crops: 'Rice, Maize, Sorghum',
        farm_size_hectares: 5.0,
        registration_source: 'USSD',
        verification_status: 'PENDING',
        verification_notes: null,
        verified_by: null,
        verified_at: null,
        registered_by: null,
      },
      {
        farmer_code: 'PADP-N-0009',
        full_name: 'Rwang Bulus Gwom',
        phone: '+2348062000109',
        gender: 'Male',
        is_wia_member: false,
        farmer_group: 'Ropp Terrace Potato Farmers',
        is_contact_farmer: true,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-GSH'],
        village_id: villageByKey['CELL-GSH:Ropp'],
        village_name_text: 'Ropp',
        primary_crops: 'Irish Potato, Maize, Cabbage',
        farm_size_hectares: 2.8,
        registration_source: 'OFFICER_ASSISTED',
        verification_status: 'VERIFIED',
        verification_notes: 'Field boundary and crop plot verified by Barkin Ladi Block Extension Supervisor.',
        verified_by: besBarkinLadiId,
        verified_at: '2026-04-20T10:15:00Z',
        registered_by: gashishOfficerId,
      },
    ];

    const farmerByCode = {};
    for (const farmer of farmersData) {
      const res = await client.query(
        `INSERT INTO farmers (
           farmer_code, full_name, phone, gender, is_wia_member, farmer_group,
           is_contact_farmer, zone_id, block_id, cell_id, village_id, village_name_text,
           primary_crops, farm_size_hectares, registration_source, verification_status,
           verification_notes, verified_by, verified_at, registered_by, is_demo
         )
         VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12,
           $13, $14, $15, $16,
           $17, $18, $19, $20, TRUE
         )
         RETURNING id, farmer_code;`,
        [
          farmer.farmer_code,
          farmer.full_name,
          farmer.phone,
          farmer.gender,
          farmer.is_wia_member,
          farmer.farmer_group,
          farmer.is_contact_farmer,
          farmer.zone_id,
          farmer.block_id,
          farmer.cell_id,
          farmer.village_id,
          farmer.village_name_text,
          farmer.primary_crops,
          farmer.farm_size_hectares,
          farmer.registration_source,
          farmer.verification_status,
          farmer.verification_notes,
          farmer.verified_by,
          farmer.verified_at,
          farmer.registered_by,
        ],
      );
      farmerByCode[res.rows[0].farmer_code] = res.rows[0].id;
    }

    // 8. Seed 3 Sample Extension Visits (including pending and completed follow-ups)
    const visitsData = [
      {
        farmer_id: farmerByCode['PADP-N-0001'],
        officer_id: heipangOfficerId,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-HPG'],
        visit_date: '2026-05-04',
        topic: 'Irish Potato Ridge Spacing & Late Blight Scouting',
        observations: 'Healthy canopy emergence across 2.4 hectares; isolated dark leaf lesions noticed along the lower eastern ridge after early morning mist.',
        recommendations: 'Rogue affected lower leaves away from the field, deepen inter-ridge drainage furrows to reduce standing moisture, and conduct weekly morning scouting.',
        follow_up_required: true,
        follow_up_date: '2026-05-18',
        follow_up_completed: false,
        follow_up_notes: null,
      },
      {
        farmer_id: farmerByCode['PADP-N-0003'],
        officer_id: heipangOfficerId,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-JSS'],
        cell_id: cellByCode['CELL-VOM'],
        visit_date: '2026-04-22',
        topic: 'Dry-Season Vegetable Furrow Irrigation & Mulching',
        observations: 'Tomato and green bean beds showed moisture stress on upper slope sections due to uneven furrow grading.',
        recommendations: 'Re-level contour micro-furrows and apply dried grass mulch around root zones to retain soil moisture.',
        follow_up_required: true,
        follow_up_date: '2026-05-02',
        follow_up_completed: true,
        follow_up_notes: 'Follow-up confirmed mulching completed across all beds and foliage vigour restored.',
      },
      {
        farmer_id: farmerByCode['PADP-C-0004'],
        officer_id: centralSupId,
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: blockByCode['BLK-MNG'],
        cell_id: cellByCode['CELL-MHL'],
        visit_date: '2026-05-06',
        topic: 'Maize Inter-Row Weeding & Contact Farmer Field Day Preparation',
        observations: 'Plot rows are uniformly aligned for peer-farmer walkthrough; weed pressure is low following timely manual hoeing.',
        recommendations: 'Maintain clear boundary markers and invite neighboring Halle cluster farmers for next week’s field observation walk.',
        follow_up_required: false,
        follow_up_date: null,
        follow_up_completed: false,
        follow_up_notes: null,
      },
      {
        farmer_id: farmerByCode['PADP-N-0009'],
        officer_id: gashishOfficerId,
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-GSH'],
        visit_date: '2026-05-07',
        topic: 'Ropp Highland Contour Ridge & Potato Tuber Inspection',
        observations: 'Good uniform tuber germination across Ropp terrace plots; perimeter bunds intact ahead of peak rains.',
        recommendations: 'Continue weekly early-morning blight scouting and reinforce grassed waterway borders.',
        follow_up_required: true,
        follow_up_date: '2026-05-21',
        follow_up_completed: false,
        follow_up_notes: null,
      },
    ];

    for (const visit of visitsData) {
      await client.query(
        `INSERT INTO extension_visits (
           farmer_id, officer_id, zone_id, block_id, cell_id, visit_date,
           topic, observations, recommendations,
           follow_up_required, follow_up_date, follow_up_completed, follow_up_notes
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13);`,
        [
          visit.farmer_id,
          visit.officer_id,
          visit.zone_id,
          visit.block_id,
          visit.cell_id,
          visit.visit_date,
          visit.topic,
          visit.observations,
          visit.recommendations,
          visit.follow_up_required,
          visit.follow_up_date,
          visit.follow_up_completed,
          visit.follow_up_notes,
        ],
      );
    }

    // 9. Seed 2 USSD Farmer Support Queries (and corresponding USSD session logs)
    const queriesData = [
      {
        query_ref: 'QRY-2026-0001',
        farmer_id: farmerByCode['PADP-N-0002'],
        farmer_phone: '+2348062000102',
        farmer_name: 'Dalyop Pam Chollom',
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        cell_id: cellByCode['CELL-GSH'],
        category: 'Pest & Disease Diagnostics',
        description: 'Dark brown spots appearing on Irish potato leaves in Kakuru after three days of heavy fog. Requesting extension officer field inspection.',
        source: 'USSD',
        status: 'IN_PROGRESS',
        assigned_officer_id: heipangOfficerId,
        response_notes: 'Scheduled for Northern Zone VEA callback and diagnostic walkthrough.',
        resolved_at: null,
        created_by: null,
      },
      {
        query_ref: 'QRY-2026-0002',
        farmer_id: farmerByCode['PADP-C-0005'],
        farmer_phone: '+2348062000105',
        farmer_name: 'Grace Mangut Longs',
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: blockByCode['BLK-MNG'],
        cell_id: cellByCode['CELL-BKS'],
        category: 'Post-Harvest Handling',
        description: 'Requesting guidance on clean threshing and moisture drying techniques for newly harvested Acha in Daffo.',
        source: 'USSD',
        status: 'OPEN',
        assigned_officer_id: null,
        response_notes: null,
        resolved_at: null,
        created_by: null,
      },
    ];

    for (const q of queriesData) {
      await client.query(
        `INSERT INTO farmer_queries (
           query_ref, farmer_id, farmer_phone, farmer_name,
           zone_id, block_id, cell_id, category, description,
           source, status, assigned_officer_id, response_notes, resolved_at, created_by
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15);`,
        [
          q.query_ref,
          q.farmer_id,
          q.farmer_phone,
          q.farmer_name,
          q.zone_id,
          q.block_id,
          q.cell_id,
          q.category,
          q.description,
          q.source,
          q.status,
          q.assigned_officer_id,
          q.response_notes,
          q.resolved_at,
          q.created_by,
        ],
      );
    }

    const ussdLogsData = [
      {
        session_id: 'USSD-DEMO-0001',
        phone_number: '+2348062000102',
        service_code: '*384*7237#',
        input_text: '2*1*Dark spots on Irish potato leaves in Kakuru',
        response_text: 'END Thank you. Your support query QRY-2026-0001 has been logged for Northern Zone extension follow-up.',
        is_terminal: true,
      },
      {
        session_id: 'USSD-DEMO-0002',
        phone_number: '+2348062000105',
        service_code: '*384*7237#',
        input_text: '2*2*Need guidance on clean Acha threshing in Daffo',
        response_text: 'END Thank you. Your support query QRY-2026-0002 has been logged for Central Zone extension follow-up.',
        is_terminal: true,
      },
    ];

    for (const log of ussdLogsData) {
      await client.query(
        `INSERT INTO ussd_logs (session_id, phone_number, service_code, input_text, response_text, is_terminal)
         VALUES ($1, $2, $3, $4, $5, $6);`,
        [
          log.session_id,
          log.phone_number,
          log.service_code,
          log.input_text,
          log.response_text,
          log.is_terminal,
        ],
      );
    }

    // 10. Seed 2 Published Advisories
    const advisoriesData = [
      {
        title: 'Early Rainy Season Ridge Alignment & Field Drainage Advisory',
        topic: 'Land Preparation & Soil Conservation',
        crop_focus: 'Maize, Irish Potato, Acha',
        zone_id: null, // State-wide
        body: 'Farmers across Plateau State are advised to align ridges across gentle slopes rather than downslope to curb topsoil erosion during heavy storms. Clear perimeter drainage channels early, practice timely manual weeding within the first three weeks of emergence, and consult your Cell Village Extension Agent (VEA) for field layout support.',
        status: 'PUBLISHED',
        published_by: pmId,
        published_at: '2026-04-28T08:00:00Z',
      },
      {
        title: 'Northern Zone Late Blight Scouting & Canopy Hygiene Alert',
        topic: 'Crop Health & Disease Monitoring',
        crop_focus: 'Irish Potato, Tomatoes',
        zone_id: zoneByCode['ZN-NORTH'],
        body: 'Cool overnight mist in Barkin Ladi and Jos South increases late blight pressure on highland potato and tomato plots. Inspect lower leaves twice weekly in the early morning, remove and bury severely blighted haulms away from active plots, and report widespread symptoms via the PADP USSD helpline or your local VEA.',
        status: 'PUBLISHED',
        published_by: northSupId,
        published_at: '2026-05-03T07:30:00Z',
      },
    ];

    for (const advisory of advisoriesData) {
      await client.query(
        `INSERT INTO advisories (
           title, topic, crop_focus, zone_id, body, status, published_by, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
        [
          advisory.title,
          advisory.topic,
          advisory.crop_focus,
          advisory.zone_id,
          advisory.body,
          advisory.status,
          advisory.published_by,
          advisory.published_at,
        ],
      );
    }

    // 11. Seed 3 Non-Input Programmes
    const programmesData = [
      {
        code: 'PRG-2026-WIA01',
        title: 'Women in Agriculture (WIA) Post-Harvest Processing & Value Addition Clinic',
        category: 'WIA_INITIATIVE',
        description: 'Hands-on training clinic for women farmer cooperatives covering hygienic sorting, solar drying, grading, and collective market readiness for Plateau produce.',
        zone_id: zoneByCode['ZN-NORTH'],
        block_id: blockByCode['BLK-BLD'],
        department_id: deptByCode.EXT,
        start_date: '2026-05-10',
        end_date: '2026-06-15',
        target_participants: 60,
        status: 'ACTIVE',
        created_by: northSupId,
      },
      {
        code: 'PRG-2026-DEM02',
        title: 'Plateau Highland Irish Potato Ridge-Spacing Demonstration Plot',
        category: 'CROP_DEMONSTRATION',
        description: 'On-farm demonstration comparing raised contour ridge spacing, mulching depth, and canopy airflow practices on contact-farmer plots in Mangu.',
        zone_id: zoneByCode['ZN-CENTRAL'],
        block_id: blockByCode['BLK-MNG'],
        department_id: deptByCode.RND,
        start_date: '2026-04-20',
        end_date: '2026-08-30',
        target_participants: 45,
        status: 'ACTIVE',
        created_by: centralSupId,
      },
      {
        code: 'PRG-2026-TRN03',
        title: 'State-Wide Integrated Pest Scouting & Field Diagnostics Workshop',
        category: 'TRAINING_WORKSHOP',
        description: 'Practical field diagnostics workshop equipping contact farmers and extension agents to identify early pest thresholds and apply cultural crop hygiene practices.',
        zone_id: null,
        block_id: null,
        department_id: deptByCode.DTS,
        start_date: '2026-06-05',
        end_date: '2026-06-20',
        target_participants: 120,
        status: 'PLANNED',
        created_by: pmId,
      },
    ];

    const programmeByCode = {};
    for (const prog of programmesData) {
      const res = await client.query(
        `INSERT INTO programmes (
           code, title, category, description, zone_id, block_id, department_id,
           start_date, end_date, target_participants, status, created_by
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id, code;`,
        [
          prog.code,
          prog.title,
          prog.category,
          prog.description,
          prog.zone_id,
          prog.block_id,
          prog.department_id,
          prog.start_date,
          prog.end_date,
          prog.target_participants,
          prog.status,
          prog.created_by,
        ],
      );
      programmeByCode[res.rows[0].code] = res.rows[0].id;
    }

    // 12. Seed Sample Programme Enrollments
    const enrollmentsData = [
      {
        programme_id: programmeByCode['PRG-2026-WIA01'],
        farmer_id: farmerByCode['PADP-N-0001'],
        attendance_status: 'ATTENDED',
        enrolled_by: heipangOfficerId,
        notes: 'Lead representative for Heipang Women Potato Growers.',
      },
      {
        programme_id: programmeByCode['PRG-2026-WIA01'],
        farmer_id: farmerByCode['PADP-N-0009'],
        attendance_status: 'ENROLLED',
        enrolled_by: gashishOfficerId,
        notes: 'Ropp contact farmer scheduled for post-harvest solar drying clinic.',
      },
      {
        programme_id: programmeByCode['PRG-2026-WIA01'],
        farmer_id: farmerByCode['PADP-N-0003'],
        attendance_status: 'COMPLETED',
        enrolled_by: northSupId,
        notes: 'Completed Module 1 sorting and grading demonstration.',
      },
      {
        programme_id: programmeByCode['PRG-2026-DEM02'],
        farmer_id: farmerByCode['PADP-C-0004'],
        attendance_status: 'ATTENDED',
        enrolled_by: centralSupId,
        notes: 'Hosting demonstration plot in Halle.',
      },
      {
        programme_id: programmeByCode['PRG-2026-DEM02'],
        farmer_id: farmerByCode['PADP-C-0006'],
        attendance_status: 'ENROLLED',
        enrolled_by: centralSupId,
        notes: 'Scheduled for next peer field day walkthrough.',
      },
      {
        programme_id: programmeByCode['PRG-2026-TRN03'],
        farmer_id: farmerByCode['PADP-S-0007'],
        attendance_status: 'ENROLLED',
        enrolled_by: pmId,
        notes: 'Nominated as Southern Zone contact farmer delegate.',
      },
    ];

    for (const enrollment of enrollmentsData) {
      await client.query(
        `INSERT INTO programme_enrollments (
           programme_id, farmer_id, attendance_status, enrolled_by, notes
         )
         VALUES ($1, $2, $3, $4, $5);`,
        [
          enrollment.programme_id,
          enrollment.farmer_id,
          enrollment.attendance_status,
          enrollment.enrolled_by,
          enrollment.notes,
        ],
      );
    }

    // 13. Seed 1 Initial Audit Log Entry
    await client.query(
      `INSERT INTO audit_logs (
         actor_id, actor_role, action, entity_type, entity_id, zone_id, metadata, ip_address
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8);`,
      [
        pmId,
        'PM',
        'SYSTEM_SEED_INITIALIZED',
        'SYSTEM',
        'padp-demo-v1',
        null,
        JSON.stringify({
          departments: departmentsData.length,
          zones: zonesData.length,
          blocks: blocksData.length,
          cells: cellsData.length,
          villages: villagesData.length,
          users: usersData.length,
          farmers: farmersData.length,
          extension_visits: visitsData.length,
          farmer_queries: queriesData.length,
          advisories: advisoriesData.length,
          programmes: programmesData.length,
          programme_enrollments: enrollmentsData.length,
        }),
        '127.0.0.1',
      ],
    );
  });

  console.log('Plateau State demo data seeded successfully.');
  return true;
}

async function ensureFourTierDemoAccounts() {
  await query(
    `UPDATE users SET role = 'VEA', updated_at = NOW()
       WHERE role NOT IN ('PM', 'HQ_ADMIN', 'PROGRAMME_MANAGER', 'ZONAL_SUPERVISOR', 'ZONAL_MANAGER', 'BLOCK_SUPERVISOR', 'VEA');
     ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
     ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (
       role IN ('PM', 'HQ_ADMIN', 'PROGRAMME_MANAGER', 'ZONAL_SUPERVISOR', 'ZONAL_MANAGER', 'BLOCK_SUPERVISOR', 'VEA')
     );`,
  );
  const passwordHash = await bcrypt.hash('PadpDemo2026!', 12);
  const deptRes = await query("SELECT id FROM departments WHERE code = 'EXT' LIMIT 1");
  const admDeptRes = await query("SELECT id FROM departments WHERE code = 'ADM' LIMIT 1");
  const zoneRes = await query("SELECT id FROM zones WHERE code = 'ZN-NORTH' LIMIT 1");
  const blockRes = await query("SELECT id FROM blocks WHERE code = 'BLK-BLD' LIMIT 1");
  const cellRes = await query("SELECT id FROM cells WHERE code = 'CELL-GSH' LIMIT 1");

  const extDeptId = deptRes.rows[0]?.id ?? null;
  const admDeptId = admDeptRes.rows[0]?.id ?? extDeptId;
  const northZoneId = zoneRes.rows[0]?.id ?? null;
  const bldBlockId = blockRes.rows[0]?.id ?? null;
  const gshCellId = cellRes.rows[0]?.id ?? null;

  if (!northZoneId || !bldBlockId || !gshCellId) return;

  const demoAccounts = [
    {
      full_name: 'Dr. Bitrus Gyang Pam',
      email: 'pm@padp.demo',
      phone: '+2348031001001',
      role: 'PM',
      job_title: 'Programme Manager (HQ)',
      department_id: admDeptId,
      zone_id: null,
      block_id: null,
      cell_id: null,
    },
    {
      full_name: 'Engr. Hauwa Danjuma',
      email: 'zonal.north@padp.demo',
      phone: '+2348031001002',
      role: 'ZONAL_MANAGER',
      job_title: 'Zonal Manager (Northern Zone)',
      department_id: extDeptId,
      zone_id: northZoneId,
      block_id: null,
      cell_id: null,
    },
    {
      full_name: 'Mr. Dung Pam Gyang',
      email: 'bes.barkinladi@padp.demo',
      phone: '+2348031001005',
      role: 'BLOCK_SUPERVISOR',
      job_title: 'Block Supervisor (Barkin Ladi)',
      department_id: extDeptId,
      zone_id: northZoneId,
      block_id: bldBlockId,
      cell_id: null,
    },
    {
      full_name: 'Mrs. Talatu Dalyop',
      email: 'vea.gashish@padp.demo',
      phone: '+2348031001006',
      role: 'VEA',
      job_title: 'VEA (Gashish Cell)',
      department_id: extDeptId,
      zone_id: northZoneId,
      block_id: bldBlockId,
      cell_id: gshCellId,
    },
  ];

  for (const account of demoAccounts) {
    await query(
      `INSERT INTO users (
         full_name, email, phone, password_hash, role, job_title,
         department_id, zone_id, block_id, cell_id, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
       ON CONFLICT (email) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         phone = EXCLUDED.phone,
         password_hash = EXCLUDED.password_hash,
         role = EXCLUDED.role,
         job_title = EXCLUDED.job_title,
         department_id = EXCLUDED.department_id,
         zone_id = EXCLUDED.zone_id,
         block_id = EXCLUDED.block_id,
         cell_id = EXCLUDED.cell_id,
         is_active = TRUE,
         updated_at = NOW();`,
      [
        account.full_name,
        account.email,
        account.phone,
        passwordHash,
        account.role,
        account.job_title,
        account.department_id,
        account.zone_id,
        account.block_id,
        account.cell_id,
      ],
    );
  }
}

async function main() {
  const shouldReset = process.argv.includes('--reset');
  try {
    if (shouldReset) {
      await dropAllTables();
    }
    await applySchema();
    const seeded = await seedDemoData();
    if (!seeded) {
      console.log('Ensuring all four tiers of one-click demo accounts are present...');
    }
    await ensureFourTierDemoAccounts();
    await ensureNewsReady();
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Database setup failed:', error);
  process.exitCode = 1;
});
