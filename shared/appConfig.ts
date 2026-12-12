export interface ProgramItem {
  id: string;
  code: string;
  title: string;
  level: string;
  schedule: string;
  summary: string;
  highlights: string[];
  targetOutcome: string;
  image: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Tahsin & Iqra' | 'Tahfidz' | 'Madrasah' | 'Lingkungan';
  caption: string;
  image: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  program: string;
  outcome: string;
  quote: string;
  avatar: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: 'Tahsin & Iqra’' | 'Tahfidz' | 'Parenting Qur’ani' | 'Kabar Lembaga';
  publishedAt: string;
  author: string;
  readTime: string;
  coverImage: string;
  excerpt: string;
  content: string;
  published: boolean;
}

export interface MethodologyStep {
  step: string;
  title: string;
  detail: string;
}

export interface AboutPillar {
  index: string;
  title: string;
  detail: string;
}

export interface SiteContentConfig {
  brandName: string;
  businessType: string;
  heroEyebrow: string;
  heroTitle: string;
  tagline: string;
  kemenagSubtext: string;
  description: string;
  logoPath: string;
  themeColor: {
    primary: string;
    accent: string;
    bgLight: string;
  };
  contact: {
    whatsapp: string;
    whatsappDisplay: string;
    email: string;
    instagram: string;
    facebook: string;
    address: string;
  };
  heroImage: string;
  programSectionSubtitle: string;
  aboutSectionHeading: string;
  about: {
    title: string;
    lead: string;
    body: string;
    image: string;
    pillars: AboutPillar[];
  };
  methodologySteps: MethodologyStep[];
  amsCapabilities: string[];
  madrasah: ProgramItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  faq: FaqItem[];
  blogs: BlogPost[];
  ctaHeading: string;
  ctaDescription: string;
}

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'blog-1',
    slug: 'metode-hanca-iqra-membantu-anak-lancar-membaca-alquran',
    title: "Mengenal Metode Hanca Harian: Kunci Konsistensi Bacaan Iqra’ & Al-Qur’an Santri",
    category: 'Tahsin & Iqra’',
    publishedAt: '2026-07-16',
    author: 'Ust. Deden Supriatna',
    readTime: '4 Menit Baca',
    coverImage: '/src/assets/images/program_tahsin_iqra_1796976550672.jpg',
    excerpt:
      'Bagaimana pencatatan setoran privat halaman demi halaman dengan tiga evaluasi objektif (Lancar, Belum Lancar, Diulangi) mempercepat ketuntasan bacaan tartil santri.',
    content: `Membaca Al-Qur'an dengan tartil bukan sekadar menyelesaikan jilid secepat mungkin, melainkan memastikan setiap makhraj huruf dan hukum panjang-pendek (mad) tertanam kuat sejak dini.\n\nDi LPQ Insan Al Mukaromah, setiap santri mengikuti sesi talaqqi privat atau hanca harian bersama ustadz penguji. Guru mendengarkan langsung bacaan santri halaman demi halaman, lalu mencatat hasilnya secara digital di Academic Management System (AMS).\n\nApabila bacaan sudah tepat kaidah, santri mendapat status Lancar dan berhak melangkah ke halaman berikutnya. Jika masih ada keraguan pada huruf tertentu, guru menandai Belum Lancar atau Diulangi disertai catatan spesifik agar wali santri dapat mendampingi latihan yang tepat di rumah.`,
    published: true,
  },
  {
    id: 'blog-2',
    slug: 'strategi-murojaah-terjadwal-menjaga-hafalan-juz-30',
    title: "Strategi Muroja’ah Terjadwal agar Hafalan Juz 30 Tetap Mutqin",
    category: 'Tahfidz',
    publishedAt: '2026-07-12',
    author: 'Ustadzah Nurhayati, S.Ag',
    readTime: '5 Menit Baca',
    coverImage: '/src/assets/images/program_tahfidz_1796976549210.jpg',
    excerpt:
      'Menambah hafalan baru (ziyadah) harus seimbang dengan muroja’ah. Simak pola evaluasi 5 aspek yang diterapkan para pembina Tahfidz di Cibiru Wetan.',
    content: `Salah satu tantangan terbesar dalam menghafal Al-Qur'an adalah menjaga hafalan lama agar tidak mudah lepas ketika santri berpindah ke surah baru.\n\nKarena itu, pembinaan Tahfidz di LPQ Insan Al Mukaromah memisahkan pencatatan setoran Hafalan Baru (Ziyadah) dan Muroja'ah pada modul tersendiri. Setiap setoran dinilai melalui lima aspek terukur: Kelancaran (40%), Ketepatan Makhraj (20%), Tajwid (20%), Kefasihan (10%), serta Adab dan Sikap Majelis (10%).\n\nDengan keseimbangan antara muroja'ah harian di halaqah dan pendampingan 15 menit menjelang waktu Maghrib bersama orang tua di rumah, santri mampu menuntaskan Juz 30 secara mutqin tanpa merasa terbebani.`,
    published: true,
  },
  {
    id: 'blog-3',
    slug: 'menanamkan-adab-sebelum-ilmu-di-madrasah-diniyah',
    title: 'Menanamkan Adab Sebelum Ilmu dalam Pendidikan Usia Dini & Pra-Remaja',
    category: 'Parenting Qur’ani',
    publishedAt: '2026-07-05',
    author: 'H. Rahmat Hidayat, M.Pd.I',
    readTime: '4 Menit Baca',
    coverImage: '/src/assets/images/program_madrasah_adab_1796976550996.jpg',
    excerpt:
      'Sinergi pembiasaan shalat berjamaah, doa harian, dan penghormatan kepada guru sebagai fondasi karakter santri Qur’ani.',
    content: `Para ulama terdahulu selalu menekankan pentingnya mempelajari adab sebelum mendalami cabang ilmu apa pun. Prinsip inilah yang menjadi napas kurikulum Madrasah Diniyah di Insan Al Mukaromah.\n\nSebelum memasuki pelajaran Fiqih Ibadah, Aqidah Akhlak, atau Bahasa Arab dasar, santri dibiasakan datang tepat waktu, merapikan alas kaki, menyalami guru dengan takzim, serta menjaga kebersihan majelis ilmu.\n\nMelalui laporan perkembangan adab dan kehadiran yang terhubung dengan wali santri, lembaga dan keluarga berjalan beriringan membentuk karakter santri yang taqwa, cerdas, serta berakhlak mulia.`,
    published: true,
  },
];

