import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  X,
  Menu,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import type {
  BlogPost,
  GalleryItem,
  SiteContentConfig,
} from '../../shared/appConfig.ts';
import type { RegistrationLead } from '../../shared/amsTypes.ts';
import type { AppTheme } from '../App.tsx';
import { BrandMark } from './BrandMark.tsx';
import { SafeImage } from './SafeImage.tsx';
import { ConsultantModal } from './ConsultantModal.tsx';
import { ScrollReveal } from './ScrollReveal.tsx';

let hasPlayedHeroSplash = false;

interface InstitutionalSiteProps {
  siteConfig: SiteContentConfig;
  theme: AppTheme;
  onToggleTheme: () => void;
  onOpenAms: () => void;
  onOpenAdminPanel: () => void;
  onSubmitLead: (
    payload: Omit<RegistrationLead, 'id' | 'submittedAt' | 'status'>
  ) => Promise<void>;
}

const GALLERY_FILTERS: Array<'Semua' | GalleryItem['category']> = [
  'Semua',
  'Tahsin & Iqra',
  'Tahfidz',
  'Madrasah',
  'Lingkungan',
];

const BLOG_FILTERS: Array<'Semua' | BlogPost['category']> = [
  'Semua',
  'Tahsin & Iqra’',
  'Tahfidz',
  'Parenting Qur’ani',
  'Kabar Lembaga',
];

