import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useLanguage } from '@/context/languageContext';
import Card from '@/components/ui/card';
import Input, { Textarea } from '@/components/ui/input';
import Button from '@/components/ui/button';
import Badge from '@/components/ui/badge';

export default function ContactPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  }>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (name.trim().length < 2) {
      nextErrors.name = isEn ? 'Full name is required.' : 'Nama lengkap wajib diisi.';
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = isEn ? 'Enter a valid email address.' : 'Masukkan alamat email yang valid.';
    }
    if (subject.trim().length < 3) {
      nextErrors.subject = isEn ? 'Subject is required.' : 'Subjek pesan wajib diisi.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = isEn ? 'Message must be at least 10 characters.' : 'Pesan minimal 10 karakter.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitted(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-[28px]">
      <div className="space-y-2.5">
        <Badge variant="primary">{isEn ? 'Information Desk' : 'Layanan Informasi'}</Badge>
        <h1 className="font-display text-[30px] sm:text-[38px] font-semibold text-[var(--ink)] leading-tight tracking-[-0.025em]">
          {isEn ? 'Contact & Library Location' : 'Kontak & Lokasi Perpustakaan'}
        </h1>
        <p className="text-[16px] text-[var(--ink-secondary)]">
          {isEn
            ? 'Reach our librarian team for membership inquiries, book availability, or borrowing assistance.'
            : 'Hubungi tim pustakawan untuk pertanyaan seputar keanggotaan, ketersediaan koleksi, atau kendala peminjaman.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-start">
        <div className="lg:col-span-5 space-y-[14px]">
          <Card surface="subtle" className="p-[24px] space-y-[18px]">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[var(--accent-link)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-[15px] font-semibold text-[var(--ink)]">
                  {isEn ? 'Address' : 'Alamat Lengkap'}
                </h2>
                <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
                  Jl. Ganesha No. 24, Kel. Lebak Siliwangi, Kec. Coblong, Kota Bandung, Jawa Barat 40132
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[var(--accent-link)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-[15px] font-semibold text-[var(--ink)]">
                  {isEn ? 'Phone' : 'Telepon'}
                </h2>
                <p className="mt-1 font-mono text-[14px] text-[var(--ink-muted)]">(022) 250-4189</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[var(--accent-link)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-[15px] font-semibold text-[var(--ink)]">
                  {isEn ? 'Official Email' : 'Email Resmi'}
                </h2>
                <p className="mt-1 text-[14px] text-[var(--ink-muted)]">layanan@pustakaflow.id</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[var(--accent-link)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-[15px] font-semibold text-[var(--ink)]">
                  {isEn ? 'Service Hours' : 'Jam Layanan'}
                </h2>
                <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
                  {isEn ? 'Mon - Fri: 08:00 - 17:00 WIB' : 'Senin - Jumat: 08.00 - 17.00 WIB'}
                  <br />
                  {isEn ? 'Sat: 09:00 - 14:00 WIB' : 'Sabtu: 09.00 - 14.00 WIB'}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Card surface="white" className="lg:col-span-7 p-[26px] space-y-[18px]">
          <h2 className="font-display text-[20px] font-semibold text-[var(--ink)]">
            {isEn ? 'Send a Message to the Librarian' : 'Kirim Pesan ke Pustakawan'}
          </h2>

          {submitted && (
            <div
              role="status"
              className="p-[14px] rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-[13px] font-medium text-[var(--status-success-text)] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {isEn
                  ? 'Message sent. Our librarian team will respond via email during operating hours.'
                  : 'Pesan Anda telah terkirim. Tim pustakawan akan menanggapi melalui email pada jam operasional berikutnya.'}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-[16px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
              <Input
                label={isEn ? 'Full Name' : 'Nama Lengkap'}
                placeholder={isEn ? 'Enter your name' : 'Masukkan nama Anda'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
              />
              <Input
                label={isEn ? 'Email Address' : 'Alamat Email'}
                type="email"
                placeholder="nama@email.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
              />
            </div>
            <Input
              label={isEn ? 'Subject' : 'Subjek'}
              placeholder={isEn ? 'Example: Book availability inquiry' : 'Contoh: Pertanyaan ketersediaan koleksi'}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              error={errors.subject}
            />
            <Textarea
              label={isEn ? 'Message' : 'Isi Pesan'}
              placeholder={isEn ? 'Write your question here...' : 'Tuliskan pertanyaan atau kebutuhan Anda...'}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              error={errors.message}
            />
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Send className="w-4 h-4" aria-hidden="true" />
              {isEn ? 'Send Message' : 'Kirim Pesan'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
