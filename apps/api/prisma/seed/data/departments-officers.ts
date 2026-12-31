export interface DepartmentTemplate {
  code: string;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  jurisdictionScope: 'URBAN' | 'RURAL' | 'BOTH';
}

export const CORE_DEPARTMENTS: DepartmentTemplate[] = [
  {
    code: 'DISTRICT_ADMIN',
    nameEn: 'District Administration (Collectorate)',
    nameHi: 'जिला प्रशासन (कलेक्ट्रेट)',
    descriptionEn: 'District Magistrate, ADM offices, executive oversight, and escalated public grievances.',
    descriptionHi: 'जिलाधिकारी, अपर जिलाधिकारी कार्यालय, प्रशासनिक पर्यवेक्षण एवं उच्च स्तरीय शिकायत निवारण।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'NAGAR_NIGAM',
    nameEn: 'Nagar Nigam (Municipal Corporation)',
    nameHi: 'नगर निगम',
    descriptionEn: 'Urban municipal civic services, city roads, streetlights, urban sanitation, and parks.',
    descriptionHi: 'शहरी नागरिक सेवाएं, नगर सड़कें, स्ट्रीट लाइट, शहरी स्वच्छता और पार्क।',
    jurisdictionScope: 'URBAN',
  },
  {
    code: 'PWD',
    nameEn: 'Public Works Department (PWD)',
    nameHi: 'लोक निर्माण विभाग (PWD)',
    descriptionEn: 'District roads, bridges, highways, and public civil infrastructure maintenance.',
    descriptionHi: 'जनपद की प्रमुख सड़कें, पुल, राजमार्ग और लोक निर्माण अवसंरचना का रखरखाव।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'WATER_SUPPLY',
    nameEn: 'Jal Nigam / Jal Kal (Water Supply)',
    nameHi: 'जल निगम / जल कल विभाग',
    descriptionEn: 'Drinking water supply, pipeline repairs, handpumps, and urban-rural waterworks.',
    descriptionHi: 'पेयजल आपूर्ति, पाइपलाइन मरम्मत, हैंडपंप एवं जल संस्थान सेवाएं।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'ELECTRICITY',
    nameEn: 'Electricity Department (UPPCL / DISCOM)',
    nameHi: 'विद्युत विभाग (UPPCL)',
    descriptionEn: 'Power supply distribution, transformer faults, feeders, and electricity grievances (Helpline 1912).',
    descriptionHi: 'विद्युत आपूर्ति, ट्रांसफार्मर खराबी, फीडर एवं बिजली संबंधी शिकायतें (हेल्पलाइन 1912)।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'SANITATION',
    nameEn: 'Sanitation & Waste Management',
    nameHi: 'स्वच्छता एवं अपशिष्ट प्रबंधन',
    descriptionEn: 'Door-to-door waste collection, drainage cleaning, public toilets, and cleanliness drives.',
    descriptionHi: 'कूड़ा संग्रहण, नाली सफाई, सार्वजनिक शौचालय एवं स्वच्छता अभियान।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'RURAL_DEV',
    nameEn: 'Rural Development (Vikas Bhawan / BDO)',
    nameHi: 'ग्रामीण विकास (विकास भवन / BDO)',
    descriptionEn: 'CDO & BDO rural development works, rural drainage, and block-level schemes.',
    descriptionHi: 'सीडीओ एवं बीडीओ द्वारा संचालित ग्रामीण विकास कार्य, जल निकासी और ब्लॉक योजनाएं।',
    jurisdictionScope: 'RURAL',
  },
  {
    code: 'GRAM_PANCHAYAT',
    nameEn: 'Panchayati Raj / Gram Panchayat (VDO)',
    nameHi: 'पंचायती राज / ग्राम पंचायत (VDO)',
    descriptionEn: 'Village-level civic issues, Gram Sabha facilities, and panchayat infrastructure.',
    descriptionHi: 'ग्राम स्तरीय नागरिक समस्याएं, ग्राम सभा सुविधाएं और पंचायत बुनियादी ढांचा।',
    jurisdictionScope: 'RURAL',
  },
  {
    code: 'HEALTH',
    nameEn: 'Health & Medical Services (CMO Office)',
    nameHi: 'चिकित्सा एवं स्वास्थ्य विभाग (CMO)',
    descriptionEn: 'District hospitals, CHC/PHC public health centers, and sanitation-health alerts.',
    descriptionHi: 'जिला चिकित्सालय, सामुदायिक एवं प्राथमिक स्वास्थ्य केंद्र तथा जन स्वास्थ्य सेवाएं।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'EDUCATION',
    nameEn: 'Basic & Secondary Education (BSA / DIOS)',
    nameHi: 'बेसिक एवं माध्यमिक शिक्षा विभाग',
    descriptionEn: 'Government school facilities, infrastructure, drinking water, and mid-day meal oversight.',
    descriptionHi: 'सरकारी विद्यालयों की सुविधाएं, भवन, पेयजल एवं शिक्षा व्यवस्था से जुड़ी शिकायतें।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'SOCIAL_WELFARE',
    nameEn: 'Social Welfare (Samaj Kalyan)',
    nameHi: 'समाज कल्याण विभाग',
    descriptionEn: 'Pensions, scholarships, social welfare schemes, and beneficiary assistance.',
    descriptionHi: 'वृद्धावस्था पेंशन, छात्रवृत्ति और सामाजिक कल्याण योजनाओं से जुड़ी सेवाएं।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'REVENUE',
    nameEn: 'Revenue & Land Administration (Tehsil)',
    nameHi: 'राजस्व एवं भूमि प्रशासन (तहसील)',
    descriptionEn: 'Tehsil services, encroachment on public land, revenue records, and SDM grievances.',
    descriptionHi: 'तहसील सेवाएं, सार्वजनिक भूमि अतिक्रमण, राजस्व अभिलेख और एसडीएम शिकायत निवारण।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'POLICE_GRIEVANCE',
    nameEn: 'Police Public Grievance Cell',
    nameHi: 'पुलिस जनशिकायत प्रकोष्ठ',
    descriptionEn: 'Non-emergency civic traffic/encroachment/public-order grievance routing.',
    descriptionHi: 'गैर-आपातकालीन यातायात, सार्वजनिक व्यवस्था एवं जनशिकायत समन्वय।',
    jurisdictionScope: 'BOTH',
  },
  {
    code: 'DEVELOPMENT_AUTHORITY',
    nameEn: 'Urban Development Authority',
    nameHi: 'नगर विकास प्राधिकरण',
    descriptionEn: 'Planned urban sectors, building norms, civic parks, and authority colonies.',
    descriptionHi: 'नियोजित शहरी क्षेत्र, भवन निर्माण मानक, पार्क एवं विकास प्राधिकरण कॉलोनियां।',
    jurisdictionScope: 'URBAN',
  },
];

