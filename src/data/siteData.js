export const BRAND = {
  name: 'KINETRA PHYSIOTHERAPY',
  shortName: 'Kinetra',
  initials: 'KP',
  logoUrl: '/icon.png',
  tagline: 'REHAB I ENHANCE I PREVENT I WELLNESS',
  legalName: 'PT Kinetra Fisioterapi Indonesia',
  registrationNo: 'AHU-0088421-AH.01.01 Tahun 2026',
  location: 'Jakarta & Surabaya, Indonesia',
  whatsappDisplay: '081803435906',
  whatsappLink: 'https://wa.me/6281803435906',
  bookingWhatsappNumber: '62895411247365', // Nomor dummy sementara untuk form pemesanan WA
  //notificationNumber: '+62 851-0000-4567',
  email: 'care@kinetra.id',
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
    description: 'Penanganan nyeri sendi, otot, saraf kejepit, dan pemulihan pasca operasi.',
    fullDescription:
      'Program rehabilitasi muskuloskeletal terarah di rumah untuk mengatasi HNP (saraf kejepit), nyeri punggung bawah (low back pain), nyeri leher, frozen shoulder, osteoarthritis lutut, hingga pemulihan pasca operasi ortopedi.',
    duration: '60 Menit / Sesi',
    priceRange: 'Rp 230.000 – Rp 250.000',
    highlights: [
      'Asesmen postur, rentang gerak sendi (ROM), dan skala nyeri',
      'Terapi manual, mobilisasi sendi, dan modalitas elektroterapi portabel',
      'Program latihan mandiri di rumah terpantau lewat rekam medis SOAP',
    ],
  },
  {
    id: 'srv-2',
    name: 'Rehabilitasi Stroke & Saraf',
    slug: 'fisioterapi-stroke-di-rumah',
    icon: 'Brain',
    imageUrl: '/rehabilitasi_stroke_saraf.jpg',
    imageScale: 'scale-[1.24]',
    catalogImageScale: 'scale-[1.48]',
    description: 'Rehabilitasi neuromuskular untuk pasien stroke, Parkinson, dan gangguan saraf lainnya.',
    fullDescription:
      'Pendampingan intensif pemulihan fungsi gerak, keseimbangan duduk-berdiri, koordinasi motorik halus, dan latihan jalan bagi pasien pasca-stroke iskemik maupun hemoragik, Parkinson, serta neuropati perifer.',
    duration: '60 – 75 Menit / Sesi',
    priceRange: 'Rp 240.000 – Rp 260.000',
    highlights: [
      'Latihan neuro-restorasi & fasilitasi gerak fungsional bertahap',
      'Edukasi keluarga dan caregiver untuk transfer & pencegahan kaku sendi',
      'Evaluasi progres mingguan terstruktur di buku SOAP digital',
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
    description: 'Pemulihan cedera ACL, keseleo, dan peningkatan performa atlet.',
    fullDescription:
      'Penanganan spesifik cedera olahraga akut maupun kronis seperti rekonstruksi pasca-ACL, sprain pergelangan kaki, strain hamstring, runner’s knee, dan program return-to-sport berbasis bukti klinis.',
    duration: '60 Menit / Sesi',
    priceRange: 'Rp 240.000 – Rp 260.000',
    highlights: [
      'Manajemen bengkak, nyeri akut, dan penguatan otot spesifik cabang olahraga',
      'Latihan proprioseptif, kelincahan, dan pencegahan cedera berulang',
      'Tes kesiapan fungsional sebelum kembali berolahraga penuh',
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
    description: 'Fisioterapi pediatrik untuk keterlambatan gerak, cerebral palsy, dan postur anak.',
    fullDescription:
      'Pendekatan fisioterapi pediatrik yang ramah dan menyenangkan di lingkungan rumah yang familiar bagi si kecil untuk mendukung milestone motorik kasar, koreksi postur (skoliosis/flat foot), tortikolis, dan cerebral palsy.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 235.000 – Rp 260.000',
    highlights: [
      'Stimulasi motorik berbasis bermain agar anak nyaman dan kooperatif',
      'Koreksi pola jalan (in-toeing, tiptoe walking) dan postur tubuh',
      'Panduan stimulasi harian praktis untuk orang tua di rumah',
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
    description: 'Praktik Fisioterapi berupa pemulihan setelah olahraga, peningkatan kekuatan otot.',
    fullDescription:
      'Layanan fisioterapi geriatri untuk membantu orang tua tercinta tetap mandiri, aktif, dan aman beraktivitas di rumah melalui latihan kekuatan otot tungkai, latihan keseimbangan, dan modifikasi ergonomi ruang.',
    duration: '60 Menit / Sesi',
    priceRange: 'Rp 230.000 – Rp 250.000',
    highlights: [
      'Skrining risiko jatuh & latihan keseimbangan dinamis yang aman',
      'Penanganan kekakuan sendi degeneratif & kelemahan otot akibat tirah baring',
      'Saran penataan lingkungan rumah ramah lansia',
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
    description: 'Peningkatan kekuatan sprint speed, power, agility, sweta kemampuan kembali bertanding,menjaga fleksibilitas, mobilitas, dan keseimbangan otot.',
    fullDescription:
      'Terapi latihan pernapasan, pembersihan jalan napas (chest physiotherapy), dan peningkatan daya tahan kardiorespirasi bertahap untuk pasien PPOK, asma, pemulihan pasca-pneumonia, maupun pasca-bedah jantung.',
    duration: '45 – 60 Menit / Sesi',
    priceRange: 'Rp 240.000 – Rp 260.000',
    highlights: [
      'Breathing retraining, postural drainage, dan teknik batuk efektif',
      'Pemantauan saturasi oksigen & nadi selama latihan ketahanan ringan',
      'Peningkatan kapasitas aktivitas harian tanpa mudah sesak',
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
  { label: 'Konsultasi Online', slug: 'konsultasi-fisioterapi-online', highlight: true },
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
    slug: 'dr-hendra-wijaya-spkfr',
    name: 'dr. Hendra Wijaya, Sp.KFR',
    role: 'Dokter Spesialis Kedokteran Fisik & Rehabilitasi',
    strNumber: 'STR-3511601422108841',
    specialtyLabel: 'Rehabilitasi Medik, Nyeri Tulang Belakang & Pasca Operasi',
    gender: 'Laki-laki',
    rating: '5.0',
    reviewsCount: 164,
    experienceYears: 8,
    price: 350000,
    location: 'Surabaya (Klinik & Homecare)',
    scheduleSummary: 'Senin – Sabtu • 09:00 – 19:00 WIB',
    imageUrl:
      'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&h=400&q=80',
    summary:
      'Dokter Spesialis Kedokteran Fisik dan Rehabilitasi (Sp.KFR) dengan pengalaman klinis lebih dari 8 tahun dalam evaluasi komprehensif gangguan muskuloskeletal, manajemen nyeri saraf kejepit (HNP) non-bedah, serta perencanaan program pemulihan pasca operasi ortopedi dan stroke.',
    education: [
      {
        period: '2015 – 2019',
        degree: 'Spesialis Kedokteran Fisik & Rehabilitasi (Sp.KFR)',
        institution: 'Fakultas Kedokteran Universitas Airlangga, Surabaya',
      },
      {
        period: '2008 – 2014',
        degree: 'Pendidikan Dokter Umum (dr.)',
        institution: 'Fakultas Kedokteran Universitas Airlangga, Surabaya',
      },
    ],
    career: [
      {
        period: '2022 – Sekarang',
        position: 'Dokter Konsultan Rehabilitasi Medik',
        institution: 'Kinetra Physiotherapy Surabaya',
        detail: 'Memimpin asesmen diagnostik fungsional dan supervisi protokol pemulihan pasien homecare & klinik.',
      },
      {
        period: '2019 – 2022',
        position: 'Dokter Spesialis Rehabilitasi Medik',
        institution: 'RS Rujukan Orthopedi & Rehabilitasi Jawa Timur',
        detail: 'Menangani rehabilitasi terpadu pasca rekonstruksi sendi lutut, panggul, dan tulang belakang.',
      },
    ],
    certifications: [
      'Anggota Resmi Perhimpunan Dokter Spesialis Kedokteran Fisik & Rehabilitasi Indonesia (PERDOSRI)',
      'Certified Interventional Pain Sonography & Musculoskeletal Ultrasound Workshop',
      'Advanced Neurorehabilitation & Spasticity Management Course',
    ],
    clinicalFocus: [
      'Asesmen & tata laksana saraf kejepit (HNP) servikal dan lumbal',
      'Program pemulihan terarah pasca operasi tulang & sendi (TKR/THR/ACL)',
      'Evaluasi fungsi gerak & pencegahan komplikasi pasca-stroke',
      'Manajemen nyeri sendi degeneratif (Osteoarthritis)',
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
  {
    id: 'feat-2',
    emoji: '📄',
    badgeBg: 'bg-amber-100 text-amber-600',
    title: 'Buku Rekam Medis SOAP',
    description:
      'Lacak setiap perkembangan sendi, skala nyeri, dan latihan motorik secara berkala lewat laporan medis standar klinis pasca-terapi yang terdokumentasi secara digital.',
  },
];

export const GOOGLE_MAPS_REVIEWS = {
  placeName: 'Kinetra Physiotherapy — Layanan Fisioterapi Homecare Surabaya',
  mapsUrl: 'https://maps.app.goo.gl/qDQtzcLeUcuRoZ237',
  ratingScore: '5.0',
  ratingLabel: 'Sangat Memuaskan',
  locationLabel: 'Surabaya, Jawa Timur',
};

// Catatan: Silakan sesuaikan nama, waktu, dan isi teks di bawah ini dengan teks ulasan terbaru dari Google Maps Anda
export const TESTIMONIALS = [
  {
    id: 'gmap-review-1',
    name: 'Ahmad Pratama',
    initials: 'AP',
    avatarBg: 'bg-emerald-600',
    badge: 'Ulasan Google Maps',
    timeAgo: '2 minggu lalu',
    rating: 5,
    content:
      'Pelayanan fisioterapi ke rumah sangat membantu, tidak perlu repot keluar rumah atau antre di klinik. Terapis ramah, sabar membimbing latihan pasca-stroke, dan datang tepat waktu di area Surabaya.',
  },
  {
    id: 'gmap-review-2',
    name: 'Rina Kusumawardhani',
    initials: 'RK',
    avatarBg: 'bg-teal-600',
    badge: 'Local Guide · Ulasan Google',
    timeAgo: '3 minggu lalu',
    rating: 5,
    content:
      'Panggil fisioterapis untuk ibu saya yang lansia agar latihan keseimbangan dan penguatan kaki di rumah. Terapisnya sangat telaten, komunikatif, dan ibu jadi jauh lebih percaya diri saat berjalan.',
  },
  {
    id: 'gmap-review-3',
    name: 'Dimas Prasetyo',
    initials: 'DP',
    avatarBg: 'bg-sky-600',
    badge: 'Ulasan Google Maps',
    timeAgo: 'Sebulan lalu',
    rating: 5,
    content:
      'Keluhan saraf kejepit pinggang bawah sudah mengganggu kerja berbulan-bulan. Setelah beberapa sesi manajemen nyeri dan latihan core yang diajarkan terapis Kinetra, nyeri menjalar berkurang drastis.',
  },
  {
    id: 'gmap-review-4',
    name: 'Siti Mariam',
    initials: 'SM',
    avatarBg: 'bg-emerald-700',
    badge: 'Local Guide · Ulasan Google',
    timeAgo: 'Sebulan lalu',
    rating: 5,
    content:
      'Sangat praktis panggil fisioterapis langsung ke rumah. Terapis membawa perlengkapan terapi lengkap, penjelasannya detail dan mudah dipahami keluarga, keluhan nyeri lutut dan pinggang jauh membaik.',
  },
  {
    id: 'gmap-review-5',
    name: 'Hendra Gunawan',
    initials: 'HG',
    avatarBg: 'bg-cyan-600',
    badge: 'Ulasan Google Maps',
    timeAgo: '2 bulan lalu',
    rating: 5,
    content:
      'Ambil sesi recovery olahraga sehabis event lari jarak jauh. Penanganan otot betis dan hamstring sangat terasa bedanya, badan kembali segar tanpa pegal berkepanjangan.',
  },
  {
    id: 'gmap-review-6',
    name: 'Lestari Wulandari',
    initials: 'LW',
    avatarBg: 'bg-teal-700',
    badge: 'Ulasan Google Maps',
    timeAgo: '2 bulan lalu',
    rating: 5,
    content:
      'Bahu kanan sempat kaku susah diangkat (frozen shoulder). Terapis memberikan terapi manual bertahap yang nyaman dan PR peregangan harian yang jelas, sekarang jangkauan gerak tangan sudah jauh lebih leluasa.',
  },
  {
    id: 'gmap-review-7',
    name: 'Andi Wijaya',
    initials: 'AW',
    avatarBg: 'bg-sky-700',
    badge: 'Local Guide · Ulasan Google',
    timeAgo: '3 bulan lalu',
    rating: 5,
    content:
      'Admin responsif saat penjadwalan, fisioterapisnya profesional dan ber-STR resmi. Penanganan cedera olahraga dan edukasi latihan mandirinya sangat efektif sehingga pemulihan terasa jauh lebih cepat.',
  },
  {
    id: 'gmap-review-8',
    name: 'Bambang Suryanto',
    initials: 'BS',
    avatarBg: 'bg-emerald-600',
    badge: 'Ulasan Google Maps',
    timeAgo: '3 bulan lalu',
    rating: 5,
    content:
      'Keluarga sangat terbantu dengan adanya jadwal homecare fleksibel sampai malam hari. Perkembangan gerak tangan dan pola jalan ayah dicatat rapi setiap selesai sesi terapi.',
  },
  {
    id: 'gmap-review-9',
    name: 'Nadia Putri Rahayu',
    initials: 'NP',
    avatarBg: 'bg-cyan-700',
    badge: 'Ulasan Google Maps',
    timeAgo: '4 bulan lalu',
    rating: 5,
    content:
      'Sesi wellness dan koreksi postur buat pekerja kantoran yang sering duduk di depan laptop seharian sangat direkomendasikan. Leher dan punggung atas terasa jauh lebih ringan.',
  },
];

export const FAQS = [
  {
    id: 'faq-1',
    question: 'Berapa biaya satu kali kunjungan fisioterapi homecare di Kinetra?',
    answer:
      'Biaya kunjungan berkisar antara Rp 185.000 hingga Rp 260.000 per sesi tergantung pada spesialisasi terapi yang dibutuhkan (seperti rehabilitasi pasca-stroke, cedera olahraga, atau fisioterapi lansia). Biaya ini transparan dan sudah mencakup transport terapis ke rumah Anda tanpa biaya tambahan tersembunyi.',
  },
  {
    id: 'faq-2',
    question: 'Apakah semua fisioterapis di Kinetra bersertifikat resmi?',
    answer:
      'Ya, mutlak. Keamanan pasien adalah prioritas utama kami. Seluruh mitra fisioterapis yang tergabung dalam ekosistem Kinetra wajib melalui proses verifikasi STR (Surat Tanda Registrasi) aktif dan berpendidikan formal minimal D3/D4/S1 Fisioterapi (S.Ft, Ftr). Anda dapat melihat nomor STR masing-masing terapis di profil mereka.',
  },
  {
    id: 'faq-3',
    question: 'Bisakah catatan terapi dibagikan ke dokter saya?',
    answer:
      'Bisa. Setelah setiap sesi, fisioterapis mengisi rekam medis digital (catatan SOAP: Subjective, Objective, Assessment, Plan). Anda dapat membuat tautan berbagi yang aman dan berbatas waktu, atau mengunduh laporan PDF melalui portal pasien di website untuk diberikan kepada dokter yang merawat Anda.',
  },
  {
    id: 'faq-4',
    question: 'Bagaimana cara melakukan penjadwalan dan pemesanan?',
    answer:
      'Anda dapat memilih spesialisasi keluhan medis di website, melihat ketersediaan waktu luang fisioterapis yang cocok secara real-time, dan langsung mem-booking slot waktu tersebut. Konfirmasi pemesanan dilakukan secara cepat dan praktis.',
  },
  {
    id: 'faq-5',
    question: 'Bagaimana jika saya ingin membatalkan atau mengubah jadwal sesi?',
    answer:
      'Kami memakai Aturan 6 Jam. Ubah jadwal gratis dari Riwayat Pesanan paling lambat 6 jam sebelum sesi (maksimal 2 kali). Pembatalan 6 jam atau lebih sebelum jadwal mendapat refund 100%; kurang dari 6 jam refund 50% (sisanya kompensasi terapis). Setelah terapis berangkat atau sesi dimulai, pembatalan hanya melalui admin.',
  },
];
