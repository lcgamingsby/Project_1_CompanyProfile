export const BRAND = {
  name: 'KINETRA PHYSIOTHERAPY',
  shortName: 'Kinetra',
  initials: 'KP',
  logoUrl: '/icon.png',
  tagline: 'REHAB I ENHANCE I PREVENT I WELLNESS',
  legalName: 'PT Kinetra Fisioterapi Indonesia',
  registrationNo: 'AHU-0088421-AH.01.01 Tahun 2026',
  location: 'Surabaya, Indonesia',
  whatsappDisplay: '081803435906',
  whatsappLink: 'https://wa.me/6281803435906',
  bookingWhatsappNumber: '6281803435906',
  //notificationNumber: '+62 851-0000-4567',
  email: 'physiokinetra.id@gmail.com',
};

export const HERO_STATS = [
  { value: '1k+', label: 'Sesi Terapi' },
  { value: '5.0★', label: 'Rating Pasien' },
];

export const SERVICES = [
  {
    id: 'srv-1',
    name: 'Managemen Nyeri',
    slug: 'fisioterapi-nyeri-punggung-leher',
    icon: 'Activity',
    imageUrl: '/managemen_nyeri.jpg',
    imageScale: 'scale-[1.16] sm:scale-[1.04] md:scale-100',
    catalogImageScale: 'scale-[1.68]',
    description:
      'Identifikasi dan pengelolaan nyeri otot, sendi, serta saraf untuk memulihkan fungsi gerak secara optimal.',
    fullDescription:
      'Fisioterapi Manajemen Nyeri adalah layanan fisioterapi yang berfokus pada identifikasi, penanganan, dan pengelolaan nyeri akibat gangguan otot, sendi, saraf, maupun jaringan tubuh lainnya. Melalui pendekatan berbasis evidence-based practice, fisioterapi membantu mengurangi nyeri, meningkatkan fungsi gerak, serta mengembalikan kemampuan beraktivitas secara optimal.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 250.000 – Rp 300.000',
    highlights: [
      'Asesmen postur, rentang gerak sendi (ROM), dan skala nyeri',
      'Terapi manual, mobilisasi sendi, dan modalitas elektroterapi portabel',
      'Program latihan mandiri di rumah terpantau lewat rekam medis SOAP',
    ],
    whoNeedsIt: [
      'Gangguan nyeri otot, sendi, maupun jaringan tubuh lainnya.',
      'Efek nyeri menjalar dan kesemutan pada tangan atau kaki.',
      'Nyeri dan kaku tangan atau kaki, nyeri hilang timbul.',
    ],
    assuranceBox: {
      primary:
        'Semua fisioterapis terverifikasi STR · rekam medis digital · harga tampil sebelum memesan',
      secondary:
        'Fisioterapis kompeten dan terverifikasi · Dokumentasi medis digital · Transparansi biaya sebelum pemesanan',
    },
    sessionSteps: [
      {
        title: 'Pemeriksaan dan Asesmen Fisioterapi',
        description:
          'Fisioterapis melakukan pemeriksaan menyeluruh terhadap keluhan, kekuatan otot, mobilitas sendi, keseimbangan, serta kemampuan fungsional untuk mengetahui kebutuhan dan kondisi pasien.',
      },
      {
        title: 'Program Terapi Personal',
        description:
          'Setiap pasien mendapatkan program fisioterapi yang disesuaikan dengan hasil pemeriksaan, tujuan pemulihan, kondisi fisik, dan kebutuhan aktivitas sehari-hari.',
      },
      {
        title: 'Intervensi dan Latihan Terapeutik',
        description:
          'Pelaksanaan terapi melalui latihan terapeutik, terapi manual, edukasi, dan modalitas fisioterapi sesuai indikasi untuk membantu mengoptimalkan fungsi gerak.',
      },
      {
        title: 'Edukasi dan Pendampingan',
        description:
          'Pasien dan keluarga mendapatkan edukasi mengenai kondisi, aktivitas yang dianjurkan, strategi pengelolaan keluhan, serta latihan mandiri di rumah.',
      },
      {
        title: 'Evaluasi dan Monitoring Progres',
        description:
          'Perkembangan pasien didokumentasikan melalui rekam medis digital dan dievaluasi secara berkala untuk menyesuaikan program terapi berdasarkan hasil yang dicapai.',
      },
    ],
  },
  {
    id: 'srv-2',
    name: 'Rehabilitasi Stroke & Saraf',
    slug: 'fisioterapi-stroke-di-rumah',
    icon: 'Brain',
    imageUrl: '/rehabilitasi_stroke_saraf.jpg',
    imageScale: 'scale-[1.06]',
    catalogImageScale: 'scale-[1.08]',
    description:
      'Pemulihan fungsi gerak, keseimbangan, dan kemandirian aktivitas bagi pasien stroke serta gangguan saraf.',
    fullDescription:
      'Fisioterapi Rehabilitasi Saraf merupakan layanan fisioterapi yang berfokus pada pemulihan dan optimalisasi fungsi gerak pada individu dengan gangguan sistem saraf pusat maupun saraf tepi. Melalui program rehabilitasi yang terstruktur dan disesuaikan dengan kondisi masing-masing pasien, fisioterapi bertujuan meningkatkan kekuatan otot, keseimbangan, koordinasi, kemampuan berjalan, serta kemandirian dalam melakukan aktivitas sehari-hari. Layanan ini bertujuan membantu pasien memperoleh kembali kemampuan fungsional yang terganggu akibat stroke maupun kondisi neurologis lainnya melalui program rehabilitasi yang terstruktur, individual, dan berbasis evidence-based practice.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 250.000 – Rp 300.000',
    highlights: [
      'Latihan neuro-restorasi & fasilitasi gerak fungsional bertahap',
      'Edukasi keluarga dan caregiver untuk transfer & pencegahan kaku sendi',
      'Evaluasi progres mingguan terstruktur di buku SOAP digital',
    ],
    whoNeedsIt: [
      'Kelemahan atau kelumpuhan anggota gerak pada satu sisi tubuh (hemiparesis/hemiplegia).',
      'Gangguan keseimbangan, koordinasi, dan pola berjalan.',
      'Gangguan fungsi gerak dan kontrol tubuh setelah cedera kepala.',
      'Gangguan neurologis atau saraf lainnya.',
    ],
    assuranceBox: {
      primary:
        'Semua fisioterapis terverifikasi STR · rekam medis digital · harga tampil sebelum memesan',
      secondary:
        'Fisioterapis kompeten dan terverifikasi · Dokumentasi medis digital · Transparansi biaya sebelum pemesanan',
    },
    sessionSteps: [
      {
        title: 'Pemeriksaan dan Asesmen Fisioterapi',
        description:
          'Fisioterapis melakukan pemeriksaan menyeluruh terhadap keluhan, kekuatan otot, mobilitas sendi, keseimbangan, serta kemampuan fungsional untuk mengetahui kebutuhan dan kondisi pasien.',
      },
      {
        title: 'Program Terapi Personal',
        description:
          'Setiap pasien mendapatkan program fisioterapi yang disesuaikan dengan hasil pemeriksaan, tujuan pemulihan, kondisi fisik, dan kebutuhan aktivitas sehari-hari.',
      },
      {
        title: 'Intervensi dan Latihan Terapeutik',
        description:
          'Pelaksanaan terapi melalui latihan terapeutik, terapi manual, edukasi, dan modalitas fisioterapi sesuai indikasi untuk membantu mengoptimalkan fungsi gerak.',
      },
      {
        title: 'Edukasi dan Pendampingan',
        description:
          'Pasien dan keluarga mendapatkan edukasi mengenai kondisi, aktivitas yang dianjurkan, strategi pengelolaan keluhan, serta latihan mandiri di rumah.',
      },
      {
        title: 'Evaluasi dan Monitoring Progres',
        description:
          'Perkembangan pasien didokumentasikan melalui rekam medis digital dan dievaluasi secara berkala untuk menyesuaikan program terapi berdasarkan hasil yang dicapai.',
      },
    ],
  },
  {
    id: 'srv-3',
    name: 'Cedera Olahraga',
    slug: 'fisioterapi-cedera-olahraga',
    icon: 'Trophy',
    imageUrl: '/cedera_olahraga.jpg',
    imageScale: 'scale-[1.22]',
    catalogImageScale: 'scale-[1.36]',
    description:
      'Penanganan dan pemulihan cedera olahraga guna mengembalikan kekuatan, stabilitas, serta kesiapan berolahraga.',
    fullDescription:
      'Layanan fisioterapi yang berfokus pada pencegahan, pemeriksaan, penanganan, dan pemulihan gangguan fungsi gerak akibat aktivitas olahraga. Melalui program rehabilitasi yang terstruktur dan individual, fisioterapi bertujuan mengurangi keluhan, mengembalikan kekuatan, mobilitas, stabilitas, dan kemampuan fungsional, serta mempersiapkan individu untuk kembali beraktivitas maupun berolahraga secara aman dan optimal.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 250.000 – Rp 300.000',
    highlights: [
      'Manajemen bengkak, nyeri akut, dan penguatan otot spesifik cabang olahraga',
      'Latihan proprioseptif, kelincahan, dan pencegahan cedera berulang',
      'Tes kesiapan fungsional sebelum kembali berolahraga penuh',
    ],
    whoNeedsItColumns: 2,
    whoNeedsIt: [
      'Cedera otot (muscle strain), cedera ligamen dan meniskus lutut.',
      'Sprain atau keseleo pergelangan kaki.',
      'Nyeri bahu dan cedera setelah olahraga.',
      'Nyeri lutut akibat aktivitas olahraga.',
      'Cedera akibat penggunaan berlebihan (overuse injury).',
      'Rehabilitasi pascaoperasi ortopedi dan olahraga.',
    ],
    assuranceBox: {
      primary:
        'Semua fisioterapis terverifikasi STR · rekam medis digital · harga tampil sebelum memesan',
      secondary:
        'Fisioterapis kompeten dan terverifikasi · Dokumentasi medis digital · Transparansi biaya sebelum pemesanan',
    },
    sessionSteps: [
      {
        title: 'Pemeriksaan dan Asesmen Fisioterapi',
        description:
          'Fisioterapis melakukan pemeriksaan menyeluruh terhadap keluhan, kekuatan otot, mobilitas sendi, keseimbangan, serta kemampuan fungsional untuk mengetahui kebutuhan dan kondisi pasien.',
      },
      {
        title: 'Program Terapi Personal',
        description:
          'Setiap pasien mendapatkan program fisioterapi yang disesuaikan dengan hasil pemeriksaan, tujuan pemulihan, kondisi fisik, dan kebutuhan aktivitas sehari-hari.',
      },
      {
        title: 'Intervensi dan Latihan Terapeutik',
        description:
          'Pelaksanaan terapi melalui latihan terapeutik, terapi manual, edukasi, dan modalitas fisioterapi sesuai indikasi untuk membantu mengoptimalkan fungsi gerak.',
      },
      {
        title: 'Edukasi dan Pendampingan',
        description:
          'Pasien dan keluarga mendapatkan edukasi mengenai kondisi, aktivitas yang dianjurkan, strategi pengelolaan keluhan, serta latihan mandiri di rumah.',
      },
      {
        title: 'Evaluasi dan Monitoring Progres',
        description:
          'Perkembangan pasien didokumentasikan melalui rekam medis digital dan dievaluasi secara berkala untuk menyesuaikan program terapi berdasarkan hasil yang dicapai.',
      },
    ],
  },
  {
    id: 'srv-4',
    name: 'Rehabilitasi Lansia',
    slug: 'fisioterapi-anak',
    icon: 'Baby',
    imageUrl: '/rehabilitasi_lansia.jpg',
    imageScale: 'scale-[1.2]',
    catalogImageScale: 'scale-[1.28]',
    description:
      'Latihan kekuatan otot, keseimbangan, dan mobilitas lansia untuk mencegah jatuh serta menjaga kemandirian harian.',
    fullDescription:
      'Layanan fisioterapi yang berfokus pada pemeliharaan, peningkatan, dan pemulihan kemampuan gerak serta fungsi fisik pada individu lanjut usia. Melalui pemeriksaan fungsional dan program latihan yang disesuaikan dengan kondisi masing-masing individu, fisioterapi bertujuan menjaga kekuatan otot, meningkatkan keseimbangan, mobilitas, koordinasi, serta mengurangi risiko jatuh agar lansia dapat menjalankan aktivitas sehari-hari secara mandiri, aman, dan optimal.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 250.000 – Rp 300.000',
    highlights: [
      'Stimulasi motorik berbasis bermain agar anak nyaman dan kooperatif',
      'Koreksi pola jalan (in-toeing, tiptoe walking) dan postur tubuh',
      'Panduan stimulasi harian praktis untuk orang tua di rumah',
    ],
    whoNeedsIt: [
      'Penurunan kekuatan otot (muscle weakness).',
      'Gangguan keseimbangan dan risiko jatuh.',
      'Kesulitan berjalan dan berpindah posisi.',
      'Penurunan kemampuan aktivitas sehari-hari (ADL).',
    ],
    assuranceBox: {
      primary:
        'Semua fisioterapis terverifikasi STR · rekam medis digital · harga tampil sebelum memesan',
      secondary:
        'Fisioterapis kompeten dan terverifikasi · Dokumentasi medis digital · Transparansi biaya sebelum pemesanan',
    },
    sessionSteps: [
      {
        title: 'Pemeriksaan dan Asesmen Fisioterapi',
        description:
          'Fisioterapis melakukan pemeriksaan menyeluruh terhadap keluhan, kekuatan otot, mobilitas sendi, keseimbangan, serta kemampuan fungsional untuk mengetahui kebutuhan dan kondisi pasien.',
      },
      {
        title: 'Program Terapi Personal',
        description:
          'Setiap pasien mendapatkan program fisioterapi yang disesuaikan dengan hasil pemeriksaan, tujuan pemulihan, kondisi fisik, dan kebutuhan aktivitas sehari-hari.',
      },
      {
        title: 'Intervensi dan Latihan Terapeutik',
        description:
          'Pelaksanaan terapi melalui latihan terapeutik, terapi manual, edukasi, dan modalitas fisioterapi sesuai indikasi untuk membantu mengoptimalkan fungsi gerak.',
      },
      {
        title: 'Edukasi dan Pendampingan',
        description:
          'Pasien dan keluarga mendapatkan edukasi mengenai kondisi, aktivitas yang dianjurkan, strategi pengelolaan keluhan, serta latihan mandiri di rumah.',
      },
      {
        title: 'Evaluasi dan Monitoring Progres',
        description:
          'Perkembangan pasien didokumentasikan melalui rekam medis digital dan dievaluasi secara berkala untuk menyesuaikan program terapi berdasarkan hasil yang dicapai.',
      },
    ],
  },
  {
    id: 'srv-5',
    name: 'Recovery Olahraga',
    slug: 'fisioterapi-lansia-di-rumah',
    icon: 'HeartHandshake',
    imageUrl: '/recovery.jpg',
    imageScale: 'scale-[1.2]',
    catalogImageScale: 'scale-[1.28]',
    description:
      'Pemulihan kondisi fisik dan kelelahan otot pasca aktivitas berlebih agar tubuh kembali bugar secara optimal.',
    fullDescription:
      'Fisioterapi Recovery merupakan layanan fisioterapi yang berfokus pada pemulihan kondisi fisik dan fungsi gerak setelah mengalami cedera, aktivitas fisik yang berlebihan, kelelahan otot, maupun kondisi pascaoperasi. Melalui pemeriksaan, terapi manual, latihan terapeutik, dan program pemulihan yang disesuaikan dengan kebutuhan individu, Kinetra Physiotherapy membantu mengoptimalkan proses pemulihan, mengembalikan kemampuan fungsional, serta mempersiapkan tubuh untuk kembali beraktivitas secara optimal.',
    duration: '60 – 90 Menit / Sesi',
    priceRange: 'Rp 300.000 – Rp 350.000',
    highlights: [
      'Skrining risiko jatuh & latihan keseimbangan dinamis yang aman',
      'Penanganan kekakuan sendi degeneratif & kelemahan otot akibat tirah baring',
      'Saran penataan lingkungan rumah ramah lansia',
    ],
    whoNeedsIt: ['Kelelahan otot akibat aktivitas atau olahraga.'],
    assuranceBox: {
      primary:
        'Semua fisioterapis terverifikasi STR · rekam medis digital · harga tampil sebelum memesan',
      secondary:
        'Fisioterapis kompeten dan terverifikasi · Dokumentasi medis digital · Transparansi biaya sebelum pemesanan',
    },
    sessionSteps: [
      {
        title: 'Pemeriksaan dan Asesmen Fisioterapi',
        description:
          'Fisioterapis melakukan pemeriksaan menyeluruh terhadap keluhan, kekuatan otot, mobilitas sendi, keseimbangan, serta kemampuan fungsional untuk mengetahui kebutuhan dan kondisi pasien.',
      },
      {
        title: 'Program Terapi Personal',
        description:
          'Setiap pasien mendapatkan program fisioterapi yang disesuaikan dengan hasil pemeriksaan, tujuan pemulihan, kondisi fisik, dan kebutuhan aktivitas sehari-hari.',
      },
      {
        title: 'Intervensi dan Latihan Terapeutik',
        description:
          'Pelaksanaan terapi melalui intervensi massage/pijat dan modalitas fisioterapi sesuai indikasi untuk membantu mengoptimalkan fungsi gerak.',
      },
      {
        title: 'Edukasi dan Pendampingan',
        description:
          'Pasien dan keluarga mendapatkan edukasi mengenai kondisi, aktivitas yang dianjurkan, strategi pengelolaan keluhan, serta latihan mandiri di rumah.',
      },
      {
        title: 'Evaluasi dan Monitoring Progres',
        description:
          'Perkembangan pasien didokumentasikan melalui rekam medis digital dan dievaluasi secara berkala untuk menyesuaikan program terapi berdasarkan hasil yang dicapai.',
      },
    ],
  },
  {
    id: 'srv-6',
    name: 'Wellness & Performance',
    slug: 'fisioterapi-jantung-paru',
    icon: 'Wind',
    imageUrl: '/wellness.jpg',
    imageScale: 'scale-[1.2]',
    catalogImageScale: 'scale-[1.28]',
    description:
      'Optimalisasi kebugaran, fleksibilitas, dan kapasitas fisik untuk menunjang aktivitas harian maupun performa olahraga.',
    fullDescription:
      'Fisioterapi Wellness & Performance merupakan layanan fisioterapi yang berfokus pada pemeliharaan kesehatan fisik, optimalisasi fungsi gerak, peningkatan kebugaran, serta pengembangan kemampuan fisik untuk mendukung aktivitas sehari-hari maupun performa olahraga. Melalui pemeriksaan kondisi fisik dan program latihan yang terstruktur serta individual, Kinetra Physiotherapy membantu individu meningkatkan kekuatan, fleksibilitas, mobilitas, keseimbangan, daya tahan, dan kapasitas fisik agar dapat menjalani aktivitas secara lebih sehat, aktif, dan optimal.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 250.000 – Rp 300.000',
    highlights: [
      'Breathing retraining, postural drainage, dan teknik batuk efektif',
      'Pemantauan saturasi oksigen & nadi selama latihan ketahanan ringan',
      'Peningkatan kapasitas aktivitas harian tanpa mudah sesak',
    ],
    whoNeedsIt: [
      'Individu yang ingin menjaga kesehatan dan kebugaran tubuh.',
      'Pekerja dengan aktivitas duduk atau aktivitas berulang.',
      'Individu yang ingin meningkatkan kekuatan dan fleksibilitas otot.',
      'Penggemar olahraga dan aktivitas fisik.',
      'Atlet yang ingin meningkatkan kapasitas dan performa fisik.',
      'Individu yang ingin mencegah risiko cedera saat beraktivitas.',
      'Individu yang ingin kembali aktif setelah menyelesaikan rehabilitasi.',
    ],
    assuranceBox: {
      primary:
        'Semua fisioterapis terverifikasi STR · rekam medis digital · harga tampil sebelum memesan',
      secondary:
        'Fisioterapis kompeten dan terverifikasi · Dokumentasi medis digital · Transparansi biaya sebelum pemesanan',
    },
    sessionSteps: [
      {
        title: 'Pemeriksaan dan Asesmen Fisioterapi',
        description:
          'Fisioterapis melakukan pemeriksaan menyeluruh terhadap keluhan, kekuatan otot, mobilitas sendi, keseimbangan, serta kemampuan fungsional untuk mengetahui kebutuhan dan kondisi pasien.',
      },
      {
        title: 'Program Terapi Personal',
        description:
          'Setiap pasien mendapatkan program fisioterapi yang disesuaikan dengan hasil pemeriksaan, tujuan pemulihan, kondisi fisik, dan kebutuhan aktivitas sehari-hari.',
      },
      {
        title: 'Intervensi dan Latihan Terapeutik',
        description:
          'Pelaksanaan terapi melalui latihan terapeutik, terapi manual, edukasi, dan modalitas fisioterapi sesuai indikasi untuk membantu mengoptimalkan fungsi gerak.',
      },
      {
        title: 'Edukasi dan Pendampingan',
        description:
          'Pasien dan keluarga mendapatkan edukasi mengenai kondisi, aktivitas yang dianjurkan, strategi pengelolaan keluhan, serta latihan mandiri di rumah.',
      },
      {
        title: 'Evaluasi dan Monitoring Progres',
        description:
          'Perkembangan pasien didokumentasikan melalui rekam medis digital dan dievaluasi secara berkala untuk menyesuaikan program terapi berdasarkan hasil yang dicapai.',
      },
    ],
  },
];

