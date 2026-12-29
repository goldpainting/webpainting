'use client';

import { useEffect, useMemo, useState } from 'react';
import { ReactGoogleReviews } from 'react-google-reviews';
import {
  FaChevronLeft,
  FaChevronRight,
  FaGoogle,
  FaStar,
} from 'react-icons/fa';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from '~/components/ui/carousel';
import {
  googleRatingValue,
  googleReviewCount,
  googleReviewsHref,
} from '../siteConfig';

type GoogleReview = {
  reviewId: string | null;
  reviewer: {
    profilePhotoUrl: string;
    displayName: string;
    isAnonymous: boolean;
  };
  starRating: number;
  comment: string;
  createTime: string | null;
  updateTime: string | null;
};

type GoogleReviewsCarouselProps = {
  areaName?: string;
  pageSize?: number;
};

type FeaturableWidgetSummaryResponse = {
  success: boolean;
  widget?: {
    gbpLocationSummary?: {
      rating?: number;
      reviewsCount?: number;
    };
  };
  totalReviewCount?: number;
};

const FEATURABLE_WIDGET_ID =
  process.env.NEXT_PUBLIC_FEATURABLE_WIDGET_ID ?? 'example';

function AvatarWithFallback({
  photoUri,
  name,
}: {
  photoUri: string;
  name: string;
}) {
  const [imgError, setImgError] = useState(false);
  const initial = (name?.charAt(0) ?? '?').toUpperCase();

  if (!photoUri || imgError) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1f5fec] text-sm font-bold text-white">
        {initial}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUri}
      alt={name}
      width={40}
      height={40}
      className="h-10 w-10 shrink-0 rounded-full object-cover"
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
    />
  );
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function buildPager(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'gap')[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push('gap');
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push('gap');
  pages.push(total);
  return pages;
}

function chunkReviews(reviews: GoogleReview[], size: number) {
  const pages: GoogleReview[][] = [];

  for (let i = 0; i < reviews.length; i += size) {
    pages.push(reviews.slice(i, i + size));
  }

  return pages;
}

function ReviewCard({ review }: { review: GoogleReview }) {
  const [expanded, setExpanded] = useState(false);
  const text = review.comment || '';
  const isLong = text.length > 220;
  const displayText = expanded || !isLong ? text : `${text.slice(0, 220)}…`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-6 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-1">
          <span className="font-heading text-xl font-black text-[#0c0d0e]">
            {review.starRating}
          </span>
          <span className="ml-1 flex items-center gap-0.5 text-[#f5aa00]">
            {[1, 2, 3, 4, 5].map((star) => (
              <FaStar
                key={star}
                className={`h-3.5 w-3.5 ${
                  star <= review.starRating
                    ? 'text-[#f5aa00]'
                    : 'text-[#d1d5db]'
                }`}
                aria-hidden="true"
              />
            ))}
          </span>
        </div>
        <span className="text-xs text-[#5d646b]">
          {formatDate(review.createTime)}
        </span>
      </div>

      <p className="mt-4 text-sm leading-6 text-[#343b43]">
        {displayText}
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="ml-1 font-semibold text-[#1f5fec] hover:text-[#0c0d0e]"
          >
            {expanded ? 'Less' : 'More'}
          </button>
        )}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <div className="flex min-w-0 items-center gap-3">
          <AvatarWithFallback
            photoUri={review.reviewer.profilePhotoUrl}
            name={review.reviewer.displayName}
          />
          <p className="truncate text-sm font-semibold text-[#0c0d0e]">
            {review.reviewer.displayName}
          </p>
        </div>
        <FaGoogle
          className="h-5 w-5 shrink-0 text-[#4285f4]"
          aria-hidden="true"
        />
      </div>
    </article>
  );
}

