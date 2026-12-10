import { LayoutDashboard, BookOpen, Users, FileText, Tag, Star, Database, Loader2, RefreshCw, Compass, Mic } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

const stats = [
  { label: "Total Resources", value: "142", icon: BookOpen },
  { label: "Authors", value: "23", icon: Users },
  { label: "Doctrine Tags", value: "18", icon: Tag },
  { label: "Featured Items", value: "8", icon: Star },
];

const resources = [
  { title: "The Oneness of God", author: "David K. Bernard", type: "Doctrine", status: "Published" },
  { title: "In Search of Holiness", author: "David K. Bernard", type: "Book", status: "Published" },
  { title: "Spiritual Gifts", author: "Kenneth Haney", type: "Sermon", status: "Draft" },
];

type TableKey = "lexicon" | "verses" | "cross_references" | "kjv_strongs";
const TABLE_INFO: { key: TableKey; expected: number; fn?: string; body?: any; note?: string }[] = [
  { key: "lexicon", expected: 14298, fn: "import-lexicon-data" },
  { key: "verses", expected: 31102, fn: "import-verses-data" },
  { key: "cross_references", expected: 340000, fn: "import-cross-references", body: { startBook: 1, endBook: 15 }, note: "Run 5 times, incrementing startBook/endBook by 15 each time (1-15, 16-30, 31-45, 46-60, 61-66)" },
  { key: "kjv_strongs", expected: 31102 },
];

