import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { ThemeApplier } from "@/components/ThemeApplier";
import { CheckoutProvider } from "@/context/CheckoutContext";
import { I18nProvider } from "@/i18n/I18nProvider";
import Index from "@/pages/Index";
import NotFound from "@/pages/NotFound";

// Admin is code-split so shoppers never download it
const Admin = lazy(() => import("@/pages/Admin"));

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeApplier />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <I18nProvider>
                <CheckoutProvider>
                  <Index />
                </CheckoutProvider>
              </I18nProvider>
            }
          />
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading admin…</div>}>
                <Admin />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </QueryClientProvider>
  );
}
