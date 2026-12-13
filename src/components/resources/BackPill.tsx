import { BackButton } from "@/components/shared/BackButton";
import { useNavigationHistory } from "@/contexts/NavigationHistoryContext";

/**
 * The frame's "back to where you came from" button, styled as the design's pill
 * (.mos-pages-back, in guide.css and settings.css). It shows only when there is
 * somewhere to go back to.
 *
 * NavigationHistoryContext still names /library "Apostolic Library" — the
 * page's retired name. Until that label is corrected there, this says what the
 * page is actually called.
 */
export function BackPill() {
  const { previousLabel } = useNavigationHistory();
  return <BackButton className="mos-pages-back" label={previousLabel === "Apostolic Library" ? "Resource Library" : undefined} />;
}
