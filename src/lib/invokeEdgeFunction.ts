// Raw fetch wrapper for long-running Supabase edge functions.
// supabase.functions.invoke uses a fetch with no explicit timeout control and
// can be aborted by the browser before multi-step pipelines finish. This helper
// keeps the connection alive with a configurable AbortController timeout.
import { supabase } from "@/integrations/supabase/client";
import { displayError } from "@/lib/edgeFunctionError";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export interface InvokeResult<T> {
  data: T | null;
  error: { message: string } | null;
}

export async function invokeEdgeFunction<T = any>(
  functionName: string,
  body: Record<string, unknown>,
  timeoutMs: number = 180_000,
): Promise<InvokeResult<T>> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const fullUrl = `${SUPABASE_URL}/functions/v1/${functionName}`;

  try {
    const { data: { session } } = await supabase.auth.getSession();

    console.log('invokeEdgeFunction starting:', {
      url: fullUrl,
      action: (body as any)?.action,
      hasSession: !!session,
      hasAccessToken: !!session?.access_token,
      supabaseUrlPresent: !!SUPABASE_URL,
      supabaseAnonKeyPresent: !!SUPABASE_ANON_KEY,
      timestamp: new Date().toISOString(),
    });

    const response = await fetch(
      fullUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token ?? SUPABASE_ANON_KEY}`,
          "apikey": SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );

    clearTimeout(timeoutId);

    console.log('invokeEdgeFunction response:', {
      url: fullUrl,
      action: (body as any)?.action,
      status: response.status,
      ok: response.ok,
      timestamp: new Date().toISOString(),
    });

    const text = await response.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }

    if (!response.ok) {
      // Both halves used to leak: the server's data.error went through
      // unfiltered, and the fallback fabricated "Edge function X returned 500",
      // which is the same technical noise as the non-2xx string.
      const serverMsg = data && (data.error || data.message);
      const msg = displayError(
        serverMsg ? { message: serverMsg } : null,
        response.status >= 500
          ? "That service is temporarily unavailable. Please try again."
          : "That request could not be completed.",
      );
      console.error('invokeEdgeFunction non-OK response:', {
        url: fullUrl,
        status: response.status,
        bodyPreview: text?.slice(0, 500),
        timestamp: new Date().toISOString(),
      });
      return { data: null, error: { message: msg } };
    }

    return { data: data as T, error: null };
  } catch (e: any) {
    clearTimeout(timeoutId);
    console.error('invokeEdgeFunction error:', {
      url: fullUrl,
      action: (body as any)?.action,
      name: e?.name,
      message: e?.message,
      timestamp: new Date().toISOString(),
    });
    if (e?.name === "AbortError") {
      return { data: null, error: { message: `Request timed out after ${Math.round(timeoutMs / 1000)}s` } };
    }
    return { data: null, error: { message: e?.message || "Network error" } };
  }
}
