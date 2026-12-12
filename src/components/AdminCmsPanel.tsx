import React, { useEffect, useState } from 'react';
import {
  X,
  Save,
  Plus,
  Trash2,
  Lock,
  LogOut,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Globe,
  FileText,
  Image as ImageIcon,
  MessageSquareQuote,
  HelpCircle,
  PhoneCall,
  Cloud,
  Pencil,
} from 'lucide-react';
import type {
  BlogPost,
  FaqItem,
  GalleryItem,
  ProgramItem,
  SiteContentConfig,
  TestimonialItem,
} from '../../shared/appConfig.ts';
import type { AmsDatabaseState, RegistrationLead } from '../../shared/amsTypes.ts';
import { GoogleWorkspacePanel } from './GoogleWorkspacePanel.tsx';
import { AdminImageUploader } from './AdminImageUploader.tsx';

interface AdminCmsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  siteConfig: SiteContentConfig;
  db: AmsDatabaseState;
  onSaveSiteConfig: (next: SiteContentConfig, adminToken: string) => Promise<void>;
  onResetSiteConfig: (adminToken: string) => Promise<void>;
  onUpdateLeads: (leads: RegistrationLead[]) => void;
  onApplyRestoredData: (
    partialDb: Partial<AmsDatabaseState>,
    restoredSiteConfig?: SiteContentConfig
  ) => void;
}

type CmsTab =
  | 'umum'
  | 'tentang'
  | 'program'
  | 'blog'
  | 'galeri'
  | 'kontak'
  | 'drive';

const BLOG_CATEGORIES: BlogPost['category'][] = [
  'Tahsin & Iqra’',
  'Tahfidz',
  'Parenting Qur’ani',
  'Kabar Lembaga',
];

const GALLERY_CATEGORIES: GalleryItem['category'][] = [
  'Tahsin & Iqra',
  'Tahfidz',
  'Madrasah',
  'Lingkungan',
];

