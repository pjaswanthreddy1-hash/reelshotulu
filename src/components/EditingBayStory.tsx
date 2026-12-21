import React, { useEffect, useRef, useState } from 'react';
import {
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Zap,
  Palette,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import type { EditingBayConfig } from '../types';

interface EditingBayStoryProps {
  sampleImageUrl: string;
  editingBay?: EditingBayConfig;
  chapterLabel?: string;
}

const TIMELINE_TRACKS = [
  {
    id: 'video',
    tag: 'V1 • CAPTURE',
    label: '4K 60fps Stabilized Footage',
    color: 'bg-sky-600/80',
    border: 'border-sky-400/60',
    detail:
      'Shot cleanly on stabilized rigs to keep camera motion smooth and retain highlight detail under showroom and stage lighting.',
    segments: [
      { left: '2%', width: '28%', text: 'DETAIL_SHOT.MOV' },
      { left: '32%', width: '34%', text: 'REVEAL_60FPS.MOV' },
      { left: '68%', width: '30%', text: 'HERO_WALK.MOV' },
    ],
  },
  {
    id: 'speed',
    tag: 'FX • PACING',
    label: 'Speed-Ramps & Clean Cuts',
    color: 'bg-[#D9251A]/90',
    border: 'border-[#ff6b57]',
    detail:
      'Smooth speed transitions guide the viewer smoothly from fast establishing motion into crisp slow-motion highlights right on the beat.',
    segments: [
      { left: '22%', width: '18%', text: 'RAMP_IN' },
      { left: '54%', width: '22%', text: 'BEAT_SYNC' },
      { left: '82%', width: '15%', text: 'OUTRO' },
    ],
  },
  {
    id: 'lut',
    tag: 'LUT • COLOR',
    label: 'Balanced Filmic Color Grade',
    color: 'bg-amber-600/80',
    border: 'border-amber-400/60',
    detail:
      'Natural skin tones, rich shadow depth, and clean highlights give vertical reels a cohesive, polished look without over-processing.',
    segments: [{ left: '2%', width: '96%', text: 'REELSHOTULU_CINEMA_GRADE.CUBE' }],
  },
  {
    id: 'audio',
    tag: 'A1 • AUDIO',
    label: 'Music Sync & Subtle Sound Design',
    color: 'bg-emerald-600/80',
    border: 'border-emerald-400/60',
    detail:
      'Thoughtful audio blending — keeping real moments like laughter, rituals, or engine start crisp alongside the music track.',
    segments: [
      { left: '4%', width: '24%', text: 'AMBIENCE.WAV' },
      { left: '30%', width: '18%', text: 'TRANSITION_SFX' },
      { left: '50%', width: '46%', text: 'MAIN_TRACK_MIX.WAV' },
    ],
  },
];

function formatTC(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const frames = Math.floor((seconds % 1) * 24);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export const EditingBayStory: React.FC<EditingBayStoryProps> = ({
  sampleImageUrl,
  editingBay,
  chapterLabel = 'CHAPTER 04',
}) => {
  const [splitPercent, setSplitPercent] = useState(50);
  const [activeTrackId, setActiveTrackId] = useState('speed');
  const [isPlaying, setIsPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoTimecode, setVideoTimecode] = useState('00:00:00');

  const finalVideoRef = useRef<HTMLVideoElement | null>(null);
  const rawVideoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lockedAxis: 'none' | 'x' | 'y';
  }>({ active: false, pointerId: null, startX: 0, startY: 0, lockedAxis: 'none' });

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(95, Math.max(5, Math.round(pct))));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lockedAxis: 'x',
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      updateSplitFromClientX(e.clientX);
    } else {
      // Touch: do not capture immediately so vertical page scrolling stays 100% native
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lockedAxis: 'none',
      };
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    if (st.lockedAxis === 'none') {
      const dx = Math.abs(e.clientX - st.startX);
      const dy = Math.abs(e.clientY - st.startY);
      if (dx < 8 && dy < 8) return;
      if (dx > dy * 1.25) {
        st.lockedAxis = 'x';
      } else {
        st.lockedAxis = 'y';
        st.active = false;
        return;
      }
    }

    if (st.lockedAxis === 'x') {
      updateSplitFromClientX(e.clientX);
    }
  };

  const handleStagePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId === e.pointerId) {
      st.active = false;
      st.pointerId = null;
      st.lockedAxis = 'none';
    }
  };

  const handleKnobPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lockedAxis: 'x',
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const rawVideoSrc = editingBay?.rawVideoUrl?.trim() || '';
  const finalVideoSrc = editingBay?.finalVideoUrl?.trim() || '';
  const hasVideoMode = Boolean(rawVideoSrc || finalVideoSrc);
  const effectiveFinalSrc = finalVideoSrc || rawVideoSrc;
  const effectiveRawSrc = rawVideoSrc || finalVideoSrc;
  const simulateRawOnSingleVideo = Boolean(!rawVideoSrc && finalVideoSrc);

  const activeTrack = TIMELINE_TRACKS.find((t) => t.id === activeTrackId) || TIMELINE_TRACKS[0];

  // Keep both Raw & Final videos strictly frame-locked during play/pause/loop
  useEffect(() => {
    if (!hasVideoMode) return;
    const finalEl = finalVideoRef.current;
    const rawEl = rawVideoRef.current;
    if (!finalEl || !rawEl) return;

    const syncTime = () => {
      if (Math.abs(rawEl.currentTime - finalEl.currentTime) > 0.08) {
        rawEl.currentTime = finalEl.currentTime;
      }
      if (finalEl.duration > 0) {
        setVideoProgress((finalEl.currentTime / finalEl.duration) * 100);
      }
      setVideoTimecode(formatTC(finalEl.currentTime));
    };

    const handleEnded = () => {
      finalEl.currentTime = 0;
      rawEl.currentTime = 0;
      finalEl.play().catch(() => {});
      rawEl.play().catch(() => {});
    };

    finalEl.addEventListener('timeupdate', syncTime);
    finalEl.addEventListener('ended', handleEnded);

    return () => {
      finalEl.removeEventListener('timeupdate', syncTime);
      finalEl.removeEventListener('ended', handleEnded);
    };
  }, [hasVideoMode, effectiveFinalSrc, effectiveRawSrc]);

  useEffect(() => {
    if (!hasVideoMode) return;
    const finalEl = finalVideoRef.current;
    const rawEl = rawVideoRef.current;
    if (!finalEl || !rawEl) return;

    if (isPlaying) {
      rawEl.currentTime = finalEl.currentTime;
      finalEl.play().catch(() => {});
      rawEl.play().catch(() => {});
    } else {
      finalEl.pause();
      rawEl.pause();
    }
  }, [isPlaying, hasVideoMode, effectiveFinalSrc, effectiveRawSrc]);

  const handleRestart = () => {
    const finalEl = finalVideoRef.current;
    const rawEl = rawVideoRef.current;
    if (finalEl && rawEl) {
      finalEl.currentTime = 0;
      rawEl.currentTime = 0;
      setIsPlaying(true);
      finalEl.play().catch(() => {});
      rawEl.play().catch(() => {});
    }
  };

  const titleText = editingBay?.title || 'RAW CAMERA FOOTAGE VS. THE FINAL CUT';
  const subtitleText =
    editingBay?.subtitle ||
    'Slide across the frame to compare ungraded camera footage against our color-graded, beat-synced final export.';
  const poster = editingBay?.posterUrl || sampleImageUrl;

  return (
    <div className="bg-[#141722] text-white border border-white/10 shadow-[0_28px_80px_rgba(20,22,29,0.2)]">
      {/* Top Header */}
      <div className="px-4 sm:px-8 py-6 border-b border-white/10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="font-mono-tech text-[10px] tracking-[0.28em] text-[#FF5747] uppercase mb-2">
            {chapterLabel} • INSIDE THE EDITING SUITE {hasVideoMode ? '• LIVE VIDEO COMPARE' : ''}
          </div>
          <h3 className="font-display text-4xl sm:text-5xl text-white tracking-wide leading-none">
            {titleText.includes('VS.') ? (
              <>
                {titleText.split('VS.')[0]}VS.{' '}
                <span className="text-[#FF5747]">{titleText.split('VS.')[1]}</span>
              </>
            ) : (
              titleText
            )}
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-zinc-300 max-w-md leading-relaxed">{subtitleText}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Live Synchronized Dual-Video Split-Screen (Vertical scroll stays native on phone!) */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerEnd}
          onPointerCancel={handleStagePointerEnd}
          className="lg:col-span-5 relative border-b lg:border-b-0 lg:border-r border-white/10 bg-[#0d0f17] aspect-[9/14] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[480px] select-none overflow-hidden touch-pan-y cursor-ew-resize"
        >
          {hasVideoMode ? (
            <>
              {/* RIGHT / BASE LAYER: FINAL GRADED VIDEO */}
              <video
                ref={finalVideoRef}
                src={effectiveFinalSrc}
                poster={poster}
                autoPlay
                loop
                muted={muted}
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* LEFT / CLIPPED LAYER: RAW VIDEO (clipped live by slider!) */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                <video
                  ref={rawVideoRef}
                  src={effectiveRawSrc}
                  poster={poster}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${
                    simulateRawOnSingleVideo
                      ? 'grayscale-[70%] contrast-[0.75] brightness-[0.88] saturate-[0.45]'
                      : ''
                  }`}
                />
              </div>
            </>
          ) : (
            <>
              {/* IMAGE FALLBACK (until Raw/Final videos are uploaded in Admin) */}
              <img
                src={poster}
                alt="Reelshotulu Final Graded Cut"
                className="absolute inset-0 w-full h-full object-cover contrast-115 saturate-125"
                draggable={false}
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                <img
                  src={poster}
                  alt="Raw Flat Camera Log Footage"
                  className="w-full h-full object-cover grayscale-[70%] contrast-[0.74] brightness-[0.88] saturate-[0.42]"
                  draggable={false}
                />
              </div>
            </>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

          {/* Split Line & Dedicated Touch-Grab Handle (only handle blocks vertical scroll) */}
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-[#D9251A] shadow-[0_0_20px_rgba(217,37,26,1)] z-20 pointer-events-none"
            style={{ left: `${splitPercent}%` }}
          >
            <div
              onPointerDown={handleKnobPointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerEnd}
              onPointerCancel={handleStagePointerEnd}
              role="slider"
              aria-label="Drag handle to compare raw footage and final graded video"
              aria-valuemin={5}
              aria-valuemax={95}
              aria-valuenow={splitPercent}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSplitPercent((p) => Math.max(5, p - 4));
                if (e.key === 'ArrowRight') setSplitPercent((p) => Math.min(95, p + 4));
              }}
              className="pointer-events-auto touch-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[#141722] border-2 border-[#D9251A] flex items-center justify-center shadow-[0_0_24px_rgba(217,37,26,0.75)] cursor-ew-resize"
            >
              <SlidersHorizontal className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Labels */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 px-2.5 py-1 bg-[#141722]/90 border border-white/15 font-mono-tech text-[10px] tracking-widest text-zinc-200 uppercase">
            {hasVideoMode ? 'RAW VIDEO' : 'RAW CLIP'}
          </div>
          <div className="pointer-events-none absolute top-3 right-3 z-10 px-2.5 py-1 bg-[#D9251A] font-mono-tech text-[10px] tracking-widest text-white uppercase">
            FINAL REEL
          </div>

          {/* Bottom Control Strip with dedicated one-thumb slider for phones */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 inset-x-3 z-30 space-y-2 font-mono-tech text-[10px] text-zinc-200 bg-[#141722]/92 border border-white/15 px-3 py-2 backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[9px] text-zinc-400 shrink-0">RAW</span>
              <input
                type="range"
                min={5}
                max={95}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                aria-label="Compare raw clip and final reel"
                className="w-full accent-[#D9251A] h-1.5 cursor-pointer touch-none"
              />
              <span className="text-[9px] text-[#FF6B57] shrink-0">FINAL</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {hasVideoMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="w-6 h-6 bg-[#D9251A] hover:bg-[#ef3226] text-white flex items-center justify-center cursor-pointer"
                      aria-label={isPlaying ? 'Pause comparison videos' : 'Play comparison videos'}
                    >
                      {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-white ml-0.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      className="w-6 h-6 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                      aria-label={muted ? 'Unmute final reel' : 'Mute final reel'}
                    >
                      {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="w-6 h-6 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Restart synced videos"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </>
                )}
                {!hasVideoMode && <span>4K • 60FPS</span>}
              </div>
              <span className="text-zinc-400">DRAG HANDLE OR BAR</span>
              <span>{hasVideoMode ? videoTimecode : 'GRADED'}</span>
            </div>
          </div>
        </div>

        {/* Right: Multi-Track NLE Timeline */}
        <div className="lg:col-span-7 p-4 sm:p-7 flex flex-col justify-between bg-[#191D2A]">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5 mb-4 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="w-8 h-8 bg-[#D9251A] hover:bg-[#ef3226] text-white flex items-center justify-center shrink-0 transition cursor-pointer"
                  aria-label={isPlaying ? 'Pause sequence' : 'Play sequence'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <div className="min-w-0">
                  <div className="font-mono-tech text-[11px] sm:text-xs text-white truncate">
                    REELSHOTULU_TIMELINE_SEQ
                  </div>
                  <div className="font-mono-tech text-[9px] sm:text-[10px] text-zinc-400">
                    TAP ANY TRACK TO SEE WHAT GOES INTO THE EDIT
                  </div>
                </div>
              </div>
              <span className="hidden sm:inline font-mono-tech text-xs text-[#FF6B57]">
                {hasVideoMode ? videoTimecode : '00:00:18'}
              </span>
            </div>

            <div className="flex justify-between font-mono-tech text-[9px] text-zinc-400 mb-2">
              <span>00:00</span>
              <span>00:06 HOOK</span>
              <span>00:14 BEAT</span>
              <span>00:24 HIGHLIGHT</span>
              <span>00:30</span>
            </div>

            <div className="space-y-2.5 relative">
              {TIMELINE_TRACKS.map((track) => {
                const isActive = track.id === activeTrackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setActiveTrackId(track.id)}
                    className={`w-full text-left p-2.5 border transition cursor-pointer ${
                      isActive
                        ? 'bg-white/[0.08] border-[#FF5747]'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono-tech text-[10px] tracking-wider text-white">
                        {track.tag}
                      </span>
                      <span className="text-[11px] text-zinc-300 truncate">{track.label}</span>
                    </div>
                    <div className="relative h-6 bg-[#10131C] border border-white/10 overflow-hidden">
                      {track.segments.map((seg, i) => (
                        <div
                          key={i}
                          style={{ left: seg.left, width: seg.width }}
                          className={`absolute top-0.5 bottom-0.5 ${track.color} border ${track.border} px-1.5 flex items-center overflow-hidden`}
                        >
                          <span className="font-mono-tech text-[8px] sm:text-[9px] text-white font-semibold truncate">
                            {seg.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}

              {/* Live Playhead Synced to Real Video Progress when videos are uploaded */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#FF5747] transition-all duration-150"
                style={{
                  left: hasVideoMode
                    ? `${Math.min(98, Math.max(2, videoProgress))}%`
                    : isPlaying
                      ? '64%'
                      : '35%',
                }}
              />
            </div>
          </div>

          <div className="mt-5 border-l-2 border-[#D9251A] bg-white/[0.05] p-4">
            <div className="flex items-center gap-2 font-mono-tech text-[10px] text-[#FF6B57] uppercase tracking-widest mb-1">
              {activeTrack.id === 'audio' ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : activeTrack.id === 'lut' ? (
                <Palette className="w-3.5 h-3.5" />
              ) : (
                <Zap className="w-3.5 h-3.5" />
              )}
              {activeTrack.label}
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">{activeTrack.detail}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
