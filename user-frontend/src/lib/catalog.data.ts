// src/lib/catalog.data.ts
// PLACEHOLDER catalog data for the storefront until the Phase 1 catalog API
// (categories / products / variants) is live. Swap these arrays for
// services/catalog.service.ts responses — do not extend them.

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
