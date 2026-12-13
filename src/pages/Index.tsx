import { useMemo, useState } from "react";
import type { CategoryFilter, Product } from "@/types/store";
import { useProducts } from "@/hooks/useStore";
import { AnnouncementBar } from "@/components/store/AnnouncementBar";
import { Header } from "@/components/store/Header";
import { Hero } from "@/components/store/Hero";
import { BadgeShowcase } from "@/components/store/BadgeShowcase";
import { HomeBanner, Ticker } from "@/components/store/HomeBanner";
import { VideosAbout } from "@/components/store/VideosAbout";
import { ProductGrid } from "@/components/store/ProductGrid";
import { ProductDetailsDialog } from "@/components/store/ProductDetailsDialog";
import { Footer } from "@/components/store/Footer";
import { PolicyDialog, type PolicyKey } from "@/components/store/PolicyDialog";
import { CheckoutDrawer } from "@/components/store/CheckoutDrawer";
import { OrderReceipt } from "@/components/store/OrderReceipt";
import { TrackOrderDialog } from "@/components/store/TrackOrderDialog";
import { SupportDrawer } from "@/components/store/SupportDrawer";
import { FloatingWhatsApp } from "@/components/store/FloatingWhatsApp";

export default function Index() {
  const { data: products = [], isLoading } = useProducts();
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [query, setQuery] = useState("");
  const [details, setDetails] = useState<Product | null>(null);
  const [policy, setPolicy] = useState<PolicyKey | null>(null);
  const [trackOpen, setTrackOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return [p.name, p.category, p.short_description, p.description, p.hindi_tagline, ...p.ingredients].join(" ").toLowerCase().includes(q);
    });
    // Featured first on the "All" view, sold-out last
    return [...list].sort(
      (a, b) => Number(b.in_stock) - Number(a.in_stock) || (category === "All" && !q ? Number(b.featured) - Number(a.featured) : 0) || a.sort_order - b.sort_order,
    );
  }, [products, category, query]);

  return (
    <div className="min-h-screen">
      <AnnouncementBar />
      <Header
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        onTrackOrder={() => setTrackOpen(true)}
        onSupport={() => setSupportOpen(true)}
      />
      <main>
        <HomeBanner />
        <Ticker />
        <Hero onSupport={() => setSupportOpen(true)} />
        <BadgeShowcase section="guarantee" />
        <ProductGrid
          products={visible}
          loading={isLoading && !products.length}
          category={category}
          query={query}
          onDetails={setDetails}
          onReset={() => {
            setCategory("All");
            setQuery("");
          }}
        />
        <VideosAbout />
        <BadgeShowcase section="certified" />
      </main>
      <Footer onPolicy={setPolicy} onCategory={setCategory} onSupport={() => setSupportOpen(true)} />

      <ProductDetailsDialog product={details} onOpenChange={(o) => !o && setDetails(null)} />
      <PolicyDialog policy={policy} onOpenChange={(o) => !o && setPolicy(null)} />
      <TrackOrderDialog open={trackOpen} onOpenChange={setTrackOpen} />
      <SupportDrawer open={supportOpen} onOpenChange={setSupportOpen} />
      <CheckoutDrawer />
      <OrderReceipt />
      <FloatingWhatsApp />
    </div>
  );
}
