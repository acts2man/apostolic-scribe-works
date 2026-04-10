// Trigger embedding generation for a record in the background
// This is fire-and-forget — doesn't block the UI
export async function triggerEmbedding(
  table: string,
  recordId: string,
  text: string,
) {
  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-embedding`;
    const { supabase } = await import("@/integrations/supabase/client");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({
        action: "embed-single",
        table,
        record_id: recordId,
        text,
      }),
    }).catch(e => console.warn("Embedding generation failed (non-blocking):", e));
  } catch (e) {
    console.warn("Embedding trigger failed:", e);
  }
}

// Trigger batch embedding for all un-embedded records in a table
export async function triggerBatchEmbedding(table: string) {
  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-embedding`;
    const { supabase } = await import("@/integrations/supabase/client");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ action: "embed-batch", table }),
    });

    if (resp.ok) {
      const data = await resp.json();
      return data;
    }
  } catch (e) {
    console.warn("Batch embedding failed:", e);
  }
  return null;
}
