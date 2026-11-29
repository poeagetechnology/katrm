export const site = {
  name: 'KATRM Groups',
  url: 'https://www.katrm.com',
  phoneDisplay: '+91 63857 37678',
  phoneDigits: '916385737678',
  location: 'Erode, Tamil Nadu, India',
  locality: 'Erode',
  region: 'Tamil Nadu',
  country: 'IN',
  foundingYear: '2018',
  ogImage: '/og-image.jpg',
  ogImageAlt: 'Anbu, founder of KATRM Groups, riding his mountain bike',
};

export const socials = [
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61597143444319' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/katrm_com/' },
];

export const pageMeta = {
  '/': {
    title: 'KATRM Groups | Construction, Sports Club & Cycling, Photography',
    description: 'Founded in 2018 by Anbu, KATRM Groups brings together Construction, Sports Club & Cycling, and Photography. Based in Erode, Tamil Nadu.',
  },
  '/construction': {
    title: 'Construction in Erode, Tamil Nadu | KATRM Groups',
    description: 'Residential and commercial construction, labour supply and tenders from KATRM Groups. Indicative range ₹1,900–₹2,600 per sq. ft., with detailed quotations on request.',
  },
  '/sports-club-cycling': {
    title: 'Sports Club & Cycling | KATRM Groups',
    description: 'The Sports Club & Cycling division of KATRM Groups, and founder Anbu’s 16,000 km cycling journey, including 3,672 km from Tawang to Kanyakumari.',
  },
  '/photography': {
    title: 'Photography: Vlogs, Travel & Business Picks | KATRM Groups',
    description: 'Personal vlogs, travel photographs from across India, and picks from KATRM Groups’ own businesses.',
  },
  '/about': {
    title: 'Our Story | KATRM Groups',
    description: 'One group, many journeys. The story of KATRM Groups, founded by Anbu in 2018, and the 16,000 km cycling journey behind it.',
  },
  '/contact': {
    title: 'Contact KATRM Groups | Erode, Tamil Nadu',
    description: 'Contact KATRM Groups about construction, Sports Club & Cycling, photography or a general enquiry. Call +91 63857 37678 or message us on WhatsApp.',
  },
};

export const sitemapPaths = Object.keys(pageMeta);
