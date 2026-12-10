import LoadFailed from "@/components/LoadFailed";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Save, Mic, Eye, EyeOff, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import RichTextField from "@/components/ui/RichTextField";
import { useMessageBuilderGuide } from "@/hooks/useMessageBuilderGuide";
import { MESSAGE_GUIDE_SECTIONS } from "@/lib/messageBuilderGuideContent";

interface EditorRow {
  key: string;
  defaultTitle: string;
  defaultHtml: string;
  order: number;
  title: string;
  body_html: string;
  is_published: boolean;
  hasRow: boolean;
}

export default function MessageBuilderGuideAdmin() {
  const { sections, isLoading, error, refetch, upsertSection } = useMessageBuilderGuide();
  const [editingKey, setEditingKey] = useState<string | null>(null);

  // The canonical seven sections, merged with any saved DB rows.
  const rows: EditorRow[] = useMemo(() => {
    const byKey = new Map(sections.map((r) => [r.section_key, r]));
    return MESSAGE_GUIDE_SECTIONS.map((def, i) => {
      const r = byKey.get(def.key);
      return {
        key: def.key,
        defaultTitle: def.title,
        defaultHtml: def.defaultHtml,
        order: r?.display_order ?? i + 1,
        title: r?.title ?? def.title,
        body_html: r?.body_html ?? "",
        is_published: r?.is_published ?? false,
        hasRow: !!r,
      };
    });
  }, [sections]);

  const editing = editingKey ? rows.find((r) => r.key === editingKey) ?? null : null;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin" className="text-muted-foreground hover:text-accent inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="h-4 w-4" /> Admin
        </Link>
      </div>
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Mic className="h-7 w-7 text-accent" /> Message Builder Guide
        </h1>
        <p className="text-muted-foreground mt-1">
          The Message Builder "Getting Started" tab. A published section with content overrides its built-in
          default; clear it or unpublish to fall back to the default.
        </p>
      </div>

      {error ? (
        <LoadFailed what="the guide sections" error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="flex items-center justify-center min-h-[30vh]">
          <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
        </div>
      ) : editing ? (
        <GuideEditor
          key={editing.key}
          row={editing}
          saving={upsertSection.isPending}
          onBack={() => setEditingKey(null)}
          onSave={(patch) =>
            upsertSection.mutate(
              { section_key: editing.key, ...patch },
              { onSuccess: () => setEditingKey(null) },
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <button
              key={r.key}
              onClick={() => setEditingKey(r.key)}
              className="w-full text-left glass-card p-4 hover:border-accent/40 transition-colors flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-foreground">{r.order}. {r.title}</span>
                  <Badge variant="outline" className="text-[10px]">{r.key}</Badge>
                  {r.hasRow && r.is_published ? (
                    <Badge variant="outline" className="text-[10px] gap-1 text-green-600">
                      <Eye className="h-3 w-3" /> Override published
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] gap-1 text-muted-foreground">
                      <EyeOff className="h-3 w-3" /> Showing default
                    </Badge>
                  )}
                </div>
              </div>
              <span className="text-xs text-accent shrink-0">Edit →</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function GuideEditor({
  row,
  saving,
  onBack,
  onSave,
}: {
  row: EditorRow;
  saving: boolean;
  onBack: () => void;
  onSave: (patch: { title: string; body_html: string; display_order: number; is_published: boolean }) => void;
}) {
  const [title, setTitle] = useState(row.title);
  const [body, setBody] = useState(row.body_html);
  const [isPublished, setIsPublished] = useState(row.is_published);
  const [order, setOrder] = useState<number>(row.order);

  useEffect(() => {
    setTitle(row.title);
    setBody(row.body_html);
    setIsPublished(row.is_published);
    setOrder(row.order);
  }, [row]);

  const save = () =>
    onSave({
      title: title.trim() || row.defaultTitle,
      body_html: body,
      display_order: Number.isFinite(order) ? order : row.order,
      is_published: isPublished,
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button onClick={onBack} className="text-muted-foreground hover:text-accent inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="h-4 w-4" /> All sections
        </button>
        <Button onClick={save} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </Button>
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="text-[10px]">key: {row.key}</Badge>
          <span className="text-[11px] text-muted-foreground">
            Published + non-empty content overrides the built-in default on the Getting Started tab.
          </span>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="flex items-center gap-6 flex-wrap">
          <div className="space-y-1.5 w-32">
            <label className="text-xs font-medium text-muted-foreground">Display order</label>
            <Input type="number" value={order} onChange={(e) => setOrder(parseInt(e.target.value, 10))} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Visibility</label>
            <Button type="button" variant="outline" onClick={() => setIsPublished((v) => !v)} className="gap-1.5">
              {isPublished ? (
                <><Eye className="h-4 w-4 text-green-600" /> Published</>
              ) : (
                <><EyeOff className="h-4 w-4 text-muted-foreground" /> Default (hidden)</>
              )}
            </Button>
          </div>
        </div>
      </Card>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Content</h2>
          <Button size="sm" variant="outline" onClick={() => setBody(row.defaultHtml)} className="gap-1.5">
            <FileDown className="h-3.5 w-3.5" /> Load default
          </Button>
        </div>
        <RichTextField value={body} onChange={setBody} placeholder="Section content…" />
        <p className="text-[11px] text-muted-foreground">
          Leave empty (or unpublished) to show the built-in default text for this section.
        </p>
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={save} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </Button>
      </div>
    </div>
  );
}
