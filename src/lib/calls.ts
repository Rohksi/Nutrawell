import "server-only";
import { createHmac } from "crypto";

// Free, no-account video rooms on Jitsi Meet. The room name is signed with the
// session secret so outsiders can't guess another booking's room.
export function callLink(bookingId: number): string {
  const secret = process.env.SESSION_SECRET || "nutrawell-dev-secret";
  const sig = createHmac("sha256", secret).update(`call:${bookingId}`).digest("hex").slice(0, 12);
  return `https://meet.jit.si/Nutrawell-${bookingId}-${sig}`;
}
