import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Plan check and rate limit, at 0 credits (migration 20261215100000_background_metering.sql).
const metered = (h: (req: Request) => Response | Promise<Response>) => withCredits(corsHeaders, "embedding", h);


async function generateEmbedding(apiKey: string, text: string): Promise<number[]> {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text.slice(0, 8000),
      dimensions: 768,
    }),
  });

  if (!response.ok) {
    const t = await response.text();
    console.error("Embedding generation error:", response.status, t);
    if (response.status === 429) throw new Error("Rate limited — please try again");
    if (response.status === 402) throw new Error("Usage limit reached");
    throw new Error("Failed to generate embedding");
  }

  const result = await response.json();
  const embedding = result.data?.[0]?.embedding;
  if (!Array.isArray(embedding) || embedding.length !== 768) {
    throw new Error(`Expected 768 dimensions, got ${Array.isArray(embedding) ? embedding.length : 'non-array'}`);
  }
  return embedding;
}

serve(metered(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const apiKey = Deno.env.get("OPENAI_API_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Auth check with user's token
    const userClient = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    // Use service role for embedding updates (bypasses RLS for vector column)
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const body = await req.json();
    const { action, table, record_id, text, batch } = body;

    if (action === "embed-single") {
      if (!table || !record_id || !text) throw new Error("table, record_id, and text required");

      const validTables = ["knowledge_base_entries", "victory_knowledge_base", "victory_checkins"];
      if (!validTables.includes(table)) throw new Error("Invalid table");

      const embedding = await generateEmbedding(apiKey, text);

      const { error: updateError } = await adminClient
        .from(table)
        .update({ embedding: JSON.stringify(embedding) })
        .eq("id", record_id)
        .eq("user_id", user.id);

      if (updateError) {
        console.error("Update error:", updateError);
        throw new Error("Failed to store embedding");
      }

      return new Response(JSON.stringify({ success: true, dimensions: embedding.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "embed-batch") {
      const validTables = ["knowledge_base_entries", "victory_knowledge_base", "victory_checkins"];
      if (!table || !validTables.includes(table)) throw new Error("Invalid table");

      let textField = "content";
      let titleField = "title";
      if (table === "victory_checkins") {
        textField = "freeform_text";
        titleField = null as any;
      }

      const query = adminClient
        .from(table)
        .select("*")
        .eq("user_id", user.id)
        .is("embedding", null)
        .limit(10);

      const { data: records, error: fetchError } = await query;
      if (fetchError) throw new Error("Failed to fetch records");
      if (!records || records.length === 0) {
        return new Response(JSON.stringify({ success: true, embedded: 0, message: "All records already have embeddings" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let embedded = 0;
      const errors: string[] = [];

      for (const record of records) {
        try {
          const content = titleField
            ? `${record[titleField] || ""}\n\n${record[textField] || ""}`
            : record[textField] || "";

          if (!content.trim()) continue;

          const embedding = await generateEmbedding(apiKey, content);
          const { error: upErr } = await adminClient
            .from(table)
            .update({ embedding: JSON.stringify(embedding) })
            .eq("id", record.id);

          if (upErr) {
            errors.push(`${record.id}: ${upErr.message}`);
          } else {
            embedded++;
          }

          await new Promise(r => setTimeout(r, 200));
        } catch (e: any) {
          errors.push(`${record.id}: ${e.message}`);
          if (e.message.includes("Rate limited")) {
            await new Promise(r => setTimeout(r, 3000));
          }
        }
      }

      return new Response(JSON.stringify({ success: true, embedded, total: records.length, errors }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get-embedding") {
      if (!text) throw new Error("text required");
      const embedding = await generateEmbedding(apiKey, text);
      return new Response(JSON.stringify({ embedding }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: any) {
    console.error("Embedding error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: error.message === "Unauthorized" ? 401 : 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));