export const AdminCmsPanel: React.FC<AdminCmsPanelProps> = ({
  isOpen,
  onClose,
  siteConfig,
  db,
  onSaveSiteConfig,
  onResetSiteConfig,
  onUpdateLeads,
  onApplyRestoredData,
}) => {
  // Server-verified admin bearer token kept in React memory ONLY
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<CmsTab>('umum');
  const [draft, setDraft] = useState<SiteContentConfig>(siteConfig);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Blog editor state
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogForm, setBlogForm] = useState<Omit<BlogPost, 'id' | 'slug'>>({
    title: '',
    category: 'Kabar Lembaga',
    publishedAt: new Date().toISOString().slice(0, 10),
    author: 'Admin LPQ Insan Al Mukaromah',
    readTime: '4 Menit Baca',
    coverImage: '/src/assets/images/hero_islamic_academy_1796976550025.jpg',
    excerpt: '',
    content: '',
    published: true,
  });

  // Lead CRUD state
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadForm, setLeadForm] = useState<Omit<RegistrationLead, 'id' | 'submittedAt'>>({
    guardianName: '',
    guardianPhone: '',
    address: '',
    email: '',
    studentName: '',
    studentAge: '',
    status: 'Baru',
  });

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        setIsConfigured(Boolean(data.configured));
      })
      .catch(() => {
        setIsConfigured(false);
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = isConfigured ? '/api/admin/login' : '/api/admin/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Autentikasi gagal.');
      }
      setAdminToken(data.token);
      setIsConfigured(true);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk ke panel admin.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
  };

  const handleSaveAll = async () => {
    if (!adminToken) return;
    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);
    try {
      await onSaveSiteConfig(draft, adminToken);
      setSaveNotice('Seluruh perubahan konten website dan blog berhasil disimpan.');
      setTimeout(() => setSaveNotice(null), 3500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  };

  const startNewBlog = () => {
    setEditingBlogId('NEW');
    setBlogForm({
      title: '',
      category: 'Kabar Lembaga',
      publishedAt: new Date().toISOString().slice(0, 10),
      author: 'Tim Pengajar Insan Al Mukaromah',
      readTime: '4 Menit Baca',
      coverImage: '/src/assets/images/hero_islamic_academy_1796976550025.jpg',
      excerpt: '',
      content: '',
      published: true,
    });
  };

  const startEditBlog = (post: BlogPost) => {
    setEditingBlogId(post.id);
    setBlogForm({
      title: post.title,
      category: post.category,
      publishedAt: post.publishedAt,
      author: post.author,
      readTime: post.readTime,
      coverImage: post.coverImage,
      excerpt: post.excerpt,
      content: post.content,
      published: post.published,
    });
  };

  const commitBlogForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogForm.title.trim()) return;
    const slug = blogForm.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (editingBlogId === 'NEW') {
      const nextPost: BlogPost = {
        id: `blog-${Date.now()}`,
        slug: slug || `artikel-${Date.now()}`,
        ...blogForm,
      };
      setDraft((p) => ({ ...p, blogs: [nextPost, ...p.blogs] }));
    } else if (editingBlogId) {
      setDraft((p) => ({
        ...p,
        blogs: p.blogs.map((b) =>
          b.id === editingBlogId ? { ...b, ...blogForm, slug: slug || b.slug } : b
        ),
      }));
    }
    setEditingBlogId(null);
  };

  const deleteBlog = (id: string) => {
    setDraft((p) => ({ ...p, blogs: p.blogs.filter((b) => b.id !== id) }));
  };

  const addProgram = () => {
    const nextCode = String(draft.madrasah.length + 1).padStart(2, '0');
    const item: ProgramItem = {
      id: `prog-${Date.now()}`,
      code: nextCode,
      title: 'Program Pembinaan Baru',
      level: 'Usia 6–15 Tahun',
      schedule: 'Senin–Jumat · 16.00 WIB',
      summary: 'Deskripsi ringkas program pembelajaran baru.',
      highlights: ['Setoran harian bersama pengajar', 'Laporan perkembangan digital'],
      targetOutcome: 'Mencapai target kompetensi Qur’ani sesuai jenjang.',
      image: '/src/assets/images/program_tahsin_iqra_1796976550672.jpg',
    };
    setDraft((p) => ({ ...p, madrasah: [...p.madrasah, item] }));
  };

  const addGalleryItem = () => {
    const item: GalleryItem = {
      id: `gal-${Date.now()}`,
      title: 'Dokumentasi Kegiatan Baru',
      category: 'Madrasah',
      caption: 'Keterangan foto kegiatan santri.',
      image: '/src/assets/images/gallery_sanctuary_1796976549722.jpg',
    };
    setDraft((p) => ({ ...p, gallery: [...p.gallery, item] }));
  };

  const addTestimonial = () => {
    const item: TestimonialItem = {
      id: `testi-${Date.now()}`,
      name: 'Wali Santri Baru',
      role: 'Orang Tua Santri',
      program: 'Program Tahfidz',
      outcome: 'Peningkatan kefasihan bacaan',
      quote: 'Alhamdulillah ananda semakin bersemangat mengaji di LPQ Insan Al Mukaromah.',
      avatar: '/src/assets/images/testi_ibu_siti_1796984247982.jpg',
    };
    setDraft((p) => ({ ...p, testimonials: [...p.testimonials, item] }));
  };

  const addFaq = () => {
    const item: FaqItem = {
      id: `faq-${Date.now()}`,
      question: 'Pertanyaan baru seputar pendaftaran atau kegiatan?',
      answer: 'Jawaban informatif untuk calon wali santri.',
    };
    setDraft((p) => ({ ...p, faq: [...p.faq, item] }));
  };

  const leadsList = db.leads ?? [];

  const openAddLead = () => {
    setEditingLeadId(null);
    setLeadForm({
      guardianName: '',
      guardianPhone: '',
      address: '',
      email: '',
      studentName: '',
      studentAge: '',
      status: 'Baru',
    });
    setLeadModalOpen(true);
  };

  const openEditLead = (lead: RegistrationLead) => {
    setEditingLeadId(lead.id);
    setLeadForm({
      guardianName: lead.guardianName,
      guardianPhone: lead.guardianPhone,
      address: lead.address,
      email: lead.email,
      studentName: lead.studentName,
      studentAge: lead.studentAge,
      status: lead.status,
    });
    setLeadModalOpen(true);
  };

  const saveLeadForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.guardianName.trim() || !leadForm.studentName.trim()) return;
    if (editingLeadId) {
      onUpdateLeads(
        leadsList.map((l) => (l.id === editingLeadId ? { ...l, ...leadForm } : l))
      );
    } else {
      const now = new Date();
      const submittedAt = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
      const nextLead: RegistrationLead = {
        id: `lead-${Date.now()}`,
        submittedAt,
        ...leadForm,
      };
      onUpdateLeads([nextLead, ...leadsList]);
    }
    setLeadModalOpen(false);
  };

  const deleteLead = (id: string) => {
    onUpdateLeads(leadsList.filter((l) => l.id !== id));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Admin Situs"
    >
      <div className="w-full max-w-6xl max-h-[94dvh] bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#1B263B] text-white border-b border-[#2D3B55] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#D4AF37] text-[#1B263B] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">
                Panel Admin Pengelola Website & Blog
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                Ubah seluruh konten beranda, blog, program, galeri, FAQ, dan sinkronisasi Google Drive
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <>
                <button
                  type="button"
                  onClick={() => void handleSaveAll()}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-bold bg-[#D4AF37] text-[#1B263B] rounded-lg hover:bg-white transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan ke Website'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleAdminLogout()}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium border border-[#2D3B55] text-slate-200 rounded-lg hover:border-[#D4AF37] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kunci</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel admin"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[#2D3B55] rounded-lg text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate or CMS Workspace */}
        {!adminToken ? (
          <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center">
            <form
              onSubmit={(e) => void handleAuthSubmit(e)}
              className="w-full max-w-md bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-2xl p-6 sm:p-8 space-y-5 shadow-lg"
            >
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#B59024] dark:text-[#D4AF37]">
                  {isConfigured ? 'Verifikasi Pengelola' : 'Pengaturan Sandi Admin Awal'}
                </p>
                <h3 className="text-xl font-bold text-[#1B263B] dark:text-white">
                  {isConfigured ? 'Masuk ke Panel Admin Situs' : 'Buat Sandi Admin Situs'}
                </h3>
                <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {isConfigured
                    ? 'Masukkan sandi pengelola untuk membuka editor penuh konten website, artikel blog, dan sinkronisasi Google Drive.'
                    : 'Belum ada sandi admin yang diatur. Tetapkan sandi admin pribadi Anda (minimal 4 karakter) untuk mengamankan pengeditan situs.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B] dark:text-slate-200 mb-1.5">
                  Sandi Admin
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={isConfigured ? 'Masukkan sandi admin...' : 'Buat sandi minimal 4 karakter...'}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-slate-300 dark:border-[#2D3B55] rounded-lg focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {authError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[44px] text-xs font-bold uppercase tracking-widest bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg hover:bg-[#0F172A] dark:hover:bg-white transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Memproses...'
                  : isConfigured
                    ? 'Buka Panel Admin'
                    : 'Simpan Sandi & Masuk'}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            {/* CMS Left Navigation */}
            <nav className="lg:w-60 bg-white dark:bg-[#1B263B] border-b lg:border-b-0 lg:border-r border-[#E2E8F0] dark:border-[#2D3B55] p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto shrink-0">
              {(
                [
                  { id: 'umum', label: 'Beranda & Identitas', icon: Globe },
                  { id: 'tentang', label: 'Tentang Kami', icon: BookOpen },
                  { id: 'program', label: 'Program Madrasah', icon: FileText },
                  { id: 'blog', label: 'Kelola Blog', icon: FileText },
                  { id: 'galeri', label: 'Galeri, Testimoni & FAQ', icon: ImageIcon },
                  { id: 'kontak', label: `Kontak & Pendaftar (${leadsList.length})`, icon: PhoneCall },
                  { id: 'drive', label: 'Google Drive & Sheets', icon: Cloud },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg flex items-center gap-2.5 whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A]'
                        : 'text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0F172A]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}

              <div className="hidden lg:block pt-4 mt-auto border-t border-[#E2E8F0] dark:border-[#2D3B55]">
                <button
                  type="button"
                  onClick={() => {
                    if (adminToken) void onResetSiteConfig(adminToken);
                  }}
                  className="w-full min-h-[38px] px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-lg flex items-center justify-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Konten Bawaan</span>
                </button>
              </div>
            </nav>

            {/* CMS Right Editor Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {saveNotice && (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}
              {saveError && (
                <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs font-medium text-red-800 dark:text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              {/* TAB 1: BERANDA & IDENTITAS */}
              {activeTab === 'umum' && (
                <div className="space-y-5 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6">
                  <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                    Pengaturan Identitas & Banner Halaman Utama
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Nama Lembaga (Brand)
                      </label>
                      <input
                        value={draft.brandName}
                        onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Jenis Lembaga
                      </label>
                      <input
                        value={draft.businessType}
                        onChange={(e) => setDraft({ ...draft, businessType: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Label Atas Banner (Eyebrow)
                      </label>
                      <input
                        value={draft.heroEyebrow}
                        onChange={(e) => setDraft({ ...draft, heroEyebrow: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Judul Utama Banner (H1)
                      </label>
                      <input
                        value={draft.heroTitle}
                        onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Tagline / Slogan
                      </label>
                      <input
                        value={draft.tagline}
                        onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Subteks Legalitas Kemenag RI
                      </label>
                      <input
                        value={draft.kemenagSubtext}
                        onChange={(e) => setDraft({ ...draft, kemenagSubtext: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Deskripsi Singkat Hero
                    </label>
                    <textarea
                      rows={3}
                      value={draft.description}
                      onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                    />
                  </div>

                  <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-[#2D3B55]">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                      <AdminImageUploader
                        label="Logo Lembaga (JPG / PNG · Shrink-to-Fit)"
                        value={draft.logoPath}
                        onChange={(nextUrl) => setDraft({ ...draft, logoPath: nextUrl })}
                        adminToken={adminToken}
                        maxWidth={480}
                        maxHeight={480}
                      />
                      <AdminImageUploader
                        label="Gambar Banner Halaman Utama (JPG / PNG · Shrink-to-Fit)"
                        value={draft.heroImage}
                        onChange={(nextUrl) => setDraft({ ...draft, heroImage: nextUrl })}
                        adminToken={adminToken}
                        maxWidth={1440}
                        maxHeight={900}
                      />
                    </div>

                    <div className="text-xs">
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Judul Seksi Hubungi Kami
                      </label>
                      <input
                        value={draft.ctaHeading}
                        onChange={(e) => setDraft({ ...draft, ctaHeading: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TENTANG KAMI */}
              {activeTab === 'tentang' && (
                <div className="space-y-5 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6 text-xs">
                  <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                    Konten Tentang Kami & Pilar Pembelajaran
                  </h3>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Judul Seksi Kiri
                    </label>
                    <input
                      value={draft.aboutSectionHeading}
                      onChange={(e) =>
                        setDraft({ ...draft, aboutSectionHeading: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                    />
                  </div>
                  <AdminImageUploader
                    label="Foto Tentang Kami (JPG / PNG · Shrink-to-Fit)"
                    value={draft.about.image}
                    onChange={(nextUrl) =>
                      setDraft({ ...draft, about: { ...draft.about, image: nextUrl } })
                    }
                    adminToken={adminToken}
                    maxWidth={1200}
                    maxHeight={900}
                  />
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Tajuk Fokus Lembaga
                    </label>
                    <input
                      value={draft.about.title}
                      onChange={(e) =>
                        setDraft({ ...draft, about: { ...draft.about, title: e.target.value } })
                      }
                      className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Paragraf Pembuka
                    </label>
                    <textarea
                      rows={2}
                      value={draft.about.lead}
                      onChange={(e) =>
                        setDraft({ ...draft, about: { ...draft.about, lead: e.target.value } })
                      }
                      className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Paragraf Penjelasan Sistem
                    </label>
                    <textarea
                      rows={3}
                      value={draft.about.body}
                      onChange={(e) =>
                        setDraft({ ...draft, about: { ...draft.about, body: e.target.value } })
                      }
                      className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                    />
                  </div>
                  <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-[#2D3B55]">
                    <p className="font-bold text-[#1B263B] dark:text-white">
                      3 Pilar Utama Pembelajaran
                    </p>
                    {draft.about.pillars.map((pil, idx) => (
                      <div
                        key={pil.index}
                        className="p-3 bg-[#F8FAFC] dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-3"
                      >
                        <input
                          value={pil.title}
                          onChange={(e) => {
                            const next = [...draft.about.pillars];
                            next[idx] = { ...pil, title: e.target.value };
                            setDraft({ ...draft, about: { ...draft.about, pillars: next } });
                          }}
                          className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                        />
                        <input
                          value={pil.detail}
                          onChange={(e) => {
                            const next = [...draft.about.pillars];
                            next[idx] = { ...pil, detail: e.target.value };
                            setDraft({ ...draft, about: { ...draft.about, pillars: next } });
                          }}
                          className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: PROGRAM MADRASAH */}
              {activeTab === 'program' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                      Daftar Program Madrasah ({draft.madrasah.length})
                    </h3>
                    <button
                      type="button"
                      onClick={addProgram}
                      className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Program</span>
                    </button>
                  </div>

                  {draft.madrasah.map((prog, idx) => (
                    <div
                      key={prog.id}
                      className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#D4AF37]">
                          Program #{prog.code}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              madrasah: p.madrasah.filter((m) => m.id !== prog.id),
                            }))
                          }
                          className="text-red-500 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          value={prog.title}
                          onChange={(e) => {
                            const next = [...draft.madrasah];
                            next[idx] = { ...prog, title: e.target.value };
                            setDraft({ ...draft, madrasah: next });
                          }}
                          placeholder="Judul Program"
                          className="sm:col-span-2 px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-semibold"
                        />
                        <input
                          value={prog.schedule}
                          onChange={(e) => {
                            const next = [...draft.madrasah];
                            next[idx] = { ...prog, schedule: e.target.value };
                            setDraft({ ...draft, madrasah: next });
                          }}
                          placeholder="Jadwal"
                          className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Jenjang / Usia
                        </label>
                        <input
                          value={prog.level}
                          onChange={(e) => {
                            const next = [...draft.madrasah];
                            next[idx] = { ...prog, level: e.target.value };
                            setDraft({ ...draft, madrasah: next });
                          }}
                          placeholder="Jenjang / Usia"
                          className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                        />
                      </div>
                      <AdminImageUploader
                        label="Gambar Program (JPG / PNG · Shrink-to-Fit)"
                        value={prog.image}
                        onChange={(nextUrl) => {
                          const next = [...draft.madrasah];
                          next[idx] = { ...prog, image: nextUrl };
                          setDraft({ ...draft, madrasah: next });
                        }}
                        adminToken={adminToken}
                        maxWidth={1200}
                        maxHeight={800}
                      />
                      <textarea
                        rows={2}
                        value={prog.summary}
                        onChange={(e) => {
                          const next = [...draft.madrasah];
                          next[idx] = { ...prog, summary: e.target.value };
                          setDraft({ ...draft, madrasah: next });
                        }}
                        className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                      <input
                        value={prog.targetOutcome}
                        onChange={(e) => {
                          const next = [...draft.madrasah];
                          next[idx] = { ...prog, targetOutcome: e.target.value };
                          setDraft({ ...draft, madrasah: next });
                        }}
                        placeholder="Target Capaian"
                        className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 4: KELOLA BLOG */}
              {activeTab === 'blog' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#1B263B] dark:text-white">
                        Manajemen Blog & Artikel ({draft.blogs.length})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-300">
                        Tambah, sunting, atau ubah status publikasi artikel website. Jangan lupa tekan "Simpan ke Website".
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startNewBlog}
                      className="inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-bold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tulis Artikel Baru</span>
                    </button>
                  </div>

                  {editingBlogId && (
                    <form
                      onSubmit={commitBlogForm}
                      className="bg-white dark:bg-[#1B263B] border-2 border-[#D4AF37] rounded-xl p-5 space-y-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-[#1B263B] dark:text-white">
                          {editingBlogId === 'NEW' ? 'Tulis Artikel Blog Baru' : 'Sunting Artikel'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingBlogId(null)}
                          className="text-slate-400 hover:text-white cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Judul Artikel</label>
                          <input
                            required
                            value={blogForm.title}
                            onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                            placeholder="Judul artikel..."
                            className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Kategori</label>
                          <select
                            value={blogForm.category}
                            onChange={(e) =>
                              setBlogForm({
                                ...blogForm,
                                category: e.target.value as BlogPost['category'],
                              })
                            }
                            className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                          >
                            {BLOG_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Penulis</label>
                          <input
                            required
                            value={blogForm.author}
                            onChange={(e) => setBlogForm({ ...blogForm, author: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Tanggal Publikasi</label>
                          <input
                            type="date"
                            value={blogForm.publishedAt}
                            onChange={(e) =>
                              setBlogForm({ ...blogForm, publishedAt: e.target.value })
                            }
                            className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg font-mono"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Estimasi Waktu Baca</label>
                          <input
                            value={blogForm.readTime}
                            onChange={(e) =>
                              setBlogForm({ ...blogForm, readTime: e.target.value })
                            }
                            placeholder="4 Menit Baca"
                            className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <AdminImageUploader
                            label="Gambar Sampul Blog (JPG / PNG · Shrink-to-Fit)"
                            value={blogForm.coverImage}
                            onChange={(nextUrl) =>
                              setBlogForm({ ...blogForm, coverImage: nextUrl })
                            }
                            adminToken={adminToken}
                            maxWidth={1200}
                            maxHeight={800}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Ringkasan (Excerpt)</label>
                        <textarea
                          rows={2}
                          required
                          value={blogForm.excerpt}
                          onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Isi Artikel Lengkap</label>
                        <textarea
                          rows={6}
                          required
                          value={blogForm.content}
                          onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white rounded-lg leading-relaxed"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={blogForm.published}
                            onChange={(e) =>
                              setBlogForm({ ...blogForm, published: e.target.checked })
                            }
                            className="accent-[#D4AF37]"
                          />
                          <span className="font-semibold">Tampilkan di Halaman Blog Website</span>
                        </label>
                        <button
                          type="submit"
                          className="px-5 min-h-[40px] font-bold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                        >
                          Terapkan ke Daftar Artikel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-3">
                    {draft.blogs.map((post) => (
                      <div
                        key={post.id}
                        className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-[11px] font-semibold text-[#B59024] dark:text-[#D4AF37]">
                            {post.category} · {post.publishedAt} ·{' '}
                            {post.published ? 'Tayang' : 'Draft'}
                          </p>
                          <h4 className="text-sm font-bold text-[#1B263B] dark:text-white truncate">
                            {post.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-300 line-clamp-1">
                            {post.excerpt}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditBlog(post)}
                            className="px-3 min-h-[36px] text-xs font-semibold border border-slate-300 dark:border-[#2D3B55] rounded-lg hover:border-[#D4AF37] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBlog(post.id)}
                            className="px-3 min-h-[36px] text-xs font-semibold border border-red-200 dark:border-red-900 text-red-600 rounded-lg cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: GALERI, TESTIMONI & FAQ */}
              {activeTab === 'galeri' && (
                <div className="space-y-6 text-xs">
                  {/* Gallery Editor */}
                  <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#1B263B] dark:text-white">
                        Galeri Kegiatan ({draft.gallery.length})
                      </h3>
                      <button
                        type="button"
                        onClick={addGalleryItem}
                        className="inline-flex items-center gap-1 px-3 min-h-[36px] font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Foto</span>
                      </button>
                    </div>
                    <div className="space-y-4">
                      {draft.gallery.map((g, idx) => (
                        <div
                          key={g.id}
                          className="p-3.5 bg-[#F8FAFC] dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] rounded-lg space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                            <input
                              value={g.title}
                              onChange={(e) => {
                                const next = [...draft.gallery];
                                next[idx] = { ...g, title: e.target.value };
                                setDraft({ ...draft, gallery: next });
                              }}
                              placeholder="Judul foto galeri"
                              className="sm:col-span-5 px-2.5 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                            />
                            <select
                              value={g.category}
                              onChange={(e) => {
                                const next = [...draft.gallery];
                                next[idx] = {
                                  ...g,
                                  category: e.target.value as GalleryItem['category'],
                                };
                                setDraft({ ...draft, gallery: next });
                              }}
                              className="sm:col-span-3 px-2.5 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                            >
                              {GALLERY_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <input
                              value={g.caption}
                              onChange={(e) => {
                                const next = [...draft.gallery];
                                next[idx] = { ...g, caption: e.target.value };
                                setDraft({ ...draft, gallery: next });
                              }}
                              placeholder="Keterangan singkat"
                              className="sm:col-span-3 px-2.5 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  gallery: p.gallery.filter((x) => x.id !== g.id),
                                }))
                              }
                              aria-label="Hapus foto galeri"
                              className="sm:col-span-1 text-red-500 flex justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <AdminImageUploader
                            label="File / URL Foto Galeri (JPG / PNG · Shrink-to-Fit)"
                            value={g.image}
                            onChange={(nextUrl) => {
                              const next = [...draft.gallery];
                              next[idx] = { ...g, image: nextUrl };
                              setDraft({ ...draft, gallery: next });
                            }}
                            adminToken={adminToken}
                            maxWidth={1200}
                            maxHeight={800}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Testimonials Editor */}
                  <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#1B263B] dark:text-white inline-flex items-center gap-2">
                        <MessageSquareQuote className="w-4 h-4 text-[#D4AF37]" />
                        <span>Suara Wali Santri ({draft.testimonials.length})</span>
                      </h3>
                      <button
                        type="button"
                        onClick={addTestimonial}
                        className="inline-flex items-center gap-1 px-3 min-h-[36px] font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Testimoni</span>
                      </button>
                    </div>
                    {draft.testimonials.map((t, idx) => (
                      <div
                        key={t.id}
                        className="p-3.5 bg-[#F8FAFC] dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] rounded-lg space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            value={t.name}
                            onChange={(e) => {
                              const next = [...draft.testimonials];
                              next[idx] = { ...t, name: e.target.value };
                              setDraft({ ...draft, testimonials: next });
                            }}
                            placeholder="Nama Wali Santri"
                            className="sm:col-span-4 px-2.5 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                          />
                          <input
                            value={t.role}
                            onChange={(e) => {
                              const next = [...draft.testimonials];
                              next[idx] = { ...t, role: e.target.value };
                              setDraft({ ...draft, testimonials: next });
                            }}
                            placeholder="Keterangan / Kelas"
                            className="sm:col-span-4 px-2.5 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                          />
                          <input
                            value={t.program}
                            onChange={(e) => {
                              const next = [...draft.testimonials];
                              next[idx] = { ...t, program: e.target.value };
                              setDraft({ ...draft, testimonials: next });
                            }}
                            placeholder="Program"
                            className="sm:col-span-3 px-2.5 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                testimonials: p.testimonials.filter((x) => x.id !== t.id),
                              }))
                            }
                            aria-label="Hapus testimoni"
                            className="sm:col-span-1 text-red-500 flex justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <AdminImageUploader
                          label="Foto Profil Wali Santri (JPG / PNG · Shrink-to-Fit)"
                          value={t.avatar}
                          onChange={(nextUrl) => {
                            const next = [...draft.testimonials];
                            next[idx] = { ...t, avatar: nextUrl };
                            setDraft({ ...draft, testimonials: next });
                          }}
                          adminToken={adminToken}
                          maxWidth={480}
                          maxHeight={480}
                        />
                        <textarea
                          rows={2}
                          value={t.quote}
                          onChange={(e) => {
                            const next = [...draft.testimonials];
                            next[idx] = { ...t, quote: e.target.value };
                            setDraft({ ...draft, testimonials: next });
                          }}
                          className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                        />
                      </div>
                    ))}
                  </div>

                  {/* FAQ Editor */}
                  <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#1B263B] dark:text-white inline-flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-[#D4AF37]" />
                        <span>Tanya Jawab / FAQ ({draft.faq.length})</span>
                      </h3>
                      <button
                        type="button"
                        onClick={addFaq}
                        className="inline-flex items-center gap-1 px-3 min-h-[36px] font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah FAQ</span>
                      </button>
                    </div>
                    {draft.faq.map((f, idx) => (
                      <div
                        key={f.id}
                        className="p-3 bg-[#F8FAFC] dark:bg-[#0F172A] border border-slate-200 dark:border-[#2D3B55] rounded-lg space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            value={f.question}
                            onChange={(e) => {
                              const next = [...draft.faq];
                              next[idx] = { ...f, question: e.target.value };
                              setDraft({ ...draft, faq: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({ ...p, faq: p.faq.filter((x) => x.id !== f.id) }))
                            }
                            className="text-red-500 px-2 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={f.answer}
                          onChange={(e) => {
                            const next = [...draft.faq];
                            next[idx] = { ...f, answer: e.target.value };
                            setDraft({ ...draft, faq: next });
                          }}
                          className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: KONTAK & PENDAFTARAN */}
              {activeTab === 'kontak' && (
                <div className="space-y-6 text-xs">
                  <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-[#1B263B] dark:text-white">
                      Informasi Kontak Resmi Lembaga
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Nomor WhatsApp (62...)</label>
                        <input
                          value={draft.contact.whatsapp}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contact: { ...draft.contact, whatsapp: e.target.value },
                            })
                          }
                          className="w-full min-h-[38px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Tampilan WhatsApp</label>
                        <input
                          value={draft.contact.whatsappDisplay}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contact: { ...draft.contact, whatsappDisplay: e.target.value },
                            })
                          }
                          className="w-full min-h-[38px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Email Resmi</label>
                        <input
                          value={draft.contact.email}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contact: { ...draft.contact, email: e.target.value },
                            })
                          }
                          className="w-full min-h-[38px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Instagram Username</label>
                        <input
                          value={draft.contact.instagram}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              contact: { ...draft.contact, instagram: e.target.value },
                            })
                          }
                          className="w-full min-h-[38px] px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Alamat Lembaga</label>
                      <textarea
                        rows={2}
                        value={draft.contact.address}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            contact: { ...draft.contact, address: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Submitted 6-Field Registration Leads (Full CRUD) */}
                  <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#1B263B] dark:text-white">
                        Data Masuk Formulir Kontak & Calon Santri ({leadsList.length})
                      </h3>
                      <button
                        type="button"
                        onClick={openAddLead}
                        className="inline-flex items-center gap-1 px-3 min-h-[36px] font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Pendaftar</span>
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 dark:border-[#2D3B55] rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-[#0F172A] border-b border-slate-200 dark:border-[#2D3B55] text-slate-500">
                            <th className="py-2.5 px-3">Waktu</th>
                            <th className="py-2.5 px-3">Wali Calon Santri</th>
                            <th className="py-2.5 px-3">Kontak & Email</th>
                            <th className="py-2.5 px-3">Calon Santri & Usia</th>
                            <th className="py-2.5 px-3">Alamat</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#2D3B55]">
                          {leadsList.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-6 text-center text-slate-500">
                                Belum ada kiriman formulir pendaftaran.
                              </td>
                            </tr>
                          ) : (
                            leadsList.map((lead) => (
                              <tr key={lead.id}>
                                <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                  {lead.submittedAt}
                                </td>
                                <td className="py-2.5 px-3 font-semibold">{lead.guardianName}</td>
                                <td className="py-2.5 px-3">
                                  <span className="block font-mono">{lead.guardianPhone}</span>
                                  <span className="text-slate-500">{lead.email}</span>
                                </td>
                                <td className="py-2.5 px-3">
                                  <span className="font-semibold">{lead.studentName}</span>
                                  <span className="block text-slate-500">{lead.studentAge}</span>
                                </td>
                                <td className="py-2.5 px-3 max-w-xs">{lead.address}</td>
                                <td className="py-2.5 px-3">
                                  <select
                                    value={lead.status}
                                    onChange={(e) =>
                                      onUpdateLeads(
                                        leadsList.map((l) =>
                                          l.id === lead.id
                                            ? {
                                                ...l,
                                                status: e.target
                                                  .value as RegistrationLead['status'],
                                              }
                                            : l
                                        )
                                      )
                                    }
                                    className="px-2 py-1 border border-slate-300 dark:border-[#2D3B55] bg-[#F8FAFC] dark:bg-[#0F172A] rounded"
                                  >
                                    <option value="Baru">Baru</option>
                                    <option value="Dihubungi">Dihubungi</option>
                                    <option value="Terjadwal Observasi">
                                      Terjadwal Observasi
                                    </option>
                                    <option value="Diterima">Diterima</option>
                                  </select>
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => openEditLead(lead)}
                                    title="Edit pendaftar"
                                    className="p-1.5 text-slate-500 hover:text-[#1B263B] dark:hover:text-[#D4AF37] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteLead(lead.id)}
                                    title="Hapus pendaftar"
                                    className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer ml-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {leadModalOpen && (
                      <form
                        onSubmit={saveLeadForm}
                        className="p-4 bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#D4AF37] rounded-xl space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-[#1B263B] dark:text-white">
                            {editingLeadId ? 'Edit Data Pendaftar' : 'Tambah Data Pendaftar Manual'}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setLeadModalOpen(false)}
                            className="text-slate-400 hover:text-[#1B263B] dark:hover:text-white cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            required
                            value={leadForm.guardianName}
                            onChange={(e) =>
                              setLeadForm((p) => ({ ...p, guardianName: e.target.value }))
                            }
                            placeholder="Nama Lengkap Wali Calon Santri"
                            className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                          />
                          <input
                            required
                            value={leadForm.guardianPhone}
                            onChange={(e) =>
                              setLeadForm((p) => ({ ...p, guardianPhone: e.target.value }))
                            }
                            placeholder="Nomor Kontak Wali"
                            className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg font-mono"
                          />
                          <input
                            required
                            type="email"
                            value={leadForm.email}
                            onChange={(e) => setLeadForm((p) => ({ ...p, email: e.target.value }))}
                            placeholder="Alamat Email"
                            className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                          />
                          <input
                            required
                            value={leadForm.studentName}
                            onChange={(e) =>
                              setLeadForm((p) => ({ ...p, studentName: e.target.value }))
                            }
                            placeholder="Nama Lengkap Calon Santri"
                            className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                          />
                          <input
                            required
                            value={leadForm.studentAge}
                            onChange={(e) =>
                              setLeadForm((p) => ({ ...p, studentAge: e.target.value }))
                            }
                            placeholder="Usia Calon Santri (mis. 7 Tahun)"
                            className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                          />
                          <select
                            value={leadForm.status}
                            onChange={(e) =>
                              setLeadForm((p) => ({
                                ...p,
                                status: e.target.value as RegistrationLead['status'],
                              }))
                            }
                            className="px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                          >
                            <option value="Baru">Baru</option>
                            <option value="Dihubungi">Dihubungi</option>
                            <option value="Terjadwal Observasi">Terjadwal Observasi</option>
                            <option value="Diterima">Diterima</option>
                          </select>
                        </div>
                        <input
                          required
                          value={leadForm.address}
                          onChange={(e) => setLeadForm((p) => ({ ...p, address: e.target.value }))}
                          placeholder="Alamat Tempat Tinggal"
                          className="w-full px-3 py-2 border border-slate-300 dark:border-[#2D3B55] bg-white dark:bg-[#1B263B] rounded-lg"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setLeadModalOpen(false)}
                            className="px-3 py-1.5 border border-slate-300 dark:border-[#2D3B55] rounded-lg cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 font-semibold bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] rounded-lg cursor-pointer"
                          >
                            Simpan Pendaftar
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 7: GOOGLE DRIVE & SHEETS */}
              {activeTab === 'drive' && (
                <div className="bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] rounded-xl p-5 sm:p-6">
                  <GoogleWorkspacePanel
                    db={db}
                    siteConfig={draft}
                    onApplyRestoredData={onApplyRestoredData}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
