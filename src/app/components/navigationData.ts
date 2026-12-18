import type { Route } from 'next';

type NavLink = { href: Route; label: string };

export const serviceLinks: NavLink[] = [
  { href: '/interior-painting', label: 'Interior Painting' },
  { href: '/exterior-painting', label: 'Exterior Painting' },
  { href: '/cabinet-painting', label: 'Cabinet Painting' },
  { href: '/custom-carpentry', label: 'Custom Carpentry' },
];

export const areaLinks: NavLink[] = [
  { href: '/bradenton', label: 'Bradenton' },
  { href: '/parrish', label: 'Parrish' },
  { href: '/ellenton', label: 'Ellenton' },
  { href: '/lakewood-ranch', label: 'Lakewood Ranch' },
  { href: '/ana-maria', label: 'Anna Maria Island' },
  { href: '/holmes-beach', label: 'Holmes Beach' },
  { href: '/sarasota', label: 'Sarasota' },
  { href: '/siesta-key', label: 'Siesta Key' },
  { href: '/venice', label: 'Venice' },
  { href: '/palmetto', label: 'Palmetto' },
];

export const serviceAreaNames = [
  'Bradenton',
  'Parrish',
  'Ellenton',
  'Lakewood Ranch',
  'Anna Maria Island',
  'Holmes Beach',
  'Sarasota',
  'Siesta Key',
  'Venice',
  'Palmetto',
];

export const companyLinks: NavLink[] = [
  { href: '/about-us', label: 'About Us' },
  { href: '/blog', label: 'Blog' },
  { href: '/warranty-service', label: 'Warranty' },
];

export const contactLinks: NavLink[] = [
  { href: '/contact-us', label: 'Contact Us' },
  { href: '/color-consultation', label: 'Color Consultation' },
];
