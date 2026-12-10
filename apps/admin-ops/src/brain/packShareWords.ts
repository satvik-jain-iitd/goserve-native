// 12-S22: the photo share of one kitchen day in one plain line. Counts only, no percent; a failed read is never shown as 0.
import type { PackShare } from "@goserve/brain";

export function packShareWords(share: PackShare | null): string {
  if (!share) return "Not recorded yet";
  if (share.handed === 0) return "No order was handed over.";
  const line = `${share.withPhoto} of ${share.handed} handed-over orders had a fresh photo.`;
  return share.skipped > 0 ? `${line} ${share.skipped} skipped.` : line;
}
