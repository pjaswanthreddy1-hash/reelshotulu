import React, { useEffect, useState } from 'react';
import {
  Send,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  CheckCircle2,
  Calendar,
  Loader2,
} from 'lucide-react';
import type { BrandConfig, PackageItem, ServiceItem } from '../types';
import { submitBooking } from '../lib/api';

interface BookingCallSheetProps {
  brand: BrandConfig;
  services: ServiceItem[];
  packages: PackageItem[];
  preselectedService: string;
  chapterLabel?: string;
}

export const BookingCallSheet: React.FC<BookingCallSheetProps> = ({
  brand,
  services,
  packages,
  preselectedService,
  chapterLabel = 'CHAPTER 07',
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState(
    preselectedService || services[0]?.title || 'Reel Shoots & Cinematic Videos'
  );
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('Hyderabad');
  const [budget, setBudget] = useState(
    packages.find((p) => p.popular)?.name || 'Custom Quote'
  );
  const [storyBrief, setStoryBrief] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedService) setServiceType(preselectedService);
  }, [preselectedService]);

  const buildWhatsAppUrl = () => {
    const cleanNum = brand.whatsappNumber.replace(/[^\d]/g, '');
    const text = [
      `Hi ${brand.name}! I'd like to inquire about a shoot.`,
      name ? `Name: ${name}` : null,
      `Service: ${serviceType}`,
      eventDate ? `Date: ${eventDate}` : null,
      location ? `Location: ${location}` : null,
      budget ? `Plan: ${budget}` : null,
      storyBrief ? `Details: ${storyBrief}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(text)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !phone.trim()) {
      setError('Please enter your name and phone number so we can call or WhatsApp you.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitBooking({
        name,
        phone,
        email,
        serviceType,
        eventDate,
        location,
        budget,
        storyBrief,
      });
      setSubmittedId(created.id);
      setName('');
      setPhone('');
      setEmail('');
      setStoryBrief('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try WhatsApp directly!');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleServices = services.filter((s) => s.visible);
  const visiblePackages = packages.filter((p) => p.visible);

  return (
    <div className="border border-zinc-900/15 bg-white shadow-[0_24px_70px_rgba(20,22,29,0.1)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Deep Cinema Slate Studio Desk */}
      <div className="lg:col-span-5 bg-[#141722] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
        <div>
          <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#FF5747] uppercase mb-3">
            {chapterLabel} • BOOKING &amp; INQUIRIES
          </div>
          <h2 className="font-display text-5xl sm:text-6xl text-white leading-[0.95] tracking-wide">
            PLAN YOUR <br />
            <span className="text-[#FF5747]">NEXT SHOOT</span>
          </h2>
          <p className="font-script text-2xl sm:text-3xl text-[#FF6B57] mt-3">{brand.tagline}</p>
          <p className="text-sm text-zinc-300 mt-4 leading-relaxed">
            Share your event date or brand reel idea on the Call Sheet — it lands directly in our Studio Inbox, or message us straight on WhatsApp.
          </p>

          <div className="mt-8 divide-y divide-white/12 border-y border-white/12">
            <div className="py-4 flex items-center gap-3.5">
              <MapPin className="w-4 h-4 text-[#FF5747] shrink-0" />
              <div>
                <div className="font-mono-tech text-[10px] text-zinc-400 uppercase tracking-widest">
                  LOCATION
                </div>
                <div className="text-sm text-white font-medium">
                  {brand.city} &amp; Surrounding Areas
                </div>
              </div>
            </div>

            <div className="py-4 flex items-center gap-3.5">
              <Phone className="w-4 h-4 text-[#FF5747] shrink-0" />
              <div>
                <div className="font-mono-tech text-[10px] text-zinc-400 uppercase tracking-widest">
                  PHONE / WHATSAPP
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-0.5">
                  {brand.phones.map((ph) => (
                    <a
                      key={ph}
                      href={`tel:${ph.replace(/\s+/g, '')}`}
                      className="font-mono-tech text-sm text-white hover:text-[#FF5747] transition"
                    >
                      +91 {ph}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <a href={`mailto:${brand.email}`} className="py-4 flex items-center gap-3.5 group">
              <Mail className="w-4 h-4 text-[#FF5747] shrink-0" />
              <div className="min-w-0">
                <div className="font-mono-tech text-[10px] text-zinc-400 uppercase tracking-widest">
                  EMAIL
                </div>
                <div className="text-sm text-white group-hover:text-[#FF5747] transition truncate">
                  {brand.email}
                </div>
              </div>
            </a>
          </div>
        </div>

        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noreferrer"
          className="mt-8 w-full py-3.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono-tech text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2.5 transition"
        >
          <MessageCircle className="w-4 h-4" />
          Message on WhatsApp
        </a>
      </div>

      {/* Right: Crisp Printed White Paper Production Call Sheet */}
      <div className="lg:col-span-7 flex flex-col bg-white text-[#14161D]">
        <div className="px-6 sm:px-8 py-4 border-b border-zinc-900/10 bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <div className="font-mono-tech text-[10px] tracking-[0.24em] text-[#D9251A] font-semibold uppercase">
              PRODUCTION CALL SHEET
            </div>
            <div className="font-syne font-bold text-[#14161D] text-base sm:text-lg">
              Tell Us About Your Shoot
            </div>
          </div>
          <span className="font-mono-tech text-[10px] text-zinc-600 border border-zinc-900/15 bg-white px-2.5 py-1">
            DIRECT TO STUDIO
          </span>
        </div>

        <div className="p-6 sm:p-8 lg:p-10 flex-1">
          {submittedId ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h4 className="font-display text-4xl text-[#14161D] tracking-wide">
                INQUIRY RECEIVED
              </h4>
              <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
                Reference <span className="font-mono-tech font-semibold text-[#D9251A]">#{submittedId}</span> has been saved to our Studio Inbox. We’ll reach out to you soon!
              </p>
              <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono-tech text-xs uppercase tracking-wider inline-flex items-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="px-5 py-2.5 border border-zinc-900/20 hover:border-[#14161D] text-[#14161D] font-mono-tech text-xs uppercase tracking-wider cursor-pointer transition"
                >
                  Send Another Inquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] placeholder:text-zinc-400 transition"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] placeholder:text-zinc-400 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                    Service / Occasion
                  </label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] transition"
                  >
                    {visibleServices.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                    <option value="Custom Reel Production">Custom Reel Production</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                    Shoot Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] transition"
                    />
                    <Calendar className="pointer-events-none w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                    Venue / Area
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Area or venue in Hyderabad"
                    className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] placeholder:text-zinc-400 transition"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                    Plan / Package
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] transition"
                  >
                    {visiblePackages.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                    <option value="Custom Quote">Custom Quote</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] placeholder:text-zinc-400 transition"
                />
              </div>

              <div>
                <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-600 mb-1.5">
                  Shoot Details / Brief
                </label>
                <textarea
                  rows={3}
                  value={storyBrief}
                  onChange={(e) => setStoryBrief(e.target.value)}
                  placeholder="Share timings, occasion details, or the style of reel you have in mind..."
                  className="w-full bg-[#FAF8F4] border border-zinc-900/15 focus:border-[#D9251A] focus:bg-white outline-none px-4 py-3 text-sm text-[#14161D] placeholder:text-zinc-400 transition resize-none"
                />
              </div>

              {error && (
                <div className="border border-red-500/40 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 bg-[#D9251A] hover:bg-[#ef3226] disabled:opacity-60 text-white font-mono-tech text-xs uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending Inquiry...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Submit Call Sheet
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
