'use client';

import Image from 'next/image';
import { useState } from 'react';
import { FaArrowsAltH } from 'react-icons/fa';

const imageFolder = '/home/color-preview/holmes-beach-house';
const imageSizes = '(max-width: 1024px) 100vw, 64rem';

const colors = [
  { name: 'Navy Blue', slug: 'navy-blue', swatch: '#2f3f52' },
  { name: 'Charcoal', slug: 'charcoal', swatch: '#45474a' },
  { name: 'Sage Green', slug: 'sage-green', swatch: '#8d9a83' },
  { name: 'Warm Beige', slug: 'warm-beige', swatch: '#c9c0b1' },
  { name: 'Soft Gray', slug: 'soft-gray', swatch: '#b4b8ba' },
] as const;

/**
 * Compares a house photo with the same photo in another wall color. The "after"
 * pictures are edited copies of the original, so the caption has to keep saying
 * that they are a digital preview and not a finished project.
 */
export function ColorPreviewSlider() {
  const [color, setColor] = useState<(typeof colors)[number]>(colors[0]);
  const [position, setPosition] = useState(35);

  return (
    <figure>
      <div className="relative aspect-[8/5] overflow-hidden rounded-2xl bg-[#1f2124] shadow-[0_22px_55px_rgba(0,0,0,0.35)] select-none">
        <Image
          src={`${imageFolder}-before.jpg`}
          alt="Holmes Beach house with its original aqua siding"
          fill
          sizes={imageSizes}
          className="object-cover"
        />
        <Image
          src={`${imageFolder}-${color.slug}.jpg`}
          alt={`Digital preview of the same house in ${color.name}`}
          fill
          sizes={imageSizes}
          className="object-cover"
          style={{ clipPath: `inset(0 0 0 ${position}%)` }}
        />

        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#0c0d0e]/82 px-3 py-1.5 text-xs font-black tracking-[0.12em] text-white uppercase sm:top-4 sm:left-4">
          Before
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-[#e4ad42] px-3 py-1.5 text-xs font-black tracking-[0.12em] text-[#0c0d0e] uppercase sm:top-4 sm:right-4">
          After
        </span>

        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(event.target.valueAsNumber)}
          aria-label="Compare the house before and after the new color"
          aria-valuetext={`${100 - position}% of the new color showing`}
          className="peer absolute inset-0 z-10 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,0.55)] peer-focus-visible:bg-[#e4ad42] peer-focus-visible:[&>span]:ring-4 peer-focus-visible:[&>span]:ring-[#e4ad42]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg text-[#0c0d0e]">
            <FaArrowsAltH />
          </span>
        </div>
      </div>

      <fieldset className="mt-6">
        <legend className="mx-auto text-center text-sm font-bold text-[#dddddd]">
          Pick a color
        </legend>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:gap-3">
          {colors.map((option) => (
            <label
              key={option.slug}
              className="relative inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-white/25 px-3 py-2 text-sm font-bold text-white transition hover:border-[#e4ad42] has-checked:border-[#e4ad42] has-checked:bg-[#e4ad42] has-checked:text-[#0c0d0e] has-focus-visible:ring-4 has-focus-visible:ring-[#e4ad42]/60"
            >
              <input
                type="radio"
                name="preview-color"
                value={option.slug}
                checked={option.slug === color.slug}
                onChange={() => setColor(option)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="h-6 w-6 rounded-full border border-white/60"
                style={{ backgroundColor: option.swatch }}
              />
              {option.name}
            </label>
          ))}
        </div>
      </fieldset>

      <figcaption className="mx-auto mt-5 max-w-2xl text-center text-sm leading-6 text-[#dddddd]">
        Digital color preview made on a photo of a Holmes Beach home. It is not
        a finished project, and paint can look different on your walls.
      </figcaption>
    </figure>
  );
}
