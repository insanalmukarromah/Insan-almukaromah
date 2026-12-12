import React, { useState, useRef, useEffect } from 'react';
import { X, Send, MessageSquare, ArrowUpRight, Loader2 } from 'lucide-react';
import { APP_CONFIG, type SiteContentConfig } from '../../shared/appConfig.ts';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface ConsultantModalProps {
  isOpen: boolean;
  initialPrompt?: string;
  siteConfig?: SiteContentConfig;
  onClose: () => void;
}

const STARTER_QUESTIONS = [
  "Program apa yang tepat untuk anak usia 6 tahun yang baru mulai belajar Iqra'?",
  'Bagaimana cara kerja pencatatan Hanca dan Tahfidz Juz 30 di lembaga ini?',
  'Kapan jadwal belajar reguler dan bagaimana prosedur pendaftaran santri baru?',
];

export const ConsultantModal: React.FC<ConsultantModalProps> = ({
  isOpen,
  initialPrompt,
  siteConfig = APP_CONFIG,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: `Assalamu'alaikum warahmatullahi wabarakatuh. Saya Konsultan Pendidikan ${siteConfig.brandName}. Silakan sampaikan usia calon santri, kemampuan bacaan Al-Qur'an saat ini, atau informasi program yang ingin Anda ketahui.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      setInput(initialPrompt);
    }
  }, [isOpen, initialPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isLoading) return;

    const historySnapshot = messages;
    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    if (!textToSend) setInput('');
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: historySnapshot,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Terjadi kendala saat menghubungi konsultan AI.');
      }

      setMessages((prev) => [...prev, { role: 'model', text: data.reply as string }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal terhubung ke server konsultasi.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/75 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultant-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#1B263B] dark:bg-[#0F172A] text-white border-b border-[#2D3B55] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="consultant-modal-title" className="text-sm font-semibold text-white truncate">
                Konsultan Pendidikan {siteConfig.brandName}
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Rekomendasi kelas Iqra’, Tahfidz, dan jadwal observasi santri
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela konsultan"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message thread */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 bg-[#F8FAFC] dark:bg-[#0F172A]"
        >
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A]'
                    : 'bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] text-[#1B263B] dark:text-slate-100'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 bg-white dark:bg-[#1B263B] border border-[#E2E8F0] dark:border-[#2D3B55] px-4 py-3 text-sm text-[#475569] dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                <span>Menyiapkan rekomendasi program...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-800 dark:text-red-200">
              <p className="font-medium">Layanan konsultasi mengalami kendala</p>
              <p className="text-xs mt-1">{errorMsg}</p>
            </div>
          )}
        </div>

        {/* Quick prompts */}
        <div className="px-4 sm:px-6 py-2.5 bg-white dark:bg-[#1B263B] border-t border-[#E2E8F0] dark:border-[#2D3B55] flex flex-wrap gap-2 shrink-0">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => void sendMessage(q)}
              className="text-left text-xs text-[#1B263B] dark:text-slate-200 bg-slate-100 dark:bg-[#0F172A] hover:bg-slate-200 dark:hover:bg-[#2D3B55] px-3 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-6 py-3 bg-white dark:bg-[#1B263B] border-t border-[#E2E8F0] dark:border-[#2D3B55] flex items-center gap-2 sm:gap-3 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tulis usia anak atau pertanyaan program..."
            className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 text-sm bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1B263B] dark:text-white border border-[#E2E8F0] dark:border-[#2D3B55] focus:outline-none focus:border-[#D4AF37]"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 min-h-[44px] text-xs font-bold uppercase tracking-widest bg-[#1B263B] dark:bg-[#D4AF37] text-white dark:text-[#0F172A] hover:bg-[#D4AF37] hover:text-[#1B263B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Kirim</span>
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* Footer link to WhatsApp */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#F8FAFC] dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#2D3B55] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-slate-300 shrink-0">
          <span>Pendaftaran & jadwal observasi offline</span>
          <a
            href={`https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(
              `Assalamu'alaikum, saya ingin berkonsultasi mengenai pendaftaran santri di ${siteConfig.brandName}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#1B263B] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            <span>WhatsApp {siteConfig.contact.whatsappDisplay}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
