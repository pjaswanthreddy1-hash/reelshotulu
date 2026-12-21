import React, { useState } from 'react';
import {
  RotateCw,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Zap,
  Handshake,
  Film,
  Scissors,
  BarChart3,
} from 'lucide-react';
import type { BrandConfig, ServiceItem } from '../types';
import { BrandLogo } from './BrandLogo';

interface DigitalBusinessCard3DProps {
  brand: BrandConfig;
  services: ServiceItem[];
}

export const DigitalBusinessCard3D: React.FC<DigitalBusinessCard3DProps> = ({ brand, services }) => {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const eventServices = services.filter((s) => s.visible && s.category === 'event').slice(0, 10);
  const digitalServices = services.filter((s) => s.visible && s.category === 'digital').slice(0, 3);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.innerWidth < 768) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 14, ry: x * 16 });
  };

  const handleMouseLeave = () => setTilt({ rx: 0, ry: 0 });

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <span className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-zinc-600">
          {flipped ? 'BACK — SERVICES LIST' : 'FRONT — STUDIO IDENTITY'}
        </span>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono-tech uppercase tracking-wider border border-zinc-900/20 hover:border-[#D9251A] bg-white text-[#14161D] transition cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#D9251A]" />
          Flip Card
        </button>
      </div>

      <div
        className="perspective-1200 cursor-pointer select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={() => setFlipped((f) => !f)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        aria-label="Flip 3D Reelshotulu digital business card"
      >
        <div
          className="relative w-full aspect-[1.58/1] sm:aspect-[1.72/1] preserve-3d transition-transform duration-700 ease-out"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry + (flipped ? 180 : 0)}deg)`,
          }}
        >
          {/* FRONT FACE — Faithful recreation with BIG centered REELSHOTULU logo */}
          <div className="absolute inset-0 backface-hidden rounded-xl overflow-hidden bg-gradient-to-br from-[#101219] via-[#090a0e] to-[#131829] border border-white/20 shadow-[0_28px_80px_rgba(20,22,29,0.32)] p-4 sm:p-7 flex flex-col justify-between">
            {/* Top-left clapperboard stripes */}
            <div className="pointer-events-none absolute -top-2 -left-4 w-24 sm:w-36 h-9 sm:h-13 -rotate-12 opacity-85 flex gap-1.5 sm:gap-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="w-3 sm:w-4 h-full bg-white/90 skew-x-[-24deg]" />
              ))}
            </div>

            {/* Top-right Dual iPhone Pro Triple-Camera SVG matching the physical card */}
            <div className="pointer-events-none absolute -top-8 -right-8 w-48 h-48 rounded-full bg-sky-500/20 blur-3xl" />
            <svg
              viewBox="0 0 180 155"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="pointer-events-none absolute top-2 right-2 sm:top-3 sm:right-3 w-24 h-20 sm:w-36 sm:h-32 drop-shadow-[0_12px_24px_rgba(0,0,0,0.75)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="darkPhoneBody" x1="18" y1="20" x2="88" y2="145" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#353844" />
                  <stop offset="50%" stopColor="#1b1d24" />
                  <stop offset="100%" stopColor="#0f1015" />
                </linearGradient>
                <linearGradient id="bluePhoneBody" x1="82" y1="12" x2="158" y2="146" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#89c4ff" />
                  <stop offset="35%" stopColor="#3b7cd3" />
                  <stop offset="78%" stopColor="#1e4585" />
                  <stop offset="100%" stopColor="#132952" />
                </linearGradient>
                <linearGradient id="blueEdge" x1="80" y1="10" x2="162" y2="145" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#d4ecff" />
                  <stop offset="50%" stopColor="#69a8ff" />
                  <stop offset="100%" stopColor="#264b8c" />
                </linearGradient>
                <radialGradient id="lensGlass" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#4f8cff" stopOpacity="0.85" />
                  <stop offset="45%" stopColor="#0e1b38" />
                  <stop offset="100%" stopColor="#05070c" />
                </radialGradient>
                <linearGradient id="streakGlow" x1="20" y1="130" x2="170" y2="25" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
                  <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Dynamic blue light streak behind phones */}
              <path d="M10 128 L175 26" stroke="url(#streakGlow)" strokeWidth="6" strokeLinecap="round" />
              <path d="M28 144 L178 52" stroke="url(#streakGlow)" strokeWidth="3" strokeLinecap="round" />

              {/* BACK PHONE — Graphite Black iPhone Pro (angled slightly left) */}
              <g transform="translate(22 24) rotate(-14)">
                {/* Chassis */}
                <rect x="0" y="0" width="66" height="118" rx="13" fill="url(#darkPhoneBody)" stroke="#5b6070" strokeWidth="1.6" />
                {/* Side buttons */}
                <rect x="-2" y="24" width="2" height="10" rx="1" fill="#6b7280" />
                <rect x="-2" y="38" width="2" height="10" rx="1" fill="#6b7280" />
                {/* Square raised camera island */}
                <rect x="7" y="7" width="32" height="33" rx="8" fill="#13151b" stroke="#484d5c" strokeWidth="1.2" />
                {/* Triangular 3-lens iPhone Pro cluster */}
                <circle cx="15.5" cy="15.5" r="6" fill="url(#lensGlass)" stroke="#8b92a6" strokeWidth="1.4" />
                <circle cx="14" cy="14" r="1.4" fill="#93c5fd" fillOpacity="0.85" />
                <circle cx="15.5" cy="31.5" r="6" fill="url(#lensGlass)" stroke="#8b92a6" strokeWidth="1.4" />
                <circle cx="14" cy="30" r="1.4" fill="#93c5fd" fillOpacity="0.85" />
                <circle cx="29.5" cy="23.5" r="6" fill="url(#lensGlass)" stroke="#8b92a6" strokeWidth="1.4" />
                <circle cx="28" cy="22" r="1.4" fill="#93c5fd" fillOpacity="0.85" />
                {/* Flash & LiDAR */}
                <circle cx="29.5" cy="13" r="2.2" fill="#fef3c7" />
                <circle cx="29.5" cy="34" r="2" fill="#0b0d12" stroke="#3f4454" strokeWidth="0.7" />
              </g>

              {/* FRONT PHONE — Metallic Blue iPhone Pro (angled right, hero foreground) */}
              <g transform="translate(88 12) rotate(11)">
                {/* Subtle titanium thickness edge */}
                <rect x="-3" y="1" width="72" height="126" rx="15" fill="#183363" />
                {/* Main metallic glass back */}
                <rect x="0" y="0" width="72" height="126" rx="14" fill="url(#bluePhoneBody)" stroke="url(#blueEdge)" strokeWidth="2" />
                {/* Specular diagonal reflection across glass back */}
                <path d="M12 2 L36 2 L16 124 L4 124 Z" fill="#ffffff" fillOpacity="0.09" />
                {/* Side power button */}
                <rect x="72" y="34" width="2.2" height="16" rx="1" fill="#93c5fd" />
                {/* Square raised iPhone Pro camera plateau */}
                <rect x="7" y="7" width="36" height="37" rx="9" fill="#235199" stroke="#9ecbff" strokeWidth="1.3" />
                {/* Triangular 3-lens iPhone Pro cluster */}
                <circle cx="16.5" cy="16.5" r="6.8" fill="url(#lensGlass)" stroke="#d8ecff" strokeWidth="1.6" />
                <circle cx="14.8" cy="14.8" r="1.7" fill="#ffffff" fillOpacity="0.9" />
                <circle cx="16.5" cy="34.5" r="6.8" fill="url(#lensGlass)" stroke="#d8ecff" strokeWidth="1.6" />
                <circle cx="14.8" cy="32.8" r="1.7" fill="#ffffff" fillOpacity="0.9" />
                <circle cx="32.5" cy="25.5" r="6.8" fill="url(#lensGlass)" stroke="#d8ecff" strokeWidth="1.6" />
                <circle cx="30.8" cy="23.8" r="1.7" fill="#ffffff" fillOpacity="0.9" />
                {/* Flash & LiDAR */}
                <circle cx="32.5" cy="13.8" r="2.5" fill="#fff7d6" />
                <circle cx="32.5" cy="37.2" r="2.2" fill="#091326" stroke="#7cb6ff" strokeWidth="0.7" />
                {/* Subtle centered back-glass studio mark */}
                <circle cx="36" cy="70" r="6.5" fill="#ffffff" fillOpacity="0.16" />
              </g>
            </svg>

            {/* Subtle crimson center aura behind logo */}
            <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-60 h-28 rounded-full bg-[#E82A1E]/18 blur-3xl" />

            {/* BIG Centered Brand Wordmark filling the middle of the card */}
            <div className="relative z-10 flex-1 flex items-center justify-center py-2">
              <div className="sm:hidden">
                <BrandLogo name={brand.name} pillars={brand.pillars} showPillars size="md" />
              </div>
              <div className="hidden sm:block">
                <BrandLogo name={brand.name} pillars={brand.pillars} showPillars size="lg" />
              </div>
            </div>

            {/* Bottom Contact & Tagline Bar */}
            <div className="relative z-10 grid grid-cols-12 gap-2 sm:gap-3 items-end pt-3 border-t border-white/12">
              <div className="col-span-7 space-y-1 text-[9px] sm:text-xs text-zinc-200">
                <div className="flex items-center gap-1.5 font-semibold tracking-wider uppercase">
                  <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#E82A1E] shrink-0" />
                  <span>{brand.city}</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono-tech text-[9px] sm:text-[11px]">
                  <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-zinc-300 shrink-0" />
                  <span className="truncate">{brand.phones.join(' / ')}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-300 text-[9px] sm:text-[11px]">
                  <Mail className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-zinc-300 shrink-0" />
                  <span className="truncate">{brand.email}</span>
                </div>
              </div>

              <div className="col-span-5 border-l border-white/20 pl-2 sm:pl-3 text-right">
                <p className="font-script text-xs sm:text-lg leading-tight text-white">
                  {brand.tagline.split('Into')[0]}
                  {brand.tagline.includes('Into') && (
                    <>
                      <br />
                      <span className="text-[#FF3B28]">Into {brand.tagline.split('Into')[1]}</span>
                    </>
                  )}
                </p>
                <div className="mt-1 h-1 w-full sprocket-strip opacity-55" />
              </div>
            </div>
          </div>

          {/* BACK FACE */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl overflow-hidden bg-gradient-to-br from-[#101219] via-[#090a0e] to-[#1a0b0d] border border-[#E82A1E]/55 shadow-[0_28px_80px_rgba(20,22,29,0.32)] p-3.5 sm:p-6 flex flex-col justify-between">
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 sprocket-strip-crimson opacity-80" />

            <div className="flex items-center justify-center gap-2 sm:gap-3 mt-1">
              <span className="h-[1px] flex-1 bg-white/30" />
              <div className="px-3 py-0.5 border border-[#E82A1E] font-display text-sm sm:text-xl tracking-[0.14em] text-white">
                OUR SERVICES
              </div>
              <span className="h-[1px] flex-1 bg-white/30" />
            </div>

            <div className="grid grid-cols-12 gap-2 sm:gap-3 my-1.5 text-[8px] sm:text-[11px] flex-1 items-center">
              <div className="col-span-4 space-y-0.5 sm:space-y-1">
                <div className="font-display text-[11px] sm:text-sm tracking-wider text-[#E82A1E]">
                  EVENT COVERAGE
                </div>
                {eventServices.slice(0, 6).map((s) => (
                  <div key={s.id} className="text-zinc-200 truncate">
                    • {s.title}
                  </div>
                ))}
              </div>

              <div className="col-span-4 space-y-0.5 sm:space-y-1 border-l border-white/15 pl-2">
                <div className="font-display text-[11px] sm:text-sm tracking-wider text-transparent select-none">
                  .
                </div>
                {eventServices.slice(6, 10).map((s) => (
                  <div key={s.id} className="text-zinc-200 leading-tight line-clamp-2">
                    • {s.title}
                  </div>
                ))}
              </div>

              <div className="col-span-4 space-y-1 border-l border-white/15 pl-2">
                <div className="font-display text-[11px] sm:text-sm tracking-wider text-[#E82A1E]">
                  DIGITAL
                </div>
                {digitalServices.map((s, idx) => (
                  <div key={s.id} className="text-zinc-100 leading-tight flex items-start gap-1">
                    {idx === 0 ? (
                      <Film className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white shrink-0 mt-0.5" />
                    ) : idx === 1 ? (
                      <Scissors className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white shrink-0 mt-0.5" />
                    ) : (
                      <BarChart3 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white shrink-0 mt-0.5" />
                    )}
                    <span className="line-clamp-2">{s.title}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-1.5 border-t border-white/15 flex items-center justify-between gap-2 text-[8px] sm:text-[10px]">
              <div className="flex items-center gap-2 text-zinc-200">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#E82A1E]" /> Creative
                </span>
                <span className="inline-flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#E82A1E]" /> High-Quality
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Handshake className="w-3 h-3 text-[#E82A1E]" /> Reliable
                </span>
              </div>
              <span className="font-script text-[11px] sm:text-base text-[#FF3B28] shrink-0">
                {brand.businessTagline}
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-zinc-600 mt-4 font-mono-tech uppercase tracking-wider">
        Tap or click card to flip front &amp; back
      </p>
    </div>
  );
};