export const SERVICE_PILLS = [
  { label: 'Managemen Nyeri', slug: 'fisioterapi-nyeri-punggung-leher' },
  { label: 'Rehabilitasi Stroke & Saraf', slug: 'fisioterapi-stroke-di-rumah' },
  { label: 'Cedera Olahraga', slug: 'fisioterapi-cedera-olahraga' },
  { label: 'Rehabilitasi Lansia', slug: 'fisioterapi-anak' },
  { label: 'Recovery Olahraga', slug: 'fisioterapi-lansia-di-rumah' },
  { label: 'Wellness & Performance', slug: 'fisioterapi-jantung-paru' },
];

export const PROMOTIONS = [
  {
    id: 'promo-1',
    title: 'Paket Stroke Homecare',
    description: 'Dapatkan potongan 10% untuk pemesanan rutin rehabilitasi stroke minimal 4 sesi.',
    promoCode: 'STROKEREHAB',
    badge: 'Terbatas',
    imageUrl:
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'promo-2',
    title: 'Sesi Perdana Pasien Baru',
    description: 'Hemat Rp 35.000 untuk kunjungan fisioterapi pertama ke rumah lengkap asesmen SOAP digital.',
    promoCode: 'SEHATDIRUMAH',
    badge: 'Pasien Baru',
    imageUrl:
      'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80',
  },
];

