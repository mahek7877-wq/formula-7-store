import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStoreSettings } from "@/hooks/useStore";
import { parsePolicy } from "@/lib/policy";
import { useI18n } from "@/i18n/I18nProvider";
import type { TKey } from "@/i18n/locales/en";

// eslint-disable-next-line react-refresh/only-export-components
export const POLICY_KEYS: Record<PolicyKey, TKey> = { privacy: "privacyPolicy", terms: "terms", refund: "refundPolicy" };

export type PolicyKey = "privacy" | "terms" | "refund";
export const POLICY_TITLES: Record<PolicyKey, string> = {
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  refund: "Refund & Shipping Policy",
};

export function PolicyDialog({ policy, onOpenChange }: { policy: PolicyKey | null; onOpenChange: (open: boolean) => void }) {
  const s = useStoreSettings();
  const { t } = useI18n();
  const text = policy ? { privacy: s.policy_privacy, terms: s.policy_terms, refund: s.policy_refund }[policy] : "";
  return (
    <Dialog open={!!policy} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {policy && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">{t(POLICY_KEYS[policy])}</DialogTitle>
              <DialogDescription>{s.store_name}</DialogDescription>
            </DialogHeader>
            <div className="space-y-5">
              {parsePolicy(text).map((sec, i) => (
                <section key={i}>
                  {sec.heading && <h4 className="mb-1.5 text-sm font-bold">{sec.heading}</h4>}
                  {sec.body.map((p, j) => (
                    <p key={j} className="mb-2 text-sm leading-relaxed text-muted-foreground">
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
