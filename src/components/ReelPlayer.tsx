import React, { useEffect, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, ExternalLink, Film } from 'lucide-react';
import type { ReelItem } from '../types';

export type ParsedMedia =
  | { type: 'direct-video'; src: string }
  | { type: 'instagram-embed'; embedUrl: string; originalUrl: string }
  | { type: 'youtube-embed'; embedUrl: string; originalUrl: string }
  | { type: 'motion-preview'; posterUrl: string; originalUrl: string };

/**
 * Automatically detects direct MP4/WebM/MOV files, Instagram Reels/Posts,
 * and YouTube Shorts/Videos so any link pasted in Admin plays inline!
 */
export function parseReelMedia(videoUrl?: string, externalUrl?: string, posterUrl?: string): ParsedMedia {
  const candidates = [videoUrl, externalUrl].filter((u): u is string => Boolean(u && u.trim()));

  for (const raw of candidates) {
    const url = raw.trim();

    // 1. Direct video file or local /uploads/ path
    if (
      url.startsWith('/uploads/') ||
      /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url) ||
      url.startsWith('data:video/')
    ) {
      return { type: 'direct-video', src: url };
    }

    // 2. Instagram Reel / Reels / Post URL -> Official inline embed
    const igMatch = url.match(/instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i);
    if (igMatch?.[1]) {
      const code = igMatch[1];
      return {
        type: 'instagram-embed',
        embedUrl: `https://www.instagram.com/reel/${code}/embed/`,
        originalUrl: url,
      };
    }

    // 3. YouTube Shorts / Watch / youtu.be URL -> Inline embed
    const ytMatch = url.match(
      /(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
    );
    if (ytMatch?.[1]) {
      const id = ytMatch[1];
      return {
        type: 'youtube-embed',
        embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
        originalUrl: url,
      };
    }
  }

  return {
    type: 'motion-preview',
    posterUrl: posterUrl || '',
    originalUrl: externalUrl || '',
  };
}

interface ReelPlayerProps {
  reel: ReelItem;
  autoPlay?: boolean;
  compact?: boolean;
}

export const ReelPlayer: React.FC<ReelPlayerProps> = ({
  reel,
  autoPlay = true,
  compact = false,
}) => {
  const media = parseReelMedia(reel.videoUrl, reel.externalUrl, reel.posterUrl);
  const [playing, setPlaying] = useState(autoPlay);
  const [muted, setMuted] = useState(compact);
  const [progress, setProgress] = useState(0);

  // Smooth cinema motion preview timer when reel is a sample without an MP4/IG-reel link yet
  useEffect(() => {
    if (media.type !== 'motion-preview' || !playing) return;
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 0.8));
    }, 100);
    return () => clearInterval(interval);
  }, [media.type, playing]);

  if (media.type === 'direct-video') {
    return (
      <div className="relative w-full h-full bg-black flex items-center justify-center">
        <video
          src={media.src}
          poster={reel.posterUrl || undefined}
          autoPlay={autoPlay}
          loop
          muted={muted}
          playsInline
          controls={!compact}
          className="w-full h-full object-cover"
        />
        {compact && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMuted((m) => !m);
            }}
            className="absolute bottom-3 right-3 z-20 w-8 h-8 rounded-full bg-black/75 border border-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label={muted ? 'Unmute video' : 'Mute video'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    );
  }

  if (media.type === 'instagram-embed') {
    return (
      <div className="relative w-full h-full bg-[#10131C] flex flex-col">
        <iframe
          src={media.embedUrl}
          title={reel.title}
          className="w-full h-full border-0 bg-white"
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  if (media.type === 'youtube-embed') {
    return (
      <div className="relative w-full h-full bg-black">
        <iframe
          src={media.embedUrl}
          title={reel.title}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  // Interactive Motion Cinema Preview (for sample reels before owner pastes an Instagram Reel / MP4 link)
  const scale = 1.02 + Math.sin((progress / 100) * Math.PI) * 0.14;
  const panX = Math.sin((progress / 100) * Math.PI * 2) * 3.5;

  return (
    <div
      className="relative w-full h-full bg-[#10131C] overflow-hidden select-none"
      onClick={(e) => {
        if (compact) {
          e.stopPropagation();
          setPlaying((p) => !p);
        }
      }}
    >
      {reel.posterUrl ? (
        <img
          src={reel.posterUrl}
          alt={reel.title}
          style={{
            transform: `scale(${scale.toFixed(3)}) translateX(${panX.toFixed(2)}%)`,
            transition: 'transform 120ms linear',
          }}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Film className="w-12 h-12 text-zinc-600" />
        </div>
      )}

      {/* Subtle cinema letterbox / viewfinder vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/45" />

      {/* Top Playing Indicator */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
        <span className="px-2 py-0.5 bg-black/70 border border-white/20 font-mono-tech text-[9px] text-white uppercase tracking-widest flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full bg-[#FF4D3B] ${playing ? 'rec-blink' : ''}`} />
          {playing ? 'PLAYING PREVIEW' : 'PAUSED'}
        </span>
        <span className="px-2 py-0.5 bg-black/70 font-mono-tech text-[9px] text-zinc-200">
          {reel.duration}
        </span>
      </div>

      {/* Bottom Interactive Playback Scrubber & Controls */}
      <div
        className="absolute bottom-0 inset-x-0 p-3 sm:p-4 z-20 space-y-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scrubber Bar */}
        <div className="w-full h-1 bg-white/25 overflow-hidden">
          <div
            className="h-full bg-[#E82A1E] transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="w-8 h-8 bg-[#D9251A] hover:bg-[#ef3226] text-white flex items-center justify-center transition cursor-pointer"
              aria-label={playing ? 'Pause preview' : 'Play preview'}
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white ml-0.5" />}
            </button>
            <span className="font-mono-tech text-[10px] text-zinc-200">
              {reel.views}
            </span>
          </div>

          {reel.externalUrl && (
            <a
              href={reel.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 bg-white/15 hover:bg-white hover:text-[#14161D] border border-white/25 text-white font-mono-tech text-[9px] uppercase tracking-wider inline-flex items-center gap-1 transition"
            >
              Instagram <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
