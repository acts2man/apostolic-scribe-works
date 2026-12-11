import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  KeyRound, ExternalLink, Lock, CheckCircle2, XCircle, MinusCircle, Loader2, RefreshCw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

const PROJECT_REF = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "bxsoxypoztuahqffutge";
const SECRETS_URL = `https://supabase.com/dashboard/project/${PROJECT_REF}/settings/functions`;

type Probe = {
  name: string;
  provider: string;
  configured: boolean;
  working: boolean | null;
  detail: string;
};

const POWERS: Record<string, string> = {
  ANTHROPIC_API_KEY:
    "All generation and reasoning — Message Builder, Study Engine, Victory, voice analysis",
  OPENAI_API_KEY:
    "Embeddings for every search feature, Whisper transcription, and the onyx TTS voice",
  STRIPE_SECRET_KEY: "Checkout, the customer portal and subscription tracking",
  SUPABASE_SERVICE_ROLE_KEY:
    "Backend-only database writes, including usage logging and the re-analysis trigger",
};

const MODELS = [
  { id: "claude-opus-5-5", use: "Message Builder manuscript", input: 4, output: 20 },
  { id: "claude-sonnet-5-5", use: "Study Engine, chat, teaching, voice analysis", input: 2, output: 10 },
  { id: "claude-haiku-5-5", use: "Verification, evaluation, light extraction", input: 0.1, output: 0.5 },
];

function StatusBadge({ p }: { p: Probe }) {
  if (!p.configured)
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <MinusCircle className="h-3 w-3" /> not configured
      </Badge>
    );
  if (p.working === true)
    return (
      <Badge variant="outline" className="gap-1 border-accent/50 text-accent">
        <CheckCircle2 className="h-3 w-3" /> working
      </Badge>
    );
  if (p.working === false)
    return (
      <Badge variant="outline" className="gap-1 border-destructive/50 text-destructive">
        <XCircle className="h-3 w-3" /> failing
      </Badge>
    );
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <CheckCircle2 className="h-3 w-3" /> configured
    </Badge>
  );
}

export default function AdminApiKeys() {
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-health"],
    queryFn: async (): Promise<{ checked_at: string; probes: Probe[] }> => {
      // Probes each provider with a real authenticated call, so it is not instant.
      const { data, error } = await invokeEdgeFunction<any>("admin-health", {}, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as any;
    },
    staleTime: 30_000,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-accent">API Keys</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live status of every provider credential the backend holds.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Re-check
        </Button>
      </div>

      <Card className="p-4 border-accent/30 bg-accent/5">
        <div className="flex gap-3">
          <Lock className="h-4 w-4 text-accent shrink-0 mt-0.5" />
          <p className="text-sm">
            Key values never reach the browser. The checks below run inside an admin-only edge
            function, which makes one minimal authenticated call per provider and returns only a
            pass or fail — never the key, its length, or any part of it.
          </p>
        </div>
      </Card>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking providers…
        </div>
      )}

      {error && (
        <Card className="p-5 border-destructive/40">
          <p className="text-sm">
            Could not run the check: {(error as Error).message}. If the{" "}
            <span className="font-mono">admin-health</span> function has not been deployed yet,
            deploy it and press Re-check.
          </p>
        </Card>
      )}

      {data && (
        <>
          <Card className="divide-y divide-border">
            {data.probes.map((p) => (
              <div key={p.name} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <KeyRound className="h-4 w-4 text-accent shrink-0" />
                    <span className="font-mono text-sm">{p.name}</span>
                    <Badge variant="outline" className="text-muted-foreground">
                      {p.provider}
                    </Badge>
                  </div>
                  <StatusBadge p={p} />
                </div>
                <p className="text-xs text-muted-foreground mt-1.5 ml-6">
                  {POWERS[p.name] ?? ""}
                </p>
                {p.detail && (
                  <p
                    className={`text-xs mt-1 ml-6 ${
                      p.working === false ? "text-destructive" : "text-muted-foreground/70"
                    }`}
                  >
                    {p.detail}
                  </p>
                )}
              </div>
            ))}
          </Card>
          <p className="text-xs text-muted-foreground">
            Last checked {new Date(data.checked_at).toLocaleString()}.
          </p>
        </>
      )}

      <a
        href={SECRETS_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
      >
        Manage secrets in Supabase <ExternalLink className="h-3.5 w-3.5" />
      </a>

      <Card className="p-5">
        <h3 className="font-serif text-lg mb-1">Models in use</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Prices are US dollars per million tokens, as billed by Anthropic.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Model</th>
                <th className="py-2 pr-4 font-medium">Used for</th>
                <th className="py-2 pr-4 font-medium text-right">Input</th>
                <th className="py-2 font-medium text-right">Output</th>
              </tr>
            </thead>
            <tbody>
              {MODELS.map((m) => (
                <tr key={m.id} className="border-b border-border/50 last:border-0">
                  <td className="py-2.5 pr-4 font-mono text-xs whitespace-nowrap">{m.id}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{m.use}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">${m.input.toFixed(2)}</td>
                  <td className="py-2.5 text-right tabular-nums">${m.output.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
