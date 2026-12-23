import type { Route } from 'next';

type InterlinkCard = { href: Route; title: string; image: string; alt: string };

export const areaInterlinkCards: InterlinkCard[] = [
  {
    href: '/bradenton',
    title: 'Bradenton',
    image: '/bradenton/luxury-exterior-painting-bradenton-02.webp',
    alt: 'Luxury exterior painting project in Bradenton',
  },
  {
    href: '/parrish',
    title: 'Parrish',
    image: '/parrish/house-exterior-painting-parrish.webp',
    alt: 'Exterior painting project in Parrish',
  },
  {
    href: '/ellenton',
    title: 'Ellenton',
    image: '/ellenton/professional-exterior-painter-ellenton.webp',
    alt: 'Professional exterior painting in Ellenton',
  },
  {
    href: '/lakewood-ranch',
    title: 'Lakewood Ranch',
    image: '/LakewoodRanch/house-exterior-painting-lakewood-ranch.webp',
    alt: 'Exterior house painting in Lakewood Ranch',
  },
  {
    href: '/ana-maria',
    title: 'Anna Maria Island',
    image: '/anamaria/luxury-exterior-painting-anna-maria-02.webp',
    alt: 'Luxury exterior painting in Anna Maria Island',
  },
  {
    href: '/holmes-beach',
    title: 'Holmes Beach',
    image: '/holmesbeach/exterior-house-painting-holmes-beach-01.webp',
    alt: 'Exterior house painting in Holmes Beach',
  },
  {
    href: '/sarasota',
    title: 'Sarasota',
    image: '/sarasota/house-exterior-painting-sarasota.webp',
    alt: 'Exterior painting project in Sarasota',
  },
  {
    href: '/siesta-key',
    title: 'Siesta Key',
    image: '/siesta/siesta-exterior-home.webp',
    alt: 'Exterior painting project in Siesta Key',
  },
  {
    href: '/venice',
    title: 'Venice',
    image: '/venice/exterior-painting-venice.webp',
    alt: 'Exterior painting project in Venice',
  },
  {
    href: '/palmetto',
    title: 'Palmetto',
    image: '/palmeto/house-exterior-painting-palmetto.webp',
    alt: 'Exterior house painting in Palmetto',
  },
];

export const serviceInterlinkCards: InterlinkCard[] = [
  {
    href: '/interior-painting',
    title: 'Interior Painting',
    image: '/home/interior-house-painting-anna-maria-.webp',
    alt: 'Interior painting project by Gold Lion Painting Inc',
  },
  {
    href: '/exterior-painting',
    title: 'Exterior Painting',
    image: '/home/luxury-exterior-painting-anna-maria.webp',
    alt: 'Exterior house painting project by Gold Lion Painting Inc',
  },
  {
    href: '/cabinet-painting',
    title: 'Cabinet Painting',
    image: '/home/kitchen-cabinet-painting.webp',
    alt: 'Kitchen cabinet painting project by Gold Lion Painting Inc',
  },
];