export const InstitutionalSite: React.FC<InstitutionalSiteProps> = ({
  siteConfig,
  theme,
  onToggleTheme,
  onOpenAms,
  onOpenAdminPanel,
  onSubmitLead,
}) => {
  const [galleryFilter, setGalleryFilter] = useState<'Semua' | GalleryItem['category']>('Semua');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const [blogFilter, setBlogFilter] = useState<'Semua' | BlogPost['category']>('Semua');
  const [readingPost, setReadingPost] = useState<BlogPost | null>(null);

  const [openFaqId, setOpenFaqId] = useState<string>(siteConfig.faq[0]?.id ?? '');
  const [consultantOpen, setConsultantOpen] = useState(false);
  const [consultantPrompt, setConsultantPrompt] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Morphic Framer Motion Splash Screen -> Hero Photo state
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (hasPlayedHeroSplash) return false;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      hasPlayedHeroSplash = true;
      return false;
    }
    return true;
  });

  useEffect(() => {
    if (!showSplash) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => {
      hasPlayedHeroSplash = true;
      setShowSplash(false);
    }, 1700);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = '';
    };
  }, [showSplash]);

  const dismissSplash = () => {
    hasPlayedHeroSplash = true;
    setShowSplash(false);
  };

  // Auto-scroll testimonial carousel state
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);
  const [isTestimonialPaused, setIsTestimonialPaused] = useState(false);

  useEffect(() => {
    if (isTestimonialPaused || siteConfig.testimonials.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveTestimonialIdx((prev) => (prev + 1) % siteConfig.testimonials.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isTestimonialPaused, siteConfig.testimonials.length]);

  useEffect(() => {
    if (activeTestimonialIdx >= siteConfig.testimonials.length) {
      setActiveTestimonialIdx(0);
    }
  }, [activeTestimonialIdx, siteConfig.testimonials.length]);

  // Updated 6-field Contact & Registration Lead Form State
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentAge, setStudentAge] = useState('');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const publishedBlogs = siteConfig.blogs.filter((b) => b.published);
  const filteredBlogs =
    blogFilter === 'Semua'
      ? publishedBlogs
      : publishedBlogs.filter((b) => b.category === blogFilter);

  const filteredGallery =
    galleryFilter === 'Semua'
      ? siteConfig.gallery
      : siteConfig.gallery.filter((item) => item.category === galleryFilter);

  const openConsultantWithTopic = (topic?: string) => {
    setConsultantPrompt(topic);
    setConsultantOpen(true);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardianName.trim().length < 2) {
      setLeadError('Mohon masukkan Nama Lengkap Wali calon santri.');
      return;
    }
    if (guardianPhone.trim().length < 5) {
      setLeadError('Mohon masukkan Nomor Kontak Wali calon santri yang valid.');
      return;
    }
    if (address.trim().length < 4) {
      setLeadError('Mohon masukkan Alamat tempat tinggal secara lengkap.');
      return;
    }
    if (!email.trim().includes('@')) {
      setLeadError('Mohon masukkan Alamat Email yang valid.');
      return;
    }
    if (studentName.trim().length < 2) {
      setLeadError('Mohon masukkan Nama Lengkap Calon Santri.');
      return;
    }
    if (!studentAge.trim()) {
      setLeadError('Mohon masukkan Usia Calon Santri.');
      return;
    }

    setLeadError(null);
    setLeadSubmitting(true);
    try {
      await onSubmitLead({
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
        address: address.trim(),
        email: email.trim(),
        studentName: studentName.trim(),
        studentAge: studentAge.trim(),
      });
      setLeadSubmitted(true);
    } catch (err) {
      setLeadError(
        err instanceof Error ? err.message : 'Gagal mengirim data pendaftaran. Coba kembali.'
      );
    } finally {
      setLeadSubmitting(false);
    }
  };

  const resetLeadForm = () => {
    setLeadSubmitted(false);
    setGuardianName('');
    setGuardianPhone('');
    setAddress('');
    setEmail('');
    setStudentName('');
    setStudentAge('');
  };

  const prevTestimonial = () => {
    if (!siteConfig.testimonials.length) return;
    setActiveTestimonialIdx(
      (prev) => (prev - 1 + siteConfig.testimonials.length) % siteConfig.testimonials.length
    );
  };

  const nextTestimonial = () => {
    if (!siteConfig.testimonials.length) return;
    setActiveTestimonialIdx((prev) => (prev + 1) % siteConfig.testimonials.length);
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-[#F8FAFC] transition-colors duration-200">
          {/* Morphic Framer Motion Splash Screen Overlay -> Morphs directly into Hero Photo */}
          <AnimatePresence>
            {showSplash && (
              <motion.div
                key="hero-morphic-splash"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-0 z-50 bg-[#0F172A] text-white flex flex-col items-center justify-center p-6 overflow-hidden"
                role="presentation"
              >
                <button
                  type="button"
                  onClick={dismissSplash}
                  className="absolute top-5 right-5 z-20 px-4 min-h-[44px] text-xs font-semibold uppercase tracking-widest border border-[#2D3B55] text-[#CBD5E1] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Lewati
                </button>

                <motion.div
                  aria-hidden="true"
                  animate={{
                    scale: [0.92, 1.08, 1],
                    opacity: [0.22, 0.42, 0.28],
                    borderRadius: [
                      '42% 58% 63% 37% / 41% 48% 52% 59%',
                      '58% 42% 38% 62% / 56% 36% 64% 44%',
                      '46% 54% 50% 50% / 44% 56% 44% 56%',
                    ],
                  }}
                  transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute w-72 h-72 sm:w-96 sm:h-96 bg-[#D4AF37]/20 blur-3xl pointer-events-none"
                />

                <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">
                  <motion.div
                    layoutId="hero-morphic-photo"
                    initial={{
                      scale: 0.82,
                      opacity: 0,
                      borderRadius: '38% 62% 60% 40% / 46% 36% 64% 54%',
                    }}
                    animate={{
                      scale: [0.86, 1.03, 1],
                      opacity: 1,
                      borderRadius: [
                        '38% 62% 60% 40% / 46% 36% 64% 54%',
                        '58% 42% 36% 64% / 38% 58% 42% 62%',
                        '36% 64% 48% 52% / 56% 44% 56% 44%',
                        '20px',
                      ],
                    }}
                    transition={{
                      duration: 1.45,
                      ease: [0.16, 1, 0.3, 1],
                      layout: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    }}
                    className="w-60 h-44 sm:w-96 sm:h-60 overflow-hidden border-2 border-[#D4AF37]/75 bg-[#1B263B] shadow-2xl"
                  >
                    <SafeImage
                      src={siteConfig.heroImage}
                      alt={`Suasana pembelajaran santri di ${siteConfig.brandName}`}
                      title={siteConfig.brandName}
                      className="w-full h-full object-contain"
                    />
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-8 space-y-2.5 px-2"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                      {siteConfig.businessType}
                    </p>
                    <p className="text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-white">
                      {siteConfig.heroTitle}
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#CBD5E1]">
                      {siteConfig.tagline}
                    </p>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 1. Top Navigation Bar */}
          <header className="sticky top-0 z-40 bg-[#F8FAFC]/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#2D3B55]">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 min-h-[68px] py-2 flex items-center justify-between gap-4 xl:gap-5">
              <a
                href="#beranda"
                className="focus-visible:outline-2 focus-visible:outline-[#D4AF37] rounded shrink-0"
              >
                <BrandMark
                  variant="auto"
                  size="md"
                  logoPath={siteConfig.logoPath}
                  brandName={siteConfig.brandName}
                />
              </a>

              {/* Desktop Navigation */}
              <nav
                aria-label="Navigasi Utama"
                className="hidden xl:flex items-center gap-5 text-[13px] font-medium text-[#475569] dark:text-slate-300"
              >
                <a
                  href="#beranda"
                  className="relative py-1.5 text-[#1B263B] dark:text-white font-semibold whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#D4AF37]"
                >
                  Beranda
                </a>
                <a
                  href="#tentang"
                  className="relative py-1.5 hover:text-[#1B263B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#D4AF37] hover:after:w-full after:transition-all after:duration-300"
                >
                  Tentang Kami
                </a>
                <a
                  href="#program"
                  className="relative py-1.5 hover:text-[#1B263B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#D4AF37] hover:after:w-full after:transition-all after:duration-300"
                >
                  Program
                </a>
                <a
                  href="#blog"
                  className="relative py-1.5 hover:text-[#1B263B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#D4AF37] hover:after:w-full after:transition-all after:duration-300"
                >
                  Blog
                  <sup className="ml-0.5 text-[10px] font-mono font-bold text-[#D4AF37]">
                    {publishedBlogs.length}
                  </sup>
                </a>
                <a
                  href="#galeri"
                  className="relative py-1.5 hover:text-[#1B263B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#D4AF37] hover:after:w-full after:transition-all after:duration-300"
                >
                  Galeri Kegiatan
                  <sup className="ml-0.5 text-[10px] font-mono font-bold text-[#D4AF37]">
                    {siteConfig.gallery.length}
                  </sup>
                </a>
                <a
                  href="#faq"
                  className="relative py-1.5 hover:text-[#1B263B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#D4AF37] hover:after:w-full after:transition-all after:duration-300"
                >
                  Tanya Jawab
                </a>
                <a
                  href="#hubungi"
                  className="relative py-1.5 hover:text-[#1B263B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#D4AF37] hover:after:w-full after:transition-all after:duration-300"
                >
                  Hubungi Kami
                </a>
              </nav>

              {/* Right Controls */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
                  title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] border border-[#E2E8F0] dark:border-[#2D3B55] text-[#1B263B] dark:text-[#D4AF37] hover:border-[#D4AF37] transition-colors cursor-pointer shrink-0"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={onOpenAms}
                  className="hidden md:inline-flex items-center gap-2 px-4 sm:px-5 min-h-[44px] text-xs font-bold uppercase tracking-widest bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] hover:bg-[#D4AF37] hover:text-[#1B263B] dark:hover:bg-white transition-colors duration-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Portal Akademik</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu navigasi"
                  className="xl:hidden inline-flex items-center justify-center px-3.5 min-h-[44px] text-xs font-bold uppercase tracking-widest border border-[#E2E8F0] dark:border-[#2D3B55] text-[#1B263B] dark:text-white hover:border-[#D4AF37] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Menu className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Menu</span>
                </button>
              </div>
            </div>
          </header>

          {/* Full-Screen Executive Navy Mobile & Tablet Overlay Drawer */}
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-50 bg-[#1B263B] text-white flex flex-col overflow-y-auto p-6 xl:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Navigasi Utama"
            >
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#2D3B55] shrink-0">
                <BrandMark
                  variant="light"
                  size="md"
                  logoPath={siteConfig.logoPath}
                  brandName={siteConfig.brandName}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] border border-[#2D3B55] text-[#D4AF37] hover:border-[#D4AF37] transition-colors cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Tutup menu navigasi"
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] border border-[#2D3B55] text-white hover:border-[#D4AF37] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <nav className="flex flex-col divide-y divide-[#2D3B55] my-6">
                {[
                  { href: '#beranda', label: '01. Beranda' },
                  { href: '#tentang', label: '02. Tentang Kami' },
                  { href: '#program', label: '03. Program' },
                  { href: '#blog', label: '04. Blog & Artikel' },
                  { href: '#galeri', label: '05. Galeri Kegiatan' },
                  { href: '#faq', label: '06. Tanya Jawab' },
                  { href: '#hubungi', label: '07. Hubungi Kami' },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[52px] flex items-center justify-between text-lg sm:text-xl font-semibold tracking-tight text-white hover:text-[#D4AF37] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openConsultantWithTopic();
                  }}
                  className="min-h-[52px] flex items-center justify-between text-lg sm:text-xl font-semibold tracking-tight text-[#D4AF37] text-left cursor-pointer"
                >
                  <span>08. Konsultan Pendidikan AI</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </nav>

              <div className="mt-auto pt-5 border-t border-[#2D3B55] shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAms();
                  }}
                  className="w-full min-h-[48px] px-6 text-xs font-bold uppercase tracking-widest bg-[#D4AF37] text-[#1B263B] hover:bg-white transition-colors cursor-pointer"
                >
                  Portal Akademik (AMS)
                </button>
              </div>
            </div>
          )}

          {/* 2. Hero & Program Showcase */}
          <section
            id="beranda"
            className="bg-[#F8FAFC] dark:bg-[#0F172A] pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24 border-b border-[#E2E8F0] dark:border-[#2D3B55]"
          >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              {/* Editorial Hero Header */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-12 lg:pb-16 border-b border-[#E2E8F0] dark:border-[#2D3B55] items-end">
                <div className="lg:col-span-7 xl:col-span-8">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37] mb-3 sm:mb-4">
                    {siteConfig.heroEyebrow}
                  </p>
                  <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-[-0.03em] leading-[1.05] text-[#1B263B] dark:text-white text-balance">
                    {siteConfig.heroTitle}
                  </h1>
                  <p className="mt-4 sm:mt-5 text-base sm:text-xl font-medium text-[#1B263B] dark:text-slate-200">
                    {siteConfig.tagline}
                  </p>
                  <p className="mt-2.5 text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-300 font-['Plus_Jakarta_Sans','Helvetica_Neue',sans-serif]">
                    {siteConfig.kemenagSubtext}
                  </p>
                </div>

                <div className="lg:col-span-5 xl:col-span-4 flex flex-col justify-end space-y-6">
                  <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 leading-relaxed">
                    {siteConfig.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openConsultantWithTopic()}
                      className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 min-h-[48px] text-xs font-bold uppercase tracking-widest bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] hover:bg-[#D4AF37] hover:text-[#1B263B] dark:hover:bg-white transition-colors duration-300 cursor-pointer"
                    >
                      <span>Konsultasi Program</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAms}
                      className="inline-flex items-center justify-center px-5 min-h-[48px] text-xs font-bold uppercase tracking-widest border border-[#E2E8F0] dark:border-[#2D3B55] text-[#1B263B] dark:text-white hover:border-[#1B263B] dark:hover:border-[#D4AF37] transition-colors duration-300 cursor-pointer"
                    >
                      Portal Akademik
                    </button>
                  </div>
                </div>
              </div>

              {/* Wide Editorial Hero Image with Morphic Framer Motion Reveal */}
              <div className="py-10 sm:py-12 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                {showSplash ? (
                  <div
                    aria-hidden="true"
                    className="aspect-[16/9] max-h-[540px] w-full border border-[#E2E8F0] dark:border-[#2D3B55] bg-slate-200 dark:bg-[#1B263B] opacity-0"
                  />
                ) : (
                  <motion.div
                    layoutId="hero-morphic-photo"
                    initial={{
                      borderRadius: '44% 56% 52% 48% / 46% 42% 58% 54%',
                      scale: 0.985,
                    }}
                    animate={{
                      borderRadius: '0px',
                      scale: 1,
                    }}
                    transition={{
                      duration: 1.05,
                      ease: [0.16, 1, 0.3, 1],
                      layout: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
                    }}
                    className="group overflow-hidden bg-slate-200 dark:bg-[#1B263B] aspect-[16/9] max-h-[540px] w-full border border-[#E2E8F0] dark:border-[#2D3B55]"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.02, 1] }}
                      transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
                      className="w-full h-full flex items-center justify-center bg-[#0F172A]/5 dark:bg-[#0F172A]"
                    >
                      <SafeImage
                        src={siteConfig.heroImage}
                        alt={`Suasana pembelajaran santri di ${siteConfig.brandName}`}
                        title={siteConfig.brandName}
                        className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      />
                    </motion.div>
                  </motion.div>
                )}
              </div>

              {/* Stacked Horizontal Program Rows */}
              <div id="program" className="pt-10 scroll-mt-20">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                      Program Madrasah
                    </p>
                    <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1B263B] dark:text-white">
                      Jalur Pembinaan Al-Qur’an & Keilmuan
                    </h2>
                  </div>
                  <p className="text-sm text-[#475569] dark:text-slate-300 max-w-sm">
                    {siteConfig.programSectionSubtitle}
                  </p>
                </div>

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#2D3B55]">
                  {siteConfig.madrasah.map((prog, index) => {
                    const delay = ((index % 4) * 100) as 0 | 100 | 200 | 300;
                    return (
                      <ScrollReveal
                        key={prog.id}
                        delayMs={delay}
                        className="py-10 sm:py-12 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start group"
                      >
                        <div className="md:col-span-2 lg:col-span-1">
                          <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-[#D4AF37]">
                            {prog.code}.
                          </span>
                        </div>

                        <div className="md:col-span-5 lg:col-span-3 space-y-3">
                          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1B263B] dark:text-white">
                            {prog.title}
                          </h3>
                          <p className="text-xs uppercase tracking-widest text-[#475569] dark:text-slate-300 leading-relaxed">
                            {prog.level} · {prog.schedule}
                          </p>
                          <ul className="pt-2 space-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                            {prog.highlights.map((h) => (
                              <li key={h} className="flex items-start gap-2">
                                <span className="text-[#D4AF37] font-mono">—</span>
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="md:col-span-5 lg:col-span-4 flex flex-col justify-between space-y-5">
                          <div className="space-y-3">
                            <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 leading-relaxed">
                              {prog.summary}
                            </p>
                            <p className="text-xs font-medium text-[#1B263B] dark:text-slate-200 pt-2 border-t border-[#E2E8F0] dark:border-[#2D3B55]">
                              Capaian: {prog.targetOutcome}
                            </p>
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                openConsultantWithTopic(
                                  `Saya ingin menanyakan detail pendaftaran dan penempatan kelas untuk program ${prog.title}.`
                                )
                              }
                              className="inline-flex items-center gap-2 min-h-[48px] text-xs font-bold uppercase tracking-widest text-[#1B263B] dark:text-[#D4AF37] hover:text-[#B59024] dark:hover:text-white transition-colors cursor-pointer"
                            >
                              <span>Konsultasi Program</span>
                              <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
                            </button>
                          </div>
                        </div>

                        <div className="md:col-span-12 lg:col-span-4">
                          <div className="overflow-hidden aspect-[16/9] bg-slate-100 dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] flex items-center justify-center">
                            <SafeImage
                              src={prog.image}
                              alt={prog.title}
                              title={prog.title}
                              className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                            />
                          </div>
                        </div>
                      </ScrollReveal>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Approach & Methodology Grid (Tentang Kami & Sistem Akademik) */}
          <section
            id="tentang"
            className="scroll-mt-20 bg-[#F8FAFC] dark:bg-[#0F172A] py-16 sm:py-20 lg:py-24 border-b border-[#E2E8F0] dark:border-[#2D3B55]"
          >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                      Tentang Kami & Metodologi
                    </p>
                    <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1B263B] dark:text-white">
                      {siteConfig.aboutSectionHeading}
                    </h2>
                  </div>

                  <ScrollReveal variant="media">
                    <div className="overflow-hidden aspect-[4/3] border border-[#E2E8F0] dark:border-[#2D3B55] bg-slate-100 dark:bg-[#1B263B] flex items-center justify-center">
                      <SafeImage
                        src={siteConfig.about.image}
                        alt="Ruang literasi keislaman Insan Al Mukaromah"
                        title="Tentang Insan Al Mukaromah"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </ScrollReveal>
                </div>

                <div className="lg:col-span-8 divide-y divide-[#E2E8F0] dark:divide-[#2D3B55] border-t border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                  <ScrollReveal className="py-8 sm:py-10 first:pt-0">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#475569] dark:text-slate-400 mb-3">
                      Fokus Lembaga
                    </p>
                    <h3 className="text-xl sm:text-3xl font-bold tracking-tight text-[#1B263B] dark:text-white text-balance leading-snug">
                      {siteConfig.about.title}
                    </h3>
                    <p className="mt-4 text-sm sm:text-base text-[#475569] dark:text-slate-300 leading-relaxed">
                      {siteConfig.about.lead}
                    </p>
                    <p className="mt-3 text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                      {siteConfig.about.body}
                    </p>
                  </ScrollReveal>

                  <div className="py-8 sm:py-10">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#475569] dark:text-slate-400 mb-6">
                      Alur Pembinaan Santri
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                      {siteConfig.methodologySteps.map((item, i) => (
                        <ScrollReveal
                          key={item.step}
                          delayMs={((i + 1) * 100) as 100 | 200 | 300 | 400}
                          className="pt-4 border-t border-[#E2E8F0] dark:border-[#2D3B55]"
                        >
                          <span className="font-mono tabular-nums text-lg font-bold text-[#D4AF37]">
                            {item.step}
                          </span>
                          <h4 className="mt-2 text-base font-bold text-[#1B263B] dark:text-white">
                            {item.title}
                          </h4>
                          <p className="mt-2 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                            {item.detail}
                          </p>
                        </ScrollReveal>
                      ))}
                    </div>
                  </div>

                  <ScrollReveal className="py-8 sm:py-10">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#475569] dark:text-slate-400 mb-6">
                      Pilar Utama Pembelajaran
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      {siteConfig.about.pillars.map((pillar) => (
                        <div key={pillar.index} className="space-y-2">
                          <span className="font-mono text-xs font-bold text-[#B59024] dark:text-[#D4AF37]">
                            {pillar.index}.
                          </span>
                          <h4 className="text-sm font-bold text-[#1B263B] dark:text-white">
                            {pillar.title}
                          </h4>
                          <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                            {pillar.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </ScrollReveal>

                  <ScrollReveal className="py-8 sm:py-10">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#475569] dark:text-slate-400">
                        Kapabilitas Sistem Akademik (AMS)
                      </p>
                      <button
                        type="button"
                        onClick={onOpenAms}
                        className="inline-flex items-center gap-2 min-h-[44px] text-xs font-bold uppercase tracking-widest text-[#1B263B] dark:text-[#D4AF37] hover:text-[#B59024] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <span>Buka Portal Akademik</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#D4AF37]" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-3 gap-x-6 text-sm font-medium text-[#1B263B] dark:text-slate-200">
                      {siteConfig.amsCapabilities.map((cap) => (
                        <div
                          key={cap}
                          className="py-2 border-b border-[#E2E8F0] dark:border-[#2D3B55]"
                        >
                          {cap}
                        </div>
                      ))}
                    </div>
                  </ScrollReveal>
                </div>
              </div>
            </div>
          </section>

          {/* Blog & Artikel Section */}
          <section
            id="blog"
            className="scroll-mt-20 bg-[#F8FAFC] dark:bg-[#0F172A] py-16 sm:py-20 lg:py-24 border-b border-[#E2E8F0] dark:border-[#2D3B55]"
          >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 sm:pb-10 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                    Jurnal & Wawasan Qur’ani
                  </p>
                  <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1B263B] dark:text-white">
                    Blog & Artikel Pendidikan
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1 border border-[#E2E8F0] dark:border-[#2D3B55] p-1 bg-white dark:bg-[#1B263B]">
                  {BLOG_FILTERS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBlogFilter(cat)}
                      className={`px-3.5 min-h-[44px] text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        blogFilter === cat
                          ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A]'
                          : 'text-[#475569] dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredBlogs.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#475569] dark:text-slate-300">
                  Belum ada artikel pada kategori ini.
                </div>
              ) : (
                <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredBlogs.map((post, idx) => (
                    <ScrollReveal
                      key={post.id}
                      delayMs={(((idx % 3) + 1) * 100) as 100 | 200 | 300}
                    >
                      <article className="group h-full flex flex-col justify-between border-b border-[#E2E8F0] dark:border-[#2D3B55] pb-6">
                        <div>
                          <div className="aspect-[16/10] w-full overflow-hidden border border-[#E2E8F0] dark:border-[#2D3B55] bg-slate-100 dark:bg-[#1B263B] flex items-center justify-center">
                            <SafeImage
                              src={post.coverImage}
                              alt={post.title}
                              title={post.title}
                              className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                            />
                          </div>
                          <p className="mt-4 text-[11px] font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                            {post.category} · {post.publishedAt} · {post.readTime}
                          </p>
                          <h3 className="mt-2 text-lg font-bold tracking-tight text-[#1B263B] dark:text-white group-hover:text-[#B59024] dark:group-hover:text-[#D4AF37] transition-colors">
                            {post.title}
                          </h3>
                          <p className="mt-2 text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#E2E8F0]/70 dark:border-[#2D3B55]/70">
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Oleh {post.author}
                          </span>
                          <button
                            type="button"
                            onClick={() => setReadingPost(post)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-bold uppercase tracking-widest text-[#1B263B] dark:text-[#D4AF37] hover:text-[#B59024] dark:hover:text-white cursor-pointer"
                          >
                            <span>Baca Artikel</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    </ScrollReveal>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Galeri Kegiatan Santri */}
          <section
            id="galeri"
            className="scroll-mt-20 bg-[#F8FAFC] dark:bg-[#0F172A] py-16 sm:py-20 lg:py-24 border-b border-[#E2E8F0] dark:border-[#2D3B55]"
          >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 sm:pb-10 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                    Dokumentasi Fasilitas & Aktivitas
                  </p>
                  <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1B263B] dark:text-white">
                    Galeri Kegiatan Santri
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1 border border-[#E2E8F0] dark:border-[#2D3B55] p-1 bg-white dark:bg-[#1B263B]">
                  {GALLERY_FILTERS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalleryFilter(cat)}
                      className={`px-3.5 min-h-[44px] text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        galleryFilter === cat
                          ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A]'
                          : 'text-[#475569] dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredGallery.map((item, idx) => (
                  <ScrollReveal
                    key={item.id}
                    delayMs={(((idx % 3) + 1) * 100) as 100 | 200 | 300}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="group w-full text-left border-b border-[#E2E8F0] dark:border-[#2D3B55] pb-5 cursor-pointer"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden border border-[#E2E8F0] dark:border-[#2D3B55] bg-slate-100 dark:bg-[#1B263B] flex items-center justify-center">
                        <SafeImage
                          src={item.image}
                          alt={item.title}
                          title={item.title}
                          className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="pt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                          {item.category}
                        </p>
                        <h3 className="text-base font-bold text-[#1B263B] dark:text-white mt-1 group-hover:text-[#B59024] dark:group-hover:text-[#D4AF37] transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#475569] dark:text-slate-300 mt-1 leading-relaxed">
                          {item.caption}
                        </p>
                      </div>
                    </button>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          {/* Tanya Jawab (FAQ Accordion) */}
          <section
            id="faq"
            className="scroll-mt-20 bg-[#F8FAFC] dark:bg-[#0F172A] py-16 sm:py-20 lg:py-24"
          >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                <div className="lg:col-span-4 lg:sticky lg:top-24">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                    Informasi Pendaftaran
                  </p>
                  <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1B263B] dark:text-white">
                    Tanya Jawab
                  </h2>
                  <p className="mt-4 text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                    Pertanyaan seputar rentang usia santri, pencatatan Hanca Iqra’, target Tahfidz, hingga akses Rapor Digital.
                  </p>
                </div>

                <div className="lg:col-span-8 divide-y divide-[#E2E8F0] dark:divide-[#2D3B55] border-y border-[#E2E8F0] dark:border-[#2D3B55]">
                  {siteConfig.faq.map((item, idx) => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <div key={item.id} className="py-2">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                          className="w-full min-h-[56px] flex items-center justify-between gap-4 sm:gap-6 text-left py-3 cursor-pointer group"
                        >
                          <span className="flex items-baseline gap-3 sm:gap-4">
                            <span className="font-mono tabular-nums text-xs font-bold text-[#D4AF37] shrink-0">
                              0{idx + 1}.
                            </span>
                            <span className="text-sm sm:text-base font-semibold text-[#1B263B] dark:text-white group-hover:text-[#B59024] dark:group-hover:text-[#D4AF37] transition-colors">
                              {item.question}
                            </span>
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-[#475569] dark:text-slate-300 shrink-0 transition-transform duration-300 ${
                              isOpen ? 'rotate-180 text-[#D4AF37]' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="pl-7 sm:pl-8 pb-5 text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                            {item.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 4. 6-Field Contact / Registration Form & Auto-Scroll "Suara Wali Santri" */}
          <section
            id="hubungi"
            className="scroll-mt-20 bg-[#1B263B] text-white py-16 sm:py-20 lg:py-28 border-t border-[#2D3B55]"
          >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
                {/* Left Column: 6-Field Contact & Registration Form */}
                <ScrollReveal className="lg:col-span-6 space-y-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                      Hubungi Kami
                    </p>
                    <h2 className="mt-3 text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white text-balance">
                      {siteConfig.ctaHeading}
                    </h2>
                    <p className="mt-4 text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-lg">
                      {siteConfig.ctaDescription}
                    </p>
                  </div>

                  {leadSubmitted ? (
                    <div className="border border-[#2D3B55] p-6 space-y-4">
                      <div className="flex items-center gap-2.5 text-[#D4AF37]">
                        <Check className="w-5 h-5 shrink-0" />
                        <p className="text-sm font-bold uppercase tracking-widest">
                          Data Calon Santri Tersimpan
                        </p>
                      </div>
                      <p className="text-sm text-[#CBD5E1] leading-relaxed">
                        Terima kasih, <strong className="text-white">{guardianName}</strong>. Formulir pendaftaran atas nama{' '}
                        <strong className="text-white">{studentName}</strong> ({studentAge}) telah tercatat di sistem kami. Anda dapat melanjutkan konfirmasi observasi via WhatsApp resmi.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <a
                          href={`https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(
                            `Assalamu'alaikum ${siteConfig.brandName},\nNama Wali: ${guardianName}\nKontak: ${guardianPhone}\nEmail: ${email}\nAlamat: ${address}\nCalon Santri: ${studentName} (Usia: ${studentAge})\nMohon informasi jadwal observasi.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 min-h-[48px] text-xs font-bold uppercase tracking-widest bg-[#D4AF37] text-[#1B263B] hover:bg-white transition-colors"
                        >
                          <span>Lanjut via WhatsApp</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={resetLeadForm}
                          className="inline-flex items-center px-4 min-h-[48px] text-xs font-semibold uppercase tracking-widest border border-[#2D3B55] text-[#CBD5E1] hover:border-[#D4AF37] hover:text-white transition-colors cursor-pointer"
                        >
                          Daftarkan Santri Lain
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => void handleLeadSubmit(e)}
                      className="space-y-5 max-w-lg"
                      noValidate
                    >
                      <div>
                        <label
                          htmlFor="lead-guardian-name"
                          className="block text-[11px] font-semibold uppercase tracking-widest text-[#CBD5E1] mb-1"
                        >
                          Nama Lengkap Wali calon santri :
                        </label>
                        <input
                          id="lead-guardian-name"
                          type="text"
                          value={guardianName}
                          onChange={(e) => setGuardianName(e.target.value)}
                          placeholder="Contoh: Bapak Hendra Wijaya"
                          className="w-full min-h-[44px] bg-transparent border-b border-[#2D3B55] focus:border-[#D4AF37] focus:outline-none text-white placeholder:text-slate-400 text-sm transition-colors"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="lead-guardian-phone"
                            className="block text-[11px] font-semibold uppercase tracking-widest text-[#CBD5E1] mb-1"
                          >
                            Nomor Kontak Wali calon santri :
                          </label>
                          <input
                            id="lead-guardian-phone"
                            type="tel"
                            value={guardianPhone}
                            onChange={(e) => setGuardianPhone(e.target.value)}
                            placeholder="Contoh: 0813-xxxx-xxxx"
                            className="w-full min-h-[44px] bg-transparent border-b border-[#2D3B55] focus:border-[#D4AF37] focus:outline-none text-white placeholder:text-slate-400 text-sm transition-colors"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="lead-email"
                            className="block text-[11px] font-semibold uppercase tracking-widest text-[#CBD5E1] mb-1"
                          >
                            Alamat Email :
                          </label>
                          <input
                            id="lead-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Contoh: nama@email.com"
                            className="w-full min-h-[44px] bg-transparent border-b border-[#2D3B55] focus:border-[#D4AF37] focus:outline-none text-white placeholder:text-slate-400 text-sm transition-colors"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="lead-address"
                          className="block text-[11px] font-semibold uppercase tracking-widest text-[#CBD5E1] mb-1"
                        >
                          Alamat tempat tinggal :
                        </label>
                        <input
                          id="lead-address"
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Contoh: Griya Tutwuri Handayani Blok G No. 12, Cibiru Wetan"
                          className="w-full min-h-[44px] bg-transparent border-b border-[#2D3B55] focus:border-[#D4AF37] focus:outline-none text-white placeholder:text-slate-400 text-sm transition-colors"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="lead-student-name"
                            className="block text-[11px] font-semibold uppercase tracking-widest text-[#CBD5E1] mb-1"
                          >
                            Nama Lengkap Calon Santri :
                          </label>
                          <input
                            id="lead-student-name"
                            type="text"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            placeholder="Contoh: Ahmad Rayyan Al-Fattah"
                            className="w-full min-h-[44px] bg-transparent border-b border-[#2D3B55] focus:border-[#D4AF37] focus:outline-none text-white placeholder:text-slate-400 text-sm transition-colors"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="lead-student-age"
                            className="block text-[11px] font-semibold uppercase tracking-widest text-[#CBD5E1] mb-1"
                          >
                            Usia Calon Santri :
                          </label>
                          <input
                            id="lead-student-age"
                            type="text"
                            value={studentAge}
                            onChange={(e) => setStudentAge(e.target.value)}
                            placeholder="Contoh: 7 Tahun"
                            className="w-full min-h-[44px] bg-transparent border-b border-[#2D3B55] focus:border-[#D4AF37] focus:outline-none text-white placeholder:text-slate-400 text-sm transition-colors"
                          />
                        </div>
                      </div>

                      {leadError && <p className="text-xs text-[#D4AF37]">{leadError}</p>}

                      <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
                        <button
                          type="submit"
                          disabled={leadSubmitting}
                          className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 min-h-[48px] text-xs font-bold uppercase tracking-widest bg-[#D4AF37] text-[#1B263B] hover:bg-white transition-colors duration-300 cursor-pointer disabled:opacity-60"
                        >
                          <span>{leadSubmitting ? 'Mengirim...' : 'Kirim Permintaan'}</span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openConsultantWithTopic()}
                          className="inline-flex items-center justify-center px-5 min-h-[48px] text-xs font-semibold uppercase tracking-widest border border-[#2D3B55] text-white hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors duration-300 cursor-pointer"
                        >
                          Tanya Konsultan AI
                        </button>
                      </div>

                      <p className="text-xs text-[#CBD5E1]/75">
                        Data Anda tersimpan aman di basis data lembaga untuk penjadwalan observasi resmi {siteConfig.brandName}.
                      </p>
                    </form>
                  )}
                </ScrollReveal>

                {/* Right Column: Auto-Scroll "Suara Wali Santri" Social Proof */}
                <ScrollReveal
                  delayMs={200}
                  className="lg:col-span-6 border border-[#2D3B55] p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6 overflow-hidden"
                >
                  <div
                    onMouseEnter={() => setIsTestimonialPaused(true)}
                    onMouseLeave={() => setIsTestimonialPaused(false)}
                    onFocusCapture={() => setIsTestimonialPaused(true)}
                    onBlurCapture={() => setIsTestimonialPaused(false)}
                    className="space-y-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2D3B55] pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                          Suara Wali Santri
                        </p>
                        <p className="text-[11px] text-[#CBD5E1]/70 mt-0.5">
                          {isTestimonialPaused ? 'Dijeda saat disorot' : 'Bergulir otomatis'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={prevTestimonial}
                          aria-label="Testimoni sebelumnya"
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[#2D3B55] text-[#CBD5E1] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        {siteConfig.testimonials.map((t, idx) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTestimonialIdx(idx)}
                            aria-label={`Testimoni ${t.name}`}
                            className={`min-w-[40px] min-h-[40px] text-xs font-mono font-bold border transition-colors cursor-pointer ${
                              activeTestimonialIdx === idx
                                ? 'bg-[#D4AF37] text-[#1B263B] border-[#D4AF37]'
                                : 'border-[#2D3B55] text-[#CBD5E1] hover:border-[#D4AF37]'
                            }`}
                          >
                            0{idx + 1}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={nextTestimonial}
                          aria-label="Testimoni berikutnya"
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[#2D3B55] text-[#CBD5E1] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-hidden w-full">
                      <div
                        className="flex transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ transform: `translateX(-${activeTestimonialIdx * 100}%)` }}
                      >
                        {siteConfig.testimonials.map((item) => (
                          <div key={item.id} className="w-full shrink-0 space-y-6">
                            <div className="space-y-4">
                              <span
                                aria-hidden="true"
                                className="block text-5xl leading-none font-serif text-[#D4AF37]"
                              >
                                “
                              </span>
                              <blockquote className="text-sm sm:text-base uppercase tracking-wider leading-relaxed text-white">
                                {item.quote}
                              </blockquote>
                              <p className="text-xs font-medium text-[#D4AF37]">
                                Capaian Nyata: {item.outcome}
                              </p>
                            </div>

                            <div className="pt-5 border-t border-[#2D3B55] flex items-center gap-4">
                              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#D4AF37] bg-[#0F172A] shrink-0">
                                <SafeImage
                                  src={item.avatar}
                                  alt={`Foto ${item.name}`}
                                  title={item.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm sm:text-base font-bold text-white truncate">
                                  {item.name}
                                </p>
                                <p className="text-xs text-[#CBD5E1] mt-0.5">{item.role}</p>
                                <p className="text-[11px] font-medium text-[#D4AF37] mt-0.5">
                                  {item.program}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </section>

          {/* 5. Footer with Discreet Bottom-Right "admin" Trigger */}
          <footer className="bg-[#1B263B] text-[#CBD5E1] border-t border-[#2D3B55] pt-14 pb-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#2D3B55]">
                <p className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white text-balance">
                  {siteConfig.tagline}
                </p>
                <BrandMark
                  variant="light"
                  size="md"
                  logoPath={siteConfig.logoPath}
                  brandName={siteConfig.brandName}
                />
              </div>

              <div className="py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 border-b border-[#2D3B55] text-xs">
                <div className="space-y-3">
                  <p className="font-bold uppercase tracking-widest text-[#D4AF37]">
                    Kontak & Alamat
                  </p>
                  <p className="leading-relaxed text-[#CBD5E1]">{siteConfig.contact.address}</p>
                  <div className="pt-1 space-y-1.5">
                    <a
                      href={`https://wa.me/${siteConfig.contact.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block font-mono text-white hover:text-[#D4AF37] transition-colors"
                    >
                      {siteConfig.contact.whatsappDisplay}
                    </a>
                    <a
                      href={`mailto:${siteConfig.contact.email}`}
                      className="block text-white hover:text-[#D4AF37] transition-colors"
                    >
                      {siteConfig.contact.email}
                    </a>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="font-bold uppercase tracking-widest text-[#D4AF37]">Navigasi</p>
                  <ul className="space-y-2.5">
                    <li>
                      <a href="#beranda" className="hover:text-[#D4AF37] transition-colors">
                        Beranda
                      </a>
                    </li>
                    <li>
                      <a href="#tentang" className="hover:text-[#D4AF37] transition-colors">
                        Tentang Kami
                      </a>
                    </li>
                    <li>
                      <a href="#program" className="hover:text-[#D4AF37] transition-colors">
                        Program
                      </a>
                    </li>
                    <li>
                      <a href="#blog" className="hover:text-[#D4AF37] transition-colors">
                        Blog & Artikel
                      </a>
                    </li>
                    <li>
                      <a href="#galeri" className="hover:text-[#D4AF37] transition-colors">
                        Galeri Kegiatan
                      </a>
                    </li>
                    <li>
                      <a href="#faq" className="hover:text-[#D4AF37] transition-colors">
                        Tanya Jawab
                      </a>
                    </li>
                    <li>
                      <a href="#hubungi" className="hover:text-[#D4AF37] transition-colors">
                        Hubungi Kami
                      </a>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={onOpenAms}
                        className="font-semibold text-white hover:text-[#D4AF37] transition-colors cursor-pointer"
                      >
                        Portal Akademik
                      </button>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="font-bold uppercase tracking-widest text-[#D4AF37]">
                    Program & Portal
                  </p>
                  <ul className="space-y-2.5">
                    {siteConfig.madrasah.map((m) => (
                      <li key={m.id}>
                        <a href="#program" className="hover:text-[#D4AF37] transition-colors">
                          {m.title}
                        </a>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        onClick={() => openConsultantWithTopic()}
                        className="text-[#D4AF37] hover:underline cursor-pointer"
                      >
                        Konsultan Pendidikan AI →
                      </button>
                    </li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="font-bold uppercase tracking-widest text-[#D4AF37]">Kanal Sosial</p>
                  <ul className="space-y-2.5">
                    <li>
                      <a
                        href={`https://instagram.com/${siteConfig.contact.instagram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
                      >
                        <span>Instagram (@{siteConfig.contact.instagram})</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </li>
                    <li>
                      <span className="text-[#CBD5E1]">Facebook ({siteConfig.contact.facebook})</span>
                    </li>
                    <li>
                      <a
                        href={`https://wa.me/${siteConfig.contact.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
                      >
                        <span>WhatsApp Resmi</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Bottom Copyright Bar + Small Discreet Bottom-Right "admin" Button */}
              <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#CBD5E1]/70">
                <p>
                  © {new Date().getFullYear()} {siteConfig.brandName}. Seluruh hak cipta dilindungi.
                </p>
                <div className="flex items-center gap-4">
                  <p>{siteConfig.businessType} · Cibiru Wetan, Kab. Bandung</p>
                  <button
                    type="button"
                    onClick={onOpenAdminPanel}
                    aria-label="Panel Admin Situs"
                    className="text-[11px] font-medium text-[#CBD5E1]/40 hover:text-[#D4AF37] transition-colors cursor-pointer lowercase px-1.5 py-0.5"
                  >
                    admin
                  </button>
                </div>
              </div>
            </div>
          </footer>

          {/* Blog Reader Modal */}
          {readingPost && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-3 sm:p-4"
              role="dialog"
              aria-modal="true"
              onClick={() => setReadingPost(null)}
            >
              <article
                className="max-w-3xl w-full max-h-[92dvh] overflow-y-auto bg-[#F8FAFC] dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sticky top-0 z-10 flex items-center justify-between px-5 sm:px-6 py-4 bg-[#F8FAFC]/95 dark:bg-[#1B263B]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                    {readingPost.category} · {readingPost.publishedAt} · {readingPost.readTime}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReadingPost(null)}
                    aria-label="Tutup artikel"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#475569] dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="aspect-[16/9] w-full bg-slate-100 dark:bg-[#0F172A] flex items-center justify-center">
                  <SafeImage
                    src={readingPost.coverImage}
                    alt={readingPost.title}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="p-5 sm:p-8 space-y-5">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1B263B] dark:text-white leading-snug">
                    {readingPost.title}
                  </h2>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pb-4 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                    Ditulis oleh <strong className="text-[#1B263B] dark:text-white">{readingPost.author}</strong>
                  </p>
                  <div className="text-sm sm:text-base text-[#334155] dark:text-slate-200 leading-relaxed whitespace-pre-line space-y-4">
                    {readingPost.content}
                  </div>
                </div>
              </article>
            </div>
          )}

          {/* Gallery Lightbox Modal */}
          {lightboxItem && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-3 sm:p-4"
              role="dialog"
              aria-modal="true"
              onClick={() => setLightboxItem(null)}
            >
              <div
                className="max-w-3xl w-full max-h-[92dvh] overflow-y-auto bg-[#F8FAFC] dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#2D3B55]">
                  <div className="min-w-0 pr-2">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                      {lightboxItem.category}
                    </p>
                    <h3 className="text-base font-bold text-[#1B263B] dark:text-white truncate">
                      {lightboxItem.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxItem(null)}
                    aria-label="Tutup foto"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#475569] dark:text-slate-300 hover:text-[#1B263B] dark:hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="aspect-[16/10] bg-slate-100 dark:bg-[#0F172A] flex items-center justify-center">
                  <SafeImage
                    src={lightboxItem.image}
                    alt={lightboxItem.title}
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="px-5 py-4 text-sm text-[#475569] dark:text-slate-300">
                  {lightboxItem.caption}
                </p>
              </div>
            </div>
          )}

          {/* Gemini AI Consultant Modal */}
          <ConsultantModal
            isOpen={consultantOpen}
            initialPrompt={consultantPrompt}
            siteConfig={siteConfig}
            onClose={() => setConsultantOpen(false)}
          />
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
};
