import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { indexBhajanDoc, searchIndexedBhajans, type RawBhajanDoc } from "@/lib/bhajanSearch";

describe("Backend bhajanSearch performance & accuracy", () => {
  const seedPath = path.join(process.cwd(), "src/data/bhajans-seed.json");
  const raw = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  const docs: RawBhajanDoc[] = raw.songs.map((s: any, idx: number) => ({
    ...s,
    _id: String(idx),
  }));
  const index = docs.map(indexBhajanDoc);

  it("ranks exact and transliterated title queries accurately and searches all 1,747 songs under 50ms", () => {
    const queries = ["awaaz", "tumhi ho", "148", "सोहणे लगदे", "ganesha"];
    for (const q of queries) {
      const start = performance.now();
      const results = searchIndexedBhajans(index, q);
      const elapsed = performance.now() - start;
      expect(results.length).toBeGreaterThan(0);
      expect(elapsed).toBeLessThan(50);
    }

    const awaaz = searchIndexedBhajans(index, "awaaz");
    expect(awaaz[0].doc.songKey).toBe("nm-52");

    const sohne = searchIndexedBhajans(index, "sohne lagde");
    expect(sohne[0].doc.songKey).toBe("extra-0");
  });
});
