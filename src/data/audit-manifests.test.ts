import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const readJson = <T>(name: string): T =>
  JSON.parse(readFileSync(resolve(process.cwd(), "data-build", name), "utf8")) as T;

describe("audit corpus coverage manifest (AC-021)", () => {
  const corpus = readJson<{
    topic_count: number;
    coverage: {
      comprehensive_review: boolean;
      truncated: Array<{ topic_id: string; text_budget: number; truncated_chars: number }>;
      thin: unknown[];
      missing_routes: string[];
      label_truncated: string[];
      surface_coverage: Record<string, number | string>;
    };
    entries: Array<{
      topic_id: string;
      text_budget: number;
      truncated: boolean;
      truncated_chars: number;
      source_file_count: number;
      import_limit_reached: boolean;
      depth_limit_reached: boolean;
    }>;
  }>("audit-corpus.json");

  it("records that extraction is not a clinical review", () => {
    expect(corpus.coverage.comprehensive_review).toBe(false);
    expect(String(corpus.coverage.surface_coverage.note)).toContain("does not establish clinical review");
  });

  it("exposes every truncation instead of silently capping", () => {
    expect(Array.isArray(corpus.coverage.truncated)).toBe(true);
    for (const entry of corpus.entries) {
      expect(entry.text_budget, entry.topic_id).toBeGreaterThan(0);
      expect(entry.source_file_count, entry.topic_id).toBeGreaterThan(0);
      if (entry.truncated) expect(entry.truncated_chars, entry.topic_id).toBeGreaterThan(0);
      else expect(entry.truncated_chars, entry.topic_id).toBe(0);
    }
  });

  it("counts the standalone quiz, safety and kinetics surfaces", () => {
    expect(corpus.coverage.surface_coverage.quiz_declarations).toBeGreaterThan(800);
    expect(corpus.coverage.surface_coverage.icu_safety_cards).toBeGreaterThan(60);
    expect(corpus.coverage.surface_coverage.icu_pk_entries).toBeGreaterThan(40);
    expect(corpus.coverage.surface_coverage.quiz_clinically_reviewed).toBe(0);
    expect(typeof corpus.coverage.surface_coverage.held_references).toBe("number");
  });
});

describe("source → native manifest (AC-001/AC-002)", () => {
  const manifest = readJson<{
    source: { topic_count: number; case_count: number };
    native: { reported_topic_count: number; reported_missing_source_ids: number };
    viva_deck: { topics_with_cards: number; missing_topic_ids: string[] };
    parity_claimed: boolean;
    topics: Array<{ topic_id: string; route: string; native_status: string; source_revision: string }>;
  }>("source-native-manifest.json");

  it("covers every live source topic with a unique route", () => {
    expect(manifest.topics).toHaveLength(manifest.source.topic_count);
    expect(new Set(manifest.topics.map((t) => t.route)).size).toBe(manifest.topics.length);
    expect(manifest.source.case_count).toBe(124);
  });

  it("does not claim native parity", () => {
    expect(manifest.parity_claimed).toBe(false);
    expect(manifest.native.reported_topic_count).toBe(152);
    expect(manifest.native.reported_missing_source_ids).toBe(41);
    expect(manifest.topics.every((t) => t.native_status === "unverified")).toBe(true);
    expect(manifest.topics.every((t) => /^[0-9a-f]{64}$/.test(t.source_revision))).toBe(true);
  });

  it("records the live viva-deck gap without calling it native parity", () => {
    expect(manifest.viva_deck.topics_with_cards).toBe(151);
    expect(manifest.viva_deck.missing_topic_ids).toHaveLength(41);
  });
});

describe("curriculum depth matrix (AC-018/AC-019)", () => {
  const matrix = readJson<{
    review_scope: string;
    topics: Array<{ clinical_signoff: boolean; text_chars: number }>;
    sections: Array<{ topic_count: number }>;
  }>("curriculum-depth-matrix.json");

  it("states its scope and does not imply clinical sign-off", () => {
    expect(matrix.review_scope).toContain("not clinical sign-off");
    expect(matrix.topics.every((t) => t.clinical_signoff === false)).toBe(true);
    expect(matrix.topics.every((t) => t.text_chars > 0)).toBe(true);
  });

  it("accounts for every topic exactly once across sections", () => {
    const summed = matrix.sections.reduce((n, s) => n + s.topic_count, 0);
    expect(summed).toBe(matrix.topics.length);
  });
});

describe("podcast source revisions (AC-020)", () => {
  const podcast = readJson<{
    note: string;
    entries: Array<{ source_revision: string; audio_reviewed: boolean; eligible_for_auto_approval: boolean }>;
  }>("podcast-source-revisions.json");

  it("maps scripts to exact revisions without approving audio", () => {
    expect(podcast.entries.length).toBeGreaterThan(0);
    expect(podcast.entries.every((e) => /^[0-9a-f]{64}$/.test(e.source_revision))).toBe(true);
    expect(podcast.entries.every((e) => e.audio_reviewed === false)).toBe(true);
    expect(podcast.entries.every((e) => e.eligible_for_auto_approval === false)).toBe(true);
    expect(podcast.note).toContain("independent audio review");
  });
});
