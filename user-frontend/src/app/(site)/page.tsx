// src/app/(site)/page.tsx
// Storefront home — public, no login. `/` serves this page.
import { HomeView } from "@/views/catalog/HomeView";

export default function HomePage() {
  return <HomeView />;
}
