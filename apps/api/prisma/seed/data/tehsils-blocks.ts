export interface TehsilSeed {
  districtCode: string;
  nameEn: string;
  nameHi: string;
  sdmPhone?: string;
  sdmEmail?: string;
  tehsildarPhone?: string;
  sourceUrl: string;
}

export interface BlockSeed {
  districtCode: string;
  tehsilNameEn?: string;
  nameEn: string;
  nameHi: string;
  bdoPhone?: string;
  bdoEmail?: string;
  sourceUrl: string;
}

export const TEHSILS_SEED: TehsilSeed[] = [
  // Gorakhpur (7)
  { districtCode: 'GKP', nameEn: 'Sadar', nameHi: 'सदर', sdmPhone: '0551-2333461 / 9454416215', tehsildarPhone: '9454416222', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', nameEn: 'Khajni', nameHi: 'खजनी', sdmPhone: '05521-251013 / 9454416221', tehsildarPhone: '9454416230', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', nameEn: 'Gola', nameHi: 'गोला', sdmPhone: '05525-231250 / 9454416217', tehsildarPhone: '9454416226', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', nameEn: 'Bansgaon', nameHi: 'बांसगांव', sdmPhone: '05521-230006 / 9454416216', tehsildarPhone: '9454416224', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', nameEn: 'Campierganj', nameHi: 'कैम्पियरगंज', sdmPhone: '05524-248322 / 9454416219', tehsildarPhone: '9454416228', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', nameEn: 'Chauri Chaura', nameHi: 'चौरी चौरा', sdmPhone: '0551-2526444 / 9454416218', tehsildarPhone: '9454416227', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', nameEn: 'Sahjanwa', nameHi: 'सहजनवा', sdmPhone: '0551-2700154 / 9454416220', tehsildarPhone: '9454416229', sourceUrl: 'https://gorakhpur.nic.in' },

  // Lucknow (5)
  { districtCode: 'LKO', nameEn: 'Sadar', nameHi: 'सदर', sdmPhone: '9454416490', sdmEmail: 'sdmsadar.lu-up@gov.in', tehsildarPhone: '9454416505', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', nameEn: 'Malihabad', nameHi: 'मलिहाबाद', sdmPhone: '9454416492', sdmEmail: 'sdmmld.lu-up@gov.in', tehsildarPhone: '9454416507', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', nameEn: 'Bakshi Ka Talab', nameHi: 'बख्शी का तालाब', sdmPhone: '9454416493', sdmEmail: 'sdmbkt.lu-up@gov.in', tehsildarPhone: '9454416508', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', nameEn: 'Sarojini Nagar', nameHi: 'सरोजिनी नगर', sdmPhone: '9454416511', sdmEmail: 'sdmsng.lu-up@gov.in', tehsildarPhone: '9454416503', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', nameEn: 'Mohanlalganj', nameHi: 'मोहनलालगंज', sdmPhone: '9454416491', sdmEmail: 'sdmmlg.lu-up@gov.in', tehsildarPhone: '9454416506', sourceUrl: 'https://lucknow.nic.in' },

  // Varanasi (3)
  { districtCode: 'VNS', nameEn: 'Sadar', nameHi: 'सदर', sdmPhone: '9454417040', tehsildarPhone: '9454417042', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', nameEn: 'Pindra', nameHi: 'पिंडरा', sdmPhone: '9454417039', tehsildarPhone: '9454417043', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', nameEn: 'Raja Talab', nameHi: 'राजा तालाब', sdmPhone: '9454417037', tehsildarPhone: '9454417044', sourceUrl: 'https://varanasi.nic.in' },

  // Prayagraj (8)
  { districtCode: 'PRY', nameEn: 'Sadar', nameHi: 'सदर', sdmPhone: '9454417814', sdmEmail: 'sdmsada.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Soraon', nameHi: 'सोरांव', sdmPhone: '9454417815', sdmEmail: 'sdmsora.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Phulpur', nameHi: 'फूलपुर', sdmPhone: '9454417816', sdmEmail: 'sdmphul.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Handia', nameHi: 'हंडिया', sdmPhone: '9454417817', sdmEmail: 'sdmhand.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Karchhana', nameHi: 'करछना', sdmPhone: '9454417818', sdmEmail: 'sdmkarc.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Bara', nameHi: 'बारा', sdmPhone: '9454417819', sdmEmail: 'sdmbara.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Meja', nameHi: 'मेजा', sdmPhone: '9454417820', sdmEmail: 'sdmmeja.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', nameEn: 'Koraon', nameHi: 'कोरांव', sdmPhone: '9454417821', sdmEmail: 'sdmkora.ah-up@gov.in', sourceUrl: 'https://prayagraj.nic.in' },

  // Meerut (3)
  { districtCode: 'MRT', nameEn: 'Meerut (Sadar)', nameHi: 'मेरठ (सदर)', sdmPhone: '9454416685', tehsildarPhone: '9454416692', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', nameEn: 'Mawana', nameHi: 'मवाना', sdmPhone: '9454416686', tehsildarPhone: '9454416693', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', nameEn: 'Sardhana', nameHi: 'सरधना', sdmPhone: '9454416687', tehsildarPhone: '9454416694', sourceUrl: 'https://meerut.nic.in' },

  // Kanpur Nagar (4)
  { districtCode: 'KNP', nameEn: 'Kanpur Sadar', nameHi: 'कानपुर सदर', sdmPhone: '0512-2305905 / 9454416385', tehsildarPhone: '9454416388', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', nameEn: 'Bilhaur', nameHi: 'बिल्हौर', sdmPhone: '9454416386', tehsildarPhone: '9454416389', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', nameEn: 'Ghatampur', nameHi: 'घाटमपुर', sdmPhone: '9454416387', tehsildarPhone: '9454416390', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', nameEn: 'Narwal', nameHi: 'नरवल', sourceUrl: 'https://kanpurnagar.nic.in' },

  // Ayodhya (5)
  { districtCode: 'AYO', nameEn: 'Sadar', nameHi: 'सदर', sdmPhone: '9454416103', tehsildarPhone: '9454416107', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', nameEn: 'Sohawal', nameHi: 'सोहावल', sdmPhone: '9454416106', tehsildarPhone: '9454416110', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', nameEn: 'Bikapur', nameHi: 'बीकापुर', sdmPhone: '9454416104', tehsildarPhone: '9454416108', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', nameEn: 'Milkipur', nameHi: 'मिल्कीपुर', sdmPhone: '9454416105', tehsildarPhone: '9454416109', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', nameEn: 'Rudauli', nameHi: 'रुदौली', sdmPhone: '9454416122', tehsildarPhone: '9454416123', sourceUrl: 'https://ayodhya.nic.in' },

  // Agra (6)
  { districtCode: 'AGR', nameEn: 'Sadar', nameHi: 'सदर', sdmPhone: '9454419027', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', nameEn: 'Etmadpur', nameHi: 'एत्मादपुर', sdmPhone: '9454417667', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', nameEn: 'Kirawali', nameHi: 'किरावली', sdmPhone: '9454417670', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', nameEn: 'Kheragarh', nameHi: 'खेरागढ़', sdmPhone: '9454417669', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', nameEn: 'Fatehabad', nameHi: 'फतेहाबाद', sdmPhone: '9454417668', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', nameEn: 'Bah', nameHi: 'बाह', sdmPhone: '9454417666', sourceUrl: 'https://agra.nic.in' },

  // Moradabad (4)
  { districtCode: 'MBD', nameEn: 'Moradabad Sadar', nameHi: 'मुरादाबाद सदर', sdmPhone: '9454416868', sdmEmail: 'sdmmor@nic.in', tehsildarPhone: '9454416875', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', nameEn: 'Bilari', nameHi: 'बिलारी', sdmPhone: '9454416874', sdmEmail: 'sdmmor-bilari@nic.in', tehsildarPhone: '9454416876', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', nameEn: 'Kanth', nameHi: 'कांठ', sdmPhone: '9454416873', sdmEmail: 'sdmmor-kanth@nic.in', tehsildarPhone: '9454416880', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', nameEn: 'Thakurdwara', nameHi: 'ठाकुरद्वारा', sdmPhone: '9454416872', sdmEmail: 'sdmmor-thakurdwara@nic.in', tehsildarPhone: '9454416879', sourceUrl: 'https://moradabad.nic.in' },

  // Bareilly (6)
  { districtCode: 'BLY', nameEn: 'Bareilly Sadar', nameHi: 'बरेली सदर', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', nameEn: 'Aonla', nameHi: 'आंवला', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', nameEn: 'Baheri', nameHi: 'बहेड़ी', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', nameEn: 'Faridpur', nameHi: 'फरीदपुर', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', nameEn: 'Meerganj', nameHi: 'मीरगंज', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', nameEn: 'Nawabganj', nameHi: 'नवाबगंज', sourceUrl: 'https://bareilly.nic.in' },
];

export const BLOCKS_SEED: BlockSeed[] = [
  // Gorakhpur (19)
  { districtCode: 'GKP', tehsilNameEn: 'Campierganj', nameEn: 'Campierganj', nameHi: 'कैम्पियरगंज', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sadar', nameEn: 'Jungle Kauria', nameHi: 'जंगल कौड़िया', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sadar', nameEn: 'Chargawa', nameHi: 'चरगांवा', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sadar', nameEn: 'Bhathat', nameHi: 'भटहट', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sadar', nameEn: 'Khorabar', nameHi: 'खोराबार', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sadar', nameEn: 'Pipraich', nameHi: 'पिपराइच', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sahjanwa', nameEn: 'Sahjanwa', nameHi: 'सहजनवा', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sahjanwa', nameEn: 'Pali', nameHi: 'पाली', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Sahjanwa', nameEn: 'Piprauli', nameHi: 'पिपरौली', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Khajni', nameEn: 'Khajni', nameHi: 'खजनी', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Khajni', nameEn: 'Belghat', nameHi: 'बेलघाट', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Chauri Chaura', nameEn: 'Sardar Nagar', nameHi: 'सरदार नगर', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Chauri Chaura', nameEn: 'Brahmpur', nameHi: 'ब्रह्मपुर', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Bansgaon', nameEn: 'Bansgaon', nameHi: 'बांसगांव', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Bansgaon', nameEn: 'Kauriram', nameHi: 'कौड़ीराम', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Bansgaon', nameEn: 'Gagaha', nameHi: 'गगहा', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Gola', nameEn: 'Gola', nameHi: 'गोला', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Gola', nameEn: 'Barhalganj', nameHi: 'बड़हलगंज', sourceUrl: 'https://gorakhpur.nic.in' },
  { districtCode: 'GKP', tehsilNameEn: 'Gola', nameEn: 'Uruwa', nameHi: 'उरुवा', sourceUrl: 'https://gorakhpur.nic.in' },

  // Lucknow (8)
  { districtCode: 'LKO', tehsilNameEn: 'Bakshi Ka Talab', nameEn: 'Bakshi Ka Talab', nameHi: 'बख्शी का तालाब', bdoPhone: '9454465466', bdoEmail: 'blockbkt@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Sadar', nameEn: 'Chinhat', nameHi: 'चिनहट', bdoPhone: '9454465467', bdoEmail: 'bdochinhatlko@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Mohanlalganj', nameEn: 'Gosaiganj', nameHi: 'गोसाईंगंज', bdoPhone: '9454465470', bdoEmail: 'bdogosaiganj@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Sadar', nameEn: 'Kakori', nameHi: 'काकोरी', bdoPhone: '9454465468', bdoEmail: 'bdokkr@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Malihabad', nameEn: 'Mall', nameHi: 'माल', bdoPhone: '9454465464', bdoEmail: 'bdomalllko@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Malihabad', nameEn: 'Malihabad', nameHi: 'मलिहाबाद', bdoPhone: '9454465465', bdoEmail: 'bdomalihabad@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Mohanlalganj', nameEn: 'Mohanlalganj', nameHi: 'मोहनलालगंज', bdoPhone: '9454465471', bdoEmail: 'bdomohanlalganj@gmail.com', sourceUrl: 'https://lucknow.nic.in' },
  { districtCode: 'LKO', tehsilNameEn: 'Sarojini Nagar', nameEn: 'Sarojini Nagar', nameHi: 'सरोजिनी नगर', bdoPhone: '9454465469', bdoEmail: 'bdosng@gmail.com', sourceUrl: 'https://lucknow.nic.in' },

  // Varanasi (8)
  { districtCode: 'VNS', tehsilNameEn: 'Raja Talab', nameEn: 'Arajiline', nameHi: 'आराजी लाइन', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Pindra', nameEn: 'Baragaon', nameHi: 'बड़ागांव', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Sadar', nameEn: 'Chiraigaon', nameHi: 'चिरईगांव', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Sadar', nameEn: 'Cholapur', nameHi: 'चोलापुर', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Pindra', nameEn: 'Harhua', nameHi: 'हरहुआ', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Sadar', nameEn: 'Kashi Vidyapeeth', nameHi: 'काशी विद्यापीठ', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Pindra', nameEn: 'Pindra', nameHi: 'पिंडरा', sourceUrl: 'https://varanasi.nic.in' },
  { districtCode: 'VNS', tehsilNameEn: 'Raja Talab', nameEn: 'Sevapuri', nameHi: 'सेवापुरी', sourceUrl: 'https://varanasi.nic.in' },

  // Prayagraj (23)
  { districtCode: 'PRY', tehsilNameEn: 'Karchhana', nameEn: 'Chaka', nameHi: 'चाका', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Karchhana', nameEn: 'Karchhana', nameHi: 'करछना', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Karchhana', nameEn: 'Kaundhiyara', nameHi: 'कौंधियारा', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Koraon', nameEn: 'Koraon', nameHi: 'कोरांव', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Phulpur', nameEn: 'Bahariya', nameHi: 'बहरिया', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Phulpur', nameEn: 'Phulpur', nameHi: 'फूलपुर', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Phulpur', nameEn: 'Bahadurpur', nameHi: 'बहादुरपुर', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Phulpur', nameEn: 'Sahson', nameHi: 'सहसों', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Bara', nameEn: 'Jasra', nameHi: 'जसरा', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Bara', nameEn: 'Shankargarh', nameHi: 'शंकरगढ़', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Meja', nameEn: 'Uruwa', nameHi: 'उरुवा', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Meja', nameEn: 'Meja', nameHi: 'मेजा', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Meja', nameEn: 'Manda', nameHi: 'मांडा', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Soraon', nameEn: 'Kaurihar', nameHi: 'कौड़िहार', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Soraon', nameEn: 'Holagarh', nameHi: 'होलागढ़', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Soraon', nameEn: 'Mauaima', nameHi: 'मऊआइमा', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Soraon', nameEn: 'Soraon', nameHi: 'सोरांव', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Soraon', nameEn: 'Shringverpur Dham', nameHi: 'शृंगवेरपुर धाम', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Soraon', nameEn: 'Bhagwatpur', nameHi: 'भगवतपुर', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Handia', nameEn: 'Pratappur', nameHi: 'प्रतापपुर', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Handia', nameEn: 'Saidabad', nameHi: 'सैदाबाद', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Handia', nameEn: 'Dhanupur', nameHi: 'धनूपुर', sourceUrl: 'https://prayagraj.nic.in' },
  { districtCode: 'PRY', tehsilNameEn: 'Handia', nameEn: 'Handia', nameHi: 'हंडिया', sourceUrl: 'https://prayagraj.nic.in' },

  // Meerut (12)
  { districtCode: 'MRT', tehsilNameEn: 'Sardhana', nameEn: 'Saroorpur', nameHi: 'सरूरपुर', bdoPhone: '9454465092', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Sardhana', nameEn: 'Sardhana', nameHi: 'सरधना', bdoPhone: '9454465093', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Sardhana', nameEn: 'Daurala', nameHi: 'दौराला', bdoPhone: '9454465094', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Mawana', nameEn: 'Mawana', nameHi: 'मवाना', bdoPhone: '9454465095', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Mawana', nameEn: 'Hastinapur', nameHi: 'हस्तिनापुर', bdoPhone: '9454465096', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Mawana', nameEn: 'Parikshitgarh', nameHi: 'परीक्षितगढ़', bdoPhone: '9454465097', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Meerut (Sadar)', nameEn: 'Machra', nameHi: 'माछरा', bdoPhone: '9454465098', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Meerut (Sadar)', nameEn: 'Rohta', nameHi: 'रोहटा', bdoPhone: '9454465099', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Meerut (Sadar)', nameEn: 'Jani Khurd', nameHi: 'जानी खुर्द', bdoPhone: '9454465101', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Meerut (Sadar)', nameEn: 'Meerut', nameHi: 'मेरठ', bdoPhone: '9454465102', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Meerut (Sadar)', nameEn: 'Rajpura', nameHi: 'रजपुरा', bdoPhone: '9454465103', sourceUrl: 'https://meerut.nic.in' },
  { districtCode: 'MRT', tehsilNameEn: 'Meerut (Sadar)', nameEn: 'Kharkhoda', nameHi: 'खरखौदा', bdoPhone: '9454465104', sourceUrl: 'https://meerut.nic.in' },

  // Kanpur Nagar (10)
  { districtCode: 'KNP', tehsilNameEn: 'Bilhaur', nameEn: 'Kakwan', nameHi: 'ककवन', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Bilhaur', nameEn: 'Bilhaur', nameHi: 'बिल्हौर', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Bilhaur', nameEn: 'Shivrajpur', nameHi: 'शिवराजपुर', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Bilhaur', nameEn: 'Chaubeypur', nameHi: 'चौबेपुर', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Kanpur Sadar', nameEn: 'Kalyanpur', nameHi: 'कल्याणपुर', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Kanpur Sadar', nameEn: 'Vidhnu', nameHi: 'बिधनू', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Narwal', nameEn: 'Sarsaul', nameHi: 'सरसौल', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Narwal', nameEn: 'Bhitargaon', nameHi: 'भीतरगांव', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Ghatampur', nameEn: 'Patara', nameHi: 'पतारा', sourceUrl: 'https://kanpurnagar.nic.in' },
  { districtCode: 'KNP', tehsilNameEn: 'Ghatampur', nameEn: 'Ghatampur', nameHi: 'घाटमपुर', sourceUrl: 'https://kanpurnagar.nic.in' },

  // Ayodhya (11)
  { districtCode: 'AYO', tehsilNameEn: 'Sadar', nameEn: 'Masodha', nameHi: 'मसौधा', bdoPhone: '9454465335', bdoEmail: 'bdo.msd@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Sohawal', nameEn: 'Sohawal', nameHi: 'सोहावल', bdoPhone: '9454465334', bdoEmail: 'bdo.shw@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Bikapur', nameEn: 'Bikapur', nameHi: 'बीकापुर', bdoPhone: '9454465338', bdoEmail: 'bdo.bkp@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Milkipur', nameEn: 'Milkipur', nameHi: 'मिल्कीपुर', bdoPhone: '9454465331', bdoEmail: 'bdo.mkp@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Sadar', nameEn: 'Maya Bazar', nameHi: 'माया बाजार', bdoPhone: '9454465337', bdoEmail: 'bdo.myb@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Sadar', nameEn: 'Pura Bazar', nameHi: 'पूरा बाजार', bdoPhone: '9454465336', bdoEmail: 'bdo.prb@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Milkipur', nameEn: 'Haringtonganj', nameHi: 'हरिंग्टनगंज', bdoPhone: '9454465332', bdoEmail: 'bdo.htn@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Milkipur', nameEn: 'Amaniganj', nameHi: 'अमानीगंज', bdoPhone: '9454465330', bdoEmail: 'bdo.amj@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Bikapur', nameEn: 'Tarun', nameHi: 'तारुन', bdoPhone: '9454465339', bdoEmail: 'bdo.trn@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Rudauli', nameEn: 'Mawai', nameHi: 'मवई', bdoPhone: '9454465340', bdoEmail: 'bdo.mvi@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },
  { districtCode: 'AYO', tehsilNameEn: 'Rudauli', nameEn: 'Rudauli', nameHi: 'रुदौली', bdoPhone: '9454465341', bdoEmail: 'bdo.rud@gmail.com', sourceUrl: 'https://ayodhya.nic.in' },

  // Agra (15)
  { districtCode: 'AGR', tehsilNameEn: 'Kirawali', nameEn: 'Achhnera', nameHi: 'अछनेरा', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Sadar', nameEn: 'Akola', nameHi: 'अकोला', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Bah', nameEn: 'Bah', nameHi: 'बाह', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Sadar', nameEn: 'Barauli Ahir', nameHi: 'बरौली अहीर', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Sadar', nameEn: 'Bichpuri', nameHi: 'बिचपुरी', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Etmadpur', nameEn: 'Etmadpur', nameHi: 'एत्मादपुर', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Fatehabad', nameEn: 'Fatehabad', nameHi: 'फतेहाबाद', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Kirawali', nameEn: 'Fatehpur Sikri', nameHi: 'फतेहपुर सीकरी', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Kheragarh', nameEn: 'Jagner', nameHi: 'जगनेर', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Bah', nameEn: 'Jaitpur Kalan', nameHi: 'जैतपुर कलां', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Etmadpur', nameEn: 'Khandauli', nameHi: 'खंदौली', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Kheragarh', nameEn: 'Kheragarh', nameHi: 'खेरागढ़', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Bah', nameEn: 'Pinahat', nameHi: 'पिनाहट', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Kheragarh', nameEn: 'Saiyan', nameHi: 'सैंया', sourceUrl: 'https://agra.nic.in' },
  { districtCode: 'AGR', tehsilNameEn: 'Fatehabad', nameEn: 'Shamsabad', nameHi: 'शमसाबाद', sourceUrl: 'https://agra.nic.in' },

  // Moradabad (8)
  { districtCode: 'MBD', tehsilNameEn: 'Moradabad Sadar', nameEn: 'Moradabad', nameHi: 'मुरादाबाद', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Moradabad Sadar', nameEn: 'Mundapandey', nameHi: 'मूंढापांडे', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Moradabad Sadar', nameEn: 'Bhagatpur Tanda', nameHi: 'भगतपुर टांडा', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Bilari', nameEn: 'Bilari', nameHi: 'बिलारी', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Bilari', nameEn: 'Kundarki', nameHi: 'कुंदरकी', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Kanth', nameEn: 'Chajlet', nameHi: 'छजलैट', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Thakurdwara', nameEn: 'Thakurdwara', nameHi: 'ठाकुरद्वारा', sourceUrl: 'https://moradabad.nic.in' },
  { districtCode: 'MBD', tehsilNameEn: 'Thakurdwara', nameEn: 'Dilari', nameHi: 'डिलारी', sourceUrl: 'https://moradabad.nic.in' },

  // Bareilly (15)
  { districtCode: 'BLY', tehsilNameEn: 'Aonla', nameEn: 'Alampur Jafarabad', nameHi: 'आलमपुर जाफराबाद', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Baheri', nameEn: 'Baheri', nameHi: 'बहेड़ी', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Nawabganj', nameEn: 'Bhadpura', nameHi: 'भदपुरा', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Bareilly Sadar', nameEn: 'Bhojipura', nameHi: 'भोजीपुरा', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Faridpur', nameEn: 'Bhuta', nameHi: 'भुता', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Bareilly Sadar', nameEn: 'Bithri Chainpur', nameHi: 'बिथरी चैनपुर', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Baheri', nameEn: 'Damkhoda', nameHi: 'दमखोदा', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Faridpur', nameEn: 'Faridpur', nameHi: 'फरीदपुर', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Meerganj', nameEn: 'Fatehganj West', nameHi: 'फतेहगंज पश्चिमी', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Bareilly Sadar', nameEn: 'Kyara', nameHi: 'क्यारा', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Aonla', nameEn: 'Majhgawan', nameHi: 'मझगवां', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Meerganj', nameEn: 'Meerganj', nameHi: 'मीरगंज', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Nawabganj', nameEn: 'Nawabganj', nameHi: 'नवाबगंज', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Aonla', nameEn: 'Ramnagar', nameHi: 'रामनगर', sourceUrl: 'https://bareilly.nic.in' },
  { districtCode: 'BLY', tehsilNameEn: 'Baheri', nameEn: 'Shergarh', nameHi: 'शेरगढ़', sourceUrl: 'https://bareilly.nic.in' },
];
