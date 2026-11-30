export interface BadgeOptions {
  /** Left (dark) segment text, e.g. the project name. */
  label: string;
  /** Right (gradient) segment text, e.g. the personality. */
  value: string;
  /** Two-stop gradient used for the right segment. */
  color: [string, string];
}

const HEIGHT = 20;
const FONT_SIZE = 11;
const CHAR_WIDTH = 6.6;
const PADDING = 10;

function textWidth(text: string): number {
  return Math.ceil(text.length * CHAR_WIDTH) + PADDING * 2;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Renders a compact shields-style SVG badge, safe to embed in a README. */
export function renderBadge({ label, value, color }: BadgeOptions): string {
  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(value);
  const labelWidth = Math.max(textWidth(label), 60);
  const valueWidth = Math.max(textWidth(value), 60);
  const width = labelWidth + valueWidth;
  const title = `${safeLabel}: ${safeValue}`;
  const [from, to] = color;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" role="img" aria-label="${title}">
  <title>${title}</title>
  <defs>
    <linearGradient id="gr" x2="0" y2="100%">
      <stop offset="0%" stop-color="${escapeXml(from)}"/>
      <stop offset="100%" stop-color="${escapeXml(to)}"/>
    </linearGradient>
  </defs>
  <g>
    <rect width="${labelWidth}" height="${HEIGHT}" fill="#24292f"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="${HEIGHT}" fill="url(#gr)"/>
  </g>
  <g fill="#ffffff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="${FONT_SIZE}" font-weight="600" text-anchor="middle">
    <text x="${labelWidth / 2}" y="14">${safeLabel}</text>
    <text x="${labelWidth + valueWidth / 2}" y="14">${safeValue}</text>
  </g>
</svg>`;
}