export const APP_CONFIG: SiteContentConfig = {
  brandName: 'INSAN AL MUKAROMAH',
  businessType: 'Lembaga Pendidikan Al Qur’an',
  heroEyebrow: 'Lembaga Pendidikan Al Qur’an · Cibiru Wetan, Bandung',
  heroTitle: 'LPQ Insan Al Mukaromah',
  tagline: 'Taqwa, Cerdas, Berakhlak Mulia',
  kemenagSubtext:
    'Terdaftar Resmi Kemenag RI | NSLPQ: 411232040771 | Izin Operasional: 268/ 2026',
  description:
    'Lembaga Pendidikan Al Qur’an dan Ilmu Keislaman yang membina generasi Qur’ani berlandaskan adab, kefasihan tahsin bersanad, hafalan terukur, serta pemantauan akademik digital secara transparan bagi orang tua.',
  logoPath: '/assets/aistudio/logo_LPQ_Insan_Al_Mukaromah_Cibiru-01_4d23dc4c.png',
  themeColor: {
    primary: '#1B263B',
    accent: '#D4AF37',
    bgLight: '#F8FAFC',
  },
  contact: {
    whatsapp: '6281322225911',
    whatsappDisplay: '+62 813-2222-5911',
    email: 'insan.almukarromah@gmail.com',
    instagram: 'insan_almukaromah',
    facebook: 'Insan Al Mukaromah',
    address:
      'Griya Tutwuri Handayani Blok G No.58, Desa Cibiru Wetan, Kecamatan Cileunyi, Kab. Bandung, Jawa Barat, Indonesia',
  },
  heroImage: '/src/assets/images/hero_islamic_academy_1796976550025.jpg',
  programSectionSubtitle:
    'Kurikulum terstruktur dari Iqra’ jilid awal hingga Tahfidz 30 Juz dengan pemantauan digital.',
  aboutSectionHeading: 'Pendekatan Pendidikan Qur’ani',
  about: {
    title: 'Membentuk Generasi Qur’ani dengan Adab dan Kedisiplinan Ilmu',
    lead: 'Berdiri di kawasan Cibiru Wetan, Kabupaten Bandung, Insan Al Mukaromah menghadirkan ekosistem pendidikan Al Qur’an terstruktur bagi jenjang dasar hingga lanjutan.',
    body: "Kami menggabungkan tradisi talaqqi dan setoran hanca harian bersama asatidz berpengalaman dengan Academic Management System (AMS) yang mencatat perkembangan bacaan Iqra', hafalan Tahfidz, muroja'ah, kehadiran, dan evaluasi nilai secara akurat.",
    image: '/src/assets/images/about_institution_1796976552602.jpg',
    pillars: [
      {
        index: '01',
        title: 'Talaqqi & Hanca Harian Terukur',
        detail:
          "Setiap setoran bacaan Iqra' jilid 1–6 maupun Al-Qur'an dicatat halaman demi halaman beserta catatan tajwid.",
      },
      {
        index: '02',
        title: 'Pembinaan Tahfidz 5 Aspek',
        detail:
          "Evaluasi hafalan baru dan muroja'ah dinilai dari kelancaran, makhraj, tajwid, kefasihan, serta adab santri.",
      },
      {
        index: '03',
        title: 'Pelaporan Rapor Digital',
        detail:
          'Orang tua dan wali kelas memantau progres bacaan, hafalan, dan absensi pertemuan secara teratur dan akuntabel.',
      },
    ],
  },
  methodologySteps: [
    {
      step: '01',
      title: 'Asesmen Awal',
      detail: 'Pemetaan kemampuan makhraj, panjang-pendek huruf, dan jilid Iqra’ secara individual.',
    },
    {
      step: '02',
      title: 'Talaqqi & Hanca',
      detail:
        'Setoran bacaan privat setiap pertemuan dengan evaluasi Lancar, Belum Lancar, atau Diulangi.',
    },
    {
      step: '03',
      title: 'Tahfidz & Muroja’ah',
      detail:
        'Hafalan baru dan muroja’ah dinilai melalui 5 aspek: kelancaran, makhraj, tajwid, kefasihan, dan adab.',
    },
    {
      step: '04',
      title: 'Rapor Digital',
      detail:
        'Rekap kehadiran, nilai berbobot, serta capaian Al-Qur’an terdokumentasi dan siap cetak PDF/Excel.',
    },
  ],
  amsCapabilities: [
    'Dashboard Lembaga & 6 Peran',
    'Master Data Santri & Guru',
    'Absensi Pertemuan Real-time',
    'Buku Nilai Otomatis',
    'Modul Hanca Iqra’ 1–6',
    'Modul Tahfidz & Muroja’ah',
    'Rapor Digital & Sinkronisasi Drive',
  ],
  madrasah: [
    {
      id: 'tahsin-iqra',
      code: '01',
      title: 'Hanca Bacaan Iqra’ & Tahsin Al-Qur’an',
      level: 'Usia 5–12 Tahun · Pemula hingga Tartil',
      schedule: 'Senin–Jumat · 15.30–17.00 WIB',
      summary:
        'Pembinaan dasar membaca Al-Qur’an menggunakan metode Iqra’ jilid 1–6 dan peralihan ke mushaf Al-Qur’an dengan penekanan makharijul huruf dan hukum tajwid praktis.',
      highlights: [
        'Setoran bacaan privat (hanca) setiap pertemuan',
        'Evaluasi tiga tingkat: Lancar, Belum Lancar, atau Diulangi',
        'Pemantauan halaman terakhir & persentase penyelesaian jilid',
      ],
      targetOutcome: "Mampu membaca Al-Qur'an tartil sesuai kaidah tajwid dalam 12–18 bulan.",
      image: '/src/assets/images/program_tahsin_iqra_1796976550672.jpg',
    },
    {
      id: 'tahfidz-quran',
      code: '02',
      title: 'Program Tahfidz Al-Qur’an & Muroja’ah',
      level: 'Tahfidz Dasar Juz 30 hingga 30 Juz',
      schedule: 'Senin–Sabtu · Halaqah Pagi & Sore',
      summary:
        'Program menghafal Al-Qur’an bertahap dengan pembagian jenjang Dasar (Juz 30), Menengah (Juz 29–30), Lanjutan (5 Juz), hingga Tahfidz Penuh 30 Juz disertai muroja’ah terjadwal.',
      highlights: [
        "Setoran Hafalan Baru (Ziyadah) dan Muroja'ah terpisah",
        'Penilaian berbobot: Kelancaran 40%, Makhraj 20%, Tajwid 20%',
        'Pelacakan total surah dan jumlah ayat terhafal per santri',
      ],
      targetOutcome: 'Mutqin Juz 30 dalam 1 tahun ajaran dengan standar predikat A/B.',
      image: '/src/assets/images/program_tahfidz_1796976549210.jpg',
    },
    {
      id: 'madrasah-diniyah',
      code: '03',
      title: 'Madrasah Diniyah & Pembinaan Adab',
      level: 'Jenjang Ula & Wustha · Kurikulum Diniyah',
      schedule: 'Senin–Kamis · 16.00–17.30 WIB',
      summary:
        'Pendidikan ilmu keislaman fundamental meliputi Aqidah Akhlak, Fiqih Ibadah harian, Sirah Nabawiyah, dan pembiasaan adab kepada orang tua serta guru.',
      highlights: [
        'Penilaian akademik menyeluruh: Harian, Tugas, UTS, dan UAS',
        'Praktik wudhu, shalat berjamaah, dan doa harian terstruktur',
        'Buku nilai dan rapor semester terintegrasi',
      ],
      targetOutcome: "Santri memahami dasar fardhu 'ain dan berkarakter santun dalam keseharian.",
      image: '/src/assets/images/program_madrasah_adab_1796976550996.jpg',
    },
    {
      id: 'bahasa-arab-kitab',
      code: '04',
      title: 'Kelas Bahasa Arab Dasar & Kajian Kitab',
      level: 'Pra-Remaja & Remaja · Pengayaan',
      schedule: 'Jumat & Sabtu · 15.30–17.30 WIB',
      summary:
        'Pengenalan kosa kata Al-Qur’an (mufradat), percakapan bahasa Arab dasar (hiwar), dan kaidah nahwu-sharaf pengantar untuk memahami makna ayat dan hadits pilihan.',
      highlights: [
        'Latihan hiwar tematik dan hafalan mufradat mingguan',
        'Evaluasi proyek presentasi dan ujian praktik lisan',
        'Bimbingan langsung ustadz pengampu bahasa Arab',
      ],
      targetOutcome: "Menguasai 400+ kosakata Al-Qur'an dan struktur kalimat Arab dasar.",
      image: '/src/assets/images/about_institution_1796976552602.jpg',
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      title: 'Aula Utama Pembelajaran Al-Qur’an',
      category: 'Lingkungan',
      caption: 'Suasana halaqah pagi yang tenang dengan pencahayaan alami dan tata ruang kondusif.',
      image: '/src/assets/images/hero_islamic_academy_1796976550025.jpg',
    },
    {
      id: 'gal-2',
      title: 'Sesi Talaqqi & Hanca Iqra’',
      category: 'Tahsin & Iqra',
      caption: 'Pembinaan bacaan Al-Qur’an satu-per-satu bersama guru penguji bersertifikat.',
      image: '/src/assets/images/program_tahsin_iqra_1796976550672.jpg',
    },
    {
      id: 'gal-3',
      title: 'Ruang Muroja’ah Tahfidz',
      category: 'Tahfidz',
      caption: 'Fokus penyetoran hafalan baru dan penguatan hafalan lama dengan catatan detail.',
      image: '/src/assets/images/program_tahfidz_1796976549210.jpg',
    },
    {
      id: 'gal-4',
      title: 'Kelas Madrasah Diniyah & Adab',
      category: 'Madrasah',
      caption: 'Pembelajaran fiqih, aqidah, dan akhlak dalam kelompok belajar yang interaktif.',
      image: '/src/assets/images/program_madrasah_adab_1796976550996.jpg',
    },
    {
      id: 'gal-5',
      title: 'Pelataran Senja Lembaga',
      category: 'Lingkungan',
      caption: 'Area lingkungan belajar yang bersih, tertib, dan ramah anak di kawasan Cibiru Wetan.',
      image: '/src/assets/images/gallery_sanctuary_1796976549722.jpg',
    },
    {
      id: 'gal-6',
      title: 'Perpustakaan & Kajian Kitab',
      category: 'Madrasah',
      caption: 'Ruang referensi ilmu keislaman dan pembinaan bahasa Arab bagi santri lanjutan.',
      image: '/src/assets/images/about_institution_1796976552602.jpg',
    },
  ],
  testimonials: [
    {
      id: 'testi-1',
      name: 'Bapak Hendra Wijaya',
      role: 'Wali Santri Kelas Tahsin B',
      program: "Hanca Iqra' & Tahsin",
      outcome: "Naik dari Iqra' 2 ke Mushaf Al-Qur'an dalam 7 bulan",
      quote:
        'Sebelumnya anak saya sering tertukar panjang-pendek huruf. Setelah mengikuti setoran hanca rutin bersama Ust. Deden dan melihat catatan evaluasinya setiap pekan, bacaannya sekarang jauh lebih mantap dan percaya diri.',
      avatar: '/src/assets/images/testi_bapak_hendra_1796984246775.jpg',
    },
    {
      id: 'testi-2',
      name: 'Ibu Siti Rahmawati',
      role: 'Wali Santri Tahfidz Dasar',
      program: 'Program Tahfidz Juz 30',
      outcome: "Menuntaskan hafalan An-Naba' s.d. Al-Infithar predikat A",
      quote:
        "Yang paling membantu bagi orang tua bekerja adalah transparansi laporan tahfidz dan kehadirannya. Kami tahu persis ayat mana yang sudah lancar dan bagian mana yang perlu kami dampingi muroja'ahnya di rumah.",
      avatar: '/src/assets/images/testi_ibu_siti_1796984247982.jpg',
    },
    {
      id: 'testi-3',
      name: 'Ustadz Ahmad Fauzi, S.Pd.I',
      role: 'Orang Tua Santri Madrasah Ula',
      program: 'Madrasah Diniyah & Adab',
      outcome: 'Perubahan kedisiplinan shalat dan adab harian',
      quote:
        'Kurikulum di Insan Al Mukaromah tidak hanya mengejar target hafalan, tetapi menanamkan adab sebelum ilmu. Anak kami menjadi lebih tertib berwudhu dan berbakti di rumah.',
      avatar: '/src/assets/images/testi_ustadz_ahmad_1796984249082.jpg',
    },
  ],
  faq: [
    {
      id: 'faq-1',
      question: 'Berapa rentang usia santri yang dapat mendaftar di Insan Al Mukaromah?',
      answer:
        "Kami menerima santri mulai usia 5 tahun untuk kelas Iqra' Dasar hingga usia 17 tahun untuk jenjang Madrasah Wustha, Tahfidz Lanjutan, dan Bahasa Arab. Penempatan kelas dilakukan setelah asesmen bacaan awal oleh tim pengajar.",
    },
    {
      id: 'faq-2',
      question: 'Bagaimana mekanisme pencatatan Hanca Bacaan Iqra’ dan Al-Qur’an?',
      answer:
        "Setiap kali santri menyetorkan bacaan, guru penguji mencatat jilid Iqra' (1–6) atau nama Surah, Juz, halaman, serta ayat di Academic Management System. Status diberikan secara objektif: Lancar (lanjut), Belum Lancar (perlu penguatan), atau Diulangi.",
    },
    {
      id: 'faq-3',
      question: 'Apa saja jenjang target pada Program Tahfidz Al-Qur’an?',
      answer:
        'Tersedia empat jalur terstruktur: Tahfidz Dasar (Juz 30), Tahfidz Menengah (Juz 29–30), Tahfidz Lanjutan (5 Juz), dan Tahfidz Full (30 Juz). Penilaian mencakup kelancaran (40%), ketepatan makhraj (20%), tajwid (20%), kefasihan (10%), dan adab (10%).',
    },
    {
      id: 'faq-4',
      question: 'Apakah orang tua dapat memantau kehadiran dan nilai rapor anak secara digital?',
      answer:
        'Ya. Seluruh absensi pertemuan (Hadir, Izin, Sakit, Alpha, Terlambat), riwayat hanca, setoran tahfidz, serta rapor akhir semester terekam di Portal Akademik dan dapat dicetak maupun diekspor dalam format PDF dan Excel.',
    },
    {
      id: 'faq-5',
      question: 'Kapan jadwal kegiatan belajar mengajar dilaksanakan?',
      answer:
        'Kegiatan reguler berlangsung Senin hingga Jumat pada sesi sore (15.30–17.30 WIB) agar tidak berbenturan dengan sekolah formal, serta halaqah tambahan Tahfidz dan Bahasa Arab pada hari Sabtu pagi.',
    },
    {
      id: 'faq-6',
      question: 'Bagaimana prosedur pendaftaran dan kunjungan lokasi lembaga?',
      answer:
        'Wali santri dapat berkonsultasi terlebih dahulu melalui Asisten AI kami atau mengisi formulir Hubungi Kami di website ini, serta menghubungi WhatsApp resmi di +62 813-2222-5911 untuk menjadwalkan observasi di Griya Tutwuri Handayani Blok G No.58, Cibiru Wetan, Bandung.',
    },
  ],
  blogs: INITIAL_BLOG_POSTS,
  ctaHeading: 'Bergabung Kebaikan Bersama Kami',
  ctaDescription:
    'Jadwalkan observasi bacaan awal atau konsultasikan penempatan kelas terbaik bagi putra-putri Anda bersama tim pengajar kami.',
};
