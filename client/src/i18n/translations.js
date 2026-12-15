export const TRANSLATIONS = {
  en: {
    nav: {
      brandSubtitle: 'Plateau Agricultural Development Programme',
      links: [
        { href: '#top', label: 'Home' },
        { href: '#mission', label: 'Mission' },
        { href: '#coverage', label: 'Coverage' },
        { href: '#advisories', label: 'Advisories' },
        { href: '#programmes', label: 'Programmes' },
      ],
      staffPortal: 'Staff Portal',
      returnToStaffPortal: 'Return to Staff Portal',
      registerShort: 'Register',
      registerFarmer: 'Register as a Farmer',
      toggleMenuAria: 'Toggle navigation menu',
      languageSwitcherAria: 'Switch website language',
    },
    hero: {
      eyebrow: 'PLATEAU STATE AGRICULTURAL DEVELOPMENT PROGRAMME • JOS',
      headline: 'Helping Plateau farmers move to modern agriculture.',
      subheadline:
        'PADP connects farming communities across Plateau State with trained Village Extension Agents, Women in Agriculture (WIA) groups, and practical field demonstrations. Register online or explore timely seasonal crop advisories built for local conditions.',
      primaryCta: 'Register as a Farmer',
      secondaryCta: 'Read Crop Advisories',
      highlights: {
        advisories: 'Free Crop Advisories',
        veas: 'Village Extension Agents',
        offlineAccess: 'Offline Access',
      },
      imageAlt: 'Plateau State farmer in the field supported by PADP agricultural extension',
      fallbackCaption: 'Plateau State Agricultural Extension',
      stats: {
        verifiedFarmersLabel: 'VERIFIED FARMERS',
        verifiedFarmersSub: 'Across Plateau State',
        zonesLabel: 'AGRICULTURAL ZONES',
        zonesSub: 'Northern, Central & Southern',
      },
    },
    partners: {
      heading: 'Institutional & Development Partners',
      ariaLabel: 'Institutional and Development Partners',
    },
    errors: {
      overviewFallback:
        'Unable to load live programme updates right now. Please refresh in a moment.',
    },
    mission: {
      eyebrow: 'OUR MISSION',
      headline: 'Shifting farmers’ mindset from old habits to modern agriculture.',
      subheadline:
        'PADP delivers practical training and extension across seven core agricultural disciplines in Plateau State.',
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
          href: '#advisories',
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
          href: '#programmes',
        },
        {
          number: '04',
          title: 'Find Your Zone & LGA',
          pill: '3 AGRICULTURAL ZONES • 17 LGAS',
          summary:
            'Locate your agricultural zone, zonal headquarters, and local Village Extension Agent coverage across Northern, Central, and Southern Plateau.',
          highlights: [
            'Northern Zone (Jos), Central Zone (Pankshin), and Southern Zone (Shendam)',
            'Full directory of all 17 Local Government Areas',
            'Direct connection to zonal extension coordination offices',
          ],
          ctaLabel: 'Explore coverage',
          href: '#coverage',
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
          subtitle: 'Northern Zone — Jos • Central Zone — Pankshin • Southern Zone — Shendam',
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
      eyebrow: 'ADVISORIES',
      heading: 'Latest farmer advisories & field alerts.',
      description: 'Clear, verified agronomic guidance written by PADP technical specialists.',
      allTopics: 'All Topics',
      empty: 'No published advisories match this topic right now.',
      cropsPrefix: 'Crops:',
      readFull: 'Read Full →',
      stateWide: 'State-wide',
      upcoming: 'Upcoming',
      modalFallbackTitle: 'Farmer Advisory',
      publishedLabel: 'Published',
      cropFocusLabel: 'Crop Focus:',
      issuedByLabel: 'Issued by:',
      closeAdvisory: 'Close Advisory',
    },
    programmes: {
      eyebrow: 'PROGRAMMES',
      heading: 'Active & upcoming community programmes.',
      description:
        'Workshops, Women in Agriculture clinics, and field demonstrations across Plateau State.',
      registerCta: 'Register as a Farmer →',
      empty: 'No active or upcoming programmes listed at this time.',
      scopeLabel: 'Scope:',
      leadUnitLabel: 'Lead Unit:',
      categories: {
        TRAINING_WORKSHOP: 'Training Workshop',
        WIA_INITIATIVE: 'WIA Initiative',
        CROP_DEMONSTRATION: 'Crop Demo Plot',
        ON_FARM_TRIAL: 'On-Farm Trial',
        COMMUNITY_OUTREACH: 'Community Outreach',
      },
      statuses: {
        ACTIVE: 'Active',
        PLANNED: 'Planned',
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
        gender: 'Gender',
        genderOptions: {
          'Not Specified': 'Not Specified',
          Female: 'Female',
          Male: 'Male',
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
      label: 'Ask PADP AI',
      ariaLabel: 'Ask PADP AI',
    },
  },

  ha: {
    nav: {
      brandSubtitle: 'Shirin Bunkasa Aikin Noma na Jihar Filato (PADP)',
      links: [
        { href: '#top', label: 'Shafin Farko' },
        { href: '#mission', label: 'Manufarmu' },
        { href: '#coverage', label: 'Yankunan Aiki' },
        { href: '#advisories', label: 'Shawarwarin Noma' },
        { href: '#programmes', label: 'Shirye-shirye' },
      ],
      staffPortal: 'Shafin Ma’aikata',
      returnToStaffPortal: 'Koma Shafin Ma’aikata',
      registerShort: 'Yi Rajista',
      registerFarmer: 'Yi Rajista a Matsayin Manomi',
      toggleMenuAria: 'Bude ko rufe jerin shafuka',
      languageSwitcherAria: 'Canja harshen shafin yanar gizo',
    },
    hero: {
      eyebrow: 'SHIRIN BUNKASA AIKIN NOMA NA JIHAR FILATO (PADP) • JOS',
      headline: 'Tallafa wa manoman Filato zuwa noman zamani.',
      subheadline:
        'PADP na hada al’ummomin manoma a fadin Jihar Filato da kwararrun Jami’an Tallafin Noma (VEAs), kungiyoyin Mata a Aikin Noma (WIA), da gonakin gwaji na zamani. Yi rajista ta yanar gizo ko karanta shawarwarin noma na kowane yanayi.',
      primaryCta: 'Yi Rajista a Matsayin Manomi',
      secondaryCta: 'Karanta Shawarwarin Noma',
      highlights: {
        advisories: 'Shawarwarin Noma Kyauta',
        veas: 'Jami’an Tallafin Noma (VEAs)',
        offlineAccess: 'Shiga Ba Tare da Intanet Ba',
      },
      imageAlt: 'Manomin Jihar Filato a gona tare da tallafin aikin noma na PADP',
      fallbackCaption: 'Tallafin Aikin Noma na Jihar Filato',
      stats: {
        verifiedFarmersLabel: 'MANOMAN DA AKA TABBATAR',
        verifiedFarmersSub: 'A fadin Jihar Filato',
        zonesLabel: 'YANKUNAN NOMA',
        zonesSub: 'Arewa, Tsakiya da Kudu',
      },
    },
    partners: {
      heading: 'Abokan Hulda na Hukumomi da Ci Gaba',
      ariaLabel: 'Abokan Hulda na Hukumomi da Ci Gaba',
    },
    errors: {
      overviewFallback:
        'Ba a iya loda sabbin bayanai yanzu ba. Da fatan za a sake gwadawa bayan dan lokaci.',
    },
    mission: {
      eyebrow: 'MANUFARMU',
      headline: 'Sauya tunanin manoma daga tsohuwar hanya zuwa noman zamani.',
      subheadline:
        'PADP na bayar da horo da shawarwari a gona a fannoni bakwai na aikin noma a Jihar Filato.',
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
          href: '#advisories',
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
          href: '#programmes',
        },
        {
          number: '04',
          title: 'Nemo Yankinka da Karamar Hukuma',
          pill: 'YANKUNAN NOMA 3 • KANANAN HUKUMOMI 17',
          summary:
            'Gano yankin nomanka, hedikwatar yanki, da inda Jami’in Tallafin Noma (VEA) ke aiki a Arewaci, Tsakiya, da Kudancin Filato.',
          highlights: [
            'Yankin Arewa (Jos), Yankin Tsakiya (Pankshin), da Yankin Kudu (Shendam)',
            'Cikakken jerin dukkan Kananan Hukumomi 17 na Jihar Filato',
            'Hanyar sadarwa kai tsaye zuwa ofisoshin tallafin noma na yankuna',
          ],
          ctaLabel: 'Duba yankunan aiki',
          href: '#coverage',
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
          subtitle: 'Yankin Arewa — Jos • Yankin Tsakiya — Pankshin • Yankin Kudu — Shendam',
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
      eyebrow: 'SHAWARWARIN NOMA',
      heading: 'Sabbin shawarwarin manoma da gargadin gona.',
      description: 'Cikakkun shawarwarin noma da kwararrun malaman PADP suka rubuta.',
      allTopics: 'Dukkan Batutuwa',
      empty: 'Babu shawarar da aka buga a wannan batu a yanzu.',
      cropsPrefix: 'Amfanin gona:',
      readFull: 'Karanta Cikakke →',
      stateWide: 'Fadin Jihar',
      upcoming: 'Mai zuwa',
      modalFallbackTitle: 'Shawarar Manoma',
      publishedLabel: 'An buga',
      cropFocusLabel: 'Amfanin Gona:',
      issuedByLabel: 'Daga:',
      closeAdvisory: 'Rufe Shawara',
    },
    programmes: {
      eyebrow: 'SHIRYE-SHIRYE',
      heading: 'Shirye-shiryen al’umma masu gudana da masu zuwa.',
      description:
        'Taron bita, shirye-shiryen Mata a Aikin Noma (WIA), da gonakin gwaji a fadin Jihar Filato.',
      registerCta: 'Yi Rajista a Matsayin Manomi →',
      empty: 'Babu shirin da ke gudana ko mai zuwa a halin yanzu.',
      scopeLabel: 'Yanki:',
      leadUnitLabel: 'Sashen Jagora:',
      categories: {
        TRAINING_WORKSHOP: 'Taron Horo',
        WIA_INITIATIVE: 'Shirin Mata (WIA)',
        CROP_DEMONSTRATION: 'Gonar Gwaji',
        ON_FARM_TRIAL: 'Gwajin Aikin Gona',
        COMMUNITY_OUTREACH: 'Wayar da Kan Al’umma',
      },
      statuses: {
        ACTIVE: 'Yana Gudana',
        PLANNED: 'An Tsara',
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
        gender: 'Jinsi',
        genderOptions: {
          'Not Specified': 'Ba a Bayyana Ba',
          Female: 'Mace',
          Male: 'Namiji',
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
      label: 'Tambayi PADP AI',
      ariaLabel: 'Tambayi PADP AI',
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
  'Select a valid gender option (Male, Female, or Not Specified)': 'Zabi sahihin jinsi.',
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