export interface DistrictDeptOverride {
  districtCode: string;
  deptCode: string;
  officialEmail?: string;
  officialPhone?: string;
  officeAddress?: string;
  sourceUrl: string;
  verificationStatus: 'VERIFIED' | 'VERIFICATION_REQUIRED';
}

export const DISTRICT_DEPT_OVERRIDES: DistrictDeptOverride[] = [
  // Gorakhpur
  { districtCode: 'GKP', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmgor@nic.in', officialPhone: '0551-2336005 / 9454417544', officeAddress: 'Collectorate, Gorakhpur', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'GKP', deptCode: 'NAGAR_NIGAM', officialEmail: 'nngor@nic.in', officialPhone: '0551-2333015 / 8189077819', officeAddress: 'Town Hall, Gorakhpur', sourceUrl: 'https://nagarnigamgkp.org', verificationStatus: 'VERIFIED' },
  { districtCode: 'GKP', deptCode: 'RURAL_DEV', officialEmail: 'cdogor@nic.in', officialPhone: '9454416251', officeAddress: 'Vikas Bhawan, Gorakhpur', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'GKP', deptCode: 'POLICE_GRIEVANCE', officialEmail: 'sspgkr-up@nic.in', officialPhone: '9454400273', officeAddress: 'SSP Office, Gorakhpur', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED' },

  // Lucknow
  { districtCode: 'LKO', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmluc@nic.in', officialPhone: '0522-2623024 / 9415005000', officeAddress: 'Room No. 49, Qaisar Bagh, Lucknow - 226001', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'LKO', deptCode: 'NAGAR_NIGAM', officialEmail: 'nnlko@nic.in', officialPhone: '1533 / 8189077822', officeAddress: 'Trilokinath Road, Lalbagh, Lucknow - 226001', sourceUrl: 'https://lmc.up.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'LKO', deptCode: 'RURAL_DEV', officialEmail: 'cdo.lu-up@gov.in', officialPhone: '9454465461', officeAddress: 'Vikas Bhawan, Indira Nagar, Lucknow - 226016', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFIED' },

  // Varanasi
  { districtCode: 'VNS', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmvar@nic.in', officialPhone: '0542-2508585 / 9454417579', officeAddress: 'Collectorate, Katchehry, Varanasi - 221002', sourceUrl: 'https://varanasi.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'VNS', deptCode: 'NAGAR_NIGAM', officialEmail: 'nagarnigamvns@gmail.com', officialPhone: '0542-2221709 / 0542-2221999', officeAddress: 'Sigra Road, Varanasi - 221010', sourceUrl: 'https://nnvns.org.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'VNS', deptCode: 'WATER_SUPPLY', officialPhone: '0542-2277959 / 8935000976', officeAddress: 'Jal Kal Vibhag, Varanasi', sourceUrl: 'https://nnvns.org.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'VNS', deptCode: 'RURAL_DEV', officialPhone: '0542-2501352 / 9454465283', officeAddress: 'Vikas Bhawan, Varanasi', sourceUrl: 'https://varanasi.nic.in', verificationStatus: 'VERIFIED' },

  // Prayagraj
  { districtCode: 'PRY', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmall@nic.in', officialPhone: '9454417517', officeAddress: 'Collectorate, Prayagraj', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'PRY', deptCode: 'NAGAR_NIGAM', officialPhone: '0532-2427221', officeAddress: '1, Sarojini Naidu Marg, Civil Lines, Prayagraj - 211001', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'PRY', deptCode: 'RURAL_DEV', officialEmail: 'cdo.ah-up@gov.in', officialPhone: '9454464532', officeAddress: 'Vikas Bhawan, Prayagraj', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'PRY', deptCode: 'ELECTRICITY', officialPhone: '1800-180-5025 / 1912', officeAddress: 'PuVVNL / UPPCL Prayagraj', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFIED' },

  // Meerut
  { districtCode: 'MRT', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmmee@nic.in', officialPhone: '9454417566', officeAddress: 'Collectorate, Meerut', sourceUrl: 'https://meerut.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'MRT', deptCode: 'NAGAR_NIGAM', officialEmail: 'nnmee@nic.in', officialPhone: '0121-2515133 / 1800-180-3090', officeAddress: 'Near Ghanta Ghar, Kaiser Ganj Road, Meerut - 250002', sourceUrl: 'https://www.meerutnagarnigam.com', verificationStatus: 'VERIFIED' },
  { districtCode: 'MRT', deptCode: 'RURAL_DEV', officialPhone: '9454416690', officeAddress: 'Vikas Bhawan, Meerut', sourceUrl: 'https://meerut.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'MRT', deptCode: 'POLICE_GRIEVANCE', officialEmail: 'sspmrt-up@nic.in', officialPhone: '9454400297', officeAddress: 'SSP Office, Meerut', sourceUrl: 'https://meerut.nic.in', verificationStatus: 'VERIFIED' },

  // Kanpur Nagar
  { districtCode: 'KNP', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmkap@nic.in', officialPhone: '0512-2306577 / 9454417554', officeAddress: '16/12, Civil Lines, Kanpur Nagar', sourceUrl: 'https://kanpurnagar.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'KNP', deptCode: 'NAGAR_NIGAM', officialEmail: 'mckanpur@yahoo.com', officialPhone: '0512-2541258 / 8189077821', officeAddress: 'Kanpur Municipal Corporation, Kanpur Nagar', sourceUrl: 'http://kmc.up.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'KNP', deptCode: 'RURAL_DEV', officialEmail: 'cdokap@nic.in', officialPhone: '0512-2535309 / 9454418877', officeAddress: 'Vikas Bhavan, Rawatpur, Kanpur Nagar', sourceUrl: 'https://kanpurnagar.nic.in', verificationStatus: 'VERIFIED' },

  // Ayodhya
  { districtCode: 'AYO', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmayo.up@up.gov.in', officialPhone: '05278-224205', officeAddress: 'Collectorate Ayodhya, Civil Lines, Ayodhya - 224001', sourceUrl: 'https://ayodhya.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'AYO', deptCode: 'NAGAR_NIGAM', officialEmail: 'nagarnigamayodhya@gmail.com', officialPhone: '05278-233093 / 8189077815', officeAddress: 'Nagar Nigam Ayodhya', sourceUrl: 'http://www.nagarnigamayodhya.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'AYO', deptCode: 'RURAL_DEV', officialEmail: 'cdo-ayo@up.gov.in', officialPhone: '05278-222285', officeAddress: 'Vikas Bhawan, Ayodhya', sourceUrl: 'https://ayodhya.nic.in', verificationStatus: 'VERIFIED' },

  // Agra
  { districtCode: 'AGR', deptCode: 'DISTRICT_ADMIN', officialPhone: '0562-2260184 / 9454417509', officeAddress: 'District Magistrate Collectorate, Agra - 282001', sourceUrl: 'https://agra.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'AGR', deptCode: 'NAGAR_NIGAM', officialEmail: 'amcagra@yahoo.com', officialPhone: '0562-2850499 / 8189077813', officeAddress: 'Near Soorsadan, M.G. Road, Sanjay Place, Agra - 282002', sourceUrl: 'https://nagarnigamagra.com', verificationStatus: 'VERIFIED' },
  { districtCode: 'AGR', deptCode: 'POLICE_GRIEVANCE', officialPhone: '0562-2227255', officeAddress: 'Police Commissionerate, Traffic Police Line, Shahganj, Agra', sourceUrl: 'https://agra.nic.in', verificationStatus: 'VERIFIED' },

  // Moradabad
  { districtCode: 'MBD', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmmor@nic.in', officialPhone: '0591-2413288', officeAddress: 'Collectorate, Civil Lines, Moradabad', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'MBD', deptCode: 'NAGAR_NIGAM', officialEmail: 'moradabadnagarnigam@gmail.com', officialPhone: '0591-2424200 / 9105900500', officeAddress: 'Civil Lines, Moradabad - 244001', sourceUrl: 'http://www.nagarnigammoradabad.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'MBD', deptCode: 'RURAL_DEV', officialEmail: 'cdomor@nic.in', officialPhone: '0591-2451657', officeAddress: 'Vikas Bhawan, Moradabad', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'MBD', deptCode: 'DEVELOPMENT_AUTHORITY', officialEmail: 'mrdda@nic.in', officialPhone: '0591-2450482', officeAddress: 'Moradabad Development Authority (MDA), Moradabad', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED' },

  // Bareilly
  { districtCode: 'BLY', deptCode: 'DISTRICT_ADMIN', officialEmail: 'dmbar@nic.in', officialPhone: '0581-2427043', officeAddress: 'Collectorate, Bareilly - 243001', sourceUrl: 'https://bareilly.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'BLY', deptCode: 'NAGAR_NIGAM', officialEmail: 'nagarayukt.bareilly@gmail.com', officialPhone: '0581-2550074 / 8189077816', officeAddress: 'Nagar Nigam Bareilly', sourceUrl: 'https://nagarnigambareilly.com', verificationStatus: 'VERIFIED' },
  { districtCode: 'BLY', deptCode: 'RURAL_DEV', officialEmail: 'cdo-bar@up.gov.in', officialPhone: '9454464642', officeAddress: 'Vikas Bhawan, Bareilly', sourceUrl: 'https://bareilly.nic.in', verificationStatus: 'VERIFIED' },
  { districtCode: 'BLY', deptCode: 'POLICE_GRIEVANCE', officialEmail: 'sspbry-up@nic.in', officialPhone: '0581-2457021', officeAddress: 'SSP Office, Bareilly - 243001', sourceUrl: 'https://bareilly.nic.in', verificationStatus: 'VERIFIED' },
];

export interface OfficerSeed {
  districtCode: string;
  deptCode: string;
  fullName?: string;
  designation: string;
  designationHi: string;
  recordCategory?: 'ADMINISTRATIVE' | 'ELECTED_MP' | 'ELECTED_MLA' | 'DEPARTMENT_HEAD';
  constituency?: string;
  cadreOrService?: string;
  officeAddress?: string;
  officialEmail?: string;
  officialPhone?: string;
  cugPhone?: string;
  sourceUrl: string;
  verificationStatus: 'VERIFIED' | 'VERIFICATION_REQUIRED';
  verificationNotes?: string;
  termNote?: string;
}

const DEFAULT_TERM_NOTE = 'Incumbents may change following government transfers or elections; verify live roster on official portals.';

export const OFFICERS_SEED: OfficerSeed[] = [
  // Gorakhpur (Verified from gorakhpur.nic.in)
  { districtCode: 'GKP', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Deepak Meena', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Collectorate, Gorakhpur', officialEmail: 'dmgor@nic.in', officialPhone: '0551-2336005', cugPhone: '9454417544', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'RURAL_DEV', fullName: 'Sh. Abhishek Kumar', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', officeAddress: 'Vikas Bhawan, Gorakhpur', officialEmail: 'cdogor@nic.in', cugPhone: '9454416251', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'REVENUE', fullName: 'Sh. Jai Prakash', designation: 'Additional District Magistrate (Finance & Revenue)', designationHi: 'अपर जिलाधिकारी (वित्त एवं राजस्व)', recordCategory: 'ADMINISTRATIVE', officialEmail: 'admgor-fr@nic.in', officialPhone: '0551-2337792', cugPhone: '9454417615', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Gajendra Kumar', designation: 'Additional District Magistrate (City)', designationHi: 'अपर जिलाधिकारी (नगर)', recordCategory: 'ADMINISTRATIVE', officialEmail: 'admgor-city@nic.in', officialPhone: '0551-2335430', cugPhone: '9454416211', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'POLICE_GRIEVANCE', fullName: 'Dr. Kaustubh', designation: 'Senior Superintendent of Police (SSP)', designationHi: 'वरिष्ठ पुलिस अधीक्षक (SSP)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IPS', officialEmail: 'sspgkr-up@nic.in', cugPhone: '9454400273', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'NAGAR_NIGAM', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officeAddress: 'Town Hall, Gorakhpur', officialEmail: 'nngor@nic.in', officialPhone: '0551-2333015', cugPhone: '8189077819', sourceUrl: 'https://gorakhpur.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', verificationNotes: 'Official contact verified; current incumbent name requires periodic check on portal.', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Ravindra Shukla (Ravi Kishan)', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Gorakhpur Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'GKP', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Yogi Adityanath', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Gorakhpur Urban Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Lucknow (Verified from lucknow.nic.in & lmc.up.nic.in)
  { districtCode: 'LKO', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Vishak G', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Room No. 49, Qaisar Bagh, Lucknow - 226001', officialEmail: 'dmluc@nic.in', officialPhone: '0522-2623024', cugPhone: '9415005000', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'LKO', deptCode: 'RURAL_DEV', fullName: 'Shri Prafull Kumar Sharma', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Vikas Bhawan, Indira Nagar, Lucknow - 226016', officialEmail: 'cdo.lu-up@gov.in', cugPhone: '9454465461', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'LKO', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Gaurav Kumar', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', cadreOrService: 'IAS', officeAddress: 'Trilokinath Road, Lalbagh, Lucknow - 226001', officialEmail: 'nnlko@nic.in', cugPhone: '8189077822', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'LKO', deptCode: 'POLICE_GRIEVANCE', designation: 'Commissioner of Police, Lucknow', designationHi: 'पुलिस आयुक्त, लखनऊ', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IPS', officeAddress: 'Lucknow Police Commissionerate', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', verificationNotes: 'Commissionerate office confirmed; verify incumbent name on UP Police portal.', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'LKO', deptCode: 'REVENUE', designation: 'ADM (Finance & Revenue)', designationHi: 'अपर जिलाधिकारी (वित्त एवं राजस्व)', recordCategory: 'ADMINISTRATIVE', officialEmail: 'admfr.lu-up@gov.in', cugPhone: '9415005004', sourceUrl: 'https://lucknow.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', verificationNotes: 'Official seat email/CUG verified; incumbent name to be confirmed via Who is Who.', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'LKO', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Rajnath Singh', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Lucknow Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'LKO', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. O. P. Srivastava', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Lucknow East Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Varanasi
  { districtCode: 'VNS', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Satyendra Kumar', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Collectorate, Katchehry, Varanasi - 221002', officialEmail: 'dmvar@nic.in', officialPhone: '0542-2508585', cugPhone: '9454417579', sourceUrl: 'https://varanasi.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'VNS', deptCode: 'RURAL_DEV', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', officeAddress: 'Vikas Bhawan, Varanasi', officialPhone: '0542-2501352', cugPhone: '9454465283', sourceUrl: 'https://varanasi.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'VNS', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Shashwat Tripurari', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', cadreOrService: 'IAS', officeAddress: 'Sigra Road, Varanasi - 221010', officialEmail: 'nagarnigamvns@gmail.com', officialPhone: '0542-2221711', sourceUrl: 'https://nnvns.org.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'VNS', deptCode: 'POLICE_GRIEVANCE', designation: 'Commissioner of Police, Varanasi', designationHi: 'पुलिस आयुक्त, वाराणसी', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IPS', sourceUrl: 'https://varanasi.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', verificationNotes: 'Commissionerate office confirmed; verify incumbent on Varanasi Police portal.', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'VNS', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Narendra Modi', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Varanasi Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'VNS', deptCode: 'DISTRICT_ADMIN', fullName: 'Dr. Neelkanth Tiwari', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Varanasi South Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Prayagraj
  { districtCode: 'PRY', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Manish Kumar Verma', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Collectorate, Prayagraj', officialEmail: 'dmall@nic.in', cugPhone: '9454417517', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'PRY', deptCode: 'RURAL_DEV', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', officialEmail: 'cdo.ah-up@gov.in', cugPhone: '9454464532', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'PRY', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Seelam Sai Teja', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', cadreOrService: 'IAS', officeAddress: '1, Sarojini Naidu Marg, Civil Lines, Prayagraj - 211001', officialPhone: '0532-2427221', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'PRY', deptCode: 'POLICE_GRIEVANCE', designation: 'Commissioner of Police, Prayagraj', designationHi: 'पुलिस आयुक्त, प्रयागराज', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IPS', sourceUrl: 'https://prayagraj.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'PRY', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Ujjwal Raman Singh', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Allahabad (Prayagraj) Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'PRY', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Sidharth Nath Singh', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Allahabad West Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Meerut
  { districtCode: 'MRT', deptCode: 'DISTRICT_ADMIN', fullName: 'Dr. Vijay Kumar Singh', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officialEmail: 'dmmee@nic.in', cugPhone: '9454417566', sourceUrl: 'https://meerut.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MRT', deptCode: 'RURAL_DEV', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', cugPhone: '9454416690', sourceUrl: 'https://meerut.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MRT', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Saurabh Gangwar', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officialEmail: 'nnmee@nic.in', officialPhone: '0121-2515133', cugPhone: '8395881802', sourceUrl: 'https://www.meerutnagarnigam.com', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MRT', deptCode: 'POLICE_GRIEVANCE', designation: 'Senior Superintendent of Police (SSP)', designationHi: 'वरिष्ठ पुलिस अधीक्षक (SSP)', recordCategory: 'ADMINISTRATIVE', officialEmail: 'sspmrt-up@nic.in', cugPhone: '9454400297', sourceUrl: 'https://meerut.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MRT', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Arun Govil', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Meerut Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MRT', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Rafiq Ansari', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Meerut City Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Kanpur Nagar
  { districtCode: 'KNP', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Mahendra Singh Tanwar', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: '16/12, Civil Lines, Kanpur Nagar', officialEmail: 'dmkap@nic.in', officialPhone: '0512-2306577', cugPhone: '9454417554', sourceUrl: 'https://kanpurnagar.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'KNP', deptCode: 'RURAL_DEV', fullName: 'Shri Abhinav J. Jain', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Vikas Bhavan, Rawatpur, Kanpur Nagar', officialEmail: 'cdokap@nic.in', officialPhone: '0512-2535309', cugPhone: '9454418877', sourceUrl: 'https://kanpurnagar.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'KNP', deptCode: 'REVENUE', fullName: 'Shri Vivek Chaturvedi', designation: 'ADM (Finance & Revenue)', designationHi: 'अपर जिलाधिकारी (वित्त एवं राजस्व)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'PCS', officeAddress: 'Collectorate, Civil Lines, Kanpur Nagar', officialEmail: 'admkap-fr@nic.in', officialPhone: '0512-2306585', cugPhone: '9454417625', sourceUrl: 'https://kanpurnagar.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'KNP', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Shiv Sharanappa G.N.', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officialEmail: 'mckanpur@yahoo.com', officialPhone: '0512-2541258', cugPhone: '8189077821', sourceUrl: 'http://kmc.up.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'KNP', deptCode: 'POLICE_GRIEVANCE', designation: 'Commissioner of Police, Kanpur Nagar', designationHi: 'पुलिस आयुक्त, कानपुर नगर', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IPS', sourceUrl: 'https://kanpurnagar.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'KNP', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Ramesh Awasthi', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Kanpur Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'KNP', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Surendra Maithani', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Govind Nagar Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Ayodhya
  { districtCode: 'AYO', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Shashank Tripathi', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Collectorate Ayodhya, Civil Lines, Ayodhya - 224001', officialEmail: 'dmayo.up@up.gov.in', officialPhone: '05278-224205', sourceUrl: 'https://ayodhya.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AYO', deptCode: 'RURAL_DEV', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', officeAddress: 'Vikas Bhawan, Ayodhya', officialEmail: 'cdo-ayo@up.gov.in', officialPhone: '05278-222285', sourceUrl: 'https://ayodhya.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AYO', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Jayendra Kumar', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officialEmail: 'nagarnigamayodhya@gmail.com', officialPhone: '05278-233093', cugPhone: '8189077815', sourceUrl: 'http://www.nagarnigamayodhya.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AYO', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Awadhesh Prasad', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Faizabad (Ayodhya) Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AYO', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Ved Prakash Gupta', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Ayodhya Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Agra
  { districtCode: 'AGR', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Manish Bansal', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'District Magistrate Collectorate, Agra - 282001', officialEmail: 'dmagr@nic.in', officialPhone: '0562-2260184', cugPhone: '9454417509', sourceUrl: 'https://agra.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AGR', deptCode: 'POLICE_GRIEVANCE', fullName: 'Shri Deepak Kumar', designation: 'Commissioner of Police, Agra', designationHi: 'पुलिस आयुक्त, आगरा', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IPS', officeAddress: 'Traffic Police Line, Shahganj, Agra', officialPhone: '0562-2227255', sourceUrl: 'https://agra.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AGR', deptCode: 'NAGAR_NIGAM', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officeAddress: 'Sanjay Place, M.G. Road, Agra - 282002', officialEmail: 'amcagra@yahoo.com', officialPhone: '0562-2850499', cugPhone: '8189077813', sourceUrl: 'https://nagarnigamagra.com', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AGR', deptCode: 'DISTRICT_ADMIN', fullName: 'Prof. S. P. Singh Baghel', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Agra (SC) Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'AGR', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Purushottam Khandelwal', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Agra North Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Moradabad
  { districtCode: 'MBD', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Anunaya Jha', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Collectorate, Moradabad', officialEmail: 'dmmor@nic.in', officialPhone: '0591-2413288', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MBD', deptCode: 'RURAL_DEV', fullName: 'Ms. Mrunalee Avinash Joshi', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Vikas Bhawan, Moradabad', officialEmail: 'cdomor@nic.in', officialPhone: '0591-2451657', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MBD', deptCode: 'DEVELOPMENT_AUTHORITY', fullName: 'Shri Anubhav Singh', designation: 'Vice Chairman, MDA', designationHi: 'उपाध्यक्ष, मुरादाबाद विकास प्राधिकरण', recordCategory: 'DEPARTMENT_HEAD', cadreOrService: 'IAS', officialEmail: 'mrdda@nic.in', officialPhone: '0591-2450482', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MBD', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Himanshu Kaushik', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officeAddress: 'Civil Lines, Moradabad - 244001', officialEmail: 'moradabadnagarnigam@gmail.com', officialPhone: '0591-2424200', cugPhone: '9105900500', sourceUrl: 'https://moradabad.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MBD', deptCode: 'DISTRICT_ADMIN', fullName: 'Smt. Ruchi Vira', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Moradabad Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'MBD', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Ritesh Kumar Gupta', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Moradabad Nagar Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },

  // Bareilly
  { districtCode: 'BLY', deptCode: 'DISTRICT_ADMIN', fullName: 'Shri Avinash Singh', designation: 'District Magistrate (DM)', designationHi: 'जिलाधिकारी (DM)', recordCategory: 'ADMINISTRATIVE', cadreOrService: 'IAS', officeAddress: 'Collectorate, Bareilly - 243001', officialEmail: 'dmbar@nic.in', officialPhone: '0581-2427043', sourceUrl: 'https://bareilly.nic.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'BLY', deptCode: 'RURAL_DEV', designation: 'Chief Development Officer (CDO)', designationHi: 'मुख्य विकास अधिकारी (CDO)', recordCategory: 'ADMINISTRATIVE', officeAddress: 'Vikas Bhawan, Bareilly', officialEmail: 'cdo-bar@up.gov.in', cugPhone: '9454464642', sourceUrl: 'https://bareilly.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'BLY', deptCode: 'NAGAR_NIGAM', fullName: 'Shri Sanjeev Kumar Maurya', designation: 'Municipal Commissioner (Nagar Ayukt)', designationHi: 'नगर आयुक्त', recordCategory: 'DEPARTMENT_HEAD', officialEmail: 'nagarayukt.bareilly@gmail.com', officialPhone: '0581-2550074', cugPhone: '8189077816', sourceUrl: 'https://nagarnigambareilly.com', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'BLY', deptCode: 'POLICE_GRIEVANCE', designation: 'Senior Superintendent of Police (SSP)', designationHi: 'वरिष्ठ पुलिस अधीक्षक (SSP)', recordCategory: 'ADMINISTRATIVE', officialEmail: 'sspbry-up@nic.in', officialPhone: '0581-2457021', sourceUrl: 'https://bareilly.nic.in', verificationStatus: 'VERIFICATION_REQUIRED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'BLY', deptCode: 'DISTRICT_ADMIN', fullName: 'Sh. Chhatrapal Singh Gangwar', designation: 'Member of Parliament (Lok Sabha)', designationHi: 'सांसद (लोक सभा)', recordCategory: 'ELECTED_MP', constituency: 'Bareilly Lok Sabha', sourceUrl: 'https://sansad.in/ls', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
  { districtCode: 'BLY', deptCode: 'DISTRICT_ADMIN', fullName: 'Dr. Arun Kumar Saxena', designation: 'Member of Legislative Assembly (MLA)', designationHi: 'विधायक (विधान सभा)', recordCategory: 'ELECTED_MLA', constituency: 'Bareilly City Assembly', sourceUrl: 'https://uplegisassembly.gov.in', verificationStatus: 'VERIFIED', termNote: DEFAULT_TERM_NOTE },
];
