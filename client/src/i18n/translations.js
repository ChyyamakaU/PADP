export const TRANSLATIONS = {
  en: {
    nav: {
      brandSubtitle: 'Plateau Agricultural Development Programme',
      links: [
        { href: '/', label: 'Home' },
        { href: '/about', label: 'About Us' },
        { href: '/#news', label: 'News & Updates' },
        { href: '/#programmes', label: 'Programmes' },
        { href: '/contact', label: 'Contact Us' },
      ],
      staffPortal: 'Staff Portal',
      returnToStaffPortal: 'Return to Staff Portal',
      registerShort: 'Register',
      registerFarmer: 'Register as a Farmer',
      toggleMenuAria: 'Toggle navigation menu',
      languageSwitcherAria: 'Switch website language',
    },
    hero: {
      headline: 'Helping Plateau farmers move to modern agriculture.',
      subheadline:
        'Connecting farming communities across Plateau State with trained Village Extension Agents, Women in Agriculture groups, and seasonal crop advisories.',
      primaryCta: 'Register as a Farmer',
      secondaryCta: 'Read Crop Advisories →',
      slideAria: 'Show slide {num}',
      slidesAlt: [
        'Plateau State farmer inspecting Irish potato and vegetable plots in the highlands',
        'Women in Agriculture farmers and Village Extension Agent inspecting ridge crops in Plateau State',
        'Fresh Plateau State harvest of Irish potatoes, tomatoes, and highland vegetables',
      ],
      stats: {
        verifiedFarmersLabel: 'Verified Farmers',
        verifiedFarmersSub: 'Across Plateau State',
        zonesLabel: 'Agricultural Zones',
        zonesSub: 'Northern, Central & Southern',
        lgasLabel: 'Local Governments',
        lgasSub: 'LGAs Covered across Plateau',
      },
    },
    partners: {
      heading: 'INSTITUTIONAL PARTNERS & COLLABORATORS',
      ariaLabel: 'Institutional partners and collaborators',
    },
    errors: {
      overviewFallback:
        'Unable to load live programme updates right now. Please refresh in a moment.',
    },
    mission: {
      eyebrow: 'ABOUT PADP',
      headline: 'Shifting farmers’ mindset from old habits to modern agriculture.',
      subheadline:
        'Plateau State’s primary agricultural extension agency—connecting farming communities across all 17 LGAs with trained Village Extension Agents, Women in Agriculture (WIA) groups, and practical field demonstrations.',
      learnMoreCta: 'Learn more about PADP →',
      summaryCards: [
        {
          id: 'disciplines',
          title: '7 Technical Disciplines',
          description:
            'Practical training across crops, livestock, agroforestry, horticulture, engineering, WIA, and extension.',
        },
        {
          id: 'vea-network',
          title: 'Grassroots VEA Network',
          description:
            'Village Extension Agents embedded across Northern, Central, and Southern agricultural zones.',
        },
        {
          id: 'demo-farms',
          title: '8 Demonstration Farms',
          description:
            'Hands-on field plots where local farmers test climate-smart practices and improved seeds.',
        },
      ],
      tabsAria: 'PADP agricultural focus areas',
      activeDisciplinePill: 'ACTIVE DISCIPLINE FOCUS',
      keyGuidanceLabel: 'KEY GUIDANCE',
      farmerGuidanceHeading: 'Plateau State Farmer Guidance',
      readAdvisories: 'Read Crop Advisories',
      findZoneOffice: 'Find Your Zone Office',
      disciplines: [
        {
          id: 'crops',
          name: 'Crops',
          headline: 'Modern Climate-Smart Crop Agronomy',
          description:
            'Practical guidance on ridge spacing, crop rotation, and field scouting for Irish potato, maize, acha, and rice.',
          highlights: [
            'Contour ridge spacing and drainage for heavy rains',
            'Early-morning scouting to spot blight and pests early',
            'Hands-on learning at contact-farmer demonstration plots',
          ],
          seasonalGuidance:
            'Field demonstrations on ridge drainage and early pest scouting are running across Northern, Central, and Southern zones.',
        },
        {
          id: 'livestock',
          name: 'Livestock',
          headline: 'Productive Smallholder Livestock Systems',
          description:
            'Hands-on support for organized housing, shelter hygiene, pasture care, and early disease reporting for cattle, poultry, sheep, and goats.',
          highlights: [
            'Clean livestock housing ventilation and biosecurity routines',
            'Dry-season fodder conservation and residue feeding',
            'Early field referral for signs of animal illness',
          ],
          seasonalGuidance:
            'Zonal officers are holding dry-season fodder planning and shelter hygiene sessions across all three agricultural zones.',
        },
        {
          id: 'agroforestry',
          name: 'Agroforestry',
          headline: 'Trees & Farms for Resilient Landscapes',
          description:
            'Combining productive trees, windbreaks, and soil-holding vegetation alongside food crops to protect Plateau highland slopes.',
          highlights: [
            'Boundary windbreaks to reduce soil and water erosion',
            'Watershed protection on highland and valley plots',
            'Long-term shade and micro-climate farm stewardship',
          ],
          seasonalGuidance:
            'Slope-protection and boundary tree walk-throughs are active across Northern, Central, and Southern farming communities.',
        },
        {
          id: 'home-economics',
          name: 'Home & Rural Economics',
          headline: 'Women in Agriculture (WIA) & Value Addition',
          description:
            'Helping women farmers and rural households add value through hygienic processing, solar drying, grading, and group record-keeping.',
          highlights: [
            'WIA post-harvest processing and clean packaging clinics',
            'Household nutrition planning using local Plateau staples',
            'Cooperative bookkeeping and collective market readiness',
          ],
          seasonalGuidance:
            'WIA extension desks are running post-harvest sorting, solar drying, and cooperative record-keeping clinics statewide.',
        },
        {
          id: 'horticulture',
          name: 'Horticulture',
          headline: 'Year-Round Highland Vegetable & Fruit Care',
          description:
            'Raised-bed nursery care, mulching, and careful harvesting for tomatoes, cabbages, carrots, green beans, and orchard crops.',
          highlights: [
            'Raised beds and mulching to retain soil moisture',
            'Gentle harvesting and sorting to cut spoilage',
            'Seasonal scheduling for stronger market windows',
          ],
          seasonalGuidance:
            'Extension agents are demonstrating raised-bed moisture retention and gentle vegetable handling across all three zones.',
        },
        {
          id: 'engineering',
          name: 'Engineering',
          headline: 'Land Conservation & Rural Water Management',
          description:
            'Simple farm engineering practices covering graded furrow layouts, erosion-control bunds, and hygienic post-harvest drying floors.',
          highlights: [
            'Graded furrow layouts for dry-season water conservation',
            'Contour bunding to stabilize sloped highland plots',
            'Clean threshing and drying floor setup guidance',
          ],
          seasonalGuidance:
            'Technical extension teams are guiding farmer groups on contour bunding and clean drying-floor layouts statewide.',
        },
        {
          id: 'extension',
          name: 'Extension Services Delivery',
          headline: 'Research Connected Directly to Every Village',
          description:
            'Regular Village Extension Agent (VEA) visits, farmer field days, and offline USSD access connecting every village to PADP.',
          highlights: [
            'Five-level State HQ to Village extension chain',
            'Scheduled farm follow-ups and tracked support queries',
            'Offline *384*7237# USSD access for basic phones',
          ],
          seasonalGuidance:
            'Scheduled village visits and contact-farmer field days run year-round across Northern, Central, and Southern zones.',
        },
      ],
    },
    quickAccess: {
      eyebrow: 'QUICK ACCESS',
      heading: 'What would you like to do?',
      tablistAria: 'Quick access actions',
      activeBadge: 'Active',
      items: [
        {
          number: '01',
          title: 'Register as a Farmer',
          pill: 'ONLINE PORTAL & OFFLINE USSD',
          summary:
            'Submit your farm profile online to join Plateau State’s official farmer database and receive your PADP reference ID for extension support and crop advisories.',
          highlights: [
            'Free online registration taking less than 5 minutes',
            'PADP Reference ID issued upon submission',
            'Offline USSD access via *384*7237# for non-smartphone users',
          ],
          ctaLabel: 'Start registration',
          action: 'register',
        },
        {
          number: '02',
          title: 'Read Crop Advisories',
          pill: 'SEASONAL EXTENSION BULLETINS',
          summary:
            'Browse timely agronomic guidance, planting calendars, and pest or weather alerts tailored to Plateau State’s ecological zones.',
          highlights: [
            'Updated seasonal guidance for Irish potato, maize, rice, and acha',
            'Early pest scouting and disease prevention alerts',
            'Practical field recommendations from PADP subject-matter specialists',
          ],
          ctaLabel: 'Open advisories',
          href: '/#news',
          action: 'news-advisories',
        },
        {
          number: '03',
          title: 'Training & WIA Programmes',
          pill: 'FIELD DEMONSTRATIONS & WOMEN IN AGRICULTURE',
          summary:
            'Explore upcoming farmer field schools, Women in Agriculture (WIA) nutrition and processing clinics, and on-farm demonstration schedules.',
          highlights: [
            'Hands-on plot demonstrations led by Village Extension Agents',
            'Dedicated Women in Agriculture (WIA) value-addition workshops',
            'Open to registered smallholder groups across all 17 LGAs',
          ],
          ctaLabel: 'View programmes',
          href: '/#programmes',
        },
        {
          number: '04',
          title: 'Find Your Zone & LGA',
          pill: '3 AGRICULTURAL ZONES • 17 LGAS',
          summary:
            'Locate your agricultural zone, zonal headquarters, and local Village Extension Agent coverage across Northern, Central, and Southern Plateau.',
          highlights: [
            'Northern Zone (Barkin Ladi), Central Zone (Pankshin), and Southern Zone (Shendam)',
            'Full directory of all 17 Local Government Areas',
            'Direct connection to zonal extension coordination offices',
          ],
          ctaLabel: 'Explore coverage',
          href: '/about',
        },
        {
          number: '05',
          title: 'Get Help',
          pill: '24/7 BILINGUAL AI EXTENSION DESK',
          summary:
            'Ask farming questions in English or Hausa, upload a crop photo for instant pest and disease guidance, or escalate complex field issues to your Block Village Extension Agent (VEA).',
          highlights: [
            'Instant bilingual farming support in English and Hausa',
            'Crop pest and disease photo diagnosis with immediate field actions',
            'One-click escalation to your Block Village Extension Agent (VEA)',
          ],
          ctaLabel: 'Get help now',
          action: 'ask-ai',
        },
      ],
    },
    coverage: {
      eyebrow: 'COVERAGE & DELIVERY',
      heading: 'How PADP reaches every farming village',
      description:
        'A connected field extension network linking zonal coordination straight to rural households across all 17 LGAs.',
      steps: [
        {
          step: '01',
          title: 'Zonal Coordination',
          subtitle: 'Northern Zone — Barkin Ladi • Central Zone — Pankshin • Southern Zone — Shendam',
        },
        { step: '02', title: 'Block Supervision', subtitle: 'LGA-level Field Oversight' },
        { step: '03', title: 'Extension Cell', subtitle: 'Village Extension Agent (VEA)' },
        { step: '04', title: 'Farming Communities', subtitle: 'Villages, WIA Groups & Farmers' },
      ],
      directoryHeading: 'Agricultural Zones & Local Government Areas',
      headquartersLabel: 'Zonal HQ:',
      blocksLabel: 'Blocks',
      cellsLabel: 'Cells',
      lgasLabel: 'LGAs Covered:',
    },
    advisories: {
      eyebrow: 'NEWS & UPDATES',
      heading: 'Latest News & Advisories',
      description:
        'Seasonal crop advisories, announcements, and field reports across Plateau State.',
      allTopics: 'All',
      tabsAria: 'Filter news and updates by category',
      tabs: [
        { id: 'ALL', label: 'All' },
        { id: 'CROP_ADVISORIES', label: 'Crop Advisories' },
        { id: 'ANNOUNCEMENTS', label: 'Announcements' },
        { id: 'FIELD_REPORTS', label: 'Field Reports' },
      ],
      categoryBadges: {
        CROP_ADVISORIES: 'Crop Advisory',
        ANNOUNCEMENTS: 'Announcement',
        FIELD_REPORTS: 'Field Report',
      },
      readLinks: {
        CROP_ADVISORIES: 'Read Advisory →',
        ANNOUNCEMENTS: 'Read Announcement →',
        FIELD_REPORTS: 'Read Report →',
      },
      viewAllCta: 'View All News & Updates →',
      showLessCta: 'Show Less',
      empty: 'No updates match this category right now.',
      cropsPrefix: 'Crops:',
      readFull: 'Read Full →',
      stateWide: 'State-wide',
      upcoming: 'Upcoming',
      modalFallbackTitle: 'PADP Update',
      publishedLabel: 'Published',
      cropFocusLabel: 'Crop Focus',
      issuedByLabel: 'Issued by',
      zoneLabel: 'Zone',
      closeAdvisory: 'Close Article',
      closeModalAria: 'Close article',
      announcements: [
        {
          id: 'ann-wet-season-calendar',
          category: 'ANNOUNCEMENTS',
          topic: 'Seasonal Calendar',
          zone_name: 'State-wide',
          imageUrl: '/news/extension-field-walk.jpg',
          title: '2026 Wet-Season Planting Calendar & Village Extension Readiness Notice',
          crop_focus: 'Irish Potato, Maize, Acha, Rice',
          published_at: '2026-04-12',
          author_title: 'PADP Technical & Extension Desk, Jos',
          body: 'PADP informs farming households and cooperative groups across all 17 Local Government Areas that Village Extension Agents (VEAs) have commenced pre-season ridge layout and planting-calendar orientation visits.\n\nFarmers in the Northern and Central highland corridors are encouraged to inspect contour drainage channels early ahead of heavy rainfall, while lowland rice communities in the Southern Zone should prepare graded bunds for moisture retention.\n\nRegistered and prospective farmers without smartphones can confirm their local VEA cell schedule or log an extension request offline by dialing *384*7237# from any basic GSM phone.',
        },
        {
          id: 'ann-wia-agro-processing',
          category: 'ANNOUNCEMENTS',
          topic: 'WIA Workshops',
          zone_name: 'Northern & Central Zones',
          imageUrl: '/news/wia-processing-workshop.jpg',
          title: 'Women in Agriculture (WIA) Post-Harvest Processing & Solar-Drying Clinics',
          crop_focus: 'Tomato, Irish Potato, Acha, Vegetables',
          published_at: '2026-05-04',
          author_title: 'Home & Rural Economics (WIA) Unit',
          body: 'The PADP Women in Agriculture (WIA) unit is hosting practical post-harvest handling, hygienic solar-drying, grading, and group record-keeping clinics across zonal centers in Jos and Pankshin.\n\nSessions focus on reducing spoilage during peak vegetable and tuber harvests, preparing clean household nutrition blends using local Plateau staples, and strengthening cooperative bookkeeping.\n\nAttendance is open to registered WIA groups and rural women farmers at no commercial fee. Contact your Block VEA or nearest Zonal Office for session dates in your LGA.',
        },
        {
          id: 'ann-demo-farm-field-days',
          category: 'ANNOUNCEMENTS',
          topic: 'Field Days',
          zone_name: 'State-wide',
          imageUrl: '/news/demo-farm-field-day.jpg',
          title: 'Open Field Days Across PADP’s 8 Zonal Demonstration Farms',
          crop_focus: 'Highland Crops, Irish Potato, Maize, Vegetables',
          published_at: '2026-05-19',
          author_title: 'Adaptive Research & Extension Directorate',
          body: 'Farming communities, youth groups, and contact farmers are invited to upcoming demonstration farm open days hosted across PADP’s 8 demonstration sites spanning the Northern, Central, and Southern agricultural zones.\n\nExtension specialists will walk visiting farmers through side-by-side plots demonstrating ridge spacing, crop rotation, mulched raised-bed nurseries, and early-morning pest scouting routines.\n\nAll field demonstrations are strictly educational and non-commercial, focused on practical, climate-smart farming habits that improve yield resilience.',
        },
      ],
      fieldReports: [
        {
          id: 'rep-highland-potato-scouting',
          category: 'FIELD_REPORTS',
          topic: 'Field Scouting',
          zone_name: 'Northern & Central Zones',
          imageUrl: '/news/crop-advisory-highland.jpg',
          title: 'Barkin Ladi & Bokkos Highland Potato Early Blight Scouting Summary',
          crop_focus: 'Irish Potato',
          published_at: '2026-06-08',
          author_title: 'Northern & Central Zone Field Monitoring Team',
          body: 'Joint field walks by PADP Block Supervisors and Village Extension Agents across Barkin Ladi, Riyom, and Bokkos show stronger canopy health on plots where farmers adopted wide ridge spacing and early-morning foliage inspection.\n\nContact farmers who cleared waterlogged furrows and removed early spotted leaves promptly reported noticeably lower spread during cool, misty mornings.\n\nVEAs are continuing weekly follow-up walks across highland extension cells and sharing updates through local farmer groups and Ask Ama.',
        },
        {
          id: 'rep-southern-rice-bunding',
          category: 'FIELD_REPORTS',
          topic: 'Water Conservation',
          zone_name: 'Southern Zone',
          imageUrl: '/news/southern-rice-bunding.jpg',
          title: 'Shendam & Wase Lowland Rice Bunding & Water Retention Field Assessment',
          crop_focus: 'Lowland Rice, Maize',
          published_at: '2026-06-21',
          author_title: 'Southern Zone Extension Office, Shendam',
          body: 'Agricultural Engineering and Extension teams in Shendam, Langtang South, and Wase completed mid-season field assessments covering farmer-built contour bunds and leveled basins.\n\nPlots with well-compacted perimeter bunds retained standing moisture significantly longer during brief dry spells compared to unbunded fields, supporting more uniform tillering.\n\nFarmers interested in layout guidance for the next cropping cycle can schedule a cell walk-through with their assigned Block VEA.',
        },
        {
          id: 'rep-wia-storage-hygiene',
          category: 'FIELD_REPORTS',
          topic: 'Post-Harvest',
          zone_name: 'Central Zone',
          imageUrl: '/news/plateau-harvest-produce.jpg',
          title: 'Pankshin & Mangu WIA Cooperative Storage Hygiene & Grading Review',
          crop_focus: 'Acha, Maize, Horticultural Crops',
          published_at: '2026-07-02',
          author_title: 'Central Zone WIA Desk, Pankshin',
          body: 'Following recent post-harvest workshops in Pankshin and Mangu, WIA extension officers reviewed 14 participating women’s cooperative drying and storage setups.\n\nGroups using raised drying platforms, clean sorting mats, and ventilated crates reported far less bruising and moisture damage on harvested vegetables and grains.\n\nThe Central Zone WIA desk will replicate these peer-learning visits across Kanke, Kanam, and Bokkos communities over the coming quarter.',
        },
      ],
    },
    programmes: {
      eyebrow: 'PROGRAMMES',
      heading: 'Active & upcoming community programmes.',
      description:
        'Workshops, Women in Agriculture clinics, and field demonstrations across Plateau State.',
      registerCta: 'Register as a Farmer →',
      viewDetailsCta: 'View Details →',
      registerToParticipateCta: 'Register to Participate →',
      closeModal: 'Close',
      closeModalAria: 'Close programme details',
      prevPageAria: 'Previous programmes',
      nextPageAria: 'Next programmes',
      empty: 'No active or upcoming programmes listed at this time.',
      scopeLabel: 'Scope / Zone',
      leadUnitLabel: 'Lead Unit',
      leadUnitFallback: 'PADP Extension Directorate',
      targetParticipantsLabel: 'Target Participants',
      targetParticipantsFallback: 'Open to farmers',
      categories: {
        TRAINING_WORKSHOP: 'Training Workshop',
        WIA_INITIATIVE: 'WIA Initiative',
        CROP_DEMONSTRATION: 'Crop Demo Plot',
        ON_FARM_TRIAL: 'On-Farm Trial',
        COMMUNITY_OUTREACH: 'Community Outreach',
      },
      statuses: {
        ACTIVE: 'Active',
        PLANNED: 'Upcoming',
        UPCOMING: 'Upcoming',
        COMPLETED: 'Completed',
      },
    },
    ussd: {
      eyebrow: 'Offline Phone Access',
      headlinePrefix: 'No smartphone? No internet? Dial',
      description:
        'Built specifically for farmers using basic GSM keypad phones without internet access. Watch a sample registration play automatically, or tap any option to explore.',
      jumpLabel: 'Jump directly to a feature',
      features: [
        { key: '1', label: '1. Register' },
        { key: '2', label: '2. Extension Help' },
        { key: '3', label: '3. Check Status' },
        { key: '4', label: '4. Programmes' },
      ],
      note: 'Demo shortcode — ready for MTN & Airtel network activation.',
    },
    footer: {
      brandSubtitle: 'Plateau Agricultural Development Programme',
      tagline: 'Agricultural extension and farmer advisory services across Plateau State.',
      exploreHeading: 'Explore PADP',
      officeHeading: 'Office & Contact',
      hqTitle: 'PADP Headquarters',
      hqAddress: 'PMB 2119, Dogon Dutse, Jos, Plateau State, Nigeria',
      hqOffices: 'Zonal Offices & Cell Village Extension Agents (VEAs)',
      facebookLabel: 'Official Facebook: @adpjos',
      adminHeading: 'Administration',
      adminDesc: 'Internal data management and M&E workspace for authorized PADP staff.',
      staffPortal: 'Staff Portal',
      noticeLabel: 'Prototype / MVP & Non-Commercial Notice:',
      noticeBody:
        'This portal is an MVP prototype for non-commercial PADP agricultural extension, farmer advisory, and M&E support only — no input sales, price quotes, or vouchers are offered here. Demo zones and sample records are shown pending official Plateau State boundary validation. In line with NDPA 2023 privacy rules, no personal farmer or staff contact details are published here.',
    },
    registration: {
      modalTitle: 'Register as a Plateau State Farmer',
      modalSubtitle:
        'Submit your details to join the PADP extension directory. A Zonal Supervisor or VEA will verify your registration.',
      ussdFallbackNotice:
        'No steady internet? You can also register offline from any basic phone by dialing *384*7237#.',
      receiptHeading: 'Registration Received',
      receiptDefaultMessage:
        'Your registration has been received. Keep your PADP Reference ID for verification by your Zonal Office or Village Extension Agent.',
      referenceIdLabel: 'Your PADP Reference ID',
      registerAnother: 'Register Another Farmer',
      done: 'Done',
      fields: {
        fullName: 'Full Name *',
        fullNamePlaceholder: 'e.g. Musa Gyang',
        phone: 'Phone Number *',
        phonePlaceholder: '08031234567 or +2348031234567',
        zone: 'Agricultural Zone *',
        zonePlaceholder: 'Select your zone',
        block: 'LGA / Extension Block *',
        blockPlaceholder: 'Select your LGA / Block',
        lgaSuffix: 'LGA',
        village: 'Village / Community *',
        villageDisabledPlaceholder: 'Select an LGA / Block first',
        villagePlaceholder: 'Search or select village / community',
        villagePlaceholderWithLga: 'Search or select community in {lga}',
        gender: 'Gender *',
        genderOptions: {
          'Select gender': 'Select gender',
          Female: 'Female',
          Male: 'Male',
          'Prefer not to say': 'Prefer not to say',
        },
        crops: 'Primary Crop(s) *',
        cropsPlaceholder: 'e.g. Irish Potato, Maize, Acha',
        farmSize: 'Farm Size (Hectares, Optional)',
        farmSizePlaceholder: 'e.g. 2.0',
      },
      ndpaTitle: 'NDPA 2023 Data Consent:',
      ndpaBody:
        'I consent to PADP securely storing my registration details solely for agricultural extension visits, verification by my local Zonal Office, and programme outreach. My personal details will never be published publicly.',
      cancel: 'Cancel',
      submit: 'Submit Registration',
      submitting: 'Submitting...',
      fieldLabels: {
        full_name: 'Full Name',
        phone_number: 'Phone Number',
        zone_id: 'Agricultural Zone',
        block_id: 'LGA / Extension Block',
        village_name: 'Village / Community',
        gender: 'Gender',
        primary_crop: 'Primary Crop(s)',
        farm_size_hectares: 'Farm Size',
        consent_given: 'NDPA 2023 Data Consent',
      },
      fallbackSubmitError: 'Could not complete registration. Please check your details.',
      fallbackValidationBanner: 'Please correct the highlighted registration fields.',
    },
    floatingAi: {
      label: 'Ask Ama',
      ariaLabel: 'Ask Ama from PADP',
    },
    aboutPage: {
      heroEyebrow: 'ABOUT PADP',
      heroHeadline: 'Plateau State’s Grassroots Agricultural Extension & Rural Development Agency',
      heroSubtitle:
        'Headquartered in Dogon Dutse, Jos, the Plateau Agricultural Development Programme (PADP) bridges agricultural research and rural farming households across all 17 Local Government Areas through trained Village Extension Agents, adaptive demonstration plots, and Women in Agriculture initiatives.',
      heroStats: [
        { value: 'Jos HQ', label: 'Dogon Dutse, Plateau State' },
        { value: '3 Zones • 17 LGAs', label: 'Statewide Field Network' },
        { value: '8 Demo Farms', label: 'Adaptive Research & Field Days' },
      ],
      heroImageAlt:
        'PADP Village Extension Agent advising women farmers in a Plateau State field',
      heroImageCaption: 'Field extension advisory • Plateau State farming communities',
      jumpBar: {
        ariaLabel: 'Jump to an About PADP section',
        mandate: 'Mandate',
        disciplines: 'Technical Disciplines',
        coverage: 'Coverage & Zones',
        demoFarms: 'Demo Farms',
      },
      disciplineImageAlt:
        '{discipline} field activity with Plateau State farmers and extension agents',
      demoFarmImageAlt: 'PADP demonstration farm field day with Plateau State farmers',
      demoFarmImageBadge: 'Field Demonstration',
      demoFarmZonesLabel: 'Zonal Coverage',
      mandateEyebrow: 'INSTITUTIONAL FOUNDATION',
      mandateHeading: 'Vision, Mission & Statutory Mandate',
      mandateSubheading:
        'Guided by non-commercial public service, PADP equips smallholder farmers with practical knowledge, climate-smart agronomy, and inclusive community support.',
      visionTitle: 'Our Vision',
      visionBody:
        'A food-secure, resilient Plateau State where every farming household has timely access to modern, climate-smart agricultural knowledge, strong rural institutions, and year-round extension support.',
      missionTitle: 'Our Mission',
      missionBody:
        'To shift Plateau State farmers from traditional low-yield habits to modern, productive agricultural practices through regular Village Extension Agent visits, adaptive field demonstrations, Women in Agriculture empowerment, and inclusive digital and offline advisory services.',
      coreMandateTitle: 'Core Statutory Mandate',
      coreMandateItems: [
        {
          title: 'Farmer-Led Extension Delivery',
          description:
            'Operating a structured five-tier chain from State Headquarters through Zonal Offices, Blocks, and Cells to deliver regular VEA farm visits and contact-farmer mentorship.',
        },
        {
          title: 'Adaptive Research & Demonstration Plots',
          description:
            'Translating research recommendations into practical side-by-side field demonstrations across Plateau’s highland and lowland agro-ecological zones.',
        },
        {
          title: 'Women in Agriculture (WIA) Empowerment',
          description:
            'Supporting women farmers and rural cooperatives in hygienic post-harvest processing, solar drying, household nutrition, and group record-keeping.',
        },
        {
          title: 'Rural Institution Building',
          description:
            'Strengthening farmer cooperatives, youth farming groups, and community contact networks for collective learning and resilient rural livelihoods.',
        },
        {
          title: 'Seasonal Advisory Dissemination',
          description:
            'Issuing clear, non-commercial planting calendars, pest scouting alerts, and weather-adaptive crop guidance via web, Ask Ama AI, and offline *384*7237# USSD.',
        },
      ],
      disciplinesEyebrow: 'TECHNICAL EXPERTISE',
      disciplinesHeading: '7 Core Technical Disciplines',
      disciplinesSubheading:
        'Subject-matter specialists and Village Extension Agents deliver hands-on training across seven complementary areas of Plateau State agriculture.',
      structureEyebrow: 'STATEWIDE REACH',
      structureHeading: 'Zonal Offices, 17 LGAs & 8 Demonstration Farms',
      structureSubheading:
        'Every Local Government Area in Plateau State is mapped into one of three agricultural zones for responsive local supervision and on-farm demonstration access.',
      structureMetrics: [
        {
          value: '3',
          title: 'Agricultural Zones',
          detail: 'Northern (Barkin Ladi), Central (Pankshin), and Southern (Shendam) zonal coordination hubs.',
        },
        {
          value: '17',
          title: 'Local Government Areas',
          detail: 'Complete state coverage organized into extension blocks, cells, and farming villages.',
        },
        {
          value: '8',
          title: 'Demonstration Farms',
          detail: 'Hands-on adaptive trial sites hosting seasonal field days and contact-farmer workshops.',
        },
      ],
      demoFarmsTitle: '8 Zonal Demonstration Farms',
      demoFarmsBody:
        'Strategically located across Plateau’s highland plateau and lowland valleys, PADP’s 8 demonstration farms serve as practical outdoor classrooms where farmers observe contour ridge drainage, crop rotation, nursery care, and integrated pest scouting before adopting them on their own plots.',
      demoFarmsNote: 'Strictly non-commercial public training & adaptive field demonstrations.',
      ctaEyebrow: 'GET CONNECTED',
      ctaHeading: 'Join Plateau State’s official farmer extension network.',
      ctaBody:
        'Register online in minutes to receive your PADP Reference ID, or reach out to your nearest Zonal Extension Office for village visits and WIA group support.',
      ctaRegister: 'Register as a Farmer',
      ctaContact: 'Contact a Zonal Office →',
    },
    contactPage: {
      heroEyebrow: 'CONTACT PADP',
      heroHeadline: 'Reach PADP Headquarters & Zonal Extension Offices',
      heroSubtitle:
        'Need help with farmer registration, a Village Extension Agent visit, Women in Agriculture group support, or institutional collaboration? Connect with our Jos Headquarters or your local zonal office.',
      officesEyebrow: 'OFFICES & HOURS',
      officesHeading: 'State Headquarters & Zonal Extension Offices',
      officesSubheading:
        'PADP serves farmers directly through our State Headquarters in Jos and three zonal coordination offices across Northern, Central, and Southern Plateau.',
      hqBadge: 'STATE HEADQUARTERS',
      hqName: 'PADP State Headquarters, Jos',
      hqAddressLabel: 'Address',
      hqAddress: 'PMB 2119, Dogon Dutse, Jos, Plateau State, Nigeria',
      hqHoursLabel: 'Official Hours',
      hqHours: 'Monday – Friday, 8:00 AM – 4:00 PM WAT',
      hqDeskLabel: 'Extension Desk & Official Channels',
      hqDeskPhone: '+234 (0) 73 280 019 (Official Desk Line)',
      hqDeskEmail: 'extensiondesk@padp-plateau.gov.ng',
      hqUssdLabel: 'Offline Farmer USSD',
      hqUssdValue: 'Dial *384*7237# from any basic phone',
      hqPrivacyNote:
        'In line with NDPA 2023 privacy rules, only official institutional desk channels are published here.',
      zonalHeading: 'Zonal Extension Offices',
      zonalOffices: [
        {
          id: 'northern',
          name: 'Northern Zone Extension Office',
          hq: 'Barkin Ladi Zonal Station',
          hours: 'Mon – Fri, 8:00 AM – 4:00 PM WAT',
          lgas: ['Jos North', 'Jos South', 'Jos East', 'Bassa', 'Riyom', 'Barkin Ladi'],
          focus: 'Highland Irish potato, vegetables, dairy & smallholder livestock extension.',
        },
        {
          id: 'central',
          name: 'Central Zone Extension Office',
          hq: 'Pankshin Zonal Station',
          hours: 'Mon – Fri, 8:00 AM – 4:00 PM WAT',
          lgas: ['Mangu', 'Bokkos', 'Pankshin', 'Kanke', 'Kanam'],
          focus: 'Irish potato, maize, acha, agroforestry & WIA post-harvest processing clinics.',
        },
        {
          id: 'southern',
          name: 'Southern Zone Extension Office',
          hq: 'Shendam Zonal Station',
          hours: 'Mon – Fri, 8:00 AM – 4:00 PM WAT',
          lgas: ['Langtang North', 'Langtang South', 'Mikang', "Qua'an Pan", 'Shendam', 'Wase'],
          focus: 'Lowland rice, yam, sorghum, bunding & dry-season water management.',
        },
      ],
      zoneHqLabel: 'Zonal Office:',
      zoneHoursLabel: 'Hours:',
      zoneLgasLabel: 'LGAs Covered:',
      formEyebrow: 'DIRECT INQUIRY',
      formHeading: 'Send a message to the PADP Extension Desk',
      formSubheading:
        'Fill in the form below and your inquiry will be logged with a tracking reference for routing to the appropriate Zonal Extension Office.',
      fields: {
        fullName: 'Full Name *',
        fullNamePlaceholder: 'e.g. Musa Gyang',
        phone: 'Phone Number *',
        phonePlaceholder: '08031234567 or +2348031234567',
        lga: 'Local Government Area (LGA) *',
        lgaPlaceholder: 'Select your LGA',
        topic: 'Inquiry Topic *',
        topicPlaceholder: 'Select a topic',
        message: 'Message *',
        messagePlaceholder:
          'Briefly describe your question, farm location, or the extension support you need...',
      },
      topics: [
        { value: 'Farmer Registration Support', label: 'Farmer Registration Support' },
        { value: 'Village Extension Agent Visit', label: 'Village Extension Agent Visit' },
        { value: 'Women in Agriculture (WIA) Group', label: 'Women in Agriculture (WIA) Group' },
        { value: 'Institutional Partnership', label: 'Institutional Partnership' },
        { value: 'General Inquiry', label: 'General Inquiry' },
      ],
      submitButton: 'Submit Inquiry',
      privacyFootnote:
        'Non-commercial extension desk: PADP does not sell agricultural inputs, publish price quotes, or issue commercial vouchers.',
      validation: {
        banner: 'Please correct the highlighted fields before submitting your inquiry.',
        fullNameRequired: 'Please enter your full name.',
        fullNameInvalid: 'Full name should be 2–100 characters using letters and standard punctuation.',
        phoneRequired: 'Please enter your phone number.',
        phoneInvalid: 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567).',
        lgaRequired: 'Please select your Local Government Area.',
        topicRequired: 'Please select an inquiry topic.',
        messageRequired: 'Please enter a brief message (at least 10 characters).',
        messageTooLong: 'Message cannot exceed 1,000 characters.',
      },
      confirmation: {
        heading: 'Inquiry Received',
        body: 'Thank you for contacting PADP. Your inquiry has been logged for review by our extension desk during official working hours (Mon–Fri, 8:00 AM–4:00 PM WAT).',
        refLabel: 'Inquiry Reference Number',
        routedZoneLabel: 'Routed Office:',
        topicLabel: 'Topic:',
        lgaLabel: 'LGA:',
        sendAnother: 'Send Another Inquiry',
      },
      amaCard: {
        eyebrow: 'INSTANT CROP GUIDANCE',
        heading: 'Need immediate farming advice?',
        body: 'Chat with Ama, PADP’s bilingual 24/7 AI extension assistant, in English or Hausa. Ask about planting calendars, upload a crop photo for instant pest and disease guidance, or escalate directly to a Block VEA.',
        cta: 'Chat with Ama Now',
        ussdNote: 'Offline on a basic phone? Dial *384*7237# anytime.',
      },
    },
  },

  ha: {
    nav: {
      brandSubtitle: 'Shirin Bunkasa Noma na Jihar Filato',
      links: [
        { href: '/', label: 'Shafin Farko' },
        { href: '/about', label: 'Game da Mu' },
        { href: '/#news', label: 'Labarai da Sanarwa' },
        { href: '/#programmes', label: 'Shirye-shirye' },
        { href: '/contact', label: 'Tuntube Mu' },
      ],
      staffPortal: 'Shafin Ma’aikata',
      returnToStaffPortal: 'Koma Shafin Ma’aikata',
      registerShort: 'Yi Rajista',
      registerFarmer: 'Yi Rajista a Matsayin Manomi',
      toggleMenuAria: 'Bude ko rufe jerin shafuka',
      languageSwitcherAria: 'Canja harshen shafin yanar gizo',
    },
    hero: {
      headline: 'Taimaka wa manoman Filato su koma noman zamani.',
      subheadline:
        "Hada al'ummomin manoma a fadin Jihar Filato da kwararrun Jami'an Fadada Aikin Gona (VEA), kungiyoyin Matan Manoma (WIA), da shawarwarin noma na zamani.",
      primaryCta: 'Yi Rijista a Matsayin Manomi',
      secondaryCta: 'Karanta Shawarwarin Noma →',
      slideAria: 'Nuna hoto na {num}',
      slidesAlt: [
        'Manomin Jihar Filato yana duba gonar dankalin turawa da kayan lambu a tsaunuka',
        'Matan manoma da Jami’ar Fadada Aikin Gona suna duba amfanin gona a Jihar Filato',
        'Sabon girbin dankalin turawa, tumatir, da kayan lambu a Jihar Filato',
      ],
      stats: {
        verifiedFarmersLabel: 'Manoma da Aka Tabbatar',
        verifiedFarmersSub: 'A fadin Jihar Filato',
        zonesLabel: 'Yankunan Noma',
        zonesSub: 'Arewa, Tsakiya da Kudu',
        lgasLabel: 'Kananan Hukumomi',
        lgasSub: 'A fadin Jihar Filato',
      },
    },
    partners: {
      heading: 'ABOKAN HULDA DA MASU TALLAFAWA',
      ariaLabel: 'Abokan hulda da masu tallafawa',
    },
    errors: {
      overviewFallback:
        'Ba a iya loda sabbin bayanai yanzu ba. Da fatan za a sake gwadawa bayan dan lokaci.',
    },
    mission: {
      eyebrow: 'GAME DA PADP',
      headline: 'Canza tunanin manoma daga tsoffin hanyoyi zuwa noman zamani.',
      subheadline:
        "Babbar hukumar fadada aikin gona ta Jihar Filato—wadda ke hada manoma a dukkan kananan hukumomi 17 da kwararrun jami'an VEA, kungiyoyin matan manoma (WIA), da gonakin gwaji.",
      learnMoreCta: 'Kara sani game da PADP →',
      summaryCards: [
        {
          id: 'disciplines',
          title: 'Fannonin Kwarewa 7',
          description:
            'Horarwa a kan amfanin gona, kiwo, dashen itatuwa, lambu, injiniyan noma, WIA, da fadada aikin gona.',
        },
        {
          id: 'vea-network',
          title: "Hanyar Sadarwar Jami'an VEA",
          description:
            "Jami'an fadada aikin gona a yankunan Arewa, Tsakiya, da Kudancin Jihar Filato.",
        },
        {
          id: 'demo-farms',
          title: 'Gonakin Gwaji 8',
          description:
            'Gonakin koyon aiki inda manoma ke gwada dabarun noman zamani da ingantaccen iri.',
        },
      ],
      tabsAria: 'Fannonin aikin noma na PADP',
      activeDisciplinePill: 'FANNIN DA AKE KALLO',
      keyGuidanceLabel: 'MUHIMMAN SHAWARWARI',
      farmerGuidanceHeading: 'Jagorar Manoman Jihar Filato',
      readAdvisories: 'Karanta Shawarwarin Noma',
      findZoneOffice: 'Nemo Ofishin Yankinku',
      disciplines: [
        {
          id: 'crops',
          name: 'Amfanin Gona',
          headline: 'Noman Zamani Mai Dacewa da Yanayi',
          description:
            'Shawarwari masu amfani kan tazarar kunya, sauya amfanin gona, da duba gona da wuri don dankalin turawa, masara, acha, da shinkafa.',
          highlights: [
            'Tsara kunya da magudanan ruwa don kare gona a lokacin ruwan sama mai yawa',
            'Duba gona da safiya don gano cuta da kwari da wuri',
            'Koyon aiki a zahiri a gonakin gwaji na manoma',
          ],
          seasonalGuidance:
            'Ana gudanar da gonakin gwaji kan magudanan ruwa da duba kwari da wuri a yankunan Arewa, Tsakiya, da Kudu.',
        },
        {
          id: 'livestock',
          name: 'Kiwon Dabbobi',
          headline: 'Kiwon Dabbobi Mai Ribar Gaske ga Kananan Manoma',
          description:
            'Tallafi kan gina tsaftataccen garken dabbobi, tsafta, kula da kiwo, da sanar da cutar dabbobi da wuri ga shanu, kaji, tumaki, da awaki.',
          highlights: [
            'Tsaftar garke, isasshiyar iska, da kare dabbobi daga cututtuka',
            'Ajiye abincin dabbobi da ciyarwa a lokacin rani',
            'Sanar da jami’an lafiyar dabbobi da wuri idan aka ga alamar rashin lafiya',
          ],
          seasonalGuidance:
            'Jami’an yankuna na gudanar da horo kan tanadin abincin dabbobi na rani da tsaftar garke a dukkan yankuna uku.',
        },
        {
          id: 'agroforestry',
          name: 'Dasa Bishiyoyi a Gona',
          headline: 'Bishiyoyi da Gona Don Kare Kasa',
          description:
            'Hada bishiyoyi masu amfani da tsirrai masu rike kasa tare da amfanin gona don kare tsaunukan Filato daga zaizayar kasa.',
          highlights: [
            'Dasa bishiyoyin kan iyaka don rage zaizayar kasa da iska',
            'Kare magudanan ruwa a gonakin tsauni da kwari',
            'Samar da inuwa da kare yanayin gona na dogon lokaci',
          ],
          seasonalGuidance:
            'Ana gudanar da ziyarar kare zaizayar kasa da dasa bishiyoyin iyaka a al’ummomin noma na Arewa, Tsakiya, da Kudu.',
        },
        {
          id: 'home-economics',
          name: 'Tattalin Gida da Mata (WIA)',
          headline: 'Mata a Aikin Noma (WIA) da Kara Darajar Amfanin Gona',
          description:
            'Tallafa wa mata manoma da iyalai don kara darajar amfanin gona ta hanyar sarrafawa mai tsafta, shanya a rana, tantancewa, da ajiye lissafin kungiya.',
          highlights: [
            'Horo na WIA kan sarrafa amfanin gona bayan girbi da tsaftataccen marufi',
            'Tsara abinci mai gina jiki da amfanin gonar Filato',
            'Ajiye lissafin kungiya da shirye-shiryen hadin gwiwa',
          ],
          seasonalGuidance:
            'Ofisoshin WIA na gudanar da horon tantance amfanin gona, shanya mai tsafta, da lissafin kungiya a fadin jihar.',
        },
        {
          id: 'horticulture',
          name: 'Kayan Lambu da ’Ya’yan Itace',
          headline: 'Kula da Kayan Lambu a Tsawon Shekara',
          description:
            'Kula da gandun shuka, rufe kasa da ciyawa (mulching), da girbi mai kyau ga tumatir, kabeji, karas, wake mai kore, da itatuwan ’ya’yan itace.',
          highlights: [
            'Gina gadajen shuka da rufe kasa don rike danshi',
            'Girbi da rarrabewa a hankali don rage lalacewa',
            'Tsara lokacin shuka don samun kyakkyawan amfani',
          ],
          seasonalGuidance:
            'Jami’an extension na nuna yadda ake rike danshin kasa da kula da kayan lambu bayan girbi a dukkan yankuna uku.',
        },
        {
          id: 'engineering',
          name: 'Injiniyan Noma',
          headline: 'Kare Kasa da Sarrafa Ruwan Noma',
          description:
            'Hanyoyin injiniyan gona masu sauki kamar tsara magudanan ruwa, shingen hana zaizayar kasa, da filayen busar da amfanin gona masu tsafta.',
          highlights: [
            'Tsara magudanan ban ruwa don adana ruwa a lokacin rani',
            'Gina shingen kasa (contour bunding) don kare gonakin tsauni',
            'Jagora kan gina tsaftataccen filin sussuka da shanya',
          ],
          seasonalGuidance:
            'Kwararrun injiniyan noma na jagorantar kungiyoyin manoma kan hana zaizayar kasa da gina filayen shanya masu tsafta.',
        },
        {
          id: 'extension',
          name: 'Isar da Tallafin Noma',
          headline: 'Sada Binciken Noma Kai Tsaye zuwa Kowane Kauye',
          description:
            'Ziyarar Jami’an Tallafin Noma (VEAs) akai-akai, ranakun koyon aiki a gona, da shigar USSD ba tare da intanet ba zuwa kowane kauye.',
          highlights: [
            'Tsarin isar da sako mai matakai biyar daga Hedikwata zuwa Kauye',
            'Bibiyar ziyarar gona da amsa tambayoyin manoma',
            'Shiga ta *384*7237# ga kananan wayoyi ba tare da intanet ba',
          ],
          seasonalGuidance:
            'Ziyarar kauyuka da ranakun koyon aiki a gona na gudana duk shekara a yankunan Arewa, Tsakiya, da Kudu.',
        },
      ],
    },
    quickAccess: {
      eyebrow: 'SHIGA KAI TSAYE',
      heading: 'Me kuke son yi?',
      tablistAria: 'Hanyoyin shiga kai tsaye',
      activeBadge: 'Yana Aiki',
      items: [
        {
          number: '01',
          title: 'Yi Rajista a Matsayin Manomi',
          pill: 'YANAR GIZO DA USSD BA INTANET BA',
          summary:
            'Mika bayanan gonarka ta yanar gizo don shiga rajistar manoman Jihar Filato kuma ka karbi lambar shaidar PADP don samun tallafin noma da shawarwari.',
          highlights: [
            'Rajista kyauta ta yanar gizo cikin kasa da mintuna 5',
            'Ana bayar da Lambar Shaidar PADP nan take bayan mika bayani',
            'Hanyar USSD ta *384*7237# ga masu amfani da karamar waya',
          ],
          ctaLabel: 'Fara rajista',
          action: 'register',
        },
        {
          number: '02',
          title: 'Karanta Shawarwarin Noma',
          pill: 'SANARWAR NOMA TA KOWANE YANAYI',
          summary:
            'Karanta shawarwarin noma masu amfani, jadawalin shuka, da gargadin kwari ko yanayi da aka tsara don yankunan Jihar Filato.',
          highlights: [
            'Sabbin shawarwari don dankalin turawa, masara, shinkafa, da acha',
            'Gargadin duba kwari da rigakafin cututtukan amfanin gona da wuri',
            'Shawarwari na zahiri daga kwararrun malaman noma na PADP',
          ],
          ctaLabel: 'Bude shawarwari',
          href: '/#news',
          action: 'news-advisories',
        },
        {
          number: '03',
          title: 'Horo da Shirye-shiryen WIA',
          pill: 'GONAKIN GWAJI DA MATA A AIKIN NOMA (WIA)',
          summary:
            'Duba shirye-shiryen makarantun gona, horon Mata a Aikin Noma (WIA) kan abinci mai gina jiki da sarrafa amfanin gona, da jadawalin gonakin gwaji.',
          highlights: [
            'Koyon aiki a gonakin gwaji karkashin jagorancin Jami’an VEA',
            'Taron bita na musamman ga Mata a Aikin Noma (WIA)',
            'A bude ga kungiyoyin manoma masu rajista a dukkan Kananan Hukumomi 17',
          ],
          ctaLabel: 'Duba shirye-shirye',
          href: '/#programmes',
        },
        {
          number: '04',
          title: 'Nemo Yankinka da Karamar Hukuma',
          pill: 'YANKUNAN NOMA 3 • KANANAN HUKUMOMI 17',
          summary:
            'Gano yankin nomanka, hedikwatar yanki, da inda Jami’in Tallafin Noma (VEA) ke aiki a Arewaci, Tsakiya, da Kudancin Filato.',
          highlights: [
            'Yankin Arewa (Barkin Ladi), Yankin Tsakiya (Pankshin), da Yankin Kudu (Shendam)',
            'Cikakken jerin dukkan Kananan Hukumomi 17 na Jihar Filato',
            'Hanyar sadarwa kai tsaye zuwa ofisoshin tallafin noma na yankuna',
          ],
          ctaLabel: 'Duba yankunan aiki',
          href: '/about',
        },
        {
          number: '05',
          title: 'Nemi Taimako',
          pill: 'TEBURIN TALLAFIN AI NA HARSUNA BIYU 24/7',
          summary:
            'Yi tambayar aikin noma da Turanci ko Hausa, loda hoton amfanin gona don samun jagorar kwari da cututtuka nan take, ko tura babbar matsalar gona ga Jami’in VEA na Block dinka.',
          highlights: [
            'Tallafin noma na take cikin Turanci da Hausa',
            'Duba hoton kwari da cutar amfanin gona tare da matakan gaggawa',
            'Tura sako cikin sauki ga Jami’in Tallafin Noma (VEA) na Block dinka',
          ],
          ctaLabel: 'Nemi taimako yanzu',
          action: 'ask-ai',
        },
      ],
    },
    coverage: {
      eyebrow: 'YANKUNAN AIKI DA ISAR DA TALLAFIN NOMA',
      heading: 'Yadda PADP ke kai wa kowane kauyen manoma',
      description:
        'Hanyar sadarwar tallafin noma wadda ke hada ofisoshin yankuna kai tsaye da gidajen manoma a dukkan Kananan Hukumomi 17.',
      steps: [
        {
          step: '01',
          title: 'Gudanarwar Yanki',
          subtitle: 'Yankin Arewa — Barkin Ladi • Yankin Tsakiya — Pankshin • Yankin Kudu — Shendam',
        },
        { step: '02', title: 'Kulawar Block', subtitle: 'Sa-ido a matakin Karamar Hukuma (LGA)' },
        { step: '03', title: 'Sashin Kauye (Cell)', subtitle: 'Jami’in Tallafin Noma (VEA)' },
        { step: '04', title: 'Al’ummomin Manoma', subtitle: 'Kauyuka, Kungiyoyin WIA da Manoma' },
      ],
      directoryHeading: 'Yankunan Noma da Kananan Hukumomi (LGAs)',
      headquartersLabel: 'Hedikwatar Yanki:',
      blocksLabel: 'Blocks',
      cellsLabel: 'Cells',
      lgasLabel: 'Kananan Hukumomi:',
    },
    advisories: {
      eyebrow: 'LABARAI DA SANARWA',
      heading: 'Sabbin Labarai da Shawarwarin Noma',
      description:
        'Shawarwarin noma na zamani, sanarwa, da rahotannin gona a fadin Jihar Filato.',
      allTopics: 'Duka',
      tabsAria: 'Tace labarai da sanarwa ta rukuni',
      tabs: [
        { id: 'ALL', label: 'Duka' },
        { id: 'CROP_ADVISORIES', label: 'Shawarwarin Noma' },
        { id: 'ANNOUNCEMENTS', label: 'Sanarwa' },
        { id: 'FIELD_REPORTS', label: 'Rahotannin Gona' },
      ],
      categoryBadges: {
        CROP_ADVISORIES: 'Shawarar Noma',
        ANNOUNCEMENTS: 'Sanarwa',
        FIELD_REPORTS: 'Rahoton Gona',
      },
      readLinks: {
        CROP_ADVISORIES: 'Karanta Shawara →',
        ANNOUNCEMENTS: 'Karanta Sanarwa →',
        FIELD_REPORTS: 'Karanta Rahoto →',
      },
      viewAllCta: 'Duba Dukkan Labarai da Sanarwa →',
      showLessCta: 'Rage Nuni',
      empty: 'Babu labarai ko sanarwar da suka dace da wannan rukuni a yanzu.',
      cropsPrefix: 'Amfanin gona:',
      readFull: 'Karanta Cikakke →',
      stateWide: 'Fadin Jihar',
      upcoming: 'Mai zuwa',
      modalFallbackTitle: 'Sanarwar PADP',
      publishedLabel: 'An buga',
      cropFocusLabel: 'Amfanin Gona',
      issuedByLabel: 'Daga',
      zoneLabel: 'Yanki',
      closeAdvisory: 'Rufe Labari',
      closeModalAria: 'Rufe labari',
      announcements: [
        {
          id: 'ann-wet-season-calendar',
          category: 'ANNOUNCEMENTS',
          topic: 'Jadawalin Shuka',
          zone_name: 'Fadin Jihar',
          imageUrl: '/news/extension-field-walk.jpg',
          title: 'Sanarwar Jadawalin Shukan Damina ta 2026 da Shirin Ziyarar Jami’an VEA',
          crop_focus: 'Dankalin Turawa, Masara, Acha, Shinkafa',
          published_at: '2026-04-12',
          author_title: 'Teburin Fasaha da Fadada Noma na PADP, Jos',
          body: 'PADP na sanar da gidajen manoma da kungiyoyin hadin gwiwa a dukkan Kananan Hukumomi 17 cewa Jami’an Tallafin Noma (VEAs) sun fara ziyarar wayar da kai kan tsara kunya da jadawalin shuka kafin damina.\n\nAna shawartar manoman tsaunukan Arewa da Tsakiya su gyara magudanan ruwa tun da wuri kafin ruwan sama mai yawa, yayin da manoman shinkafa na Yankin Kudu za su kafa shingen rike ruwa a gonaki.\n\nManoma marasa wayar zamani na iya duba jadawalin ziyarar VEA ko mika bukatar tallafi ba tare da intanet ba ta hanyar danna *384*7237# a kowace karamar waya.',
        },
        {
          id: 'ann-wia-agro-processing',
          category: 'ANNOUNCEMENTS',
          topic: 'Taron Bita na WIA',
          zone_name: 'Yankunan Arewa da Tsakiya',
          imageUrl: '/news/wia-processing-workshop.jpg',
          title: 'Taron Bita na Mata a Aikin Noma (WIA) Kan Sarrafa Amfanin Gona da Shanya',
          crop_focus: 'Tumatir, Dankalin Turawa, Acha, Kayan Lambu',
          published_at: '2026-05-04',
          author_title: 'Sashen Tattalin Gida da Mata (WIA)',
          body: 'Sashen Mata a Aikin Noma (WIA) na PADP yana gudanar da horon aiki kan kula da amfanin gona bayan girbi, shanya mai tsafta, tantancewa, da ajiye lissafin kungiya a cibiyoyin yankunan Jos da Pankshin.\n\nHoron ya mayar da hankali kan rage lalacewar kayan lambu da dankali bayan girbi, hada abinci mai gina jiki da amfanin gonar Filato, da karfafa tsarin lissafin kungiyoyin mata.\n\nShiga a bude yake kyauta ga kungiyoyin WIA masu rajista da matan manoma. A tuntubi Jami’in VEA na Block ko Ofishin Yanki don kwanakin horo a Karamar Hukumarku.',
        },
        {
          id: 'ann-demo-farm-field-days',
          category: 'ANNOUNCEMENTS',
          topic: 'Ranakun Gonar Gwaji',
          zone_name: 'Fadin Jihar',
          imageUrl: '/news/demo-farm-field-day.jpg',
          title: 'Ranakun Ziyara a Gonakin Gwaji 8 na PADP a Fadin Jihar Filato',
          crop_focus: 'Amfanin Tsauni, Dankalin Turawa, Masara, Kayan Lambu',
          published_at: '2026-05-19',
          author_title: 'Sashen Bincike da Fadada Aikin Noma',
          body: 'Ana gayyatar al’ummomin manoma, matasa, da manoman misali zuwa ranakun ziyarar koyo a gonakin gwaji 8 na PADP dake yankunan Arewa, Tsakiya, da Kudu.\n\nKwararrun malaman noma za su jagoranci manoma su ga tazarar kunya, sauya amfanin gona, gadajen shukan kayan lambu masu ciyawa, da duba kwari da safiya a zahiri.\n\nDukkan gonakin gwaji na ilimi ne da tallafin al’umma kadai — babu sayar da kayan noma ko tallan kasuwanci.',
        },
      ],
      fieldReports: [
        {
          id: 'rep-highland-potato-scouting',
          category: 'FIELD_REPORTS',
          topic: 'Duba Gona',
          zone_name: 'Yankunan Arewa da Tsakiya',
          imageUrl: '/news/crop-advisory-highland.jpg',
          title: 'Rahoton Duba Cutar Ganyen Dankalin Turawa a Barkin Ladi da Bokkos',
          crop_focus: 'Dankalin Turawa',
          published_at: '2026-06-08',
          author_title: 'Tawagar Sa-Ido ta Yankunan Arewa da Tsakiya',
          body: 'Ziyarar hadin gwiwa da Masu Kula da Block da Jami’an VEA suka yi a Barkin Ladi, Riyom, da Bokkos ta nuna cewa gonakin da suka yi tazarar kunya mai kyau da duba gona da safiya sun fi samun lafiyayyun ganye.\n\nManoman da suka bude magudanan ruwa kuma suka cire ganyen da ke nuna alamar cuta da wuri sun samu karancin yaduwar cutar a lokacin sanyi da hazo.\n\nJami’an VEA na ci gaba da ziyarar mako-mako a kauyukan tsaunuka tare da yada shawarwari ta kungiyoyin manoma da shafin Tambayi Ama.',
        },
        {
          id: 'rep-southern-rice-bunding',
          category: 'FIELD_REPORTS',
          topic: 'Adana Ruwan Noma',
          zone_name: 'Yankin Kudu',
          imageUrl: '/news/southern-rice-bunding.jpg',
          title: 'Rahoton Gona Kan Shingen Rike Ruwa a Gonakin Shinkafa na Shendam da Wase',
          crop_focus: 'Shinkafa, Masara',
          published_at: '2026-06-21',
          author_title: 'Ofishin Fadada Noma na Yankin Kudu, Shendam',
          body: 'Tawagar Injiniyan Noma da Fadada Aikin Gona a Shendam, Langtang South, da Wase sun kammala duba gonakin shinkafar da manoma suka gina musu shingen rike ruwa.\n\nGonakin da ke da ingantaccen shingen kasa sun rike danshin ruwa na tsawon lokaci a dan gajeren bushewar rana idan aka kwatanta da gonakin da ba su da shinge.\n\nManoman da ke son jagora kan tsara shingen rike ruwa a kakar noma ta gaba na iya bukatar ziyarar Jami’in VEA na Block dinsu.',
        },
        {
          id: 'rep-wia-storage-hygiene',
          category: 'FIELD_REPORTS',
          topic: 'Bayan Girbi',
          zone_name: 'Yankin Tsakiya',
          imageUrl: '/news/plateau-harvest-produce.jpg',
          title: 'Binciken Tsaftar Ajiyar Amfanin Gona na Kungiyoyin WIA a Pankshin da Mangu',
          crop_focus: 'Acha, Masara, Kayan Lambu',
          published_at: '2026-07-02',
          author_title: 'Teburin WIA na Yankin Tsakiya, Pankshin',
          body: 'Bayan taron bita na baya-bayan nan a Pankshin da Mangu, jami’an WIA sun ziyarci wuraren shanya da ajiyar amfanin gona na kungiyoyin mata 14.\n\nKungiyoyin da ke amfani da dakalin shanya mai tsayi, tsaftatattun tabarmi, da kwanduna masu shigar iska sun ga raguwar lalacewar kayan lambu da hatsi sosai.\n\nTeburin WIA na Yankin Tsakiya zai fadada wannan ziyarar koyi zuwa al’ummomin Kanke, Kanam, da Bokkos a zangon gaba.',
        },
      ],
    },
    programmes: {
      eyebrow: 'SHIRYE-SHIRYE',
      heading: "Shirye-shiryen al'umma masu gudana da masu zuwa.",
      description:
        'Taron bita, koyarwar matan manoma (WIA), da gonakin gwaji a fadin Jihar Filato.',
      registerCta: 'Yi Rajista a Matsayin Manomi →',
      viewDetailsCta: 'Duba Cikakken Bayani →',
      registerToParticipateCta: 'Yi Rajista Don Shiga →',
      closeModal: 'Rufe',
      closeModalAria: 'Rufe bayanin shiri',
      prevPageAria: 'Shirye-shiryen baya',
      nextPageAria: 'Shirye-shiryen gaba',
      empty: 'Babu shirin da ke gudana ko mai zuwa a halin yanzu.',
      scopeLabel: 'Yanki',
      leadUnitLabel: 'Sashen Jagora',
      leadUnitFallback: 'Sashen Fadada Noma na PADP',
      targetParticipantsLabel: 'Manoma da Aka Nufa',
      targetParticipantsFallback: 'A bude ga manoma',
      categories: {
        TRAINING_WORKSHOP: 'Taron Horo',
        WIA_INITIATIVE: 'Shirin Mata (WIA)',
        CROP_DEMONSTRATION: 'Gonar Gwaji',
        ON_FARM_TRIAL: 'Gwajin Aikin Gona',
        COMMUNITY_OUTREACH: 'Wayar da Kan Al’umma',
      },
      statuses: {
        ACTIVE: 'Yana Gudana',
        PLANNED: 'Mai Zuwa',
        UPCOMING: 'Mai Zuwa',
        COMPLETED: 'An Kammala',
      },
    },
    ussd: {
      eyebrow: 'Shiga Ba Tare da Intanet Ba',
      headlinePrefix: 'Ba ka da wayar zamani ko intanet? Danna',
      description:
        'An tsara shi musamman don manoma masu amfani da karamar wayar madannai ba tare da intanet ba. Kalli misalin rajista ko danna kowane zabi don gani.',
      jumpLabel: 'Shiga kai tsaye zuwa wani sashi',
      features: [
        { key: '1', label: '1. Yi Rajista' },
        { key: '2', label: '2. Tallafin Noma' },
        { key: '3', label: '3. Duba Matsayi' },
        { key: '4', label: '4. Shirye-shirye' },
      ],
      note: 'Lambar gwaji — a shirye don kunna ta a layukan MTN da Airtel.',
    },
    footer: {
      brandSubtitle: 'Shirin Bunkasa Aikin Noma na Jihar Filato (PADP)',
      tagline: 'Ayyukan tallafin noma da shawarwarin manoma a fadin Jihar Filato.',
      exploreHeading: 'Bincika PADP',
      officeHeading: 'Ofishi da Tuntuba',
      hqTitle: 'Hedikwatar PADP',
      hqAddress: 'PMB 2119, Dogon Dutse, Jos, Jihar Filato, Najeriya',
      hqOffices: 'Ofisoshin Yankuna da Jami’an Tallafin Noma (VEAs)',
      facebookLabel: 'Shafin Facebook na Hukuma: @adpjos',
      adminHeading: 'Gudanarwa',
      adminDesc: 'Dandalin ajiyar bayanai da sa-ido (M&E) na ma’aikatan PADP masu izini.',
      staffPortal: 'Shafin Ma’aikata',
      noticeLabel: 'Sanarwar Gwaji da Rashin Kasuwanci:',
      noticeBody:
        'Wannan shafin gwaji ne na tallafin aikin noma, shawarwari, da sa-ido na PADP kadai — ba a sayar da kayan noma, ba a bayar da farashi, kuma ba a bayar da takardar voucher a nan. Ana nuna yankunan gwaji kafin kammala tabbatar da iyakokin Jihar Filato. Bisa dokar kare bayanai ta NDPA 2023, ba a wallafa bayanan sirrin manoma ko ma’aikata a fili.',
    },
    registration: {
      modalTitle: 'Yi Rajista a Matsayin Manomin Jihar Filato',
      modalSubtitle:
        'Mika bayananka don shiga rajistar tallafin noma ta PADP. Mai Kula da Yanki ko VEA zai tabbatar da rajistarka.',
      ussdFallbackNotice:
        'Ba ka da intanet mai karfi? Za ka iya yin rajista ba tare da intanet ba ta karamar waya ta danna *384*7237#.',
      receiptHeading: 'An Karbi Rajistarka',
      receiptDefaultMessage:
        'An karbi rajistarka! Da fatan za a adana Lambar Shaidar PADP dinka — Ofishin Yankinka ko Jami’in VEA zai tabbatar da bayananka.',
      referenceIdLabel: 'Lambar Shaidar PADP Dinka',
      registerAnother: 'Yi wa Wani Manomi Rajista',
      done: 'An Gama',
      fields: {
        fullName: 'Cikakken Suna *',
        fullNamePlaceholder: 'misali Musa Gyang',
        phone: 'Lambar Waya *',
        phonePlaceholder: '08031234567 ko +2348031234567',
        zone: 'Yankin Noma (Zone) *',
        zonePlaceholder: 'Zabi yankin nomanka',
        block: 'Karamar Hukuma / Block *',
        blockPlaceholder: 'Zabi Karamar Hukuma / Block',
        lgaSuffix: 'LGA',
        village: 'Kauye / Al’umma *',
        villageDisabledPlaceholder: 'Fara zabar Karamar Hukuma / Block',
        villagePlaceholder: 'Nemo ko zabi kauye / al’umma',
        villagePlaceholderWithLga: 'Nemo ko zabi kauye a {lga}',
        gender: 'Jinsi *',
        genderOptions: {
          'Select gender': 'Zabi jinsi',
          Female: 'Mace',
          Male: 'Namiji',
          'Prefer not to say': 'Ba na son bayyanawa',
        },
        crops: 'Babban Amfanin Gona *',
        cropsPlaceholder: 'misali Dankalin Turawa, Masara, Acha',
        farmSize: 'Fadin Gona (Hekta, Ba Dole Ba)',
        farmSizePlaceholder: 'misali 2.0',
      },
      ndpaTitle: 'Izinin Ajiye Bayanai na NDPA 2023:',
      ndpaBody:
        'Na amince PADP ta adana bayanan rajistata cikin tsaro don ziyarar tallafin noma, tabbatarwa daga Ofishin Yanki, da shirye-shiryen wayar da kai kadai. Ba za a taba wallafa bayanaina na sirri a fili ba.',
      cancel: 'Soke',
      submit: 'Mika Rajista',
      submitting: 'Ana turawa...',
      fieldLabels: {
        full_name: 'Cikakken Suna',
        phone_number: 'Lambar Waya',
        zone_id: 'Yankin Noma',
        block_id: 'Karamar Hukuma / Block',
        village_name: 'Kauye / Al’umma',
        gender: 'Jinsi',
        primary_crop: 'Babban Amfanin Gona',
        farm_size_hectares: 'Fadin Gona',
        consent_given: 'Izinin NDPA 2023',
      },
      fallbackSubmitError: 'Ba a iya kammala rajista ba. Da fatan za a duba bayananka.',
      fallbackValidationBanner: 'Da fatan za a gyara wuraren da aka nuna da ja.',
    },
    floatingAi: {
      label: 'Tambayi Ama',
      ariaLabel: 'Tambayi Ama daga PADP',
    },
    aboutPage: {
      heroEyebrow: 'GAME DA PADP',
      heroHeadline: 'Babbar Hukumar Tallafin Aikin Noma da Ci Gaban Karkara ta Jihar Filato',
      heroSubtitle:
        'Tare da hedikwata a Dogon Dutse, Jos, Shirin Bunkasa Aikin Noma na Jihar Filato (PADP) na hada binciken noma da gidajen manoma a dukkan Kananan Hukumomi 17 ta hanyar Jami’an Tallafin Noma (VEAs), gonakin gwaji, da shirye-shiryen Mata a Aikin Noma (WIA).',
      heroStats: [
        { value: 'Hedikwatar Jos', label: 'Dogon Dutse, Jihar Filato' },
        { value: 'Yankuna 3 • LGAs 17', label: 'Hanyar Sadarwa a Fadin Jihar' },
        { value: 'Gonakin Gwaji 8', label: 'Binciken Gona da Ranakun Koyo' },
      ],
      heroImageAlt:
        'Jami’in Tallafin Noma na PADP yana ba matan manoma shawara a gonar Jihar Filato',
      heroImageCaption: 'Ziyarar tallafin noma a gona • Al’umman manoman Jihar Filato',
      jumpBar: {
        ariaLabel: 'Tsallake zuwa wani sashe na Bayanin PADP',
        mandate: 'Nauyin Aiki',
        disciplines: 'Fannonin Fasaha',
        coverage: 'Yankuna da Karamar Hukuma',
        demoFarms: 'Gonakin Gwaji',
      },
      disciplineImageAlt:
        'Ayyukan {discipline} tare da manoman Jihar Filato da jami’an tallafin noma',
      demoFarmImageAlt: 'Ranar ziyarar gonar gwaji ta PADP tare da manoman Jihar Filato',
      demoFarmImageBadge: 'Gonar Gwaji',
      demoFarmZonesLabel: 'Yankunan Aiki',
      mandateEyebrow: 'TUSHEN HUKUMA',
      mandateHeading: 'Hangen Nesa, Manufa da Nauyin Aiki',
      mandateSubheading:
        'A bisa hidimar jama’a ba tare da kasuwanci ba, PADP na ba kananan manoma ilimin aiki, dabarun noman zamani, da tallafin al’umma.',
      visionTitle: 'Hangen Nesarmu',
      visionBody:
        'Jihar Filato mai wadatar abinci da juriya inda kowane gidan manomi ke samun ingantaccen ilimin noman zamani, karfafaffun kungiyoyin karkara, da tallafin aikin gona a kowane lokaci.',
      missionTitle: 'Manufarmu',
      missionBody:
        'Sauya tunanin manoman Jihar Filato daga tsoffin hanyoyin noma zuwa dabarun zamani masu albarka ta hanyar ziyarar Jami’an VEA akai-akai, gonakin gwaji, karfafa Mata a Aikin Noma (WIA), da shawarwarin noma ta yanar gizo da USSD.',
      coreMandateTitle: 'Babban Nauyin Aikinmu',
      coreMandateItems: [
        {
          title: 'Isar da Tallafin Noma karkashin Jagorancin Manoma',
          description:
            'Gudanar da tsarin matakai biyar daga Hedikwatar Jiha zuwa Ofisoshin Yankuna, Blocks, da Cells don ziyarar VEA akai-akai da kula da manoman misali.',
        },
        {
          title: 'Binciken Gona da Gonakin Gwaji',
          description:
            'Fassara sakamakon binciken noma zuwa gonakin gwaji masu saukin koyo a yankunan tsauni da kwari na Jihar Filato.',
        },
        {
          title: 'Karfafa Mata a Aikin Noma (WIA)',
          description:
            'Tallafa wa matan manoma da kungiyoyin karkara kan sarrafa amfanin gona mai tsafta, shanya a rana, abinci mai gina jiki, da lissafin kungiya.',
        },
        {
          title: 'Gina Kungiyoyin Karkara',
          description:
            'Karfafa kungiyoyin hadin gwiwar manoma, kungiyoyin matasa, da hanyoyin koyon aiki na al’umma don inganta rayuwar karkara.',
        },
        {
          title: 'Yada Shawarwarin Noma na Kowane Yanayi',
          description:
            'Bayar da jadawalin shuka, gargadin kwari da cututtuka, da jagorar yanayi ta yanar gizo, Tambayi Ama AI, da lambar USSD ta *384*7237#.',
        },
      ],
      disciplinesEyebrow: 'KWAREWAR FASAHA',
      disciplinesHeading: 'Fannonin Fasaha Bakwai na Aikin Noma',
      disciplinesSubheading:
        'Kwararrun malaman noma da Jami’an VEA na bayar da horo a zahiri a fannoni bakwai masu muhimmanci a aikin noman Jihar Filato.',
      structureEyebrow: 'YADUWAR AIKI A JIHAR',
      structureHeading: 'Ofisoshin Yankuna 3, Kananan Hukumomi 17 da Gonakin Gwaji 8',
      structureSubheading:
        'An tsara dukkan Kananan Hukumomi 17 na Jihar Filato cikin yankunan noma uku don kulawa kusa da manoma da saukin ziyartar gonakin gwaji.',
      structureMetrics: [
        {
          value: '3',
          title: 'Yankunan Noma',
          detail: 'Cibiyoyin gudanarwa na Arewa (Barkin Ladi), Tsakiya (Pankshin), da Kudu (Shendam).',
        },
        {
          value: '17',
          title: 'Kananan Hukumomi (LGAs)',
          detail: 'Cikakken tsarin aiki a fadin jihar wanda aka raba zuwa blocks, cells, da kauyuka.',
        },
        {
          value: '8',
          title: 'Gonakin Gwaji',
          detail: 'Wuraren koyon aikin gona inda ake gudanar da ranakun ziyara da bitar manoma.',
        },
      ],
      demoFarmsTitle: 'Gonakin Gwaji 8 na Yankuna',
      demoFarmsBody:
        'An kafa gonakin gwaji 8 na PADP a sassan tsaunuka da kwarin Jihar Filato a matsayin ajujuwan koyo a fili inda manoma ke kallon tsara magudanan ruwa, sauya amfanin gona, kula da gandun shuka, da duba kwari kafin su aiwatar a gonakinsu.',
      demoFarmsNote: 'Horo na jama’a da gonakin gwaji kadai — babu harkokin kasuwanci.',
      ctaEyebrow: 'SHIGA TARE DA MU',
      ctaHeading: 'Shiga rajistar tallafin aikin noma ta Jihar Filato.',
      ctaBody:
        'Yi rajista ta yanar gizo cikin ’yan mintuna don karbar Lambar Shaidar PADP, ko tuntubi Ofishin Yankinku don ziyarar kauye da tallafin kungiyoyin WIA.',
      ctaRegister: 'Yi Rajista a Matsayin Manomi',
      ctaContact: 'Tuntubi Ofishin Yanki →',
    },
    contactPage: {
      heroEyebrow: 'TUNTUBI PADP',
      heroHeadline: 'Tuntubi Hedikwatar PADP da Ofisoshin Yankuna',
      heroSubtitle:
        'Kana bukatar taimako kan rajistar manomi, ziyarar Jami’in Tallafin Noma (VEA), tallafin kungiyar WIA, ko hadin gwiwar hukumomi? Tuntubi Hedikwatarmu a Jos ko ofishin yankinku.',
      officesEyebrow: 'OFISOSHI DA LOKUTAN AIKI',
      officesHeading: 'Hedikwatar Jiha da Ofisoshin Yankuna',
      officesSubheading:
        'PADP na hidima ga manoma kai tsaye ta Hedikwatar Jiha a Jos da ofisoshin yankuna uku a Arewaci, Tsakiya, da Kudancin Filato.',
      hqBadge: 'HEDIKWATAR JIHA',
      hqName: 'Hedikwatar PADP ta Jiha, Jos',
      hqAddressLabel: 'Adireshi',
      hqAddress: 'PMB 2119, Dogon Dutse, Jos, Jihar Filato, Najeriya',
      hqHoursLabel: 'Lokutan Aiki na Hukuma',
      hqHours: 'Litinin – Juma’a, 8:00 na safe – 4:00 na yamma (WAT)',
      hqDeskLabel: 'Teburin Tallafin Noma da Hanyoyin Sadarwa',
      hqDeskPhone: '+234 (0) 73 280 019 (Layin Ofishin Hukuma)',
      hqDeskEmail: 'extensiondesk@padp-plateau.gov.ng',
      hqUssdLabel: 'USSD ba Intanet ba',
      hqUssdValue: 'Danna *384*7237# daga kowace karamar waya',
      hqPrivacyNote:
        'Bisa dokar kare bayanai ta NDPA 2023, hanyoyin ofishin hukuma kadai aka wallafa a nan.',
      zonalHeading: 'Ofisoshin Fadada Aikin Noma na Yankuna',
      zonalOffices: [
        {
          id: 'northern',
          name: 'Ofishin Fadada Noma na Yankin Arewa',
          hq: 'Tashar Yanki ta Barkin Ladi',
          hours: 'Litinin – Juma’a, 8:00 na safe – 4:00 na yamma WAT',
          lgas: ['Jos North', 'Jos South', 'Jos East', 'Bassa', 'Riyom', 'Barkin Ladi'],
          focus: 'Dankalin turawa na tsauni, kayan lambu, kiwon shanu da dabbobi.',
        },
        {
          id: 'central',
          name: 'Ofishin Fadada Noma na Yankin Tsakiya',
          hq: 'Tashar Yanki ta Pankshin',
          hours: 'Litinin – Juma’a, 8:00 na safe – 4:00 na yamma WAT',
          lgas: ['Mangu', 'Bokkos', 'Pankshin', 'Kanke', 'Kanam'],
          focus: 'Dankalin turawa, masara, acha, dasa bishiyoyi, da horon sarrafa amfanin gona na WIA.',
        },
        {
          id: 'southern',
          name: 'Ofishin Fadada Noma na Yankin Kudu',
          hq: 'Tashar Yanki ta Shendam',
          hours: 'Litinin – Juma’a, 8:00 na safe – 4:00 na yamma WAT',
          lgas: ['Langtang North', 'Langtang South', 'Mikang', "Qua'an Pan", 'Shendam', 'Wase'],
          focus: 'Shinkafar kwari, doya, dawa, shingen rike ruwa, da noman rani.',
        },
      ],
      zoneHqLabel: 'Ofishin Yanki:',
      zoneHoursLabel: 'Lokutan Aiki:',
      zoneLgasLabel: 'Kananan Hukumomi:',
      formEyebrow: 'AIKA SAKO KAI TSAYE',
      formHeading: 'Aika sako zuwa Teburin Tallafin Noma na PADP',
      formSubheading:
        'Cike wannan fom domin shigar da tambayarka tare da lambar bin diddigi zuwa Ofishin Yankin da ya dace.',
      fields: {
        fullName: 'Cikakken Suna *',
        fullNamePlaceholder: 'misali Musa Gyang',
        phone: 'Lambar Waya *',
        phonePlaceholder: '08031234567 ko +2348031234567',
        lga: 'Karamar Hukuma (LGA) *',
        lgaPlaceholder: 'Zabi Karamar Hukumarka',
        topic: 'Batun Tambaya *',
        topicPlaceholder: 'Zabi batu',
        message: 'Sako *',
        messagePlaceholder:
          'Bayyana tambayarka a takaice, wurin gonarka, ko irin tallafin aikin noman da kake bukata...',
      },
      topics: [
        { value: 'Farmer Registration Support', label: 'Tallafin Rajistar Manomi' },
        { value: 'Village Extension Agent Visit', label: 'Ziyarar Jami’in Tallafin Noma (VEA)' },
        { value: 'Women in Agriculture (WIA) Group', label: 'Kungiyar Mata a Aikin Noma (WIA)' },
        { value: 'Institutional Partnership', label: 'Hadin Gwiwar Hukumomi' },
        { value: 'General Inquiry', label: 'Tambaya ta Gaba Daya' },
      ],
      submitButton: 'Aika Tambaya',
      privacyFootnote:
        'Teburin tallafin noma marar kasuwanci: PADP ba ta sayar da kayan noma, ba ta bayar da farashi, kuma ba ta bayar da voucher.',
      validation: {
        banner: 'Da fatan za a gyara wuraren da aka nuna kafin aika sakon.',
        fullNameRequired: 'Da fatan za a shigar da cikakken sunanka.',
        fullNameInvalid: 'Cikakken suna ya kasance haruffa 2 zuwa 100 ba tare da lambobi ba.',
        phoneRequired: 'Da fatan za a shigar da lambar wayarka.',
        phoneInvalid: 'Shigar da sahihiyar lambar wayar Najeriya (misali 08031234567 ko +2348031234567).',
        lgaRequired: 'Da fatan za a zabi Karamar Hukumarka.',
        topicRequired: 'Da fatan za a zabi batun tambaya.',
        messageRequired: 'Da fatan za a rubuta sako (a kalla haruffa 10).',
        messageTooLong: 'Sako kada ya wuce haruffa 1,000.',
      },
      confirmation: {
        heading: 'An Karbi Tambayarka',
        body: 'Mun gode da tuntubar PADP. An rubuta sakonka don dubawa daga teburin tallafin noma a lokutan aiki (Litinin–Juma’a, 8:00 na safe–4:00 na yamma WAT).',
        refLabel: 'Lambar Shaidar Tambaya',
        routedZoneLabel: 'Ofishin da Aka Tura:',
        topicLabel: 'Batu:',
        lgaLabel: 'Karamar Hukuma:',
        sendAnother: 'Aika Wata Tambaya',
      },
      amaCard: {
        eyebrow: 'JAGORAR NOMA NAN TAKE',
        heading: 'Kana bukatar shawarar noma yanzu?',
        body: 'Yi magana da Ama, mataimakiyar AI ta PADP mai magana da Turanci da Hausa 24/7. Yi tambaya kan jadawalin shuka, loda hoton amfanin gona don gano kwari da cututtuka, ko tura matsala ga Jami’in VEA.',
        cta: 'Yi Magana da Ama Yanzu',
        ussdNote: 'Ba ka da intanet? Danna *384*7237# a karamar waya kowane lokaci.',
      },
    },
  },
};

