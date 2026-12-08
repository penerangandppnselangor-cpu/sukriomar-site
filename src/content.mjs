// All page copy lives here. Edit text in both languages, then run `node build.mjs`.
// Facts are sourced from the Wikipedia draft "Mohamed Sukri Omar" and its references.

export const SITE = {
  url: 'https://sukriomar.pemudapasselangor.com',
  name: 'Ustaz Sukri Omar',
  fullName: 'Mohamed Sukri Omar',
  nativeName: 'محمد شكري عمر',
  birthDate: '1986-11-26',
  officialSite: 'https://ustazsukriomar.com',
  orgSite: 'https://pemudapasselangor.com',
  images: {
    hero: '/images/sukri-omar-hero',          // .webp + .jpg
    speaking: '/images/sukri-omar-speaking',  // .webp + .jpg
    og: '/images/og-sukri-omar.jpg',
    avatar: '/images/avatar-512.jpg',
  },
};

export const LANGS = {
  ms: {
    htmlLang: 'ms-MY',
    ogLocale: 'ms_MY',
    path: '/',
    switchLabel: 'EN',
    switchTitle: 'Switch to English',
    title: 'Ustaz Sukri Omar | Ketua Dewan Pemuda PAS Negeri Selangor',
    description:
      'Laman rasmi Ustaz Mohamed Sukri Omar — Ketua Dewan Pemuda PAS Negeri Selangor dan Yang Dipertua PAS Kawasan Shah Alam. Ilmuwan, pemimpin muda dan suara generasi baharu Selangor.',
    keywords:
      'Sukri Omar, Ustaz Sukri Omar, Mohamed Sukri Omar, Pemuda PAS Selangor, Dewan Pemuda PAS Selangor, PAS Shah Alam, Perikatan Nasional Selangor, pemimpin muda Selangor',
    nav: { about: 'Profil', journey: 'Perjalanan', education: 'Akademik', vision: 'Agenda', news: 'Berita', contact: 'Hubungi' },
    news: { kicker: 'Berita Terkini', title: 'Dari lapangan, untuk rakyat', all: 'Semua berita →', read: 'min bacaan' },
    hero: {
      eyebrow: 'Ketua Dewan Pemuda PAS Negeri Selangor',
      title1: 'Ilmu. Integriti.',
      title2: 'Generasi Baharu.',
      lead:
        'Ustaz Mohamed Sukri Omar menggabungkan tradisi keilmuan Islam dengan pendekatan kepimpinan yang berstruktur, berdata dan berorientasikan hasil — untuk anak muda dan rakyat Selangor.',
      cta1: 'Kenali Beliau',
      cta2: 'Hubungi',
      badge: 'Calon PhD · UTM',
    },
    stats: [
      { n: '2004', l: 'Menyertai PAS' },
      { n: '2021', l: 'Ketua Pemuda PAS Selangor' },
      { n: '2023', l: 'YDP PAS Kawasan Shah Alam' },
      { n: 'MPhil', l: 'Universiti Teknologi Malaysia' },
    ],
    about: {
      kicker: 'Profil',
      title: 'Pemimpin muda yang berakar pada ilmu',
      p: [
        'Mohamed Sukri bin Omar dilahirkan pada 26 November 1986 di Beserah, Kuantan, Pahang. Beliau merupakan ahli politik dan guru agama yang mengetuai Dewan Pemuda PAS Negeri Selangor sejak 2021, serta PAS Kawasan Shah Alam sejak 2023.',
        'Beliau turut memimpin sayap pemuda Perikatan Nasional di peringkat negeri Selangor — menyatukan tenaga anak muda dalam satu gerak kerja yang tersusun.',
        'Beliau telah berkahwin dan dikurniakan dua orang cahaya mata.',
      ],
      facts: [
        { k: 'Nama penuh', v: 'Mohamed Sukri bin Omar' },
        { k: 'Lahir', v: '26 November 1986, Beserah, Kuantan' },
        { k: 'Parti', v: 'Parti Islam Se-Malaysia (PAS)' },
        { k: 'Gabungan', v: 'Perikatan Nasional (PN)' },
        { k: 'Kerjaya', v: 'Ahli politik, guru agama' },
      ],
    },
    journey: {
      kicker: 'Perjalanan Kepimpinan',
      title: 'Dua dekad membina dari akar umbi',
      items: [
        { y: '2004', t: 'Menyertai PAS', d: 'Memulakan perjuangan sebagai ahli Parti Islam Se-Malaysia.' },
        { y: 'Pandan', t: 'Kepimpinan Kawasan', d: 'Memegang jawatan dalam Dewan Pemuda dan Dewan Ulama PAS Kawasan Pandan.' },
        { y: '2017', t: 'Ketua Penerangan Pemuda PAS Selangor', d: 'Menerajui strategi komunikasi dan penerangan sayap pemuda negeri.' },
        { y: '2018', t: 'Calon Parlimen P100 Pandan', d: 'Bertanding pada Pilihan Raya Umum ke-14 mewakili PAS.' },
        { y: '2019', t: 'Timbalan Ketua Pemuda PAS Selangor', d: 'Memperkukuh organisasi dan jentera pemuda di seluruh negeri.' },
        { y: '2021', t: 'Ketua Dewan Pemuda PAS Negeri Selangor', d: 'Mengetuai sayap pemuda PAS Selangor dan Pemuda Perikatan Nasional negeri.' },
        { y: '2023', t: 'YDP PAS Kawasan Shah Alam', d: 'Dilantik mengetuai PAS Kawasan Shah Alam; bertanding DUN N40 Kota Anggerik pada PRN Selangor 2023 dengan 27,636 undi.' },
      ],
    },
    education: {
      kicker: 'Akademik',
      title: 'Tradisi turath, disiplin penyelidikan',
      items: [
        { t: 'Sekolah Rendah & Menengah Islam Al-Irsyad', p: 'Kuantan, Pahang' },
        { t: 'Diploma Pengurusan Perniagaan (minor Pengajian Islam)', p: 'JAIPUTRA, Kota Bharu, Kelantan' },
        { t: 'Pengajian Ilmu-ilmu Islam Tradisional', p: "Sana'a, Yaman" },
        { t: 'Ijazah Sarjana Muda Pendidikan Agama Islam', p: 'Universitas Ibnu Chaldun, Jakarta' },
        { t: 'Sarjana Falsafah (MPhil)', p: 'Akademi Tamadun Islam, Universiti Teknologi Malaysia — tesis pemikiran politik Sheikh Abdul Qadir Al-Mandili' },
        { t: 'Calon Doktor Falsafah (PhD)', p: 'Universiti Teknologi Malaysia', now: true },
      ],
    },
    vision: {
      kicker: 'Agenda',
      title: 'Kepimpinan untuk generasi profesional',
      items: [
        { i: 'youth', t: 'Pemerkasaan Anak Muda', d: 'Membina saf kepimpinan muda yang berilmu, berdisiplin dan bersedia memimpin.' },
        { i: 'data', t: 'Tadbir Urus Berasaskan Data', d: 'Mendesak dasar negeri yang telus, boleh diukur dan berpaksikan keperluan rakyat — termasuk pengurusan banjir.' },
        { i: 'book', t: 'Ilmu & Nilai', d: 'Menghubungkan warisan keilmuan Islam dengan cabaran semasa masyarakat moden.' },
        { i: 'net', t: 'Selangor Yang Bersatu', d: 'Menyatukan tenaga pemuda merentas kawasan melalui gerak kerja yang tersusun dan berjaringan.' },
      ],
    },
    voice: {
      kicker: 'Suara Pemuda',
      title: 'Lantang, berprinsip, dekat dengan rakyat',
      p: 'Dari pentas ceramah hingga ke ruang digital, Ustaz Sukri Omar konsisten menyuarakan isu-isu rakyat Selangor dan aspirasi generasi muda dengan tegas dan beradab.',
      alt: 'Ustaz Sukri Omar menyampaikan ucapan',
    },
    contact: {
      kicker: 'Hubungi',
      title: 'Mari berhubung',
      p: 'Untuk jemputan program, ceramah, wacana atau kerjasama bersama Dewan Pemuda PAS Negeri Selangor.',
      l1: 'Laman rasmi Ustaz Sukri Omar',
      l2: 'Dewan Pemuda PAS Negeri Selangor',
    },
    heroAlt: 'Ustaz Mohamed Sukri Omar, Ketua Dewan Pemuda PAS Negeri Selangor',
    footer: 'Hak cipta terpelihara.',
    jobTitle: 'Ketua Dewan Pemuda PAS Negeri Selangor',
  },

  en: {
    htmlLang: 'en-MY',
    ogLocale: 'en_MY',
    path: '/en/',
    switchLabel: 'BM',
    switchTitle: 'Tukar ke Bahasa Melayu',
    title: 'Ustaz Sukri Omar | Chief of Selangor PAS Youth',
    description:
      'Official site of Ustaz Mohamed Sukri Omar — Chief of the Selangor PAS Youth Wing and Head of PAS Shah Alam Division. Scholar, young leader and a voice for the next generation of Selangor.',
    keywords:
      'Sukri Omar, Ustaz Sukri Omar, Mohamed Sukri Omar, Selangor PAS Youth, PAS Youth Selangor chief, PAS Shah Alam, Perikatan Nasional Selangor, young Malaysian leader',
    nav: { about: 'Profile', journey: 'Journey', education: 'Academia', vision: 'Agenda', news: 'News', contact: 'Contact' },
    news: { kicker: 'Latest News', title: 'From the ground, for the people', all: 'All news (in Malay) →', read: 'min read' },
    hero: {
      eyebrow: 'Chief, Selangor PAS Youth Wing',
      title1: 'Knowledge. Integrity.',
      title2: 'A New Generation.',
      lead:
        'Ustaz Mohamed Sukri Omar blends the Islamic scholarly tradition with a structured, data-informed and results-driven style of leadership — for young people and the people of Selangor.',
      cta1: 'Meet Him',
      cta2: 'Get in Touch',
      badge: 'PhD Candidate · UTM',
    },
    stats: [
      { n: '2004', l: 'Joined PAS' },
      { n: '2021', l: 'Selangor PAS Youth Chief' },
      { n: '2023', l: 'Head, PAS Shah Alam' },
      { n: 'MPhil', l: 'Universiti Teknologi Malaysia' },
    ],
    about: {
      kicker: 'Profile',
      title: 'A young leader rooted in knowledge',
      p: [
        'Mohamed Sukri bin Omar was born on 26 November 1986 in Beserah, Kuantan, Pahang. He is a politician and Islamic religious teacher who has led the Selangor PAS Youth Wing (Dewan Pemuda PAS Negeri Selangor) since 2021 and the PAS Shah Alam division since 2023.',
        'He also leads the Perikatan Nasional youth wing in Selangor — bringing young people together in a coordinated, organised effort.',
        'He is married with two children.',
      ],
      facts: [
        { k: 'Full name', v: 'Mohamed Sukri bin Omar' },
        { k: 'Born', v: '26 November 1986, Beserah, Kuantan' },
        { k: 'Party', v: 'Malaysian Islamic Party (PAS)' },
        { k: 'Coalition', v: 'Perikatan Nasional (PN)' },
        { k: 'Occupation', v: 'Politician, religious teacher' },
      ],
    },
    journey: {
      kicker: 'Leadership Journey',
      title: 'Two decades of building from the grassroots',
      items: [
        { y: '2004', t: 'Joined PAS', d: 'Began his political journey as a member of the Malaysian Islamic Party.' },
        { y: 'Pandan', t: 'Division Leadership', d: 'Held youth and ulama wing posts in the PAS Pandan division.' },
        { y: '2017', t: 'Information Chief, Selangor PAS Youth', d: "Led the state youth wing's communications and outreach strategy." },
        { y: '2018', t: 'Candidate, P100 Pandan', d: 'Contested the 14th General Election as the PAS candidate.' },
        { y: '2019', t: 'Deputy Chief, Selangor PAS Youth', d: "Strengthened the youth wing's organisation and machinery statewide." },
        { y: '2021', t: 'Chief, Selangor PAS Youth Wing', d: 'Leads the Selangor PAS Youth Wing and the state Perikatan Nasional Youth.' },
        { y: '2023', t: 'Head, PAS Shah Alam Division', d: 'Appointed to lead PAS Shah Alam; contested N40 Kota Anggerik in the 2023 Selangor state election, winning 27,636 votes.' },
      ],
    },
    education: {
      kicker: 'Academia',
      title: 'Classical tradition, research discipline',
      items: [
        { t: 'Al-Irsyad Islamic Primary & Secondary Schools', p: 'Kuantan, Pahang' },
        { t: 'Diploma in Business Management (minor in Islamic Studies)', p: 'JAIPUTRA, Kota Bharu, Kelantan' },
        { t: 'Traditional Islamic Sciences', p: "Sana'a, Yemen" },
        { t: "Bachelor's in Islamic Religious Education", p: 'Universitas Ibnu Chaldun, Jakarta' },
        { t: 'Master of Philosophy (MPhil)', p: 'Academy of Islamic Civilisation, Universiti Teknologi Malaysia — thesis on the political thought of Sheikh Abdul Qadir Al-Mandili' },
        { t: 'PhD Candidate', p: 'Universiti Teknologi Malaysia', now: true },
      ],
    },
    vision: {
      kicker: 'Agenda',
      title: 'Leadership for a professional generation',
      items: [
        { i: 'youth', t: 'Youth Empowerment', d: 'Building a pipeline of young leaders who are knowledgeable, disciplined and ready to lead.' },
        { i: 'data', t: 'Data-Driven Governance', d: 'Pressing for state policy that is transparent, measurable and centred on real needs — including flood management.' },
        { i: 'book', t: 'Knowledge & Values', d: 'Connecting the Islamic scholarly heritage with the challenges of a modern society.' },
        { i: 'net', t: 'A United Selangor', d: 'Uniting youth across constituencies through organised, networked action.' },
      ],
    },
    voice: {
      kicker: 'Voice of the Youth',
      title: 'Outspoken, principled, close to the people',
      p: 'From the lecture stage to digital platforms, Ustaz Sukri Omar consistently speaks up on the issues facing Selangor and the aspirations of its young people — firmly and with courtesy.',
      alt: 'Ustaz Sukri Omar delivering a speech',
    },
    contact: {
      kicker: 'Contact',
      title: "Let's connect",
      p: 'For programme invitations, talks, forums or collaborations with the Selangor PAS Youth Wing.',
      l1: 'Official site of Ustaz Sukri Omar',
      l2: 'Selangor PAS Youth Wing',
    },
    heroAlt: 'Ustaz Mohamed Sukri Omar, Chief of the Selangor PAS Youth Wing',
    footer: 'All rights reserved.',
    jobTitle: 'Chief of the Selangor PAS Youth Wing',
  },
};