export default function Admin() {
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [runningImport, setRunningImport] = useState<string | null>(null);
  const [importMsgs, setImportMsgs] = useState<Record<string, string>>({});

  const loadCounts = useCallback(async () => {
    setLoadingCounts(true);
    const next: Record<string, number | null> = {};
    await Promise.all(
      TABLE_INFO.map(async (t) => {
        const { count, error } = await supabase
          .from(t.key as any)
          .select("*", { count: "exact", head: true });
        next[t.key] = error ? null : count ?? 0;
      })
    );
    setCounts(next);
    setLoadingCounts(false);
  }, []);

  useEffect(() => { loadCounts(); }, [loadCounts]);

  const runTableImport = async (t: typeof TABLE_INFO[number]) => {
    if (!t.fn) return;
    setRunningImport(t.key);
    setImportMsgs((m) => ({ ...m, [t.key]: "Running…" }));
    try {
      // Bulk reference-data imports: the slowest thing an admin can start.
      const { data, error } = await invokeEdgeFunction<any>(t.fn, t.body ?? {}, TIMEOUT.GENERATION);
      if (error) throw error;
      setImportMsgs((m) => ({ ...m, [t.key]: `Done: ${JSON.stringify(data).slice(0, 120)}` }));
      loadCounts();
    } catch (e: any) {
      setImportMsgs((m) => ({ ...m, [t.key]: `Error: ${e?.message ?? "failed"}` }));
    } finally {
      setRunningImport(null);
    }
  };


  const runStrongsImport = async () => {
    setImporting(true);
    setImportStatus("Importing Strong's data — this can take a few minutes…");
    try {
      const { data, error } = await invokeEdgeFunction<any>("import-strongs-data", {}, TIMEOUT.GENERATION);
      if (error) throw error;
      const total = data?.totalVersesUpserted ?? 0;
      const books = data?.booksProcessed ?? 0;
      setImportStatus(`Complete — ${total.toLocaleString()} verses loaded across ${books} books.`);
    } catch (e: any) {
      setImportStatus(`Error: ${e?.message ?? "import failed"}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <LayoutDashboard className="h-7 w-7 text-accent" /> Admin Panel
        </h1>
        <p className="text-muted-foreground mt-1">Manage resources, authors, and content.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="glass-card p-4">
            <s.icon className="h-5 w-5 text-accent mb-2" />
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Victory Area Teachings — authoring */}
      <Link to="/admin/area-teachings" className="block glass-card p-5 hover:border-accent/40 transition-colors">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-accent" />
            <div>
              <p className="font-semibold text-foreground">Victory Area Teachings</p>
              <p className="text-sm text-muted-foreground">Author the shared teaching content for each life area.</p>
            </div>
          </div>
          <span className="text-sm text-accent">Open →</span>
        </div>
      </Link>

      {/* Getting Started Guide — authoring */}
      <Link to="/admin/guide" className="block glass-card p-5 hover:border-accent/40 transition-colors">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Compass className="h-6 w-6 text-accent" />
            <div>
              <p className="font-semibold text-foreground">Getting Started Guide</p>
              <p className="text-sm text-muted-foreground">Edit the Victory "Getting Started" tab — overrides the built-in defaults.</p>
            </div>
          </div>
          <span className="text-sm text-accent">Open →</span>
        </div>
      </Link>

      {/* Message Builder Guide — authoring */}
      <Link to="/admin/message-guide" className="block glass-card p-5 hover:border-accent/40 transition-colors">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mic className="h-6 w-6 text-accent" />
            <div>
              <p className="font-semibold text-foreground">Message Builder Guide</p>
              <p className="text-sm text-muted-foreground">Edit the Message Builder "Getting Started" tab — overrides the built-in defaults.</p>
            </div>
          </div>
          <span className="text-sm text-accent">Open →</span>
        </div>
      </Link>

      <Tabs defaultValue="resources">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="authors">Authors</TabsTrigger>
          <TabsTrigger value="moderation">Moderation</TabsTrigger>
        </TabsList>

        <TabsContent value="resources" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">Add Resource</Button>
          </div>
          <div className="glass-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-muted-foreground font-medium">Title</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Author</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Type</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Status</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {resources.map((r, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0">
                    <td className="p-3 font-medium text-foreground">{r.title}</td>
                    <td className="p-3 text-muted-foreground">{r.author}</td>
                    <td className="p-3"><span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{r.type}</span></td>
                    <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full ${r.status === 'Published' ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>{r.status}</span></td>
                    <td className="p-3"><Button variant="ghost" size="sm">Edit</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="authors" className="mt-4">
          <div className="glass-card p-6 text-center text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 text-accent" />
            <p>Author management coming soon</p>
          </div>
        </TabsContent>

        <TabsContent value="moderation" className="mt-4">
          <div className="glass-card p-6 text-center text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 text-accent" />
            <p>Content moderation queue placeholder</p>
          </div>
        </TabsContent>
      </Tabs>

      {/* Data Management */}
      <div className="glass-card p-6 space-y-3">
        <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
          <Database className="h-5 w-5 text-accent" /> Data Management
        </h2>
        <p className="text-sm text-muted-foreground">
          Re-import the KJV Strong's word dataset used by the Bible Reader's
          Hebrew/Greek toggle. Safe to re-run — existing rows are upserted.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            onClick={runStrongsImport}
            disabled={importing}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {importing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Import Strong's Bible Data
          </Button>
          {importStatus && (
            <span className="text-sm text-muted-foreground">{importStatus}</span>
          )}
        </div>
      </div>

      {/* Database Status (admin diagnostic) */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
            <Database className="h-5 w-5 text-accent" /> Database Status
          </h2>
          <Button variant="outline" size="sm" onClick={loadCounts} disabled={loadingCounts}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingCounts ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left p-3 text-muted-foreground font-medium">Table</th>
                <th className="text-left p-3 text-muted-foreground font-medium">Current</th>
                <th className="text-left p-3 text-muted-foreground font-medium">Expected</th>
                <th className="text-left p-3 text-muted-foreground font-medium">Status</th>
                <th className="text-left p-3 text-muted-foreground font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {TABLE_INFO.map((t) => {
                const current = counts[t.key];
                const ok = typeof current === "number" && current >= t.expected * 0.9;
                return (
                  <tr key={t.key} className="border-b border-border/50 last:border-0 align-top">
                    <td className="p-3 font-medium text-foreground">{t.key}</td>
                    <td className="p-3 text-muted-foreground">{current === null ? "—" : current?.toLocaleString() ?? "…"}</td>
                    <td className="p-3 text-muted-foreground">~{t.expected.toLocaleString()}</td>
                    <td className="p-3">
                      <span className={`inline-block h-3 w-3 rounded-full ${ok ? "bg-green-500" : "bg-red-500"}`} />
                    </td>
                    <td className="p-3">
                      {t.fn ? (
                        <div className="space-y-1">
                          <Button
                            size="sm"
                            disabled={runningImport === t.key}
                            onClick={() => runTableImport(t)}
                            className="bg-accent text-accent-foreground hover:bg-accent/90"
                          >
                            {runningImport === t.key && <Loader2 className="h-3 w-3 mr-2 animate-spin" />}
                            Run Import
                          </Button>
                          {t.note && <p className="text-xs text-muted-foreground max-w-xs">{t.note}</p>}
                          {importMsgs[t.key] && (
                            <p className="text-xs text-muted-foreground max-w-xs break-words">{importMsgs[t.key]}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">already full</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
