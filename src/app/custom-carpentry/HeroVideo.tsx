'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { FaPause, FaPlay } from 'react-icons/fa';

/** Wide screens only, and never for visitors who asked for less motion. */
const MOTION_QUERY =
  '(min-width: 768px) and (prefers-reduced-motion: no-preference)';

type NetworkInformationLike = { saveData?: boolean };

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function canPlayMotion() {
  const { connection } = navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  return (
    window.matchMedia(MOTION_QUERY).matches && connection?.saveData !== true
  );
}

/**
 * Decorative loop built from real project photos. It renders only on the
 * client, after the server-rendered hero photo underneath is already painted,
 * so that photo stays the LCP element and the fallback for phones, reduced
 * motion and Save-Data.
 */
export default function HeroVideo() {
  const enabled = useSyncExternalStore(subscribe, canPlayMotion, () => false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  if (!enabled) return null;

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  }

  return (
    <>
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        width={1600}
        height={1000}
        onPlaying={() => setVisible(true)}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}
      >
        <source src="/carpentry/video/carpentry-hero.webm" type="video/webm" />
        <source src="/carpentry/video/carpentry-hero.mp4" type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={paused ? 'Play background video' : 'Pause background video'}
        className="absolute right-4 bottom-4 z-10 inline-flex size-10 items-center justify-center rounded-md border border-white/30 bg-[#0c0d0e]/70 text-white backdrop-blur-sm transition hover:border-[#e4ad42] hover:text-[#e4ad42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4ad42]"
      >
        {paused ? (
          <FaPlay aria-hidden="true" />
        ) : (
          <FaPause aria-hidden="true" />
        )}
      </button>
    </>
  );
}
