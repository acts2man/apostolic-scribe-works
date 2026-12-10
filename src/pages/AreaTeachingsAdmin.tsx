import LoadFailed from "@/components/LoadFailed";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, Plus, Trash2, ChevronUp, ChevronDown, Loader2, Save,
  GripVertical, BookOpen, Eye, EyeOff, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import RichTextField from "@/components/ui/RichTextField";
import {
  useAreaTeachings,
  type AreaTeaching,
  type AreaProgressionStep,
  type AreaScriptureRef,
} from "@/hooks/useAreaTeachings";

function newKey() {
  try { return crypto.randomUUID(); } catch { return `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
}

export default function AreaTeachingsAdmin() {
  const { areas, isLoading, error, refetch, updateArea } = useAreaTeachings();
  const [editingId, setEditingId] = useState<string | null>(null);

  const editing = useMemo(() => areas.find((a) => a.id === editingId) || null, [areas, editingId]);

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin" className="text-muted-foreground hover:text-accent inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="h-4 w-4" /> Admin
        </Link>
      </div>
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <BookOpen className="h-7 w-7 text-accent" /> Area Teachings
        </h1>
        <p className="text-muted-foreground mt-1">
          Author the shared teaching content for each Victory life area. These records are shown to every user.
        </p>
      </div>

      {error ? (
        <LoadFailed what="the area teachings" error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="flex items-center justify-center min-h-[30vh]">
          <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
        </div>
      ) : editing ? (
        <AreaEditor
          key={editing.id}
          area={editing}
          saving={updateArea.isPending}
          onBack={() => setEditingId(null)}
          onSave={(patch) => updateArea.mutate({ id: editing.id, patch }, { onSuccess: () => setEditingId(null) })}
        />
      ) : (
        <div className="space-y-3">
          {areas.map((a) => (
            <button
              key={a.id}
              onClick={() => setEditingId(a.id)}
              className="w-full text-left glass-card p-4 hover:border-accent/40 transition-colors flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-foreground">{a.display_order}. {a.title}</span>
                  {a.is_keystone && <Badge variant="outline" className="text-[10px] gap-1"><Star className="h-3 w-3" /> Keystone</Badge>}
                  <Badge variant="outline" className="text-[10px]">{a.archetype}</Badge>
                  {a.is_published
                    ? <Badge variant="outline" className="text-[10px] gap-1 text-green-600"><Eye className="h-3 w-3" /> Published</Badge>
                    : <Badge variant="outline" className="text-[10px] gap-1 text-muted-foreground"><EyeOff className="h-3 w-3" /> Hidden</Badge>}
                </div>
                {a.tagline && <p className="text-sm text-muted-foreground mt-1 truncate">{a.tagline}</p>}
              </div>
              <span className="text-xs text-accent shrink-0">Edit →</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AreaEditor({
  area, saving, onBack, onSave,
}: {
  area: AreaTeaching;
  saving: boolean;
  onBack: () => void;
  onSave: (patch: {
    title: string; tagline: string | null; display_order: number; is_published: boolean;
    why_html: string; principle_html: string; accountability_html: string;
    progression: AreaProgressionStep[]; practice: { cadence: string; tracking_type: string };
    scripture_anchor: AreaScriptureRef[];
  }) => void;
}) {
  const [title, setTitle] = useState(area.title);
  const [tagline, setTagline] = useState(area.tagline ?? "");
  const [displayOrder, setDisplayOrder] = useState<number>(area.display_order);
  const [isPublished, setIsPublished] = useState<boolean>(area.is_published);
  const [why, setWhy] = useState(area.why_html ?? "");
  const [principle, setPrinciple] = useState(area.principle_html ?? "");
  const [accountability, setAccountability] = useState(area.accountability_html ?? "");
  const [progression, setProgression] = useState<AreaProgressionStep[]>(
    Array.isArray(area.progression) ? area.progression : [],
  );
  const [cadence, setCadence] = useState<string>(area.practice?.cadence ?? "");
  const [trackingType, setTrackingType] = useState<string>(area.practice?.tracking_type ?? "");
  const [scriptures, setScriptures] = useState<AreaScriptureRef[]>(
    Array.isArray(area.scripture_anchor) ? area.scripture_anchor : [],
  );

  // Keep state in sync if the underlying record changes identity.
  useEffect(() => {
    setTitle(area.title);
    setTagline(area.tagline ?? "");
    setDisplayOrder(area.display_order);
    setIsPublished(area.is_published);
    setWhy(area.why_html ?? "");
    setPrinciple(area.principle_html ?? "");
    setAccountability(area.accountability_html ?? "");
    setProgression(Array.isArray(area.progression) ? area.progression : []);
    setCadence(area.practice?.cadence ?? "");
    setTrackingType(area.practice?.tracking_type ?? "");
    setScriptures(Array.isArray(area.scripture_anchor) ? area.scripture_anchor : []);
  }, [area]);

  const addStep = () => setProgression((p) => [...p, { key: newKey(), title: "", detail_html: "" }]);
  const removeStep = (i: number) => setProgression((p) => p.filter((_, idx) => idx !== i));
  const moveStep = (i: number, dir: -1 | 1) => setProgression((p) => {
    const j = i + dir;
    if (j < 0 || j >= p.length) return p;
    const next = [...p];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  const setStep = (i: number, patch: Partial<AreaProgressionStep>) =>
    setProgression((p) => p.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

  const addScripture = () => setScriptures((s) => [...s, { reference: "", text: "" }]);
  const removeScripture = (i: number) => setScriptures((s) => s.filter((_, idx) => idx !== i));
  const setScripture = (i: number, patch: Partial<AreaScriptureRef>) =>
    setScriptures((s) => s.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const handleSave = () => {
    onSave({
      title: title.trim() || area.title,
      tagline: tagline.trim() || null,
      display_order: Number.isFinite(displayOrder) ? displayOrder : area.display_order,
      is_published: isPublished,
      why_html: why,
      principle_html: principle,
      accountability_html: accountability,
      progression: progression.map((s) => ({ key: s.key || newKey(), title: s.title, detail_html: s.detail_html })),
      practice: { cadence: cadence.trim(), tracking_type: trackingType.trim() },
      scripture_anchor: scriptures.filter((s) => s.reference.trim() || s.text.trim()),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button onClick={onBack} className="text-muted-foreground hover:text-accent inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="h-4 w-4" /> All areas
        </button>
        <Button onClick={handleSave} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </Button>
      </div>

      {/* Identity / metadata */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="text-[10px]">archetype: {area.archetype}</Badge>
          <Badge variant="outline" className="text-[10px]">keystone: {area.is_keystone ? "yes" : "no"}</Badge>
          <Badge variant="outline" className="text-[10px]">slug: {area.slug}</Badge>
          <span className="text-[11px] text-muted-foreground">(archetype & keystone are fixed for this area)</span>
        </div>
        <Field label="Title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Tagline">
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Short one-liner shown under the title" />
        </Field>
        <div className="flex items-center gap-6 flex-wrap">
          <Field label="Display order" className="w-32">
            <Input type="number" value={displayOrder} onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10))} />
          </Field>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Visibility</label>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPublished((v) => !v)}
              className="gap-1.5"
            >
              {isPublished ? <><Eye className="h-4 w-4 text-green-600" /> Published</> : <><EyeOff className="h-4 w-4 text-muted-foreground" /> Hidden</>}
            </Button>
          </div>
        </div>
      </Card>

      {/* The Why / Principle */}
      <Section title="The Why">
        <RichTextField value={why} onChange={setWhy} placeholder="Why this area matters…" />
      </Section>
      <Section title="The Principle">
        <RichTextField value={principle} onChange={setPrinciple} placeholder="The governing principle…" />
      </Section>

      {/* The Progression (repeater) */}
      <Section
        title="The Progression"
        action={<Button size="sm" variant="outline" onClick={addStep} className="gap-1.5"><Plus className="h-3.5 w-3.5" /> Add step</Button>}
      >
        {progression.length === 0 ? (
          <p className="text-sm text-muted-foreground">No steps yet. Add the first step of the progression.</p>
        ) : (
          <div className="space-y-4">
            {progression.map((step, i) => (
              <Card key={step.key} className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                  <span className="text-xs text-muted-foreground shrink-0">Step {i + 1}</span>
                  <Input
                    value={step.title}
                    onChange={(e) => setStep(i, { title: e.target.value })}
                    placeholder="Step title"
                    className="flex-1"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => moveStep(i, -1)} title="Move up"><ChevronUp className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === progression.length - 1} onClick={() => moveStep(i, 1)} title="Move down"><ChevronDown className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeStep(i)} title="Remove step"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                <RichTextField
                  value={step.detail_html}
                  onChange={(v) => setStep(i, { detail_html: v })}
                  placeholder="What this step looks like…"
                  showMic={false}
                />
              </Card>
            ))}
          </div>
        )}
      </Section>

      {/* The Practice & Tracking */}
      <Section title="The Practice & Tracking">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Cadence">
            <Input value={cadence} onChange={(e) => setCadence(e.target.value)} placeholder="e.g. daily, weekly" />
          </Field>
          <Field label="Tracking type">
            <Input value={trackingType} onChange={(e) => setTrackingType(e.target.value)} placeholder="e.g. streak, checklist, count" />
          </Field>
        </div>
      </Section>

      {/* Scripture anchor */}
      <Section
        title="Scripture Anchor"
        action={<Button size="sm" variant="outline" onClick={addScripture} className="gap-1.5"><Plus className="h-3.5 w-3.5" /> Add scripture</Button>}
      >
        {scriptures.length === 0 ? (
          <p className="text-sm text-muted-foreground">No scriptures yet.</p>
        ) : (
          <div className="space-y-3">
            {scriptures.map((s, i) => (
              <div key={i} className="flex items-start gap-2">
                <Input
                  value={s.reference}
                  onChange={(e) => setScripture(i, { reference: e.target.value })}
                  placeholder="Reference (KJV)"
                  className="w-44 shrink-0"
                />
                <Textarea
                  value={s.text}
                  onChange={(e) => setScripture(i, { text: e.target.value })}
                  placeholder="Verse text"
                  rows={2}
                  className="flex-1"
                />
                <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive shrink-0" onClick={() => removeScripture(i)} title="Remove"><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* The Accountability */}
      <Section title="The Accountability">
        <RichTextField value={accountability} onChange={setAccountability} placeholder="How accountability works in this area…" />
      </Section>

      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} disabled={saving} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </Button>
      </div>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className ? `space-y-1.5 ${className}` : "space-y-1.5"}>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
