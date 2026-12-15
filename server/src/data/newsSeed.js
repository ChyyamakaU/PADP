/**
 * Seed articles for the public PADP News & Updates section.
 *
 * These mirror the institutional announcements and field reports that were
 * previously hard-coded on the public website, so the live feed is never empty
 * on a fresh install or an existing database.
 */

export const NEWS_SEED_ARTICLES = [
  {
    title: '2026 Wet-Season Planting Calendar & Village Extension Readiness Notice',
    category: 'ANNOUNCEMENTS',
    zone: 'State-wide',
    summary:
      'PADP informs farming households and cooperative groups across all 17 Local Government Areas that Village Extension Agents (VEAs) have commenced pre-season ridge layout and planting-calendar orientation visits.',
    content:
      'PADP informs farming households and cooperative groups across all 17 Local Government Areas that Village Extension Agents (VEAs) have commenced pre-season ridge layout and planting-calendar orientation visits.\n\nFarmers in the Northern and Central highland corridors are encouraged to inspect contour drainage channels early ahead of heavy rainfall, while lowland rice communities in the Southern Zone should prepare graded bunds for moisture retention.\n\nRegistered and prospective farmers without smartphones can confirm their local VEA cell schedule or log an extension request offline by dialing *384*7237# from any basic GSM phone.',
    coverImageUrl: '/news/extension-field-walk.jpg',
    authorName: 'PADP Communications & Extension Desk',
    authorTitle: 'PADP Technical & Extension Desk, Jos',
    publishedAt: '2026-04-12T08:00:00Z',
  },
  {
    title: 'Women in Agriculture (WIA) Post-Harvest Processing & Solar-Drying Clinics',
    category: 'ANNOUNCEMENTS',
    zone: 'Northern & Central Zones',
    summary:
      'The PADP Women in Agriculture (WIA) unit is hosting practical post-harvest handling, hygienic solar-drying, grading, and group record-keeping clinics across zonal centers in Jos and Pankshin.',
    content:
      'The PADP Women in Agriculture (WIA) unit is hosting practical post-harvest handling, hygienic solar-drying, grading, and group record-keeping clinics across zonal centers in Jos and Pankshin.\n\nSessions focus on reducing spoilage during peak vegetable and tuber harvests, preparing clean household nutrition blends using local Plateau staples, and strengthening cooperative bookkeeping.\n\nAttendance is open to registered WIA groups and rural women farmers at no commercial fee. Contact your Block VEA or nearest Zonal Office for session dates in your LGA.',
    coverImageUrl: '/news/wia-processing-workshop.jpg',
    authorName: 'PADP Communications & Extension Desk',
    authorTitle: 'Home & Rural Economics (WIA) Unit',
    publishedAt: '2026-05-04T08:00:00Z',
  },
  {
    title: 'Open Field Days Across PADP’s 8 Zonal Demonstration Farms',
    category: 'ANNOUNCEMENTS',
    zone: 'State-wide',
    summary:
      'Farming communities, youth groups, and contact farmers are invited to upcoming demonstration farm open days hosted across PADP’s 8 demonstration sites spanning the Northern, Central, and Southern agricultural zones.',
    content:
      'Farming communities, youth groups, and contact farmers are invited to upcoming demonstration farm open days hosted across PADP’s 8 demonstration sites spanning the Northern, Central, and Southern agricultural zones.\n\nExtension specialists will walk visiting farmers through side-by-side plots demonstrating ridge spacing, crop rotation, mulched raised-bed nurseries, and early-morning pest scouting routines.\n\nAll field demonstrations are strictly educational and non-commercial, focused on practical, climate-smart farming habits that improve yield resilience.',
    coverImageUrl: '/news/demo-farm-field-day.jpg',
    authorName: 'PADP Communications & Extension Desk',
    authorTitle: 'Adaptive Research & Extension Directorate',
    publishedAt: '2026-05-19T08:00:00Z',
  },
  {
    title: 'Barkin Ladi & Bokkos Highland Potato Early Blight Scouting Summary',
    category: 'FIELD_REPORTS',
    zone: 'Northern & Central Zones',
    summary:
      'Joint field walks by PADP Block Supervisors and Village Extension Agents across Barkin Ladi, Riyom, and Bokkos show stronger canopy health on plots where farmers adopted wide ridge spacing and early-morning foliage inspection.',
    content:
      'Joint field walks by PADP Block Supervisors and Village Extension Agents across Barkin Ladi, Riyom, and Bokkos show stronger canopy health on plots where farmers adopted wide ridge spacing and early-morning foliage inspection.\n\nContact farmers who cleared waterlogged furrows and removed early spotted leaves promptly reported noticeably lower spread during cool, misty mornings.\n\nVEAs are continuing weekly follow-up walks across highland extension cells and sharing updates through local farmer groups and Ask Ama.',
    coverImageUrl: '/news/crop-advisory-highland.jpg',
    authorName: 'PADP Communications & Extension Desk',
    authorTitle: 'Northern & Central Zone Field Monitoring Team',
    publishedAt: '2026-06-08T08:00:00Z',
  },
  {
    title: 'Shendam & Wase Lowland Rice Bunding & Water Retention Field Assessment',
    category: 'FIELD_REPORTS',
    zone: 'Southern Zone',
    summary:
      'Agricultural Engineering and Extension teams in Shendam, Langtang South, and Wase completed mid-season field assessments covering farmer-built contour bunds and leveled basins.',
    content:
      'Agricultural Engineering and Extension teams in Shendam, Langtang South, and Wase completed mid-season field assessments covering farmer-built contour bunds and leveled basins.\n\nPlots with well-compacted perimeter bunds retained standing moisture significantly longer during brief dry spells compared to unbunded fields, supporting more uniform tillering.\n\nFarmers interested in layout guidance for the next cropping cycle can schedule a cell walk-through with their assigned Block VEA.',
    coverImageUrl: '/news/southern-rice-bunding.jpg',
    authorName: 'PADP Communications & Extension Desk',
    authorTitle: 'Southern Zone Extension Office, Shendam',
    publishedAt: '2026-06-21T08:00:00Z',
  },
  {
    title: 'Pankshin & Mangu WIA Cooperative Storage Hygiene & Grading Review',
    category: 'FIELD_REPORTS',
    zone: 'Central Zone',
    summary:
      'Following recent post-harvest workshops in Pankshin and Mangu, WIA extension officers reviewed 14 participating women’s cooperative drying and storage setups.',
    content:
      'Following recent post-harvest workshops in Pankshin and Mangu, WIA extension officers reviewed 14 participating women’s cooperative drying and storage setups.\n\nGroups using raised drying platforms, clean sorting mats, and ventilated crates reported far less bruising and moisture damage on harvested vegetables and grains.\n\nThe Central Zone WIA desk will replicate these peer-learning visits across Kanke, Kanam, and Bokkos communities over the coming quarter.',
    coverImageUrl: '/news/plateau-harvest-produce.jpg',
    authorName: 'PADP Communications & Extension Desk',
    authorTitle: 'Central Zone WIA Desk, Pankshin',
    publishedAt: '2026-07-02T08:00:00Z',
  },
];

export default NEWS_SEED_ARTICLES;
