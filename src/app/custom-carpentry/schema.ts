import { businessName, siteUrl } from '../siteConfig';

export const carpentryPath = '/custom-carpentry';
const pageUrl = `${siteUrl}${carpentryPath}`;

const carpentryServices = [
  'Custom Fireplace & Media Wall Installation',
  'Wood Accent Walls & Architectural Paneling',
  'Interior Wood Ceiling Installation',
  'Exterior Wood Ceilings, Lanais & Covered Porches',
  'Staircase Wall Molding',
  'Fine Finish Carpentry',
  'Baseboard, Crown Molding & Trim Installation',
  'New Kitchen Cabinet Installation',
  'Custom Built-Ins & Shelving',
  'Wood Painting, Staining & Finishing',
];

// The business node (`/#housepainter`) is emitted site-wide by the root
// layout, so this page only adds its WebPage and Service and points to it.
export function buildCarpentrySchema(input: {
  title: string;
  description: string;
  image: string;
}) {
  const provider = { '@id': `${siteUrl}/#housepainter` };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: input.title,
        description: input.description,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          name: businessName,
          url: siteUrl,
        },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: `${siteUrl}${input.image}`,
        },
        mainEntity: { '@id': `${pageUrl}#service` },
      },
      {
        '@type': 'Service',
        '@id': `${pageUrl}#service`,
        name: 'Custom Carpentry & Fine Finish Carpentry',
        serviceType: 'Custom Carpentry',
        description: input.description,
        url: pageUrl,
        image: `${siteUrl}${input.image}`,
        provider,
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'Sarasota County, FL' },
          { '@type': 'AdministrativeArea', name: 'Manatee County, FL' },
        ],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Custom Carpentry Services',
          itemListElement: carpentryServices.map((name) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name },
          })),
        },
      },
    ],
  };
}
