import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { FaArrowRight, FaCheckCircle } from 'react-icons/fa';

const inlineLinkClassName =
  'font-black text-[#a97a36] underline decoration-[#e4ad42] decoration-2 underline-offset-4 transition hover:text-[#d90000]';

export function InlineBlogLink<T extends string>({
  href,
  children,
}: {
  href: Route<T>;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={inlineLinkClassName}>
      {children}
    </Link>
  );
}

export function ExternalBlogLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={inlineLinkClassName}
    >
      {children}
    </a>
  );
}

export function ArticleHeading({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <h2
      id={id}
      className="scroll-mt-32 font-heading text-3xl font-black text-[#0c0d0e]"
    >
      {children}
    </h2>
  );
}

export function ArticleSubheading({ children }: { children: ReactNode }) {
  return (
    <h3 className="pt-2 font-heading text-2xl font-black text-[#0c0d0e]">
      {children}
    </h3>
  );
}

export function ArticleContents({
  items,
}: {
  items: { id: string; label: string }[];
}) {
  return (
    <nav
      aria-labelledby="article-contents"
      className="border-t-4 border-[#e4ad42] bg-[#f3f3f3] p-5 sm:p-7"
    >
      <h2
        id="article-contents"
        className="font-heading text-2xl font-black text-[#0c0d0e]"
      >
        What&apos;s Inside This Guide?
      </h2>
      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="inline-flex min-h-8 items-center gap-3 font-semibold text-[#1f2124] underline-offset-4 transition hover:text-[#d90000] hover:underline"
            >
              <FaArrowRight
                aria-hidden="true"
                className="shrink-0 text-sm text-[#a97a36]"
              />
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ArticleChecklist({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-3 bg-[#e4ad42] p-5 font-semibold text-[#0c0d0e]"
        >
          <FaCheckCircle aria-hidden="true" className="mt-1 shrink-0" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Data table whose cells wrap, so it fits narrow screens without scrolling. */
export function ArticleTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: string[][];
}) {
  return (
    <div className="overflow-x-auto border border-[#0c0d0e]/12">
      <table className="w-full border-collapse text-left text-sm sm:text-base">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-[#0c0d0e] text-[#e4ad42]">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="px-2 py-3 font-heading font-black sm:px-4"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([rowHeader, ...cells]) => (
            <tr
              key={rowHeader}
              className="border-t border-[#0c0d0e]/12 even:bg-[#f7f7f7]"
            >
              <th
                scope="row"
                className="px-2 py-3 font-bold text-[#0c0d0e] sm:px-4"
              >
                {rowHeader}
              </th>
              {cells.map((cell) => (
                <td key={cell} className="px-2 py-3 sm:px-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const captionClassName =
  'bg-[#0c0d0e] px-4 py-3 text-sm leading-6 font-semibold text-[#dddddd]';

export function ArticlePhoto({
  src,
  alt,
  caption,
  portrait = false,
}: {
  src: string;
  alt: string;
  caption: string;
  portrait?: boolean;
}) {
  return (
    <figure className="flex flex-col">
      <div
        className={`relative w-full overflow-hidden bg-[#0c0d0e] ${
          portrait ? 'aspect-[9/16]' : 'aspect-[3/2]'
        }`}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={
            portrait
              ? '(min-width: 640px) 380px, 100vw'
              : '(min-width: 1024px) 760px, 100vw'
          }
          className="object-cover"
        />
      </div>
      <figcaption className={`grow ${captionClassName}`}>{caption}</figcaption>
    </figure>
  );
}

// `loading` on <video> also defers the poster; React's types do not list it yet.
const lazyMedia = { loading: 'lazy' };

/** Silent 9:16 job-site clip: nothing but the poster loads until play. */
export function ArticleVideo({
  src,
  poster,
  label,
  caption,
}: {
  src: string;
  poster: string;
  label: string;
  caption: string;
}) {
  return (
    <figure className="flex flex-col">
      <video
        aria-label={label}
        controls
        loop
        muted
        playsInline
        preload="none"
        {...lazyMedia}
        width={478}
        height={850}
        poster={poster}
        className="aspect-[9/16] h-auto w-full bg-[#0c0d0e] object-cover"
      >
        <source src={src} type="video/mp4" />
      </video>
      <figcaption className={`grow ${captionClassName}`}>{caption}</figcaption>
    </figure>
  );
}

export function EstimateButton({ children }: { children: ReactNode }) {
  return (
    <Link
      href="/contact-us"
      className="inline-flex items-center justify-center gap-3 rounded-full bg-[#d90000] px-6 py-4 font-bold text-white transition hover:bg-[#0c0d0e]"
    >
      {children}
      <FaArrowRight aria-hidden="true" />
    </Link>
  );
}
