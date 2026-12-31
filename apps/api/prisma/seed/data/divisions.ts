export interface DivisionSeed {
  code: string;
  nameEn: string;
  nameHi: string;
  headquarters: string;
  commissionerEmail?: string;
  commissionerPhone?: string;
  sourceUrl: string;
}

export const DIVISIONS_SEED: DivisionSeed[] = [
  {
    code: 'DIV_GKP',
    nameEn: 'Gorakhpur Division',
    nameHi: 'गोरखपुर मंडल',
    headquarters: 'Gorakhpur',
    commissionerEmail: 'commgor@nic.in',
    commissionerPhone: '0551-2335238 / 9454417500',
    sourceUrl: 'https://gorakhpur.nic.in',
  },
  {
    code: 'DIV_LKO',
    nameEn: 'Lucknow Division',
    nameHi: 'लखनऊ मंडल',
    headquarters: 'Lucknow',
    sourceUrl: 'https://lucknow.nic.in',
  },
  {
    code: 'DIV_VNS',
    nameEn: 'Varanasi Division',
    nameHi: 'वाराणसी मंडल',
    headquarters: 'Varanasi',
    commissionerEmail: 'commvar@nic.in',
    commissionerPhone: '0542-2282333 / 9454417508',
    sourceUrl: 'https://varanasi.nic.in',
  },
  {
    code: 'DIV_PRY',
    nameEn: 'Prayagraj Division',
    nameHi: 'प्रयागराज मंडल',
    headquarters: 'Prayagraj',
    sourceUrl: 'https://prayagraj.nic.in',
  },
  {
    code: 'DIV_MRT',
    nameEn: 'Meerut Division',
    nameHi: 'मेरठ मंडल',
    headquarters: 'Meerut',
    sourceUrl: 'https://meerut.nic.in',
  },
  {
    code: 'DIV_KNP',
    nameEn: 'Kanpur Division',
    nameHi: 'कानपुर मंडल',
    headquarters: 'Kanpur Nagar',
    sourceUrl: 'https://kanpurnagar.nic.in',
  },
  {
    code: 'DIV_AYO',
    nameEn: 'Ayodhya Division',
    nameHi: 'अयोध्या मंडल',
    headquarters: 'Ayodhya',
    commissionerEmail: 'comm.ayo@up.gov.in',
    commissionerPhone: '05278-224242',
    sourceUrl: 'https://ayodhya.nic.in',
  },
  {
    code: 'DIV_AGR',
    nameEn: 'Agra Division',
    nameHi: 'आगरा मंडल',
    headquarters: 'Agra',
    sourceUrl: 'https://agra.nic.in',
  },
  {
    code: 'DIV_MBD',
    nameEn: 'Moradabad Division',
    nameHi: 'मुरादाबाद मंडल',
    headquarters: 'Moradabad',
    commissionerEmail: 'commmor@nic.in',
    commissionerPhone: '0591-2413586',
    sourceUrl: 'https://moradabad.nic.in',
  },
  {
    code: 'DIV_BLY',
    nameEn: 'Bareilly Division',
    nameHi: 'बरेली मंडल',
    headquarters: 'Bareilly',
    sourceUrl: 'https://bareilly.nic.in',
  },
];
