import { describe, expect, it } from "vitest";
import { escapeXml, renderBadge } from "./badge";

describe("escapeXml", () => {
  it("escapes characters that would break the SVG markup", () => {
    expect(escapeXml(`<R&D "x" 'y'>`)).toBe(
      "&lt;R&amp;D &quot;x&quot; &apos;y&apos;&gt;",
    );
  });
});

describe("renderBadge", () => {
  it("produces a self-contained SVG with both segments", () => {
    const svg = renderBadge({
      label: "2026 Wrapped",
      value: "Night Owl Rustacean",
      color: ["#0f172a", "#7c3aed"],
    });

    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('aria-label="2026 Wrapped: Night Owl Rustacean"');
    expect(svg).toContain("#0f172a");
    expect(svg).toContain("#7c3aed");
    expect(svg).toContain("Night Owl Rustacean");
  });

  it("grows with the text but never below the minimum width", () => {
    const short = renderBadge({ label: "a", value: "b", color: ["#000", "#111"] });
    const long = renderBadge({
      label: "2026 Wrapped",
      value: "Early Bird Polyglot · 12,345",
      color: ["#000", "#111"],
    });
    const widthOf = (svg: string) => Number(svg.match(/width="(\d+)"/)?.[1]);
    expect(widthOf(short)).toBe(120);
    expect(widthOf(long)).toBeGreaterThan(widthOf(short));
  });

  it("escapes the label and value", () => {
    const svg = renderBadge({ label: "<x>", value: "a&b", color: ["#000", "#111"] });
    expect(svg).toContain("&lt;x&gt;");
    expect(svg).toContain("a&amp;b");
    expect(svg).not.toContain("<x>");
  });
});
