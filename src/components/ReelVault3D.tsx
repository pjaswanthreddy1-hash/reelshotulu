import React, { useMemo, useRef, useState } from 'react';
import {
  Play,
  MapPin,
  Clock,
  X,
  ExternalLink,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
} from 'lucide-react';
import type { ReelItem } from '../types';
import { Tilt3DCard } from './three/Tilt3DCard';
import { ReelPlayer, parseReelMedia } from './ReelPlayer';

interface ReelVault3DProps {
  reels: ReelItem[];
  customCategories?: string[];
  onBookSimilar: (categoryOrTitle: string) => void;
}

export const ReelVault3D: React.FC<ReelVault3DProps> = ({
  reels,
  customCategories,
  onBookSimilar,
}) => {
  const visibleReels = useMemo(() => reels.filter((r) => r.visible), [reels]);
  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    // Respect admin's custom category order first (for categories that have visible reels)
    const activeCats = new Set(visibleReels.map((r) => r.category));
    (customCategories || []).forEach((c) => {
      if (c && activeCats.has(c)) set.add(c);
    });
    visibleReels.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [visibleReels, customCategories]);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [inlinePlayingId, setInlinePlayingId] = useState<string | null>(null);
  const [modalReel, setModalReel] = useState<ReelItem | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    return selectedCategory === 'All'
      ? visibleReels
      : visibleReels.filter((r) => r.category === selectedCategory);
  }, [visibleReels, selectedCategory]);

  const scrollRail = (dir: number) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  if (visibleReels.length === 0) return null;

  return (
    <div className="space-y-8">
      {/* Editorial Filter Tabs on Warm Ivory */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-900/15 pb-3">
        <div className="flex flex-wrap items-center gap-5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setInlinePlayingId(null);
              }}
              className={`relative pb-2 font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase transition cursor-pointer ${
                selectedCategory === cat
                  ? 'text-[#14161D] font-semibold'
                  : 'text-zinc-500 hover:text-[#14161D]'
              }`}
            >
              {cat}
              {selectedCategory === cat && (
                <span className="absolute left-0 right-0 -bottom-[13px] h-[2px] bg-[#D9251A]" />
              )}
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollRail(-1)}
            className="w-9 h-9 border border-zinc-900/20 hover:border-[#D9251A] hover:bg-[#D9251A] hover:text-white flex items-center justify-center text-[#14161D] transition cursor-pointer"
            aria-label="Scroll reels left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail(1)}
            className="w-9 h-9 border border-zinc-900/20 hover:border-[#D9251A] hover:bg-[#D9251A] hover:text-white flex items-center justify-center text-[#14161D] transition cursor-pointer"
            aria-label="Scroll reels right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Touch-Friendly Gallery Filmstrip with INLINE REEL PLAYBACK */}
      <div
        ref={railRef}
        className="flex gap-5 sm:gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scroll-pl-4 -mx-4 px-4 sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: 'thin' }}
      >
        {filtered.map((reel, index) => {
          const isInlinePlaying = inlinePlayingId === reel.id;
          const mediaInfo = parseReelMedia(reel.videoUrl, reel.externalUrl, reel.posterUrl);

          return (
            <div
              key={reel.id}
              className="snap-start shrink-0 w-[80vw] max-w-[320px] sm:w-[300px] md:w-[315px]"
            >
              <Tilt3DCard maxTilt={isInlinePlaying ? 0 : 6} glare={!isInlinePlaying} className="h-full">
                <article className="group relative bg-white border border-zinc-900/15 hover:border-[#D9251A] shadow-[0_14px_38px_rgba(20,22,29,0.08)] hover:shadow-[0_20px_50px_rgba(20,22,29,0.14)] overflow-hidden transition-all">
                  {/* Top Print Header */}
                  <div className="px-3.5 py-2.5 border-b border-zinc-900/10 flex items-center justify-between font-mono-tech text-[10px] text-zinc-600 bg-white">
                    <span>
                      0{index + 1} • {reel.category.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#D9251A] font-semibold">
                        {mediaInfo.type === 'instagram-embed'
                          ? 'IG REEL'
                          : mediaInfo.type === 'youtube-embed'
                            ? 'YT SHORT'
                            : mediaInfo.type === 'direct-video'
                              ? 'HD VIDEO'
                              : reel.views}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setInlinePlayingId(null);
                          setModalReel(reel);
                        }}
                        title="Expand Fullscreen Cinema Player"
                        className="p-1 text-zinc-500 hover:text-[#D9251A] cursor-pointer"
                        aria-label="Expand reel fullscreen"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 9:16 Vertical Cinema Stage — Plays INLINE right inside the card! */}
                  <div className="relative aspect-[9/15] overflow-hidden bg-[#141722]">
                    {isInlinePlaying ? (
                      <>
                        <ReelPlayer reel={reel} autoPlay compact />
                        <button
                          type="button"
                          onClick={() => setInlinePlayingId(null)}
                          className="absolute top-2.5 right-2.5 z-30 w-7 h-7 bg-black/80 hover:bg-[#D9251A] text-white flex items-center justify-center transition cursor-pointer"
                          aria-label="Stop inline playback"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <div
                        onClick={() => setInlinePlayingId(reel.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setInlinePlayingId(reel.id);
                          }
                        }}
                        className="w-full h-full cursor-pointer relative"
                      >
                        {reel.posterUrl ? (
                          <img
                            src={reel.posterUrl}
                            alt={reel.title}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : reel.videoUrl ? (
                          <video
                            src={reel.videoUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Film className="w-10 h-10 text-zinc-500" />
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-[#10131C]/95 via-black/15 to-transparent" />

                        {/* Tap to Play Right Here */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                          <div className="w-14 h-14 rounded-full bg-white/95 group-hover:bg-[#D9251A] text-[#14161D] group-hover:text-white flex items-center justify-center shadow-xl transition duration-300 group-hover:scale-110">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                          <span className="px-2.5 py-0.5 bg-black/65 font-mono-tech text-[9px] uppercase tracking-widest text-white">
                            Play Reel Here
                          </span>
                        </div>

                        <div className="absolute bottom-0 inset-x-0 p-4">
                          <div className="flex items-center gap-2 font-mono-tech text-[10px] text-zinc-200 mb-1.5">
                            <MapPin className="w-3 h-3 text-[#FF5747]" />
                            <span className="truncate">{reel.location}</span>
                            <span>•</span>
                            <Clock className="w-3 h-3" />
                            <span>{reel.duration}</span>
                          </div>
                          <h3 className="font-display text-2xl sm:text-[26px] leading-[1.02] text-white tracking-wide">
                            {reel.title}
                          </h3>
                          <p className="text-xs text-zinc-300 mt-1 line-clamp-2 leading-relaxed">
                            {reel.storySummary}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom Action Bar: Expand Details OR Open Instagram */}
                  <div className="px-3.5 py-2.5 border-t border-zinc-900/10 flex items-center justify-between gap-2 bg-[#FAF8F4]">
                    <button
                      type="button"
                      onClick={() => {
                        setInlinePlayingId(null);
                        setModalReel(reel);
                      }}
                      className="font-mono-tech text-[10px] font-semibold text-[#14161D] hover:text-[#D9251A] uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      Story &amp; Cinema View <ArrowUpRight className="w-3 h-3" />
                    </button>

                    {reel.externalUrl && (
                      <a
                        href={reel.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono-tech text-[10px] font-semibold text-[#D9251A] hover:underline uppercase shrink-0 inline-flex items-center gap-1"
                      >
                        Instagram <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              </Tilt3DCard>
            </div>
          );
        })}
      </div>

      <p className="sm:hidden text-center font-mono-tech text-[10px] text-zinc-500 uppercase tracking-widest">
        ← Swipe to explore reels • Tap any frame to play →
      </p>

      {/* Fullscreen Cinema Screening Modal (Plays Direct MP4, Instagram Reel Embed, YouTube Shorts, or Motion Preview!) */}
      {modalReel && (
        <div
          className="fixed inset-0 z-50 bg-[#10131C]/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setModalReel(null)}
        >
          <div
            className="relative w-full max-w-4xl border border-zinc-900/20 bg-[#FAF8F4] text-[#14161D] overflow-hidden grid grid-cols-1 md:grid-cols-12 my-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalReel(null)}
              className="absolute top-3 right-3 z-30 w-9 h-9 bg-[#141722] hover:bg-[#D9251A] text-white flex items-center justify-center transition cursor-pointer"
              aria-label="Close reel player"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="md:col-span-6 bg-[#141722] aspect-[9/14] md:aspect-auto md:min-h-[540px] max-h-[68vh] md:max-h-[84vh] relative">
              <ReelPlayer reel={modalReel} autoPlay compact={false} />
            </div>

            <div className="md:col-span-6 p-5 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="font-mono-tech text-[10px] text-[#D9251A] font-semibold uppercase tracking-[0.22em] mb-2">
                  {modalReel.category} • {modalReel.views} • {modalReel.duration}
                </div>
                <h3 className="font-display text-3xl sm:text-4xl text-[#14161D] tracking-wide leading-none">
                  {modalReel.title}
                </h3>
                <div className="mt-2 font-mono-tech text-xs text-zinc-600">
                  {modalReel.client} — {modalReel.location}
                </div>

                <div className="mt-6 pt-5 border-t border-zinc-900/10">
                  <div className="font-mono-tech text-[10px] tracking-[0.2em] text-zinc-500 uppercase mb-2">
                    DIRECTOR’S NOTE
                  </div>
                  <p className="text-sm text-zinc-700 leading-relaxed">{modalReel.storySummary}</p>
                </div>

                <div className="mt-5">
                  <div className="font-mono-tech text-[10px] tracking-[0.2em] text-zinc-500 uppercase mb-2">
                    EDIT STYLE
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {modalReel.editTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 bg-white border border-zinc-900/15 font-mono-tech text-[11px] text-zinc-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-7 pt-5 border-t border-zinc-900/10 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const cat = modalReel.category;
                    setModalReel(null);
                    onBookSimilar(cat);
                  }}
                  className="flex-1 py-3 px-4 bg-[#D9251A] hover:bg-[#ef3226] text-white font-mono-tech text-xs uppercase tracking-widest transition cursor-pointer"
                >
                  Book Similar Shoot
                </button>
                {modalReel.externalUrl && (
                  <a
                    href={modalReel.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 px-4 border border-zinc-900/25 hover:border-[#14161D] text-[#14161D] font-mono-tech text-xs uppercase tracking-wider inline-flex items-center gap-1.5 transition"
                  >
                    Open Instagram <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
