import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Clock, ChevronDown } from 'lucide-react';
import type { ServiceItem } from '../types';

interface ServicesStoryboardProps {
  services: ServiceItem[];
  onSelectServiceToBook: (serviceTitle: string) => void;
}

export const ServicesStoryboard: React.FC<ServicesStoryboardProps> = ({
  services,
  onSelectServiceToBook,
}) => {
  const visibleServices = useMemo(() => services.filter((s) => s.visible), [services]);
  const [tab, setTab] = useState<'all' | 'event' | 'digital'>('all');
  const [selectedId, setSelectedId] = useState<string>(visibleServices[0]?.id || '');

  const displayed = useMemo(() => {
    if (tab === 'all') return visibleServices;
    return visibleServices.filter((s) => s.category === tab);
  }, [visibleServices, tab]);

  const activeService =
    visibleServices.find((s) => s.id === selectedId) || displayed[0] || visibleServices[0];

  if (!activeService) return null;

  return (
    <div className="space-y-8">
      {/* Editorial Underline Tabs */}
      <div className="flex flex-wrap items-center gap-6 border-b border-zinc-900/15 pb-3">
        {(
          [
            { id: 'all', label: `ALL SERVICES (${visibleServices.length})` },
            {
              id: 'event',
              label: `EVENT COVERAGE (${visibleServices.filter((s) => s.category === 'event').length})`,
            },
            {
              id: 'digital',
              label: `DIGITAL SERVICES (${visibleServices.filter((s) => s.category === 'digital').length})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`relative pb-2 font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase transition cursor-pointer ${
              tab === item.id
                ? 'text-[#14161D] font-semibold'
                : 'text-zinc-500 hover:text-[#14161D]'
            }`}
          >
            {item.label}
            {tab === item.id && (
              <span className="absolute left-0 right-0 -bottom-[13px] h-[2px] bg-[#D9251A]" />
            )}
          </button>
        ))}
      </div>

      {/* Warm Editorial Shot List (Left) + Contrasting Deep Slate Director's Clapperboard (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 divide-y divide-zinc-900/12 border-y border-zinc-900/15 bg-white/75">
          {displayed.map((service, idx) => {
            const isSelected = service.id === activeService.id;
            return (
              <div key={service.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(service.id)}
                  onMouseEnter={() => setSelectedId(service.id)}
                  className={`w-full text-left py-4 sm:py-5 px-3 sm:px-5 flex items-center justify-between gap-4 transition-colors cursor-pointer group ${
                    isSelected ? 'bg-white shadow-sm' : 'hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-baseline gap-3 sm:gap-5 min-w-0">
                    <span
                      className={`font-mono-tech text-[11px] tracking-widest shrink-0 font-semibold transition ${
                        isSelected ? 'text-[#D9251A]' : 'text-zinc-400'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3
                          className={`font-display text-2xl sm:text-3xl tracking-wide leading-none transition ${
                            isSelected
                              ? 'text-[#14161D] translate-x-1'
                              : 'text-zinc-700 group-hover:text-[#14161D]'
                          }`}
                        >
                          {service.title}
                        </h3>
                        <span className="font-mono-tech text-[9px] tracking-[0.16em] uppercase px-1.5 py-0.5 border border-zinc-900/15 text-zinc-600 bg-[#F7F4EE]">
                          {service.category === 'digital' ? 'DIGITAL' : 'EVENT'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 mt-1.5 line-clamp-1 hidden sm:block">
                        {service.shortDesc}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                    <div className="text-right">
                      <div className="font-mono-tech text-[11px] sm:text-xs font-semibold text-[#14161D]">
                        {service.turnaround}
                      </div>
                      <div className="font-mono-tech text-[10px] text-zinc-500 hidden sm:block">
                        {service.startingPrice}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-500 lg:hidden transition-transform ${
                        isSelected ? 'rotate-180 text-[#D9251A]' : ''
                      }`}
                    />
                    <ArrowUpRight
                      className={`w-4 h-4 hidden lg:block transition ${
                        isSelected
                          ? 'text-[#D9251A] translate-x-0.5 -translate-y-0.5'
                          : 'text-zinc-400'
                      }`}
                    />
                  </div>
                </button>

                {/* Mobile & iPad Portrait Inline Storyboard Accordion */}
                {isSelected && (
                  <div className="lg:hidden bg-[#141722] text-white px-4 py-5 space-y-4">
                    <p className="text-sm text-zinc-100 italic border-l-2 border-[#D9251A] pl-3">
                      “{service.storyHook}”
                    </p>
                    <div className="space-y-2.5">
                      {service.storyBeats.map((beat, bIdx) => (
                        <div key={bIdx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                          <span className="font-mono-tech text-[#FF5747] font-bold shrink-0">
                            0{bIdx + 1}/
                          </span>
                          <span>{beat}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                      <span className="font-mono-tech text-[11px] text-zinc-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FF5747]" /> {service.turnaround}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectServiceToBook(service.title)}
                        className="px-4 py-2 bg-[#D9251A] text-white text-xs font-mono-tech uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Inquire <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop & iPad Landscape Contrasting Deep Slate Director's Clapperboard */}
        <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-[#141722] text-white shadow-[0_24px_70px_rgba(20,22,29,0.22)]">
            <div className="h-3.5 w-full bg-[repeating-linear-gradient(-55deg,#f7f4ee_0px,#f7f4ee_12px,#141722_12px,#141722_24px)] border-b border-white/20" />

            <div className="p-7 space-y-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/12">
                <div>
                  <div className="font-mono-tech text-[10px] tracking-[0.24em] text-[#FF5747] uppercase">
                    DIRECTOR’S STORYBOARD • {activeService.category === 'digital' ? 'DIGITAL STUDIO' : 'EVENT COVERAGE'}
                  </div>
                  <h3 className="font-display text-4xl text-white tracking-wide leading-none mt-2">
                    {activeService.title}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-tech text-[9px] text-zinc-400 uppercase tracking-widest">
                    PRICING
                  </div>
                  <div className="font-display text-2xl text-white leading-none mt-1">
                    {activeService.startingPrice}
                  </div>
                </div>
              </div>

              <p className="text-base text-zinc-100 leading-relaxed italic border-l-2 border-[#D9251A] pl-4">
                “{activeService.storyHook}”
              </p>

              <div className="space-y-3">
                <div className="font-mono-tech text-[10px] tracking-[0.24em] text-zinc-400 uppercase">
                  HOW WE SHOOT &amp; EDIT THIS
                </div>
                {activeService.storyBeats.map((beat, i) => (
                  <div
                    key={i}
                    className="border border-white/12 bg-white/[0.04] p-3.5 flex items-start gap-3"
                  >
                    <span className="font-mono-tech text-xs text-[#FF5747] font-bold shrink-0">
                      0{i + 1}
                    </span>
                    <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">{beat}</p>
                  </div>
                ))}
              </div>

              <div className="pt-5 border-t border-white/12 flex items-center justify-between gap-4">
                <div className="font-mono-tech text-xs text-zinc-300 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#FF5747]" />
                  <span>Turnaround: {activeService.turnaround}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectServiceToBook(activeService.title)}
                  className="px-5 py-3 bg-[#D9251A] hover:bg-[#ef3226] text-white font-mono-tech text-xs uppercase tracking-widest inline-flex items-center gap-2 transition cursor-pointer"
                >
                  Book This <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