export const THERAPISTS = [
  {
    id: 'prac-1',
    slug: 'ftr-tsaniodi-fatra-nur-arintra',
    name: 'Ftr. Tsaniodi Fatra Nur Arintra., AIFO., CDNP',
    role: 'Fisioterapis Profesional — Muskuloskeletal, Neurologis & Olahraga',
    strNumber: 'STR-3511601422108841',
    specialtyLabel: 'Saraf & Tulang Belakang, Pascaoperasi Ortopedi, Stroke & Manajemen Nyeri',
    gender: 'Laki-laki',
    rating: '5.0',
    reviewsCount: 164,
    experienceYears: 6,
    price: 350000,
    location: 'Surabaya (Klinik & Homecare)',
    scheduleSummary: 'Senin – Sabtu • 09:00 – 19:00 WIB',
    imageUrl: '/potrait_odi.png',
    summary:
      'Fisioterapis profesional berlisensi STR aktif dengan pendekatan berbasis Evidence-Based Practice dalam evaluasi menyeluruh, penatalaksanaan gangguan saraf dan tulang belakang (HNP), rehabilitasi pascaoperasi ortopedi, pemulihan pasca-stroke, serta manajemen nyeri dan optimalisasi fungsi gerak.',
    education: [
      {
        period: '2017 – 2020',
        degree: 'Diploma Tiga Kesehatan Fisioterapi',
        institution: 'IIK Bhakti Wiyata Kediri',
      },
      {
        period: '2021 – 2023',
        degree: 'Sarjana Terapan Kesehatan Fisioterapi',
        institution: 'Poltekkes Kemenkes Surakarta',
      },
      {
        period: '2023 – 2024',
        degree: 'Profesi Fisioterapi',
        institution: 'Poltekkes Kemenkes Surakarta',
      },
    ],
    career: [
      {
        period: '2020',
        position: 'Magang Fisioterapi',
        institution: 'RSPAL Dr. Ramelan Surabaya',
        detail:
          'Saya menyelesaikan pencapaian kompetensi dan mampu melakukan pemeriksaan, diagnosa fisioterapi, dan penatalaksanaan fisioterapi pada kasus neuromuskular dan muskuloskeletal.',
      },
      {
        period: '2022',
        position: 'Magang Fisioterapi',
        institution: 'RSUP Dr. Sardjito Yogyakarta',
        detail:
          'Saya menyelesaikan pencapaian kompetensi dan mampu melakukan pemeriksaan, diagnosa fisioterapi dengan ICF, dan penatalaksanaan fisioterapi pada kasus neuromuskular dan muskuloskeletal.',
      },
      {
        period: '2023 – 2024',
        position: 'Magang Fisioterapi',
        institution: 'RSUD Dr. Soetomo Surabaya',
        detail:
          'Pada RS ini saya menyelesaikan pencapaian kompetensi dan mampu melakukan pemeriksaan, diagnosa fisioterapi, menentukan kasus, penatalaksanaan fisioterapi, serta memecahkan masalah pada stase muskuloskeletal, sport, geriatric, neuromuskular, cardiovaskuler, cardiopulmonal, integument, pediatric, dan obgyn.',
      },
      {
        period: '2024 – Sekarang',
        position: 'Fisioterapis',
        institution: 'Fisiohome Surabaya',
        detail:
          'Fisiohome merupakan startup kesehatan platform call visit Fisioterapi (Fisioterapis datang ke rumah) dari Indonesia yang memberikan kemudahan bagi pasien untuk mendapatkan kenyamanan dalam menggunakan jasa pelayanan Fisioterapi di rumah, kapan pun dibutuhkan tanpa harus melalui proses yang rumit dan memakan waktu.',
      },
      {
        period: '2020 – Sekarang',
        position: 'Fisioterapis',
        institution: 'Kinetra Physiotherapy',
        detail:
          'KINETRA PHYSIO menghadirkan layanan fisioterapi profesional yang berorientasi pada kebutuhan dan tujuan setiap individu. Dengan pendekatan berbasis Evidence-Based Practice, setiap program dirancang secara personal melalui evaluasi menyeluruh, latihan terarah, serta pemantauan progres secara berkala. Kami tidak hanya berfokus pada pemulihan keluhan, tetapi juga membantu meningkatkan kemampuan fisik, mencegah risiko cedera, dan mengoptimalkan kualitas hidup melalui empat pilar layanan: Rehab, Enhance, Prevent, dan Wellness.',
      },
    ],
    certifications: [
      'Certified Dry Needling Practitioner diterbitkan oleh International Physical Therapy Academy (IPTA) (2026)',
      'Certified Exercise Physiology diterbitkan oleh Badan Nasional Sertifikasi Profesi (BNSP) (2026)',
      'Workshop Introductory New Bobath Concept for Locomotion in Stroke Patient (2025)',
      'Workshop Integrating Fundamental Sport Physiotherapy in Football Practical Insights And On-Field Experience (2025)',
      'Workshop Five Core Movement Level 1 & 2a (2024)',
    ],
    clinicalFocus: [
      'Gangguan Saraf dan Tulang Belakang: Asesmen dan program fisioterapi pada gangguan saraf akibat Hernia Nukleus Pulposus (HNP) servikal maupun lumbal.',
      'Rehabilitasi Pascaoperasi Ortopedi: Program pemulihan fungsi gerak dan kekuatan pascaoperasi penggantian sendi (TKR/THR), rekonstruksi/pascaoperasi ligamen, serta perbaikan meniskus.',
      'Rehabilitasi Neurologis (Stroke): Evaluasi fungsi motorik, keseimbangan, koordinasi, mobilitas, serta latihan aktivitas fungsional pada pasien pasca-stroke.',
      'Manajemen Osteoarthritis: Program pengelolaan nyeri, peningkatan mobilitas sendi, penguatan otot, dan pemeliharaan fungsi gerak pada kondisi osteoarthritis.',
      'Manajemen Nyeri (Pain Management): Asesmen dan intervensi fisioterapi untuk mengurangi nyeri akut maupun kronis, meningkatkan toleransi aktivitas, serta mengoptimalkan fungsi gerak.',
    ],
  },
  {
    id: 'prac-2',
    slug: 'ftr-arian-yusuf-saputra',
    name: 'Ftr. Arian Yusuf Saputra, S.Ft.',
    role: 'Fisioterapis Spesialis Muskuloskeletal & Olahraga',
    strNumber: 'AF00001992629855',
    specialtyLabel: 'Cedera Olahraga, Recovery Atlet, Managemen Nyeri & Wellness',
    gender: 'Laki-laki',
    rating: '4.9',
    reviewsCount: 128,
    experienceYears: 5,
    price: 225000,
    location: 'Surabaya (Homecare & Klinik)',
    scheduleSummary: 'Senin – Minggu • 08:00 – 20:00 WIB',
    imageUrl:
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&h=400&q=80',
    summary:
      'Fisioterapis profesional berlisensi STR aktif yang berfokus pada rehabilitasi cedera olahraga, terapi manual ortopedi, serta optimalisasi performa fisik atlet maupun individu aktif agar kembali bergerak bebas nyeri.',
    education: [
      {
        period: '2020 – 2021',
        degree: 'Pendidikan Profesi Fisioterapis (Ftr.)',
        institution: 'Universitas Muhammadiyah Surakarta',
      },
      {
        period: '2016 – 2020',
        degree: 'Sarjana Fisioterapi (S.Ft.)',
        institution: 'Universitas Muhammadiyah Surakarta',
      },
    ],
    career: [
      {
        period: '2023 – Sekarang',
        position: 'Senior Sports & Musculoskeletal Physiotherapist',
        institution: 'Kinetra Physiotherapy Surabaya',
        detail: 'Menangani sesi homecare maupun klinik untuk kasus cedera ligamen, otot, dan program return-to-sport.',
      },
      {
        period: '2021 – 2023',
        position: 'Fisioterapis Tim & Klinik Olahraga',
        institution: 'Sports Performance & Rehab Center Surabaya',
        detail: 'Mendampingi pemulihan atlet lari, futsal, dan basket dari fase akut hingga kembali bertanding.',
      },
    ],
    certifications: [
      'Anggota Ikatan Fisioterapi Indonesia (IFI) — STR Aktif',
      'Certified Mulligan Concept Manual Therapy (Upper & Lower Quadrant)',
      'Certified Dry Needling & Myofascial Release Practitioner',
      'FIFA Diploma in Football & Sports Medicine',
    ],
    clinicalFocus: [
      'Rehabilitasi cedera ACL, meniskus, ankle sprain, dan strain hamstring',
      'Sports recovery, myofascial release, dan pencegahan cedera berulang',
      'Koreksi postur kerja, nyeri leher, dan frozen shoulder',
      'Penguatan kekuatan otot, power, dan agility latihan fungsional',
    ],
  },
  {
    id: 'prac-3',
    slug: 'ftr-ervina-dewi-ramadhanti',
    name: 'Ftr. Ervina Dewi Ramadhanti, S.Tr.Kes.',
    role: 'Fisioterapis Spesialis Stroke, Saraf & Geriatri',
    strNumber: 'NO00000055463286',
    specialtyLabel: 'Rehabilitasi Stroke & Saraf, Perawatan Lansia (Geriatri)',
    gender: 'Perempuan',
    rating: '5.0',
    reviewsCount: 145,
    experienceYears: 6,
    price: 250000,
    location: 'Surabaya (Homecare & Klinik)',
    scheduleSummary: 'Senin – Sabtu • 08:00 – 18:30 WIB',
    imageUrl:
      'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&h=400&q=80',
    summary:
      'Fisioterapis klinis berpengalaman 6 tahun dalam pendampingan intensif rehabilitasi neurologi pasca-stroke dan fisioterapi geriatri (lansia) di rumah dengan pendekatan sabar, terukur, dan komunikatif bersama keluarga pasien.',
    education: [
      {
        period: '2019 – 2020',
        degree: 'Pendidikan Profesi Fisioterapis (Ftr.)',
        institution: 'Poltekkes Kemenkes Surakarta',
      },
      {
        period: '2015 – 2019',
        degree: 'Sarjana Terapan Kesehatan Fisioterapi (S.Tr.Kes.)',
        institution: 'Poltekkes Kemenkes Surakarta',
      },
    ],
    career: [
      {
        period: '2022 – Sekarang',
        position: 'Lead Neuro & Geriatric Homecare Physiotherapist',
        institution: 'Kinetra Physiotherapy Surabaya',
        detail: 'Merancang program neuro-restorasi rumah dan pemantauan berkala buku SOAP digital pasien stroke & lansia.',
      },
      {
        period: '2020 – 2022',
        position: 'Fisioterapis Instalasi Rehabilitasi Medik',
        institution: 'Rumah Sakit Umum Swasta Surabaya',
        detail: 'Melayani terapi latihan motorik pasien stroke, Parkinson, gangguan keseimbangan, dan tirah baring lama.',
      },
    ],
    certifications: [
      'Anggota Ikatan Fisioterapi Indonesia (IFI) — STR Aktif',
      'Basic & Intermediate Bobath / Neuro-Developmental Treatment (NDT) Concept',
      'Proprioceptive Neuromuscular Facilitation (PNF) Clinical Certification',
      'Geriatric Balance & Fall Prevention Specialist Workshop',
    ],
    clinicalFocus: [
      'Pemulihan kontrol gerak lengan, tungkai, dan latihan jalan pasca-stroke',
      'Rehabilitasi gangguan saraf (Parkinson, Bell’s Palsy, neuropati)',
      'Latihan keseimbangan, penguatan tungkai, & pencegahan jatuh pada lansia',
      'Edukasi keluarga/caregiver untuk ergonomi dan latihan mandiri aman di rumah',
    ],
  },
];

