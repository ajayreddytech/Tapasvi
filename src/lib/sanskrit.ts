// Sanskrit transliterations (IAST, with diacritics) for the names shown in the app.
// The app stays in English; these appear as the Sanskrit equivalent beneath each name.

// Ekadashi names, keyed by the English name without the word "Ekadashi".
export const EKADASHI_IAST: Record<string, string> = {
  Kamada: "Kāmadā",
  Mohini: "Mohinī",
  Nirjala: "Nirjalā",
  Devshayani: "Devaśayanī",
  Putrada: "Putradā",
  Parivartini: "Parivartinī",
  Papankusha: "Pāpāṅkuśā",
  Prabodhini: "Prabodhinī",
  Mokshada: "Mokṣadā",
  "Pausha Putrada": "Pauṣa Putradā",
  Jaya: "Jayā",
  Amalaki: "Āmalakī",
  Papamochani: "Pāpamocanī",
  Varuthini: "Vāruthinī",
  Apara: "Aparā",
  Yogini: "Yoginī",
  Kamika: "Kāmikā",
  Aja: "Ajā",
  Indira: "Indirā",
  Ramaa: "Ramā",
  Utpanna: "Utpannā",
  Saphala: "Saphalā",
  Shattila: "Ṣaṭtilā",
  Vijaya: "Vijayā",
  Padmini: "Padminī",
  Parama: "Paramā",
};

// Festival names, keyed by fast type id.
export const FESTIVAL_IAST: Record<string, string> = {
  shivaratri: "Mahāśivarātri",
  holi: "Holī",
  "ram-navami": "Rāma Navamī",
  "hanuman-jayanti": "Hanumān Jayantī",
  "navaratri-chaitra": "Caitra Navarātri",
  "raksha-bandhan": "Rakṣā Bandhan",
  janmashtami: "Kṛṣṇa Janmāṣṭamī",
  "ganesh-chaturthi": "Gaṇeśa Caturthī",
  "navaratri-sharad": "Śāradīya Navarātri",
  dussehra: "Dasarā",
  "karva-chauth": "Karvā Cauth",
  diwali: "Dīpāvalī",
  narasimha: "Nṛsiṃha Caturdaśī",
  radhashtami: "Rādhāṣṭamī",
  "vamana-dwadashi": "Vāmana Dvādaśī",
  advaita: "Advaita Ācārya Āvirbhāva",
  'gaura-purnima': "Gaura Pūrṇimā",
  balarama: "Balarāma Jayantī",
  'govardhan-puja': "Govardhana Pūjā",
  nityananda: "Nityānanda Trayodaśī",
  "varaha-dwadashi": "Vārāha Dvādaśī",
};

// Fasting levels, keyed by level id.
export const LEVEL_IAST: Record<string, string> = {
  nirjala: "Nirjalā",
  jala: "Jala",
  "herbal-tea": "Kaṣāya",
  "liquids-juices": "Rasa",
  dairy: "Kṣīra",
  fruits: "Phalāhāra",
  ekbhukta: "Ekabhukta",
  nakta: "Nakta",
  "ekadashi-food": "Vratāhāra",
  "no-fast": "Anupavāsa",
};

// Sanskrit transliteration for a fast occurrence's name (festival or Ekadashi).
export function fastIast(typeId: string, name: string, isEkadashi: boolean): string | undefined {
  if (!isEkadashi) return FESTIVAL_IAST[typeId];
  const base = name.replace(/ Ekadashi$/, "");
  return EKADASHI_IAST[base];
}

// The single name to show for a fast: the Sanskrit transliteration only.
export function fastDisplayName(typeId: string, name: string, isEkadashi: boolean): string {
  const iast = fastIast(typeId, name, isEkadashi);
  if (!iast) return name;
  return isEkadashi ? `${iast} Ekādaśī` : iast;
}
