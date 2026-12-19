'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import { useRef, useState, useSyncExternalStore } from 'react';
import { FaPause, FaPlay } from 'react-icons/fa';

gsap.registerPlugin(useGSAP);

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const VIDEO_QUERY = '(min-width: 768px)';

/** Seconds a photo stays fully visible, and the length of each crossfade. */
const HOLD = 5.5;
const FADE = 1.6;

/** Slow push-ins and pull-outs from varied anchors, so no two moves repeat. */
const ZOOMS = [
  { origin: '50% 50%', from: 1.02, to: 1.14 },
  { origin: '25% 35%', from: 1.14, to: 1.03 },
  { origin: '75% 40%', from: 1.03, to: 1.15 },
  { origin: '40% 70%', from: 1.15, to: 1.04 },
];

type Mode = 'off' | 'photos' | 'full';
type NetworkInformationLike = { saveData?: boolean };
type Controls = { pause: () => void; resume: () => void };

function subscribe(onChange: () => void) {
  const queries = [MOTION_QUERY, VIDEO_QUERY].map((q) => window.matchMedia(q));
  for (const query of queries) query.addEventListener('change', onChange);
  return () => {
    for (const query of queries) query.removeEventListener('change', onChange);
  };
}

function getMode(): Mode {
  if (!window.matchMedia(MOTION_QUERY).matches) return 'off';
  const { connection } = navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  const videoAllowed =
    window.matchMedia(VIDEO_QUERY).matches && connection?.saveData !== true;
  return videoAllowed ? 'full' : 'photos';
}

/**
 * Decorative background rotation for the hero: real job photos with a slow
 * zoom, then the drone walkthrough on wide screens. It mounts only on the
 * client, over the server-rendered hero photo, so that photo stays the LCP
 * element and the static fallback for reduced motion.
 */
export default function HeroCarousel({ slides }: { slides: string[] }) {
  const mode = useSyncExternalStore(subscribe, getMode, () => 'off' as Mode);
  if (mode === 'off') return null;
  return <Carousel key={mode} slides={slides} withVideo={mode === 'full'} />;
}

function Carousel({
  slides,
  withVideo,
}: {
  slides: string[];
  withVideo: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controls = useRef<Controls | null>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = slides.length + (withVideo ? 1 : 0);

  useGSAP(
    (_context, contextSafe) => {
      if (!root.current || !contextSafe) return;
      const layers = gsap.utils.toArray<HTMLElement>(
        '[data-slide]',
        root.current
      );
      const video = videoRef.current;
      const running = new Set<gsap.core.Timeline>();
      let index = -1;

      const show = contextSafe((target: number) => {
        let next = target % layers.length;
        const isVideo = layers[next]?.dataset.slide === 'video';
        // Skip the drone clip until it can play through without stalling.
        if (isVideo && (!video || video.readyState < 3)) {
          next = (next + 1) % layers.length;
        }

        const layer = layers[next];
        const previous = layers[index];
        if (!layer || layer === previous) return;
        index = next;
        setActive(next);

        const tl = gsap.timeline({ onComplete: () => running.delete(tl) });
        running.add(tl);
        tl.to(layer, { autoAlpha: 1, duration: FADE, ease: 'power1.inOut' }, 0);
        if (previous) {
          tl.to(
            previous,
            { autoAlpha: 0, duration: FADE, ease: 'power1.inOut' },
            0
          );
        }

        if (layer.dataset.slide === 'video' && video) {
          video.currentTime = 0;
          // Autoplay can still be refused (e.g. low-power mode): skip the clip.
          video.play().catch(() => show(next + 1));
          // Crossfade out just before the clip ends; the timeline also keeps
          // the rotation moving if the clip ever stalls.
          tl.call(show, [next + 1], Math.max(video.duration - FADE, HOLD));
          return;
        }

        const zoom = ZOOMS[next % ZOOMS.length] ?? ZOOMS[0];
        tl.fromTo(
          layer.firstElementChild,
          { scale: zoom?.from, transformOrigin: zoom?.origin },
          { scale: zoom?.to, duration: HOLD + FADE * 2, ease: 'none' },
          0
        );
        tl.call(show, [next + 1], HOLD + FADE);
      });

      controls.current = {
        pause: () => {
          for (const tl of running) tl.pause();
          video?.pause();
        },
        resume: () => {
          for (const tl of running) tl.resume();
          if (layers[index]?.dataset.slide === 'video') void video?.play();
        },
      };

      // Backup for the timeline call above: GSAP's ticker freezes in a hidden
      // tab while the clip keeps playing, so move on when it ends. Calling
      // show() for a slide that is already showing does nothing.
      const videoIndex = layers.findIndex((l) => l.dataset.slide === 'video');
      const onEnded = () => show(videoIndex + 1);
      video?.addEventListener('ended', onEnded);

      show(0);

      return () => {
        video?.removeEventListener('ended', onEnded);
        video?.pause();
        controls.current = null;
      };
    },
    { scope: root }
  );

  function togglePlayback() {
    if (paused) controls.current?.resume();
    else controls.current?.pause();
    setPaused(!paused);
  }

  return (
    <div ref={root} className="absolute inset-0 lg:left-[40%]">
      {slides.map((src) => (
        <div
          key={src}
          data-slide="photo"
          className="invisible absolute inset-0 overflow-hidden opacity-0"
        >
          <div className="absolute inset-0 will-change-transform">
            <Image
              src={src}
              alt=""
              fill
              sizes="100vw"
              fetchPriority="low"
              className="object-cover"
            />
          </div>
        </div>
      ))}
      {withVideo ? (
        <div
          data-slide="video"
          className="invisible absolute inset-0 opacity-0"
        >
          <video
            ref={videoRef}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            tabIndex={-1}
            width={1600}
            height={1000}
            className="absolute inset-0 size-full object-cover"
          >
            <source
              src="/carpentry/video/carpentry-hero.webm"
              type="video/webm"
            />
            <source
              src="/carpentry/video/carpentry-hero.mp4"
              type="video/mp4"
            />
          </video>
        </div>
      ) : null}

      <div className="absolute right-4 bottom-4 z-10 flex items-center gap-3">
        <div aria-hidden="true" className="hidden gap-1.5 sm:flex">
          {Array.from({ length: total }, (_, slide) => (
            <span
              key={slide}
              className={`h-1 w-5 rounded-full transition-colors duration-700 ${slide === active ? 'bg-[#e4ad42]' : 'bg-white/35'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={
            paused ? 'Play background slideshow' : 'Pause background slideshow'
          }
          className="inline-flex size-10 items-center justify-center rounded-md border border-white/30 bg-[#0c0d0e]/70 text-white backdrop-blur-sm transition hover:border-[#e4ad42] hover:text-[#e4ad42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4ad42]"
        >
          {paused ? (
            <FaPlay aria-hidden="true" />
          ) : (
            <FaPause aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