export const BOOKING_PRACTITIONERS = THERAPISTS;

export const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Pilih Layanan',
    description: 'Tentukan kategori layanan sesuai dengan keluhan yang Anda rasakan.',
    icon: 'Search',
    iconBg: 'bg-sky-50 text-sky-600',
  },
  {
    step: '02',
    title: 'Pilih Fisioterapis',
    description: 'Cari terapis terdekat yang terverifikasi dan lihat ketersediaan jadwal mereka.',
    icon: 'Users',
    iconBg: 'bg-teal-50 text-teal-600',
  },
  {
    step: '03',
    title: 'Pilih Jadwal & Lokasi',
    description: 'Tentukan waktu terapi dan pastikan titik lokasi alamat kunjungan sudah sesuai.',
    icon: 'Calendar',
    iconBg: 'bg-amber-50 text-amber-600',
  },
  {
    step: '04',
    title: 'Terapi di Rumah',
    description: 'Fisioterapis akan datang dan membimbing pemulihan secara nyaman di rumah Anda.',
    icon: 'Activity',
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
];

export const ARTICLES = [
  {
    id: 'art-1',
    slug: 'fisioterapis-profesional-di-rumah',
    category: 'Edukasi',
    title: 'Fisioterapis Profesional untuk Pemulihan Optimal di Rumah Anda',
    excerpt:
      'Cari fisioterapis berlisensi STR untuk pemulihan optimal di rumah? Kenali peran, tarif layanan, dan cara booking praktis di sini.',
    readTime: '5 menit baca',
    date: '15 Oktober 2026',
    imageUrl:
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80',
    content: [
      'Memulihkan fungsi gerak setelah cedera, operasi, atau serangan stroke membutuhkan konsistensi tinggi. Sayangnya, perjalanan bolak-balik menuju rumah sakit sering menguras tenaga pasien dan keluarga.',
      'Melalui layanan fisioterapi homecare terverifikasi STR, sesi rehabilitasi dilakukan langsung di ruang keluarga atau kamar pasien. Terapis mengevaluasi kondisi riil aktivitas harian di rumah sekaligus memantau perkembangan lewat catatan medis SOAP digital.',
      'Pastikan Anda selalu memeriksa nomor Surat Tanda Registrasi (STR) aktif agar setiap intervensi latihan dan elektroterapi berjalan sesuai standar keselamatan klinis.',
    ],
  },
  {
    id: 'art-2',
    slug: 'konsultasi-fisioterapi-online-kapan-cocok',
    category: 'Panduan',
    title: 'Konsultasi Fisioterapi Online: Kapan Cocok, Cara Kerja, dan Persiapannya',
    excerpt:
      'Bisakah fisioterapi dilakukan lewat video call? Pelajari kapan konsultasi fisioterapi online cocok, kapan perlu kunjungan langsung, dan cara menyiapkan sesi video.',
    readTime: '4 menit baca',
    date: '08 Oktober 2026',
    imageUrl:
      'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=800&q=80',
    content: [
      'Tele-rehabilitasi atau konsultasi fisioterapi via video sangat efektif untuk asesmen awal nyeri otot ringan-sedang, koreksi ergonomi kerja, serta evaluasi program latihan mandiri.',
      'Siapkan ruangan dengan pencahayaan cukup dan ruang gerak sekitar dua meter agar kamera dapat menangkap postur tubuh secara utuh saat fisioterapis memandu tes gerak aktif.',
      'Apabila ditemukan tanda bahaya neurologis atau keterbatasan gerak berat, fisioterapis akan merekomendasikan kunjungan homecare langsung untuk penanganan manual.',
    ],
  },
  {
    id: 'art-3',
    slug: 'biaya-fisioterapi-di-rumah',
    category: 'Panduan',
    title: 'Biaya Fisioterapi di Rumah 2026: Kisaran Harga, Faktor Penentu, dan Cara Hemat',
    excerpt:
      'Berapa biaya fisioterapi panggilan ke rumah? Simak kisaran harga per sesi, perbandingan dengan klinik & rumah sakit, faktor yang memengaruhi, dan cara menghemat biaya.',
    readTime: '6 menit baca',
    date: '01 Oktober 2026',
    imageUrl:
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80',
    content: [
      'Rata-rata biaya fisioterapi panggilan ke rumah berkisar antara Rp 185.000 hingga Rp 260.000 per sesi, sudah mencakup biaya transportasi terapis dan penggunaan alat terapi portabel.',
      'Jika dibandingkan dengan biaya transportasi kendaraan, waktu tunggu antrean, serta pendamping pasien ke klinik, layanan homecare sering kali jauh lebih efisien.',
      'Untuk terapi jangka menengah seperti pemulihan pasca-stroke, memilih paket bundel 4 hingga 8 sesi dapat menghemat pengeluaran hingga 10–15%.',
    ],
  },
  {
    id: 'art-4',
    slug: 'fisioterapi-stroke-di-rumah-panduan-keluarga',
    category: 'Stroke & Saraf',
    title: 'Fisioterapi Stroke di Rumah: Panduan Lengkap untuk Keluarga',
    excerpt:
      'Panduan fisioterapi pasca stroke di rumah: kapan mulai, berapa kali seminggu, latihan yang biasa dilakukan, peran keluarga, dan tanda bahaya yang perlu diwaspadai.',
    readTime: '7 menit baca',
    date: '24 September 2026',
    imageUrl:
      'https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?auto=format&fit=crop&w=800&q=80',
    content: [
      'Periode emas (golden period) pemulihan pasca-stroke berlangsung optimal pada 3 hingga 6 bulan pertama setelah kondisi medis pasien dinyatakan stabil oleh dokter saraf.',
      'Latihan rutin 2–3 kali seminggu bersama fisioterapis membantu merangsang neuroplastisitas otak, mencegah kekakuan sendi (kontraktur), dan melatih kemandirian duduk hingga berjalan.',
      'Dukungan emosional keluarga dan pengulangan latihan ringan setiap hari menjadi kunci keberhasilan pemulihan jangka panjang.',
    ],
  },
  {
    id: 'art-5',
    slug: 'latihan-keseimbangan-lansia-mencegah-jatuh',
    category: 'Lansia & Geriatri',
    title: 'Latihan Keseimbangan untuk Lansia: Cara Aman Mencegah Jatuh di Rumah',
    excerpt:
      'Mengapa lansia mudah jatuh dan bagaimana mencegahnya. Contoh latihan keseimbangan & kekuatan kaki yang aman, tips menata rumah, dan kapan perlu fisioterapis.',
    readTime: '5 menit baca',
    date: '18 September 2026',
    imageUrl:
      'https://images.unsplash.com/photo-1516307365426-bea591f05011?auto=format&fit=crop&w=800&q=80',
    content: [
      'Penurunan massa otot tungkai (sarkopenia) dan berkurangnya kepekaan sendi membuat lansia lebih rentan kehilangan keseimbangan saat bangkit dari tempat tidur atau di kamar mandi.',
      'Latihan sit-to-stand dari kursi kokoh, berdiri satu kaki dengan pegangan meja, serta jalan tandem perlahan terbukti menurunkan risiko jatuh secara signifikan.',
      'Pastikan jalur ke kamar mandi bebas kabel melintang, memiliki keset anti-selip, dan lampu tidur menyala di malam hari.',
    ],
  },
  {
    id: 'art-6',
    slug: 'nyeri-punggung-bawah-kapan-perlu-fisioterapi',
    category: 'Nyeri Otot',
    title: 'Nyeri Punggung Bawah: Penyebab, Kapan Perlu Fisioterapi, dan Tanda Bahaya',
    excerpt:
      'Nyeri punggung bawah sangat umum dan sebagian besar membaik dengan tetap aktif. Kenali penyebab, kapan perlu fisioterapi, latihan yang membantu, dan tanda bahaya.',
    readTime: '5 menit baca',
    date: '10 September 2026',
    imageUrl:
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
    content: [
      'Duduk membungkuk terlalu lama di depan layar dan mengangkat beban dengan posisi pinggang memutar merupakan pemicu tersering nyeri punggung bawah mekanik.',
      'Berbaring total berhari-hari justru memperlambat pemulihan. Gerakan terarah, core stabilization, dan edukasi ergonomi dari fisioterapis mempercepat kembalinya fleksibilitas tulang belakang.',
      'Segera periksakan diri bila nyeri disertai kesemutan menjalar hingga telapak kaki atau kelemahan otot tungkai.',
    ],
  },
];

