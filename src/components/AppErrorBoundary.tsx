import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { reportError } from "@/lib/reportError";
import { isChunkLoadError, reloadForNewVersion } from "@/lib/chunkReload";

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Catches render-time crashes so a single bad component cannot blank the whole
 * app. Without this, any thrown error during render unmounts the tree and the
 * user is left on a white screen with nothing to act on.
 */
export default class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // A page file from before the latest release is gone: fetch the new version instead of erroring.
    if (isChunkLoadError(error) && reloadForNewVersion()) return;
    console.error("Render error caught by AppErrorBoundary:", error, info.componentStack);
    reportError(error, { kind: "render", componentStack: info.componentStack?.slice(0, 2000) ?? null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (isChunkLoadError(error)) {
      // Reached when the automatic reload already happened once and the file still won't load.
      return (
        <div className="min-h-screen flex items-center justify-center bg-background px-5 py-12">
          <div className="w-full max-w-lg text-center">
            <h1 className="font-serif text-2xl mb-2">Ministry OS was just updated</h1>
            <p className="text-sm text-muted-foreground mb-6">
              This page needs the newest version. Check your connection, then reload.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" /> Reload
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-5 py-12">
        <div className="w-full max-w-lg text-center">
          <div className="mx-auto mb-5 h-12 w-12 rounded-full bg-destructive/10 grid place-items-center">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <h1 className="font-serif text-2xl mb-2">Something went wrong on this page</h1>
          <p className="text-sm text-muted-foreground mb-6">
            The rest of the app is still working. Your saved work has not been affected — nothing
            is lost by reloading.
          </p>

          <div className="flex flex-wrap gap-3 justify-center mb-6">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" /> Reload this page
            </button>
            <button
              onClick={() => { window.location.href = "/dashboard"; }}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
            >
              <Home className="h-4 w-4" /> Back to the dashboard
            </button>
          </div>

          <details className="text-left">
            <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
              Technical detail
            </summary>
            <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-muted p-3 text-[11px] whitespace-pre-wrap break-words">
              {error.message || String(error)}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
