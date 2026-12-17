// The tests import a few edge-function helpers (supabase/functions/_shared) that read
// Deno.env at call time. The app type-check follows those imports, so it needs to
// know the name. Only the shape the shared files use is declared.
declare const Deno: { env: { get(name: string): string | undefined } };
