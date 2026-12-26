// Edge functions import this by address. The app's type-check meets it when a test reads their shared files.
declare module "https://esm.sh/@supabase/supabase-js@2" {
  export * from "@supabase/supabase-js";
}
