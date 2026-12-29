export const site = {
  name: 'KATRM Groups',
  url: 'https://www.katrm.com',
  phoneDisplay: '+91 63857 37678',
  phoneDigits: '916385737678',
  location: 'Erode, Tamil Nadu, India',
  locality: 'Erode',
  region: 'Tamil Nadu',
  country: 'IN',
  ogImage: '/og-image.jpg',
  ogImageAlt: 'Anbu, founder of KATRM Groups, riding his mountain bike',
};

/*
 * What the site may state as fact. A value of null means the owner has not confirmed it:
 * it is then left out of every page, the search descriptions and the structured data.
 * Fill it in once confirmed and the figure bands and structured data pick it up.
 */
export const facts = {
  founder: 'Anbu',
  foundedYear: null, // e.g. '2018'
  projectsCompleted: null, // e.g. '140+'
  distanceCycledKm: null, // e.g. '16,000'
  pricePerSqFt: '₹1,900–₹2,600',
  // The 2023 ride, as published in Anbu's interview with OMO Bikes.
  ride2023: { totalKm: '11,123', totalDays: '162', tawangKm: '3,672', tawangTime: '22 days 5 hours 50 minutes', saltKm: '437.12' },
};

/** Figures for a stats band: the confirmed ones first, at most four. */
export const figures = (...items) => items.filter((item) => item.value).slice(0, 4);

export const socials = [
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61597143444319' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/katrm_com/' },
];

export const pageMeta = {
  '/': {
    title: 'KATRM Groups | Construction, Sports Club & Cycling, Photography',
    description: 'Founded by Anbu, KATRM Groups brings together Construction, Sports Club & Cycling, and Photography. Based in Erode, Tamil Nadu.',
  },
  '/construction': {
    title: 'Construction in Erode, Tamil Nadu | KATRM Groups',
    description: 'Residential and commercial construction, labour supply and tenders from KATRM Groups. Indicative range ₹1,900–₹2,600 per sq. ft., with detailed quotations on request.',
  },
  '/sports-club-cycling': {
    title: 'Sports Club & Cycling | KATRM Groups',
    description: 'The Sports Club & Cycling division of KATRM Groups, and founder Anbu’s cycling journeys, including 3,672 km from Tawang to Kanyakumari.',
  },
  '/photography': {
    title: 'Photography: Vlogs, Travel & Business Picks | KATRM Groups',
    description: 'Personal vlogs, travel photographs from across India, and picks from KATRM Groups’ own businesses.',
  },
  '/about': {
    title: 'Our Story | KATRM Groups',
    description: 'One group, many journeys. The story of KATRM Groups, founded by Anbu, and the cycling journeys behind it.',
  },
  '/contact': {
    title: 'Contact KATRM Groups | Erode, Tamil Nadu',
    description: 'Contact KATRM Groups about construction, Sports Club & Cycling, photography or a general enquiry. Call +91 63857 37678 or message us on WhatsApp.',
  },
};

export const sitemapPaths = Object.keys(pageMeta);
