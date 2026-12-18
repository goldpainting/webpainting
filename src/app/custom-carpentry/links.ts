import { bbbProfileHref, googleReviewsHref } from '../siteConfig';

// Area pages on this site, keyed by the city names used in the carpentry copy.
// A name that contains another one goes first ("Anna Maria Island" before
// "Anna Maria"): LinkedText matches them in this order.
export const cityPageHref: Record<string, string> = {
  Sarasota: '/sarasota',
  Bradenton: '/bradenton',
  'Lakewood Ranch': '/lakewood-ranch',
  'Siesta Key': '/siesta-key',
  'Anna Maria Island': '/ana-maria',
  'Anna Maria': '/ana-maria',
  'Holmes Beach': '/holmes-beach',
  Venice: '/venice',
  Parrish: '/parrish',
  Palmetto: '/palmetto',
  Ellenton: '/ellenton',
};

// The copy asks to link only verified pages. Labels without a known page
// (for example Longboat Key or Bird Key) render as plain text.
const labelHref: Record<string, string> = {
  ...cityPageHref,
  Home: '/',
  'About Us': '/about-us',
  Warranty: '/warranty-service',
  'Contact Us': '#estimate',
  'Free Estimate': '#estimate',
  'Google Reviews': googleReviewsHref,
  BBB: bbbProfileHref,
  'Interior Painting': '/interior-painting',
  'Exterior Painting': '/exterior-painting',
  'Cabinet Painting': '/cabinet-painting',
  'Custom Carpentry': '#top',
  'Fireplace Walls': '#fireplace-media-walls',
  'Accent Walls': '#accent-walls',
  'Cabinet Installation': '#cabinets',
  'Fine Finish Carpentry': '#fine-finish',
  'Fine Carpentry': '#fine-finish',
  Baseboards: '#trim',
  'Wood Staining': '#finishing',
};

export function resolveInterlink(label: string) {
  return labelHref[label];
}

export function isExternalHref(href: string) {
  return href.startsWith('http');
}

// Cities named inside the copy that should become contextual links.
export const linkableCityNames = Object.keys(cityPageHref);