export const MAIN_FEATURES = [
  {
    id: 'feat-1',
    emoji: '🏠',
    badgeBg: 'bg-sky-100 text-sky-600',
    title: 'Kunjungan Homecare',
    description:
      'Sesi fisioterapi dilakukan dengan nyaman di rumah Anda. Menghemat waktu perjalanan dan energi pasien, terutama bagi lansia atau pasca-stroke.',
  },
];

export const GOOGLE_MAPS_REVIEWS = {
  placeName: 'Fisioterdekat.id - Fisioterapi Ke Rumah Anda Tanpa Antri & Keluar Rumah',
  mapsUrl: 'https://maps.app.goo.gl/qDQtzcLeUcuRoZ237',
  ratingScore: '5.0',
  ratingLabel: 'Sangat Memuaskan',
  locationLabel: 'Surabaya, Jawa Timur',
};

// Ulasan asli dari Google Maps (https://maps.app.goo.gl/qDQtzcLeUcuRoZ237)
export const TESTIMONIALS = [
  {
    id: 'gmap-review-1',
    name: 'ryansssttt',
    initials: 'R',
    avatarUrl: '/reviews/ryan.jpg',
    avatarBg: 'bg-emerald-600',
    badge: '6 ulasan · 8 foto',
    timeAgo: '4 bulan lalu',
    rating: 5,
    content:
      'Servis ok, ramah dan informatif. Ada keluhan di lower back pain, ternyata area L5 & S1 ada geser sedikit. Cocok untuk yg membutuhkan layanan fisioterapi di rumah 👍 ...',
  },
  {
    id: 'gmap-review-2',
    name: 'Andini Damayanti',
    initials: 'AD',
    avatarUrl: '/reviews/andini.jpg',
    avatarBg: 'bg-teal-600',
    badge: '3 ulasan',
    timeAgo: '3 bulan lalu',
    rating: 5,
    content:
      'Sangat membantu buat orang yang bingung mencari jadwal buat ke klinik fisioterapi. Terapisnya, Mas Odi, juga profesional, paham ilmunya, dan telaten. Sabar ditanyai macam-macam, dan jelas banget kalau memberi contoh atau instruksi. Sukses selalu buat mas Odi, semoga bisa segera punya klinik sendiri.',
  },
  {
    id: 'gmap-review-3',
    name: 'Lusita chantika',
    initials: 'LC',
    avatarUrl: '/reviews/lusita.jpg',
    avatarBg: 'bg-sky-600',
    badge: '3 ulasan · 1 foto',
    timeAgo: '3 minggu lalu',
    isNew: true,
    rating: 5,
    content:
      'pengalam pertama fisio terapi, ditangani oleh mbak fida, mbaknya ramah, penjelasan mengenai keluhan juga enak, rasa sakit langsung berkurang setelah fisio, enaknya lagi bisa dipanggil di rumah',
  },
  {
    id: 'gmap-review-4',
    name: 'Siti Apriningsih',
    initials: 'S',
    avatarUrl: null,
    avatarBg: 'bg-[#7b1fa2]',
    badge: '1 ulasan · 1 foto',
    timeAgo: 'Diedit setahun lalu',
    rating: 5,
    content:
      'Fisioterapis nya berpengalaman, humble, penjelasan ke suami saya jelas dan didasari dg penjelasan ilmiah yg mengedukasi dan tindakan terapi yg dilakukan mempercepat proses penyembuhan sehingga suami saya merasa nyaman, setelah 2x therapy dan diberikan home program udah enakan, trimakasih mas Odi, semoga ilmunya berkah dan manfaat',
  },
  {
    id: 'gmap-review-5',
    name: 'Achmad Hidayatullah',
    initials: 'AH',
    avatarUrl: '/reviews/achmad.jpg',
    avatarBg: 'bg-slate-900',
    badge: '1 ulasan',
    timeAgo: 'setahun lalu',
    rating: 5,
    content:
      'Kakaknya sebagai fisioterapi home care kelihatan banget passion-nya. Cara jelasin juga enak, informatif, dan selalu kasih solusi yang pas. Saya sendiri lagi mengalami engkel sprain, dan tiap sesi selalu dibantu dengan treatment yang tepat. Bahkan kalau ada kondisi mendadak pun beliau bisa banget diandalkan, jadi bikin proses terapi lebih tenang.\n\nPelayanannya ramah, santai tapi tetap profesional. Bahkan weekend juga tetap melayani, jadi fleksibel banget sama jadwal. Terapi yang dikasih terasa efektif dan bantu pemulihan saya jauh lebih cepat. Recommended banget!\n\nDitunggu klinik offlinenya Mas',
  },
];

