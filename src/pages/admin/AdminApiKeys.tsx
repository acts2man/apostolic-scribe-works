import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KeyRound, ExternalLink, Lock } from "lucide-react";

const PROJECT_REF = "bhcshmgugozscdkxaqep";
const SECRETS_URL = `https://supabase.com/dashboard/project/${PROJECT_REF}/settings/functions`;

const SECRETS = [
  {
    name: "ANTHROPIC_API_KEY",
    powers: "All generation and reasoning — Message Builder, Study Engine, Victory, voice analysis",
    provider: "Anthropic",
  },
  {
    name: "OPENAI_API_KEY",
    powers: "Embeddings for every search feature, Whisper transcription, and the onyx TTS voice",
    provider: "OpenAI",
  },
  {
    name: "STRIPE_SECRET_KEY",
    powers: "Checkout, the customer portal and subscription tracking",
    provider: "Stripe",
  },
  {
    name: "SUPABASE_SERVICE_ROLE_KEY",
    powers: "Backend-only database writes, including usage logging and the re-analysis trigger",
    provider: "Supabase",
  },
];

const MODELS = [
  { id: "claude-opus-5-5", use: "Message Builder manuscript", input: 4, output: 20 },
  { id: "claude-sonnet-5-5", use: "Study Engine, chat, teaching, voice analysis", input: 2, output: 10 },
  { id: "claude-haiku-5-5", use: "Verification, evaluation, light extraction", input: 0.1, output: 0.5 },
];

export default function AdminApiKeys() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-accent">API Keys</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Which provider credentials the backend holds, and what each one powers.
        </p>
      </div>

      <Card className="p-4 border-accent/30 bg-accent/5">
        <div className="flex gap-3">
          <Lock className="h-4 w-4 text-accent shrink-0 mt-0.5" />
          <p className="text-sm">
            Key values are never shown here and never reach the browser. They are stored as
            Supabase edge function secrets, readable only by the functions themselves. This page
            lists what exists and where to change it.
          </p>
        </div>
      </Card>

      <Card className="divide-y divide-border">
        {SECRETS.map((s) => (
          <div key={s.name} className="p-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-accent shrink-0" />
                <span className="font-mono text-sm">{s.name}</span>
                <Badge variant="outline" className="text-muted-foreground">
                  {s.provider}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 ml-6">{s.powers}</p>
            </div>
            <span className="font-mono text-xs text-muted-foreground shrink-0">••••••••</span>
          </div>
        ))}
      </Card>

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
