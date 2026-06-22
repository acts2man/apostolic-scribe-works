import { cn } from "@/lib/utils";

// Renders admin-authored TipTap HTML (Why/Principle/etc.). Authored only by the
// admin via the area-teaching editor, so this is trusted content.
export default function AuthoredHtml({ html, className }: { html?: string | null; className?: string }) {
  if (!html || !html.replace(/<[^>]+>/g, "").trim()) return null;
  return (
    <div
      className={cn("prose prose-sm max-w-none prose-headings:text-warm-white prose-p:text-warm-white/80 prose-strong:text-warm-white prose-li:text-warm-white/80", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