const HAUSA_VALIDATION_MAP = {
  'Full name is required': 'Ana bukatar cikakken suna.',
  'Name cannot contain numbers or special characters': 'Suna ba zai kunshi lambobi ko alamomi na musamman ba.',
  'Full name must be at least 2 characters': 'Cikakken suna ya kasance a kalla haruffa 2.',
  'Full name cannot exceed 100 characters': 'Cikakken suna kada ya wuce haruffa 100.',
  'Phone number is required': 'Ana bukatar lambar waya.',
  'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)':
    'Shigar da sahihiyar lambar wayar Najeriya (misali 08031234567 ko +2348031234567).',
  'Please select your gender': 'Da fatan za a zabi jinsinka.',
  'Select a valid gender option (Female, Male, or Prefer not to say)': 'Zabi sahihin jinsi.',
  'Please select your agricultural zone': 'Da fatan za a zabi yankin nomanka.',
  'Please select a valid agricultural zone': 'Da fatan za a zabi sahihin yankin noma.',
  'Please select your LGA / extension block': 'Da fatan za a zabi Karamar Hukuma / Block.',
  'Select a valid LGA / extension block': 'Zabi sahihiyar Karamar Hukuma / Block.',
  'Please select an LGA / Block first': 'Fara zabar Karamar Hukuma / Block tukunna.',
  'Village or community name is required': 'Ana bukatar sunan kauye ko al’umma.',
  'Enter a valid village or community name (cannot be numbers only or invalid symbols)':
    'Shigar da sahihin sunan kauye ko al’umma.',
  'Village or community name must be at least 2 characters': 'Sunan kauye ya kasance a kalla haruffa 2.',
  'Village or community name cannot exceed 100 characters': 'Sunan kauye kada ya wuce haruffa 100.',
  'Primary crop(s) are required': 'Ana bukatar sunan babban amfanin gonarka.',
  'Enter valid crop names using letters and commas (cannot be numbers only or invalid symbols)':
    'Shigar da sahihan sunayen amfanin gona (misali Dankali, Masara, Acha).',
  'Primary crop(s) must be at least 2 characters': 'Sunan amfanin gona ya kasance a kalla haruffa 2.',
  'Primary crop(s) cannot exceed 300 characters': 'Sunan amfanin gona kada ya wuce haruffa 300.',
  'Farm size must be a valid number': 'Fadin gona ya kasance sahihiyar lamba.',
  'Farm size must be greater than 0 hectares': 'Fadin gona ya fi hekta 0.',
  'Farm size cannot exceed 10,000 hectares': 'Fadin gona kada ya wuce hekta 10,000.',
  'You must confirm NDPA 2023 consent to register with PADP':
    'Dole ne ka amince da ka’idar kare bayanai ta NDPA 2023 kafin yin rajista.',
  'This phone number is already registered with PADP':
    'An riga an yi rajista da wannan lambar waya a PADP.',
};

export function translateValidationMessage(message, lang) {
  if (!message || lang !== 'ha') return message;
  return HAUSA_VALIDATION_MAP[message] || message;
}

export function formatLocalizedValidationBanner(errors, fieldLabels, fieldOrder, lang, fallback) {
  const keys = Object.keys(errors || {});
  if (keys.length === 0) return fallback;

  const orderedKeys = [
    ...fieldOrder.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !fieldOrder.includes(k)),
  ];

  if (orderedKeys.length === 1) {
    const onlyKey = orderedKeys[0];
    const label = fieldLabels[onlyKey] || onlyKey.replace(/_/g, ' ');
    const msg = translateValidationMessage(errors[onlyKey], lang);
    return lang === 'ha' ? `Da fatan za a gyara ${label}: ${msg}` : `Please fix ${label}: ${msg}`;
  }

  const labels = orderedKeys.map((k) => fieldLabels[k] || k.replace(/_/g, ' '));
  return lang === 'ha'
    ? `Da fatan za a gyara wadannan wurare: ${labels.join(', ')}.`
    : `Please fix the following fields: ${labels.join(', ')}.`;
}
