/** The Skool members' discount (owner, 2027-01-02): the words and checks its screens share. */
import { PLANS, VICTORY_ADDON, planPrice } from "@/data/plans";
import { afterPercentOff } from "@/lib/founder";
import { SKOOL_PERCENT } from "../../supabase/functions/_shared/discount";

export { SKOOL_PERCENT };
type Paid = "believer" | "minister";

/** A monthly plan at the member price. */
export const skoolPrice = (plan: Paid, victory: boolean) =>
  afterPercentOff(planPrice(PLANS.find((p) => p.id === plan), victory, "month"), SKOOL_PERCENT);
export const skoolVictory = () => afterPercentOff(VICTORY_ADDON.price, SKOOL_PERCENT);

const flat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}@._+-]+/gu, " ").trim();

export interface ListedMember { skool_name: string; skool_email: string; email: string | null }

/**
 * Who on our list is missing from a pasted Skool member list (a CSV, or text copied from the
 * Members page). Found by either email, or by their Skool name as whole words.
 */
export function missingFrom<T extends ListedMember>(pasted: string, members: T[]): T[] {
  const emails = new Set((pasted.toLowerCase().match(/[^\s@,;"'<>()]+@[^\s@,;"'<>()]+\.[^\s@,;"'<>()]+/g) ?? []));
  const text = ` ${flat(pasted)} `;
  // A CSV may keep first and last names in separate columns; `flat` has already joined them.
  return members.filter((m) => {
    if (emails.has(m.skool_email.toLowerCase()) || (m.email && emails.has(m.email.toLowerCase()))) return false;
    const name = flat(m.skool_name);
    return !(name.length > 2 && text.includes(` ${name} `));
  });
}
