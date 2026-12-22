import { safeHtml } from "@/lib/safeHtml";
import { cn } from "@/lib/utils";

// Renders admin-authored TipTap HTML (Why/Principle/etc.). Authored only by the
// admin via the area-teaching editor; cleaned all the same.
export default function AuthoredHtml({ html, className }: { html?: string | null; className?: string }) {
  if (!html || !html.replace(/<[^>]+>/g, "").trim()) return null;
  return (
    <div
      className={cn(
        "prose prose-sm prose-invert max-w-none",
        "text-warm-white/80",
        "prose-headings:text-warm-white prose-headings:font-display",
        "prose-p:text-warm-white/80",
        "prose-strong:text-warm-white prose-strong:font-semibold",
        "prose-em:text-warm-white/85",
        "prose-li:text-warm-white/80 prose-li:marker:text-accent/70",
        "prose-ul:text-warm-white/80 prose-ol:text-warm-white/80",
        "prose-blockquote:text-warm-white/75 prose-blockquote:border-l-accent/50",
        "prose-a:text-accent hover:prose-a:text-accent/80",
        "prose-code:text-accent prose-code:bg-warm-white/5 prose-code:px-1 prose-code:rounded",
        "prose-hr:border-warm-white/15",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: safeHtml(html) }}
    />
  );
}
