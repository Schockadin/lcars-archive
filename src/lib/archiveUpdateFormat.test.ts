import { describe, expect, it } from "vitest";
import { appendArchiveAddition, parseArchiveAddition, validMissionSelection } from "./archiveUpdateFormat";

describe("archive update validation", () => {
  it("accepts only a bounded text or an explicit no-op", () => {
    expect(parseArchiveAddition('{"addition":null}', '')).toBeNull();
    expect(parseArchiveAddition('{"addition":"Die Station wurde repariert.","evidence":"Die Station wurde repariert."}', 'Die Station wurde repariert.')).toBe("Die Station wurde repariert.");
    for (const invalid of ["", "{}", '{"addition":42}', '{"addition":""}', '{"addition":"<!-- private -->"}', '{"addition":"[link](https://example.com)"}']) {
      expect(() => parseArchiveAddition(invalid, '')).toThrow();
    }
  });

  it("rejects additions without an exact source excerpt", () => {
    expect(() => parseArchiveAddition('{"addition":"Neu","evidence":"Nicht im Quelltext"}', "Anderer Text")).toThrow();
  });

  it("appends before a private suffix, preserving it verbatim", () => {
    const original = "# Station\n\nAlt\n\n<!-- private -->\nGeheim";
    const updated = appendArchiveAddition(original, "Neu", "/chronologie/mission/test/log");
    expect(updated).toBe("# Station\n\nAlt\n\nNeu\n\n(Quelle: [Missionschronik](/chronologie/mission/test/log))\n\n<!-- private -->\nGeheim");
  });

  it("requires a nonempty selection of positive integer mission IDs", () => {
    expect(validMissionSelection([1, 2])).toBe(true);
    for (const bad of [[], null, ["1"], [0], [1.5], [2147483648]]) {
      expect(validMissionSelection(bad)).toBe(false);
    }
  });
});