function PaginatedReviews({
  reviews,
  pageSize,
}: {
  reviews: GoogleReview[];
  pageSize: number;
}) {
  const [api, setApi] = useState<CarouselApi>();
  const [page, setPage] = useState(1);
  const visibleReviews = useMemo(() => reviews, [reviews]);
  const pages = useMemo(
    () => chunkReviews(visibleReviews, pageSize),
    [pageSize, visibleReviews]
  );

  useEffect(() => {
    if (!api) return;

    const updatePage = () => {
      setPage(api.selectedScrollSnap() + 1);
    };

    updatePage();
    api.on('select', updatePage);
    api.on('reInit', updatePage);

    return () => {
      api.off('select', updatePage);
      api.off('reInit', updatePage);
    };
  }, [api]);

  useEffect(() => {
    if (!api || pages.length <= 1) return;

    const interval = window.setInterval(() => {
      if (api.selectedScrollSnap() >= pages.length - 1) {
        api.scrollTo(0);
        return;
      }

      api.scrollNext();
    }, 4500);

    return () => window.clearInterval(interval);
  }, [api, pages.length]);

  const totalPages = Math.max(1, pages.length);
  const safePage = Math.min(page, totalPages);
  const pagerItems = buildPager(safePage, totalPages);

  if (visibleReviews.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#9aa3b5] bg-[#f8fafc] p-8 text-center text-[#343b43]">
        <FaGoogle
          aria-hidden="true"
          className="mx-auto text-4xl text-[#4285f4]"
        />
        <h3 className="mt-4 font-heading text-2xl font-black text-[#0c0d0e]">
          No reviews available yet
        </h3>
        <a
          href={googleReviewsHref}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex rounded-lg bg-[#0c0d0e] px-5 py-3 font-bold text-white transition hover:bg-[#e4ad42] hover:text-[#0c0d0e]"
        >
          Open Google Reviews
        </a>
      </div>
    );
  }

  return (
    <>
      <Carousel
        setApi={setApi}
        opts={{
          align: 'start',
        }}
        className="w-full"
      >
        <CarouselContent>
          {pages.map((pageReviews, pageIndex) => (
            <CarouselItem key={`review-page-${pageIndex}`}>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {pageReviews.map((review, reviewIndex) => (
                  <ReviewCard
                    key={review.reviewId ?? `${pageIndex}-${reviewIndex}`}
                    review={review}
                  />
                ))}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {totalPages > 1 && (
        <nav
          aria-label="Reviews pagination"
          className="mt-8 flex items-center justify-center gap-1.5 text-sm"
        >
          <button
            type="button"
            onClick={() => {
              api?.scrollPrev();
            }}
            disabled={safePage === 1}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#9aa3b5] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-[#9aa3b5]"
            aria-label="Previous page"
          >
            <FaChevronLeft className="h-4 w-4" />
          </button>

          {pagerItems.map((item, idx) =>
            item === 'gap' ? (
              <span
                key={`gap-${idx}`}
                className="px-1 text-[#9aa3b5] select-none"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => api?.scrollTo(item - 1)}
                aria-current={item === safePage ? 'page' : undefined}
                className={`flex h-9 min-w-9 items-center justify-center rounded-full px-3 font-bold transition ${
                  item === safePage
                    ? 'text-white'
                    : 'text-[#9aa3b5] hover:text-white'
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => {
              api?.scrollNext();
            }}
            disabled={safePage === totalPages}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#9aa3b5] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-[#9aa3b5]"
            aria-label="Next page"
          >
            <FaChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </>
  );
}

function RatingSummary({
  rating,
  reviewCount,
}: {
  rating: number;
  reviewCount: number;
}) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-white/15 bg-white/5 px-6 py-8">
      <div
        aria-hidden="true"
        className="flex justify-center gap-1 text-2xl text-gold-rich"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <FaStar key={star} />
        ))}
      </div>
      <p className="mt-4 font-heading text-4xl font-black text-white sm:text-5xl">
        {rating.toFixed(1)} / 5.0
      </p>
      <p className="mt-3 font-heading text-xl font-bold text-white sm:text-2xl">
        {reviewCount} Google Reviews
      </p>
      <p className="mt-3 text-base font-medium text-balance text-gold-rich sm:text-lg">
        Trusted by Homeowners Across Sarasota & Manatee County
      </p>
      <p className="mt-3 text-sm text-white/70">
        Exceptional Quality. Proven Results.
      </p>
    </div>
  );
}

export default function GoogleReviewsCarousel({
  areaName,
  pageSize = 3,
}: GoogleReviewsCarouselProps) {
  // The typed values show until the live Google Business Profile summary loads.
  const [reviewCount, setReviewCount] = useState(Number(googleReviewCount));
  const [rating, setRating] = useState(Number(googleRatingValue));

  useEffect(() => {
    let ignore = false;

    async function loadReviewSummary() {
      try {
        const response = await fetch(
          `https://featurable.com/api/v2/widgets/${FEATURABLE_WIDGET_ID}`
        );

        if (!response.ok) return;

        const data = (await response.json()) as FeaturableWidgetSummaryResponse;
        const summary = data.widget?.gbpLocationSummary;
        const count = summary?.reviewsCount ?? data.totalReviewCount ?? null;
        const liveRating = summary?.rating;

        if (ignore) return;

        if (typeof count === 'number' && count > 0) {
          setReviewCount(count);
        }

        if (
          typeof liveRating === 'number' &&
          liveRating >= 1 &&
          liveRating <= 5
        ) {
          setRating(liveRating);
        }
      } catch {
        // Keep the typed values if the widget summary is unavailable.
      }
    }

    void loadReviewSummary();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className="bg-[#0c0d0e] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-center gap-8 text-center">
          <h2 className="font-heading text-2xl font-black text-white sm:text-3xl">
            {areaName
              ? `What our clients near ${areaName} say about us`
              : 'What our clients say about us'}
          </h2>

          <RatingSummary rating={rating} reviewCount={reviewCount} />

          <a
            href={googleReviewsHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full max-w-md justify-center rounded-lg bg-gold-rich px-7 py-4 text-base font-black text-ink-rich transition hover:bg-white sm:w-auto sm:text-lg"
          >
            Read Our Google Reviews
          </a>
        </div>

        <div className="relative mt-8">
          <ReactGoogleReviews
            layout="custom"
            featurableId={FEATURABLE_WIDGET_ID}
            widgetVersion="v2"
            errorMessage="Could not load Google reviews. Please try again later."
            loadingMessage="Loading Google reviews..."
            errorClassName="text-center text-[#9aa3b5] py-8"
            loaderClassName="text-center text-[#9aa3b5] py-8"
            loaderLabelClassName="text-[#9aa3b5]"
            renderer={(reviews) => (
              <PaginatedReviews
                reviews={reviews as GoogleReview[]}
                pageSize={pageSize}
              />
            )}
          />
        </div>
      </div>
    </section>
  );
}
