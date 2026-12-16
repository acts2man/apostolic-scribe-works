import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Eye, LogOut, Loader2, Search, UserCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { onViewOnlyBlocked, touchSavedViewAs, VIEW_ONLY_MESSAGE } from "@/lib/viewAs";
import { planLabel } from "@/data/plans";
import "@/styles/app/viewas.css";

interface Candidate {
  id: string; email: string | null; full_name: string; avatar_url: string | null;
  role: string | null; plan: string | null; is_admin: boolean;
}

const initials = (s: string) => s.split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "M";
const ROLE: Record<string, string> = { minister: "Minister", general_user: "Member" };
const describe = (c: { role: string | null; plan: string | null; is_admin: boolean }) =>
  [c.is_admin ? "Admin" : ROLE[c.role ?? ""], c.plan ? `${planLabel(c.plan)} plan` : null].filter(Boolean).join(" · ");

/** Start View As for one member and land on their Overview. */
export function useStartViewAs() {
  const { startViewAs } = useAuth();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);
  const start = async (id: string) => {
    setBusyId(id);
    try {
      await startViewAs(id);
      navigate("/dashboard");
    } catch (e: any) {
      toast.error(e?.message || "Could not start View As.");
    } finally {
      setBusyId(null);
    }
  };
  return { start, busyId };
}

/** Exit View As and go back where an admin works. */
export function useExitViewAs() {
  const { stopViewAs } = useAuth();
  const navigate = useNavigate();
  return async (to = "/admin/users") => { await stopViewAs(); navigate(to); };
}

/** The member picker: search by name, email or plan; "My account" exits. Admins only. */
export function ViewAsPicker({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { canViewAs, isViewingAs, viewAsTarget, actualUser } = useAuth();
  const { start, busyId } = useStartViewAs();
  const exit = useExitViewAs();
  const [q, setQ] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["view-as-candidates", actualUser?.id],
    enabled: open && canViewAs,
    staleTime: 60_000,
    queryFn: async (): Promise<Candidate[]> => {
      const { data, error } = await (supabase.rpc as any)("list_impersonation_candidates");
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return (data?.users ?? []) as Candidate[];
    },
  });
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = data ?? [];
    if (!needle) return all;
    return all.filter((c) => [c.full_name, c.email, c.plan, ROLE[c.role ?? ""]].some((v) => v?.toLowerCase().includes(needle)));
  }, [data, q]);

  if (!canViewAs) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-3">
          <DialogTitle className="flex items-center gap-2"><Eye className="h-4 w-4" /> View as a member</DialogTitle>
          <DialogDescription>See the app exactly as they see it. You can fix things in their account; every page you open and every change you make is logged. Assistant tools, credits, payments and Walk in Victory stay closed.</DialogDescription>
        </DialogHeader>
        <div className="px-5 pb-3">
          <label className="va-search"><Search className="h-4 w-4" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or plan" aria-label="Search members" />
          </label>
        </div>
        <div className="va-list" role="list">
          <button type="button" role="listitem" className="va-row" disabled={!isViewingAs}
            onClick={async () => { onOpenChange(false); await exit("/dashboard"); }}>
            <span className="va-av"><UserCircle className="h-4 w-4" /></span>
            <span className="va-who"><strong>My account</strong><small>{isViewingAs ? "Exit View As" : "You are viewing your own account"}</small></span>
          </button>
          {isLoading && <p className="va-note"><Loader2 className="h-4 w-4 animate-spin" /> Loading members…</p>}
          {error && <p className="va-note">Could not load members: {(error as Error).message}</p>}
          {!isLoading && !error && list.length === 0 && <p className="va-note">No member matches “{q}”.</p>}
          {list.map((c) => (
            <button key={c.id} type="button" role="listitem" className="va-row" disabled={!!busyId}
              aria-current={viewAsTarget?.id === c.id ? "true" : undefined}
              onClick={async () => { await start(c.id); onOpenChange(false); }}>
              <span className="va-av">{c.avatar_url ? <img src={c.avatar_url} alt="" /> : initials(c.full_name || c.email || "")}</span>
              <span className="va-who"><strong>{c.full_name}</strong><small>{[c.email, describe(c)].filter(Boolean).join(" · ")}</small></span>
              {busyId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : viewAsTarget?.id === c.id ? <em>Viewing</em> : null}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Shown on every screen while viewing: who you are looking at, who you really are,
 * that it is view-only, and the way out. Also the gold frame around the screen.
 */
export function ViewAsBanner() {
  const { isViewingAs, viewAsTarget, actualUser } = useAuth();
  const exit = useExitViewAs();
  const [picker, setPicker] = useState(false);
  if (!isViewingAs || !viewAsTarget) return null;
  return (
    <>
      <div className="va-frame" aria-hidden="true" />
      <div className="va-banner" role="status" aria-live="polite">
        <Eye className="va-eye" />
        <span className="va-text">
          <span>Viewing as <strong>{viewAsTarget.full_name}</strong>{viewAsTarget.plan ? <> · {planLabel(viewAsTarget.plan)}</> : null}</span>
          <small>Signed in as {actualUser?.email} · Your changes are logged</small>
        </span>
        <button type="button" onClick={() => setPicker(true)} title="View as someone else"><Users /> <span>Switch</span></button>
        <button type="button" className="va-exit" onClick={() => exit()}><LogOut /> <span>Exit</span></button>
      </div>
      <ViewAsPicker open={picker} onOpenChange={setPicker} />
    </>
  );
}

/**
 * Lives inside the router for the whole app: logs each page visited while viewing
 * (path only, never the query string or hash), keeps the 30-minute clock fresh,
 * and says "View-only" when a change is refused.
 */
export function ViewAsRouteLogger() {
  const { isViewingAs, viewAsLogId } = useAuth();
  const { pathname } = useLocation();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!isViewingAs || !viewAsLogId) { last.current = null; return; }
    if (pathname === last.current) return;
    last.current = pathname;
    touchSavedViewAs();
    (supabase.rpc as any)("log_impersonation_page_view", { p_log_id: viewAsLogId, p_path: pathname }).then(() => {}, () => {});
  }, [isViewingAs, viewAsLogId, pathname]);
  useEffect(() => {
    let lastAt = 0;
    return onViewOnlyBlocked(() => {
      const now = Date.now();
      if (now - lastAt < 4000) return;
      lastAt = now;
      toast.info(VIEW_ONLY_MESSAGE);
    });
  }, []);
  return null;
}

/** /debug/clear-impersonation: the way out if View As ever gets stuck. */
export function ClearViewAs() {
  const { stopViewAs } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { void stopViewAs().finally(() => navigate("/", { replace: true })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div aria-busy="true" style={{ minHeight: "60vh" }} />;
}

/** Where a screen would change something the viewed member owns. */
export function ViewOnlyNotice({ what, children }: { what: string; children?: React.ReactNode }) {
  const { viewAsTarget } = useAuth();
  const exit = useExitViewAs();
  return (
    <div className="va-notice">
      <Eye />
      <h2>{what}</h2>
      <p>{children ?? <>You are viewing as {viewAsTarget?.full_name ?? "a member"}. This part stays closed while you view.</>}</p>
      <button type="button" onClick={() => exit()}>Exit View As</button>
    </div>
  );
}