export const FAQS = [
  {
    id: 'faq-1',
    question: 'Berapa biaya yang perlu dipersiapkan untuk satu kali sesi fisioterapi di rumah?',
    answer:
      'Biaya layanan fisioterapi homecare di Kinetra Physio berkisar antara **Rp250.000–Rp300.000 per sesi**, menyesuaikan dengan kebutuhan dan jenis layanan terapi yang diberikan, seperti rehabilitasi pascastroke, pemulihan cedera olahraga, maupun fisioterapi lansia. Kami menerapkan biaya yang transparan dan informatif. Tarif tersebut sudah termasuk biaya transportasi fisioterapis ke lokasi Anda, sehingga tidak ada biaya tambahan tersembunyi.',
  },
  {
    id: 'faq-2',
    question: 'Apakah semua fisioterapis di Kinetra Physio bersertifikat resmi?',
    answer:
      'Tentu saja, keamanan dan kualitas pelayanan pasien merupakan prioritas utama Kinetra Physio. Setiap fisioterapis yang tergabung dalam tim kami telah melalui proses verifikasi kualifikasi pendidikan formal minimal D3/D4/S1 hingga jenjang Profesi Fisioterapi, serta wajib memiliki Surat Tanda Registrasi (STR) yang masih aktif sesuai ketentuan yang berlaku. Sebagai bentuk transparansi dan komitmen terhadap profesionalisme, informasi kualifikasi dan nomor STR masing-masing fisioterapis dapat Anda lihat melalui profil terapis yang tersedia.',
  },
  {
    id: 'faq-3',
    question: 'Bisakah evaluasi / rekam medis dibagikan ke dokter?',
    answer:
      'Tentu boleh, setelah setiap sesi terapi, fisioterapis akan mendokumentasikan perkembangan dan hasil evaluasi pasien melalui rekam medis digital Kinetra Physio. Laporan hasil terapi selanjutnya akan diberikan kepada pasien atau keluarga dalam format PDF oleh fisioterapis yang bersangkutan. Laporan tersebut dapat digunakan sebagai bahan pemantauan perkembangan terapi maupun dibagikan kepada dokter yang menangani pasien.\n\nDengan demikian, setiap perkembangan terapi terdokumentasi secara sistematis dan mendukung koordinasi yang lebih baik antara pasien, keluarga, fisioterapis, serta dokter yang menangani.',
  },
  {
    id: 'faq-4',
    question: 'Bagaimana cara melakukan penjadwalan dan pemesanan di Kinetra Physio?',
    answer:
      'Proses penjadwalan dan pemesanan layanan Kinetra Physio dapat dilakukan dengan mudah melalui website kami. Anda cukup memilih menu **“Pesan Sekarang”**, kemudian Anda akan diarahkan untuk terhubung dengan admin Kinetra Physio. Selanjutnya, admin akan membantu menginformasikan ketersediaan jadwal fisioterapis yang sesuai dengan kebutuhan dan waktu yang Anda inginkan. Setelah jadwal disepakati, pemesanan akan dikonfirmasi sehingga sesi fisioterapi Anda dapat segera dijadwalkan. Kami berupaya memberikan proses pemesanan yang praktis, cepat, dan mudah agar Anda dapat memperoleh layanan fisioterapi sesuai kebutuhan.',
  },
  {
    id: 'faq-5',
    question: 'Bagaimana ketentuan perubahan jadwal atau pembatalan sesi terapi di Kinetra Physio?',
    answer:
      'Kinetra Physio menerapkan **Kebijakan Perubahan Jadwal dan Pembatalan dengan Aturan 8 Jam** untuk memastikan kenyamanan pasien serta menghargai waktu dan komitmen fisioterapis.\n\n- **Perubahan Jadwal:** Pasien dapat mengubah jadwal tanpa biaya tambahan melalui menu Riwayat Pesanan, paling lambat 8 jam sebelum sesi terapi dimulai.\n- **Pembatalan 8 Jam atau Lebih:** Pembatalan yang dilakukan minimal 8 jam sebelum jadwal terapi berhak mendapatkan pengembalian dana (refund) sebesar 100%.\n- **Pembatalan Kurang dari 8 Jam:** Pembatalan yang dilakukan kurang dari 8 jam sebelum jadwal terapi akan mendapatkan pengembalian dana sebesar 50%. Sisa pembayaran dialokasikan sebagai kompensasi atas waktu dan persiapan fisioterapis.\n- **Terapis Telah Berangkat atau Sesi Dimulai:** Apabila fisioterapis sudah dalam perjalanan menuju lokasi pasien atau sesi terapi telah dimulai, proses pembatalan harus dilakukan melalui admin Kinetra Physio.\n\nKebijakan ini diterapkan untuk menjaga keseimbangan antara fleksibilitas pasien dan penghargaan terhadap waktu serta profesionalisme fisioterapis.',
  },
];
