/**
 * The three video stories on the home page.
 *
 * A slot left as null shows "Video coming soon". To fill one, replace null
 * with the person's details and a video:
 *
 *   { name: "Full name", role: "Pastor, City ST", quote: "One sentence, in their words.",
 *     video: "https://www.youtube.com/watch?v=XXXXXXXXXXX",   // or a direct .mp4 / .webm link
 *     poster: "https://…/still.jpg" }                         // optional still image
 *
 * Only real people who have agreed to appear belong here. Never fill a slot
 * with an invented name or quote.
 */
export interface Testimonial { name: string; role: string; quote?: string; video: string; poster?: string }
export const TESTIMONIALS: (Testimonial | null)[] = [null, null, null];
