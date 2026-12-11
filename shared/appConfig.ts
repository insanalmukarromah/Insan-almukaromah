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

export const APP_CONFIG = {
  brandName: "INSAN AL MUKAROMAH",
  businessType: "Lembaga Pendidikan Al Qur’an",
  tagline: "Taqwa, Cerdas, Berakhlak Mulia",
  description:
    "Lembaga Pendidikan Al Qur’an dan Ilmu Keislaman yang membina generasi Qur’ani berlandaskan adab, kefasihan tahsin bersanad, hafalan terukur, serta pemantauan akademik digital secara transparan bagi orang tua.",
  logoPath: "/assets/aistudio/logo_LPQ_Insan_Al_Mukaromah_Cibiru-01_4d23dc4c.png",
  themeColor: {
    primary: "#1B263B",
    accent: "#D4AF37",
    bgLight: "#F8FAFC",
  },
  contact: {
    whatsapp: "6281322225911",
    whatsappDisplay: "+62 813-2222-5911",
    email: "insan.almukarromah@gmail.com",
    instagram: "insan_almukaromah",
    facebook: "Insan Al Mukaromah",
    address:
      "Griya Tutwuri Handayani Blok G No.58, Desa Cibiru Wetan, Kecamatan Cileunyi, Kab. Bandung, Jawa Barat, Indonesia",
  },
  heroImage: "/src/assets/images/hero_islamic_academy_1796976550025.jpg",
  about: {
    title: "Membentuk Generasi Qur’ani dengan Adab dan Kedisiplinan Ilmu",
    lead: "Berdiri di kawasan Cibiru Wetan, Kabupaten Bandung, Insan Al Mukaromah menghadirkan ekosistem pendidikan Al Qur’an terstruktur bagi jenjang dasar hingga lanjutan.",
    body: "Kami menggabungkan tradisi talaqqi dan setoran hanca harian bersama asatidz berpengalaman dengan Academic Management System (AMS) yang mencatat perkembangan bacaan Iqra', hafalan Tahfidz, kehadiran, dan evaluasi nilai secara akurat.",
    image: "/src/assets/images/about_institution_1796976552602.jpg",
    pillars: [
      {
        index: "01",
        title: "Talaqqi & Hanca Harian Terukur",
        detail: "Setiap setoran bacaan Iqra' jilid 1–6 maupun Al-Qur'an dicatat halaman demi halaman beserta catatan tajwid.",
      },
      {
        index: "02",
        title: "Pembinaan Tahfidz 5 Aspek",
        detail: "Evaluasi hafalan baru dan muroja'ah dinilai dari kelancaran, makhraj, tajwid, kefasihan, serta adab santri.",
      },
      {
        index: "03",
        title: "Pelaporan Rapor Digital",
        detail: "Orang tua dan wali kelas memantau progres bacaan, hafalan, dan absensi pertemuan secara teratur dan akuntabel.",
      },
    ],
  },
  madrasah: [
    {
      id: "tahsin-iqra",
      code: "01",
      title: "Hanca Bacaan Iqra’ & Tahsin Al-Qur’an",
      level: "Usia 5–12 Tahun · Pemula hingga Tartil",
      schedule: "Senin–Jumat · 15.30–17.00 WIB",
      summary:
        "Pembinaan dasar membaca Al-Qur’an menggunakan metode Iqra’ jilid 1–6 dan peralihan ke mushaf Al-Qur’an dengan penekanan makharijul huruf dan hukum tajwid praktis.",
      highlights: [
        "Setoran bacaan privat (hanca) setiap pertemuan",
        "Evaluasi tiga tingkat: Lancar, Belum Lancar, atau Diulangi",
        "Pemantauan halaman terakhir & persentase penyelesaian jilid",
      ],
      targetOutcome: "Mampu membaca Al-Qur'an tartil sesuai kaidah tajwid dalam 12–18 bulan.",
      image: "/src/assets/images/program_tahsin_iqra_1796976550672.jpg",
    },
    {
      id: "tahfidz-quran",
      code: "02",
      title: "Program Tahfidz Al-Qur’an & Muroja’ah",
      level: "Tahfidz Dasar Juz 30 hingga 30 Juz",
      schedule: "Senin–Sabtu · Halaqah Pagi & Sore",
      summary:
        "Program menghafal Al-Qur’an bertahap dengan pembagian jenjang Dasar (Juz 30), Menengah (Juz 29–30), Lanjutan (5 Juz), hingga Tahfidz Penuh 30 Juz disertai muroja’ah terjadwal.",
      highlights: [
        "Setoran Hafalan Baru (Ziyadah) dan Muroja'ah terpisah",
        "Penilaian berbobot: Kelancaran 40%, Makhraj 20%, Tajwid 20%",
        "Pelacakan total surah dan jumlah ayat terhafal per santri",
      ],
      targetOutcome: "Mutqin Juz 30 dalam 1 tahun ajaran dengan standar predikat A/B.",
      image: "/src/assets/images/program_tahfidz_1796976549210.jpg",
    },
    {
      id: "madrasah-diniyah",
      code: "03",
      title: "Madrasah Diniyah & Pembinaan Adab",
      level: "Jenjang Ula & Wustha · Kurikulum Diniyah",
      schedule: "Senin–Kamis · 16.00–17.30 WIB",
      summary:
        "Pendidikan ilmu keislaman fundamental meliputi Aqidah Akhlak, Fiqih Ibadah harian, Sirah Nabawiyah, dan pembiasaan adab kepada orang tua serta guru.",
      highlights: [
        "Penilaian akademik menyeluruh: Harian, Tugas, UTS, dan UAS",
        "Praktik wudhu, shalat berjamaah, dan doa harian terstruktur",
        "Buku nilai dan rapor semester terintegrasi",
      ],
      targetOutcome: "Santri memahami dasar fardhu 'ain dan berkarakter santun dalam keseharian.",
      image: "/src/assets/images/program_madrasah_adab_1796976550996.jpg",
    },
    {
      id: "bahasa-arab-kitab",
      code: "04",
      title: "Kelas Bahasa Arab Dasar & Kajian Kitab",
      level: "Pra-Remaja & Remaja · Pengayaan",
      schedule: "Jumat & Sabtu · 15.30–17.30 WIB",
      summary:
        "Pengenalan kosa kata Al-Qur’an (mufradat), percakapan bahasa Arab dasar (hiwar), dan kaidah nahwu-sharaf pengantar untuk memahami makna ayat dan hadits pilihan.",
      highlights: [
        "Latihan hiwar tematik dan hafalan mufradat mingguan",
        "Evaluasi proyek presentasi dan ujian praktik lisan",
        "Bimbingan langsung ustadz pengampu bahasa Arab",
      ],
      targetOutcome: "Menguasai 400+ kosakata Al-Qur'an dan struktur kalimat Arab dasar.",
      image: "/src/assets/images/about_institution_1796976552602.jpg",
    },
  ] satisfies ProgramItem[],
  gallery: [
    {
      id: "gal-1",
      title: "Aula Utama Pembelajaran Al-Qur’an",
      category: "Lingkungan",
      caption: "Suasana halaqah pagi yang tenang dengan pencahayaan alami dan tata ruang kondusif.",
      image: "/src/assets/images/hero_islamic_academy_1796976550025.jpg",
    },
    {
      id: "gal-2",
      title: "Sesi Talaqqi & Hanca Iqra’",
      category: "Tahsin & Iqra",
      caption: "Pembinaan bacaan Al-Qur’an satu-per-satu bersama guru penguji bersertifikat.",
      image: "/src/assets/images/program_tahsin_iqra_1796976550672.jpg",
    },
    {
      id: "gal-3",
      title: "Ruang Muroja’ah Tahfidz",
      category: "Tahfidz",
      caption: "Fokus penyetoran hafalan baru dan penguatan hafalan lama dengan catatan detail.",
      image: "/src/assets/images/program_tahfidz_1796976549210.jpg",
    },
    {
      id: "gal-4",
      title: "Kelas Madrasah Diniyah & Adab",
      category: "Madrasah",
      caption: "Pembelajaran fiqih, aqidah, dan akhlak dalam kelompok belajar yang interaktif.",
      image: "/src/assets/images/program_madrasah_adab_1796976550996.jpg",
    },
    {
      id: "gal-5",
      title: "Pelataran Senja Lembaga",
      category: "Lingkungan",
      caption: "Area lingkungan belajar yang bersih, tertib, dan ramah anak di kawasan Cibiru Wetan.",
      image: "/src/assets/images/gallery_sanctuary_1796976549722.jpg",
    },
    {
      id: "gal-6",
      title: "Perpustakaan & Kajian Kitab",
      category: "Madrasah",
      caption: "Ruang referensi ilmu keislaman dan pembinaan bahasa Arab bagi santri lanjutan.",
      image: "/src/assets/images/about_institution_1796976552602.jpg",
    },
  ] satisfies GalleryItem[],
  testimonials: [
    {
      id: "testi-1",
      name: "Bapak Hendra Wijaya",
      role: "Wali Santri Kelas Tahsin B",
      program: "Hanca Iqra' & Tahsin",
      outcome: "Naik dari Iqra' 2 ke Mushaf Al-Qur'an dalam 7 bulan",
      quote:
        "Sebelumnya anak saya sering tertukar panjang-pendek huruf. Setelah mengikuti setoran hanca rutin bersama Ust. Deden dan melihat catatan evaluasinya setiap pekan, bacaannya sekarang jauh lebih mantap dan percaya diri.",
      avatar: "/src/assets/images/testi_bapak_hendra_1796984246775.jpg",
    },
    {
      id: "testi-2",
      name: "Ibu Siti Rahmawati",
      role: "Wali Santri Tahfidz Dasar",
      program: "Program Tahfidz Juz 30",
      outcome: "Menuntaskan hafalan An-Naba' s.d. Al-Infithar predikat A",
      quote:
        "Yang paling membantu bagi orang tua bekerja adalah transparansi laporan tahfidz dan kehadirannya. Kami tahu persis ayat mana yang sudah lancar dan bagian mana yang perlu kami dampingi muroja'ahnya di rumah.",
      avatar: "/src/assets/images/testi_ibu_siti_1796984247982.jpg",
    },
    {
      id: "testi-3",
      name: "Ustadz Ahmad Fauzi, S.Pd.I",
      role: "Orang Tua Santri Madrasah Ula",
      program: "Madrasah Diniyah & Adab",
      outcome: "Perubahan kedisiplinan shalat dan adab harian",
      quote:
        "Kurikulum di Insan Al Mukaromah tidak hanya mengejar target hafalan, tetapi menanamkan adab sebelum ilmu. Anak kami menjadi lebih tertib berwudhu dan berbakti di rumah.",
      avatar: "/src/assets/images/testi_ustadz_ahmad_1796984249082.jpg",
    },
  ] satisfies TestimonialItem[],
  faq: [
    {
      id: "faq-1",
      question: "Berapa rentang usia santri yang dapat mendaftar di Insan Al Mukaromah?",
      answer:
        "Kami menerima santri mulai usia 5 tahun untuk kelas Iqra' Dasar hingga usia 17 tahun untuk jenjang Madrasah Wustha, Tahfidz Lanjutan, dan Bahasa Arab. Penempatan kelas dilakukan setelah asesmen bacaan awal oleh tim pengajar.",
    },
    {
      id: "faq-2",
      question: "Bagaimana mekanisme pencatatan Hanca Bacaan Iqra’ dan Al-Qur’an?",
      answer:
        "Setiap kali santri menyetorkan bacaan, guru penguji mencatat jilid Iqra' (1–6) atau nama Surah, Juz, halaman, serta ayat di Academic Management System. Status diberikan secara objektif: Lancar (lanjut), Belum Lancar (perlu penguatan), atau Diulangi.",
    },
    {
      id: "faq-3",
      question: "Apa saja jenjang target pada Program Tahfidz Al-Qur’an?",
      answer:
        "Tersedia empat jalur terstruktur: Tahfidz Dasar (Juz 30), Tahfidz Menengah (Juz 29–30), Tahfidz Lanjutan (5 Juz), dan Tahfidz Full (30 Juz). Penilaian mencakup kelancaran (40%), ketepatan makhraj (20%), tajwid (20%), kefasihan (10%), dan adab (10%).",
    },
    {
      id: "faq-4",
      question: "Apakah orang tua dapat memantau kehadiran dan nilai rapor anak secara digital?",
      answer:
        "Ya. Seluruh absensi pertemuan (Hadir, Izin, Sakit, Alpha, Terlambat), riwayat hanca, setoran tahfidz, serta rapor akhir semester terekam di Portal Akademik dan dapat dicetak maupun diekspor dalam format PDF dan Excel.",
    },
    {
      id: "faq-5",
      question: "Kapan jadwal kegiatan belajar mengajar dilaksanakan?",
      answer:
        "Kegiatan reguler berlangsung Senin hingga Jumat pada sesi sore (15.30–17.30 WIB) agar tidak berbenturan dengan sekolah formal, serta halaqah tambahan Tahfidz dan Bahasa Arab pada hari Sabtu pagi.",
    },
    {
      id: "faq-6",
      question: "Bagaimana prosedur pendaftaran dan kunjungan lokasi lembaga?",
      answer:
        "Wali santri dapat berkonsultasi terlebih dahulu melalui Asisten AI kami di website ini atau menghubungi WhatsApp resmi di +62 813-2222-5911 untuk menjadwalkan observasi dan tes penempatan di Griya Tutwuri Handayani Blok G No.58, Cibiru Wetan, Bandung.",
    },
  ] satisfies FaqItem[],
};
