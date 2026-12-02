// src/lib/catalog.data.ts
// PLACEHOLDER catalog data — serves as the storefront FALLBACK when the
// catalog API is unreachable or not yet seeded (TEAM_AND_SPRINTS rule 3:
// placeholder fallback allowed only while an API is not yet live, clearly
// marked). HomeView and /search render live API data first; these arrays
// (also used by SiteFooter) keep the store browsable meanwhile.
// Do not extend them — delete once the API is live in every environment.

export type CategoryCard = {
  slug: string;
  nameEn: string;
  nameHi: string;
  countEn: string;
  countHi: string;
  icon: "FileText" | "Megaphone" | "CreditCard" | "Package" | "Tags" | "Sparkles" | "Camera";
};

export const CATEGORIES: CategoryCard[] = [
  { slug: "corporate-stationery", nameEn: "Corporate Stationery", nameHi: "कॉर्पोरेट स्टेशनरी", countEn: "Visiting cards, letterheads & more", countHi: "विजिटिंग कार्ड, लेटरहेड और भी", icon: "FileText" },
  { slug: "marketing-materials", nameEn: "Marketing Materials", nameHi: "मार्केटिंग सामग्री", countEn: "Flyers, brochures, posters", countHi: "फ्लायर, ब्रोशर, पोस्टर", icon: "Megaphone" },
  { slug: "corporate-identity", nameEn: "Corporate Identity", nameHi: "कॉर्पोरेट आइडेंटिटी", countEn: "ID cards, lanyards, PVC cards", countHi: "आईडी कार्ड, लैन्यार्ड", icon: "CreditCard" },
  { slug: "packaging", nameEn: "Packaging", nameHi: "पैकेजिंग", countEn: "Boxes, paper bags, labels", countHi: "बॉक्स, पेपर बैग, लेबल", icon: "Package" },
  { slug: "labels-stickers", nameEn: "Labels & Stickers", nameHi: "लेबल और स्टिकर", countEn: "Vinyl, paper, custom shapes", countHi: "विनाइल, पेपर, कस्टम", icon: "Tags" },
  { slug: "custom-printing", nameEn: "Custom Printing", nameHi: "कस्टम प्रिंटिंग", countEn: "Any size, special projects", countHi: "कोई भी साइज़, स्पेशल प्रोजेक्ट", icon: "Sparkles" },
];

export type FeaturedProduct = {
  slug: string;
  nameEn: string;
  nameHi: string;
  fromPrice: number; // INR, exclusive of GST — placeholder pricing
  art: string; // tailwind gradient classes for the placeholder art block
};

export const FEATURED: FeaturedProduct[] = [
  { slug: "visiting-cards", nameEn: "Visiting Cards", nameHi: "विजिटिंग कार्ड", fromPrice: 149, art: "from-brand-tint to-white" },
  { slug: "flyers", nameEn: "A5 Flyers", nameHi: "A5 फ्लायर", fromPrice: 499, art: "from-ek-orange-soft to-white" },
  { slug: "id-cards", nameEn: "ID Cards + Lanyard", nameHi: "आईडी कार्ड + लैन्यार्ड", fromPrice: 99, art: "from-brand-tint via-white to-ek-orange-soft" },
  { slug: "product-boxes", nameEn: "Product Boxes", nameHi: "प्रोडक्ट बॉक्स", fromPrice: 1299, art: "from-ek-orange-soft to-white" },
  { slug: "vinyl-stickers", nameEn: "Vinyl Stickers", nameHi: "विनाइल स्टिकर", fromPrice: 249, art: "from-brand-tint to-white" },
  { slug: "posters", nameEn: "Posters", nameHi: "पोस्टर", fromPrice: 199, art: "from-ek-orange-soft via-white to-brand-tint" },
  { slug: "photo-calendars", nameEn: "Photo Calendar", nameHi: "फोटो कैलेंडर", fromPrice: 399, art: "from-ek-orange-soft to-white" },
  { slug: "packaging-sleeves", nameEn: "Packaging Sleeves", nameHi: "पैकेजिंग स्लीव", fromPrice: 899, art: "from-brand-tint via-white to-ek-orange-soft" },
];

export const formatInr = (amount: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

/** API money is integer paise (SYSTEM_DESIGN_BACKEND §4); formatInr takes rupees. */
export const formatPaise = (paise: number): string => formatInr(paise / 100);

const PRODUCT_ARTWORK: Record<string, string> = {
  "business-card": "/images/products/visiting-cards.svg",
  "visiting-card": "/images/products/visiting-cards.svg",
  "marketing": "/images/products/marketing-print.svg",
  "flyer": "/images/products/marketing-print.svg",
  "brochure": "/images/products/marketing-print.svg",
  "poster": "/images/products/marketing-print.svg",
  "packaging": "/images/products/packaging.svg",
  "box": "/images/products/packaging.svg",
  "sleeve": "/images/products/packaging.svg",
  "sticker": "/images/products/labels-stickers.svg",
  "label": "/images/products/labels-stickers.svg",
  "identity": "/images/products/identity-cards.svg",
  "id-card": "/images/products/identity-cards.svg",
  "lanyard": "/images/products/identity-cards.svg",
};

/** Local EK Print artwork to use when a catalog record has no uploaded image. */
export const artworkForSlug = (slug: string): string | null => {
  const normalizedSlug = slug.toLowerCase();
  const match = Object.entries(PRODUCT_ARTWORK).find(([key]) => normalizedSlug.includes(key));
  return match?.[1] ?? null;
};

// Deterministic brand-token gradients for products without a baseImage.
// Literal class strings so Tailwind's scanner keeps them in the build.
const PRODUCT_GRADIENTS = [
  "from-brand-tint to-white",
  "from-ek-orange-soft to-white",
  "from-brand-tint via-white to-ek-orange-soft",
  "from-ek-orange-soft via-white to-brand-tint",
];

/** Stable pseudo-random gradient for a product slug — no two neighbors share art by accident. */
export const gradientForSlug = (slug: string): string => {
  const sum = Array.from(slug).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return PRODUCT_GRADIENTS[sum % PRODUCT_GRADIENTS.length];
};
