import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  ArrowUpRight,
  Check,
  Star,
  Instagram,
  Youtube,
  Menu,
  X,
} from 'lucide-react';
import type { SiteData } from '../types';
import { HeroCinema3D } from '../components/three/HeroCinema3D';
import { BrandLogo } from '../components/BrandLogo';
import { ServicesStoryboard } from '../components/ServicesStoryboard';
import { ReelVault3D } from '../components/ReelVault3D';
import { EditingBayStory } from '../components/EditingBayStory';
import { DigitalBusinessCard3D } from '../components/DigitalBusinessCard3D';
import { BookingCallSheet } from '../components/BookingCallSheet';

interface CustomerSiteProps {
  data: SiteData;
}

export const CustomerSite: React.FC<CustomerSiteProps> = ({ data }) => {
  const timecodeRef = useRef<HTMLSpanElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [preselectedService, setPreselectedService] = useState('');
  const [slateVisible, setSlateVisible] = useState(true);

  const visibleReels = useMemo(() => data.reels.filter((r) => r.visible), [data.reels]);

  useEffect(() => {
    const timer = setTimeout(() => setSlateVisible(false), 750);
    return () => clearTimeout(timer);
  }, []);

  // Zero-re-render scroll timecode update via direct DOM ref + rAF throttling
  useEffect(() => {
    let ticking = false;
    const updateTimecode = () => {
      ticking = false;
      const el = timecodeRef.current;
      if (!el) return;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / docHeight));
      const totalFrames = Math.floor(progress * 60 * 24);
      const frames = totalFrames % 24;
      const totalSecs = Math.floor(totalFrames / 24);
      const secs = totalSecs % 60;
      const mins = Math.floor(totalSecs / 60);
      el.textContent = `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateTimecode);
      }
    };

    updateTimecode();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookWithService = (serviceName: string) => {
    setPreselectedService(serviceName);
    scrollToSection('chapter-booking');
  };

  const visiblePackages = data.packages.filter((p) => p.visible);
  const visibleTestimonials = data.testimonials.filter((t) => t.visible);
  const stageReels = visibleReels.slice(0, 5);

  // Dynamically compute sequential chapter numbers & navigation from ONLY active/visible sections
  const { chapterLabels, navLinks } = useMemo(() => {
    const showCraft =
      data.sections.showProcess || (data.sections.showPackages && visiblePackages.length > 0);
    const showApplause =
      (data.sections.showTestimonials && visibleTestimonials.length > 0) ||
      data.sections.showDigitalCard;

    const orderedSections: {
      key: string;
      visible: boolean;
      target: string;
      navShort: string;
      navFull: string;
      inTopNav: boolean;
    }[] = [
      {
        key: 'hero',
        visible: data.sections.showHero,
        target: 'top',
        navShort: 'Stage',
        navFull: 'Hero 3D Stage',
        inTopNav: false,
      },
      {
        key: 'reels',
        visible: data.sections.showPortfolio && visibleReels.length > 0,
        target: 'chapter-reels',
        navShort: 'Reels',
        navFull: 'Screening Room (Reels)',
        inTopNav: true,
      },
      {
        key: 'services',
        visible: data.sections.showServices,
        target: 'chapter-services',
        navShort: 'Services',
        navFull: 'Services & Storyboards',
        inTopNav: true,
      },
      {
        key: 'editing',
        visible: data.sections.showEditingBay,
        target: 'chapter-editing',
        navShort: 'Editing Bay',
        navFull: 'Editing & Color Bay',
        inTopNav: true,
      },
      {
        key: 'craft',
        visible: showCraft,
        target: 'chapter-craft',
        navShort: data.sections.showPackages ? 'Plans' : 'Process',
        navFull:
          data.sections.showProcess && data.sections.showPackages
            ? 'Process & Shoot Plans'
            : data.sections.showPackages
              ? 'Shoot Plans'
              : 'How We Work',
        inTopNav: true,
      },
      {
        key: 'applause',
        visible: showApplause,
        target: 'chapter-applause',
        navShort: data.sections.showDigitalCard ? 'Studio Card' : 'Reviews',
        navFull:
          data.sections.showTestimonials && data.sections.showDigitalCard
            ? 'Reviews & 3D Studio Card'
            : data.sections.showDigitalCard
              ? '3D Studio Card'
              : 'Client Feedback',
        inTopNav: true,
      },
      {
        key: 'booking',
        visible: data.sections.showBooking,
        target: 'chapter-booking',
        navShort: 'Book',
        navFull: 'Book a Shoot',
        inTopNav: false,
      },
    ];

    const labels: Record<string, string> = {};
    let chapterNum = 0;
    const links: { code: string; shortLabel: string; fullLabel: string; target: string; inTopNav: boolean }[] = [];
    let navNum = 0;

    for (const sec of orderedSections) {
      if (!sec.visible) continue;
      chapterNum += 1;
      labels[sec.key] = `CHAPTER ${String(chapterNum).padStart(2, '0')}`;
      if (sec.key !== 'hero') {
        navNum += 1;
        links.push({
          code: String(navNum).padStart(2, '0'),
          shortLabel: sec.navShort,
          fullLabel: sec.navFull,
          target: sec.target,
          inTopNav: sec.inTopNav,
        });
      }
    }

    return { chapterLabels: labels, navLinks: links };
  }, [data.sections, visiblePackages.length, visibleTestimonials.length, visibleReels.length]);

  return (
    <div className="relative min-h-screen bg-[#F7F4EE] text-[#14161D] overflow-x-hidden">
      {/* Fast Film Slate Intro */}
      <div
        className={`fixed inset-0 z-[70] bg-[#141722] flex flex-col items-center justify-center px-6 transition-all duration-700 ${
          slateVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-56 h-3.5 bg-[repeating-linear-gradient(-55deg,#f7f4ee_0px,#f7f4ee_12px,#D9251A_12px,#D9251A_24px)] mb-6" />
        <BrandLogo name={data.brand.name} pillars={data.brand.pillars} showPillars size="lg" />
        <div className="mt-5 font-mono-tech text-[10px] tracking-[0.3em] text-zinc-300 uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF4D3B] rec-blink" />
          {data.brand.city} • TAKE 01
        </div>
      </div>

      {/* Top Announcement Ribbon */}
      {data.brand.announcementEnabled && data.brand.announcementText && (
        <div className="relative z-50 bg-[#D9251A] text-white py-1.5 px-4 text-center font-mono-tech text-[9px] sm:text-[10px] tracking-[0.18em] uppercase">
          {data.brand.announcementText}
        </div>
      )}

      {/* Sleek Deep Slate Architectural Header (Solid GPU-friendly composite, zero scroll lag) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#121520]/98 text-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer focus:outline-none shrink-0"
            aria-label="Scroll to top"
          >
            <BrandLogo name={data.brand.name} size="sm" />
          </button>

          <nav className="hidden lg:flex items-center gap-8 font-mono-tech text-[11px] tracking-[0.2em] uppercase text-zinc-300">
            {navLinks
              .filter((item) => item.inTopNav)
              .map((item) => (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => scrollToSection(item.target)}
                  className="hover:text-white transition cursor-pointer"
                >
                  {item.code} {item.shortLabel}
                </button>
              ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden xl:flex items-center gap-2 font-mono-tech text-[11px] text-zinc-400 pr-2 border-r border-white/15">
              <span className="w-2 h-2 rounded-full bg-[#FF4D3B] rec-blink" />
              <span>REC</span>
              <span ref={timecodeRef} className="text-white">00:00:00:00</span>
            </div>

            {data.sections.showBooking && (
              <button
                type="button"
                onClick={() => scrollToSection('chapter-booking')}
                className="px-3.5 sm:px-5 py-2 bg-[#D9251A] hover:bg-[#ef3226] text-white font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.18em] transition cursor-pointer"
              >
                Book Shoot
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="lg:hidden w-9 h-9 border border-white/20 flex items-center justify-center text-white cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Slide-Down Menu (Dynamically synced with visible chapters) */}
        {menuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#141722] px-5 py-6 space-y-1">
            {navLinks.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => scrollToSection(item.target)}
                className="w-full py-3 border-b border-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="font-display text-2xl tracking-wide text-white">{item.fullLabel}</span>
                <span className="font-mono-tech text-xs text-[#FF5747]">{item.code}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* ================= CHAPTER 01: WARM-LIT 3D CINEMA SOUNDSTAGE HERO ================= */}
        {data.sections.showHero && (
          <section className="relative min-h-[calc(100svh-64px)] bg-gradient-to-b from-[#151824] via-[#1B1F2E] to-[#141722] text-white flex flex-col justify-between overflow-hidden">
            {/* Warm ambient studio glow behind the 3D screens */}
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-[#D9251A]/15 blur-[130px]" />
            <div className="pointer-events-none absolute bottom-10 right-10 w-[520px] h-[320px] rounded-full bg-amber-500/12 blur-[120px]" />

            <HeroCinema3D reels={stageReels} />

            {/* Balanced warm-charcoal contrast scrim */}
            <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#141722]/75 via-[#141722]/38 to-[#141722]/92" />

            {/* Subtle Viewfinder Corners */}
            <div className="pointer-events-none hidden sm:block absolute inset-6 z-[2]">
              <span className="absolute top-0 left-0 w-6 h-6 border-t border-l border-white/35" />
              <span className="absolute top-0 right-0 w-6 h-6 border-t border-r border-white/35" />
              <span className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-white/35" />
              <span className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-white/35" />
            </div>

            {/* Top Viewfinder Line */}
            <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-10 pt-6 sm:pt-10 flex items-center justify-between gap-4 font-mono-tech text-[10px] sm:text-[11px] tracking-[0.22em] text-zinc-300 uppercase">
              <span>{data.hero.badge}</span>
              <span className="hidden md:inline text-zinc-200">{data.brand.city} • INDIA</span>
            </div>

            {/* Center Editorial Statement */}
            <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-10 py-10 sm:py-14 text-center flex flex-col items-center">
              <div className="font-mono-tech text-[10px] sm:text-xs tracking-[0.36em] text-[#FF6B57] uppercase mb-3">
                {data.brand.pillars.join('  •  ')}
              </div>

              <h1 className="font-display text-5xl sm:text-7xl md:text-8xl lg:text-[102px] leading-[0.9] tracking-[0.03em] text-white max-w-5xl drop-shadow-[0_8px_32px_rgba(0,0,0,0.65)]">
                {data.hero.headlineLine1}
                <br />
                <span>{data.hero.headlineLine2} </span>
                <span className="text-[#FF4D3B]">{data.hero.headlineAccent}</span>
              </h1>

              <p className="font-script text-2xl sm:text-3xl md:text-4xl text-[#FFB088] mt-3 sm:mt-4 drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
                “{data.brand.tagline}”
              </p>

              <p className="mt-4 text-xs sm:text-sm md:text-base text-zinc-200 max-w-2xl leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                {data.hero.subheadline}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {data.sections.showBooking && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('chapter-booking')}
                    className="px-6 sm:px-8 py-3.5 bg-[#D9251A] hover:bg-[#ef3226] text-white font-mono-tech text-xs uppercase tracking-[0.2em] inline-flex items-center gap-2 shadow-lg transition cursor-pointer"
                  >
                    {data.hero.primaryCta} <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}
                {data.sections.showPortfolio && visibleReels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('chapter-reels')}
                    className="px-6 sm:px-8 py-3.5 bg-white/10 hover:bg-white hover:text-[#14161D] border border-white/35 text-white font-mono-tech text-xs uppercase tracking-[0.2em] inline-flex items-center gap-2 backdrop-blur-md transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> {data.hero.secondaryCta}
                  </button>
                )}
              </div>
            </div>

            {/* Subtle bottom spacer for balanced vertical framing */}
            <div className="relative z-10 h-6 sm:h-10" />
          </section>
        )}

        {/* ================= WARM IVORY STUDIO HIGHLIGHTS BAND ================= */}
        <section className="bg-[#F7F4EE] border-b border-zinc-900/12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-10 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-900/12">
            {data.hero.stats.map((stat) => (
              <div key={stat.id} className="py-6 sm:py-9 px-2 sm:px-8 text-center sm:text-left">
                <div className="font-display text-3xl sm:text-5xl text-[#14161D] leading-none">
                  {stat.value}
                </div>
                <div className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.18em] text-zinc-600 uppercase mt-1.5">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ================= CHAPTER 02: THE SCREENING ROOM (WARM GALLERY IVORY) ================= */}
        {data.sections.showPortfolio && (
          <section id="chapter-reels" className="py-16 sm:py-24 px-4 sm:px-10 bg-[#F7F4EE] border-b border-zinc-900/12">
            <div className="max-w-[1440px] mx-auto space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#D9251A] font-semibold uppercase mb-2">
                    {chapterLabels.reels} • THE SCREENING ROOM
                  </div>
                  <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#14161D] tracking-wide leading-[0.95]">
                    REELS CRAFTED TO <span className="text-[#D9251A]">STAY WITH YOU</span>
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-zinc-600 max-w-md leading-relaxed">
                  Browse our vertical shoots by category — tap any reel to play it right here or open the full cinema breakdown.
                </p>
              </div>

              <ReelVault3D
                reels={data.reels}
                customCategories={data.reelCategories}
                onBookSimilar={(cat) => handleBookWithService(cat)}
              />
            </div>
          </section>
        )}

        {/* ================= CHAPTER 03: SERVICES & STORYBOARDS (SOFT STUDIO LINEN) ================= */}
        {data.sections.showServices && (
          <section id="chapter-services" className="py-16 sm:py-24 px-4 sm:px-10 bg-[#EFEBE2] border-b border-zinc-900/12">
            <div className="max-w-[1440px] mx-auto space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                <div className="lg:col-span-7">
                  <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#D9251A] font-semibold uppercase mb-2">
                    {chapterLabels.services} • OUR SERVICES &amp; STORYBOARDS
                  </div>
                  <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#14161D] tracking-wide leading-[0.95]">
                    EVERY OCCASION HAS A <span className="text-[#D9251A]">STORYBOARD</span>
                  </h2>
                </div>
                <p className="lg:col-span-5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  Select any Event Coverage or Digital Service below to view our 3-step shoot &amp; edit approach and turnaround window.
                </p>
              </div>

              <ServicesStoryboard
                services={data.services}
                onSelectServiceToBook={handleBookWithService}
              />
            </div>
          </section>
        )}

        {/* ================= CHAPTER 04: THE COLOR & EDITING BAY (DIMMED STUDIO SUITE) ================= */}
        {data.sections.showEditingBay && (
          <section id="chapter-editing" className="py-16 sm:py-24 px-4 sm:px-10 bg-[#F7F4EE] border-b border-zinc-900/12">
            <div className="max-w-[1440px] mx-auto">
              <EditingBayStory
                chapterLabel={chapterLabels.editing}
                editingBay={data.editingBay}
                sampleImageUrl={
                  data.editingBay?.posterUrl ||
                  data.reels.find((r) => r.posterUrl.includes('car'))?.posterUrl ||
                  visibleReels[0]?.posterUrl ||
                  '/posters/car-delivery.jpg'
                }
              />
            </div>
          </section>
        )}

        {/* ================= CHAPTER 05: PROCESS & SHOOT PLANS (WARM GALLERY IVORY) ================= */}
        {(data.sections.showProcess || data.sections.showPackages) && (
          <section id="chapter-craft" className="py-16 sm:py-24 px-4 sm:px-10 bg-[#F7F4EE] border-b border-zinc-900/12">
            <div className="max-w-[1440px] mx-auto space-y-20">
              {data.sections.showProcess && (
                <div>
                  <div className="mb-10">
                    <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#D9251A] font-semibold uppercase mb-2">
                      {chapterLabels.craft} • HOW WE WORK
                    </div>
                    <h2 className="font-display text-5xl sm:text-6xl md:text-7xl text-[#14161D] tracking-wide leading-[0.95]">
                      SHOOT • <span className="text-[#D9251A]">EDIT</span> • CREATE
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 border border-zinc-900/15 divide-y md:divide-y-0 md:divide-x divide-zinc-900/15 bg-white shadow-[0_12px_40px_rgba(20,22,29,0.05)]">
                    {data.processChapters.map((chapter) => (
                      <div key={chapter.id} className="p-6 sm:p-8 flex flex-col justify-between">
                        <div>
                          <div className="flex items-baseline justify-between mb-6">
                            <span className="font-display text-6xl sm:text-7xl text-[#D9251A] leading-none">
                              {chapter.number}
                            </span>
                            <span className="font-mono-tech text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
                              {chapter.phase} • {chapter.pillarTitle}
                            </span>
                          </div>
                          <h3 className="font-syne font-bold text-xl text-[#14161D] leading-snug">
                            {chapter.headline}
                          </h3>
                          <p className="text-xs sm:text-sm text-zinc-600 mt-3 leading-relaxed">
                            {chapter.story}
                          </p>
                        </div>

                        <div className="mt-8 pt-5 border-t border-zinc-900/10 space-y-2">
                          <div className="font-mono-tech text-[10px] font-semibold tracking-[0.2em] text-[#14161D] uppercase">
                            {chapter.metricsLabel}
                          </div>
                          <ul className="space-y-1.5">
                            {chapter.gearNotes.map((note) => (
                              <li key={note} className="font-mono-tech text-[11px] text-zinc-600">
                                — {note}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.sections.showPackages && visiblePackages.length > 0 && (
                <div>
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                    <div>
                      <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#D9251A] font-semibold uppercase mb-2">
                        {!data.sections.showProcess ? `${chapterLabels.craft} • ` : ''}SHOOT PLANS
                      </div>
                      <h3 className="font-display text-4xl sm:text-6xl text-[#14161D] tracking-wide leading-none">
                        FLEXIBLE <span className="text-[#D9251A]">PRODUCTION PLANS</span>
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-600 max-w-md">
                      Every event and business shoot is quoted transparently based on location, duration, and reel deliverables.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {visiblePackages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className={`border flex flex-col justify-between transition ${
                          pkg.popular
                            ? 'border-[#141722] bg-[#141722] text-white shadow-[0_24px_60px_rgba(20,22,29,0.2)]'
                            : 'border-zinc-900/15 bg-white text-[#14161D] shadow-[0_10px_30px_rgba(20,22,29,0.05)]'
                        }`}
                      >
                        <div>
                          <div
                            className={`px-6 py-3 border-b flex items-center justify-between font-mono-tech text-[10px] tracking-[0.2em] uppercase ${
                              pkg.popular
                                ? 'bg-[#D9251A] text-white border-[#D9251A]'
                                : 'bg-[#FAF8F4] text-zinc-600 border-zinc-900/10'
                            }`}
                          >
                            <span>{pkg.badge}</span>
                            <span>{pkg.delivery}</span>
                          </div>

                          <div className="p-6 sm:p-7">
                            <h4 className="font-display text-3xl tracking-wide">{pkg.name}</h4>
                            <div className="mt-2 font-display text-4xl sm:text-5xl leading-none">
                              {pkg.price}
                            </div>
                            <p
                              className={`text-xs mt-3 leading-relaxed ${
                                pkg.popular ? 'text-zinc-300' : 'text-zinc-600'
                              }`}
                            >
                              {pkg.subtitle}
                            </p>

                            <ul
                              className={`mt-6 pt-5 border-t space-y-2.5 ${
                                pkg.popular ? 'border-white/12' : 'border-zinc-900/10'
                              }`}
                            >
                              {pkg.features.map((feat, i) => (
                                <li
                                  key={i}
                                  className={`text-xs sm:text-sm flex items-start gap-2.5 ${
                                    pkg.popular ? 'text-zinc-100' : 'text-zinc-700'
                                  }`}
                                >
                                  <Check className="w-4 h-4 text-[#D9251A] shrink-0 mt-0.5" />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="p-6 sm:p-7 pt-0">
                          <button
                            type="button"
                            onClick={() => handleBookWithService(pkg.name)}
                            className={`w-full py-3.5 font-mono-tech text-xs uppercase tracking-[0.2em] transition cursor-pointer ${
                              pkg.popular
                                ? 'bg-[#D9251A] hover:bg-[#ef3226] text-white'
                                : 'border border-zinc-900/25 hover:border-[#14161D] hover:bg-[#14161D] hover:text-white text-[#14161D]'
                            }`}
                          >
                            Inquire for {pkg.name}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ================= CHAPTER 06: CLIENT WORDS & 3D BUSINESS CARD (WARM STUDIO LINEN) ================= */}
        {(data.sections.showTestimonials || data.sections.showDigitalCard) && (
          <section id="chapter-applause" className="py-16 sm:py-24 px-4 sm:px-10 bg-[#EFEBE2] border-b border-zinc-900/12">
            <div className="max-w-[1440px] mx-auto space-y-20">
              {data.sections.showTestimonials && visibleTestimonials.length > 0 && (
                <div>
                  <div className="mb-10">
                    <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#D9251A] font-semibold uppercase mb-2">
                      {chapterLabels.applause} • CLIENT FEEDBACK
                    </div>
                    <h2 className="font-display text-5xl sm:text-6xl text-[#14161D] tracking-wide leading-none">
                      KIND WORDS <span className="text-[#D9251A]">FROM OUR CLIENTS</span>
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 border border-zinc-900/15 divide-y md:divide-y-0 md:divide-x divide-zinc-900/15 bg-white shadow-[0_12px_36px_rgba(20,22,29,0.05)]">
                    {visibleTestimonials.map((t) => (
                      <div key={t.id} className="p-6 sm:p-8 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-5">
                            <div className="flex items-center gap-0.5 text-[#D9251A]">
                              {Array.from({ length: t.rating }).map((_, idx) => (
                                <Star key={idx} className="w-3.5 h-3.5 fill-[#D9251A]" />
                              ))}
                            </div>
                            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-zinc-600 border border-zinc-900/15 bg-[#FAF8F4] px-2 py-0.5">
                              {t.impactBadge}
                            </span>
                          </div>
                          <p className="text-sm sm:text-base text-zinc-700 leading-relaxed italic">
                            “{t.quote}”
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-zinc-900/10">
                          <div className="font-syne font-bold text-[#14161D] text-sm">
                            {t.clientName}
                          </div>
                          <div className="font-mono-tech text-[10px] text-zinc-500 uppercase tracking-wider mt-0.5">
                            {t.eventOrBrand} • {t.location}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.sections.showDigitalCard && (
                <div className="pt-2">
                  <div className="text-center max-w-xl mx-auto mb-8">
                    <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#D9251A] font-semibold uppercase mb-2">
                      {!data.sections.showTestimonials || visibleTestimonials.length === 0
                        ? `${chapterLabels.applause} • `
                        : ''}
                      INTERACTIVE 3D STUDIO CARD
                    </div>
                    <h3 className="font-display text-4xl sm:text-5xl text-[#14161D] tracking-wide">
                      FLIP OUR <span className="text-[#D9251A]">STUDIO CARD</span>
                    </h3>
                  </div>
                  <DigitalBusinessCard3D brand={data.brand} services={data.services} />
                </div>
              )}
            </div>
          </section>
        )}

        {/* ================= CHAPTER 07: CALL SHEET BOOKING (WARM GALLERY IVORY) ================= */}
        {data.sections.showBooking && (
          <section id="chapter-booking" className="py-16 sm:py-24 px-4 sm:px-10 bg-[#F7F4EE]">
            <div className="max-w-[1440px] mx-auto">
              <BookingCallSheet
                brand={data.brand}
                services={data.services}
                packages={data.packages}
                preselectedService={preselectedService}
                chapterLabel={chapterLabels.booking}
              />
            </div>
          </section>
        )}
      </main>

      {/* Deep Cinema Slate Footer */}
      <footer className="relative z-10 bg-[#121520] text-white">
        <div className="h-2 w-full sprocket-strip-crimson opacity-80" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <BrandLogo
              name={data.brand.name}
              pillars={data.brand.pillars}
              showPillars
              size="sm"
              className="md:items-start"
            />
            <p className="font-script text-xl text-[#FF6B57] mt-2">
              {data.brand.businessTagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono-tech text-zinc-300">
            <span>{data.brand.city}</span>
            <span>•</span>
            <span>{data.brand.phones.join(' / ')}</span>
            <span>•</span>
            <span>{data.brand.email}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {data.brand.instagramUrl && (
              <a
                href={data.brand.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 border border-white/20 hover:border-[#D9251A] hover:bg-[#D9251A] flex items-center justify-center text-white transition"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            {data.brand.youtubeUrl && (
              <a
                href={data.brand.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 border border-white/20 hover:border-[#D9251A] hover:bg-[#D9251A] flex items-center justify-center text-white transition"
                aria-label="YouTube"
              >
                <Youtube className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
