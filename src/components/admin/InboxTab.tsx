import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Inbox, MessageCircle, Phone, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { requireDb } from "@/integrations/supabase/client";
import { qk, useStoreSettings, useTickets } from "@/hooks/useStore";
import { cn } from "@/lib/utils";
import type { SupportTicket } from "@/types/store";
import { msgTicketReply, whatsappLink } from "@/utils/whatsapp";
import { fmtDate } from "./shared";

const FILTERS = ["open", "resolved", "all"] as const;

export function InboxTab() {
  const { data: tickets = [], isLoading } = useTickets();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("open");
  const visible = useMemo(() => tickets.filter((t) => filter === "all" || t.status === filter), [tickets, filter]);

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition",
              filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {f} ({tickets.filter((t) => f === "all" || t.status === f).length})
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card py-16 text-center">
          <Inbox className="h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Inbox zero 🎉</p>
          <p className="text-sm text-muted-foreground">Callback requests from the store appear here.</p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((t) => (
            <TicketCard key={t.id} t={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TicketCard({ t }: { t: SupportTicket }) {
  const qc = useQueryClient();
  const s = useStoreSettings();
  const [notes, setNotes] = useState(t.internal_notes);

  const update = useMutation({
    mutationFn: async (patch: Partial<SupportTicket>) => {
      const { error } = await requireDb().from("support_tickets").update(patch).eq("id", t.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.tickets }),
    onError: (e: Error) => toast.error(e.message),
  });

  const resolved = t.status === "resolved";
  return (
    <li className={cn("space-y-3 rounded-2xl border bg-card p-4 shadow-soft", resolved && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold">{t.name}</p>
          <p className="text-sm text-muted-foreground">+91 {t.phone}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={resolved ? "muted" : "gold"}>{resolved ? "Resolved" : "Open"}</Badge>
          <span className="text-[11px] text-muted-foreground">{fmtDate(t.created_at)}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <Badge variant="brand">{t.topic}</Badge>
        {t.preferred_time && (
          <Badge variant="outline">
            <Clock className="h-3 w-3" /> {t.preferred_time}
          </Badge>
        )}
        {t.order_number && <Badge variant="outline" className="font-mono">{t.order_number}</Badge>}
      </div>
      {t.message && <p className="rounded-lg bg-muted/60 p-3 text-sm">{t.message}</p>}

      <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal notes (only admins see this)" className="text-sm" />

      <div className="flex flex-wrap gap-2">
        <Button variant="whatsapp" size="sm" asChild>
          <a href={whatsappLink(t.phone, msgTicketReply(t.name, s))} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> Reply on WhatsApp
          </a>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href={`tel:+91${t.phone}`}>
            <Phone /> Call
          </a>
        </Button>
        {notes !== t.internal_notes && (
          <Button variant="outline" size="sm" onClick={() => update.mutate({ internal_notes: notes }, { onSuccess: () => toast.success("Note saved") })}>
            <Save /> Save note
          </Button>
        )}
        <Button
          variant={resolved ? "ghost" : "default"}
          size="sm"
          className="ml-auto"
          onClick={() =>
            update.mutate({ status: resolved ? "open" : "resolved", resolved_at: resolved ? null : new Date().toISOString(), internal_notes: notes })
          }
        >
          {resolved ? (
            <>
              <RotateCcw /> Reopen
            </>
          ) : (
            <>
              <CheckCircle2 /> Mark resolved
            </>
          )}
        </Button>
      </div>
    </li>
  );
}
