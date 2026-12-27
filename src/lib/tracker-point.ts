// SPDX-License-Identifier: MulanPSL-2.0

export function trackerPoint(
  event: { point?: string | null; point_zh?: string | null },
  lang: "en" | "zh",
): string {
  const original = event.point?.trim();
  const translated = event.point_zh?.trim();
  const summary = lang === "zh" ? translated || original : original || translated;
  return summary?.replace(/\s*\n+\s*/g, " ") || "";
}
