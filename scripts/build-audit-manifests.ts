/**
 * Build the audit programme manifests for the 30 November 2026 review:
 *
 *  - data-build/source-native-manifest.json — every live source topic with its
 *    route, content revision and an explicitly unverified native mapping. It
 *    never overwrites teaching and never claims parity with the native app.
 *  - data-build/curriculum-depth-matrix.json — structural depth per topic
 *    (characters, source files, diagram labels, cases) so "reviewed" can be
 *    scoped to actual evidence rather than a generic link.
 *  - data-build/podcast-source-revisions.json — the exact source revision each
 *    podcast script was built from, with audio_reviewed pinned to false.
 *
 * Run: `bun scripts/build-audit-manifests.ts`
 */
import { createHash } from "crypto";
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { allTopics, sectionMeta } from "../src/data/curriculum";
import { totalCaseCount } from "../src/data/cases";
import { buildAuditCorpus, writeAuditCorpus } from "./build-audit-corpus";

const ROOT = resolve(import.meta.dirname ?? __dirname, "..");
const OUT_DIR = resolve(ROOT, "data-build");

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const now = () => new Date().toISOString();

function writeJson(name: string, data: unknown) {
  const path = resolve(OUT_DIR, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2));
  return path;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

const entries = buildAuditCorpus();
// Refresh the private audit corpus (with its coverage/truncation manifest)
// from the same extraction pass, so the two cannot drift.
writeAuditCorpus(entries);
const availableTopics = allTopics.filter((t) => t.available !== false);
const entryById = new Map(entries.map((e) => [e.topic_id, e]));

// Live viva-deck coverage: which source topics currently have generated cards.
const vivaManifest = JSON.parse(
  readFileSync(resolve(ROOT, "src/data/viva-deck/manifest.json"), "utf8"),
) as { topics: Array<{ id: string; count: number }> };
const vivaWithCards = new Set(vivaManifest.topics.filter((t) => t.count > 0).map((t) => t.id));
const vivaMissing = availableTopics.filter((t) => !vivaWithCards.has(t.id)).map((t) => t.id);

const reportedMissingNativeIds = new Set(["physiology-overview", "renal-system-overview", "cardiovascular-system-overview", "respiratory-system-overview", "anaesthesia-basics", "surgical-protocols", "general-colorectal-surgery", "ventilation-protocols", "peep-management", "icu-discharge-planning", "icu-outcomes", "icu-anaphylaxis", "icu-general-unit", "icu-cardiac-unit", "icu-neuro-unit", "icu-liver-unit", "icu-obstetric-unit", "icu-staffing-ratios", "icu-costs", "icu-length-of-stay", "icu-eclampsia", "sepsis-resuscitation", "septic-shock", "metabolic-alkalosis", "critical-care-overview", "icu-inpatient-journey", "haemorrhagic-shock", "hypovolaemia", "peritonitis", "fluid-balance", "dka", "thyroid-storm", "adrenal-crisis", "pituitary-apoplexy", "pics-follow-up", "operative-steps", "anaesthetic-risk", "thyroid-function", "diabetes-management", "endocrine-tumours", "temperature-ph"]);

// ---------------------------------------------------- source → native manifest
const manifest = {
  generated_at: now(),
  source: {
    repository: "coebert/ana-wiz-hub",
    topic_count: availableTopics.length,
    extracted_topic_count: entries.length,
    case_count: totalCaseCount,
  },
  native: {
    app_id: "6aac4e437f1bfbc772befee2",
    reported_topic_count: 152,
    reported_stored_notes: 151,
    reported_missing_source_ids: reportedMissingNativeIds.size,
    reported_missing_topic_ids: [...reportedMissingNativeIds],
    additional_native_topic_ids: ["robotic-surgery"],
    provenance: "AnaesthesiaCore content audit, 30 November 2026 (reported, not re-derived here)",
    verified_in_this_repository: false,
  },
  viva_deck: {
    topics_with_cards: vivaWithCards.size,
    missing_topic_ids: vivaMissing,
    note: "Live generated viva-deck coverage in this repository. It is not the native app's stored-note coverage, and a missing card is not evidence that the topic lacks teaching.",
  },
  parity_claimed: false,
  blocker:
    "The exact 41 IDs are preserved from the 30 November audit. Current native topic records and route availability have not been re-queried here. Missing stored-note records do not prove missing learner routes. Each current mapping remains unverified; do not infer parity.",
  topics: availableTopics.map((topic) => {
    const entry = entryById.get(topic.id);
    return {
      topic_id: topic.id,
      title: topic.title,
      section: topic.section,
      section_label: sectionMeta[topic.section].label,
      route: entry?.route ?? null,
      exam_tags: topic.examTags,
      source_revision: entry ? sha256(entry.text) : null,
      source_file_count: entry?.source_file_count ?? 0,
      case_ids: entry?.case_ids ?? [],
      native_status: "unverified",
      reported_missing_stored_note: reportedMissingNativeIds.has(topic.id),
      native_route_candidate: entry?.route ? `/topic${entry.route}` : null,
    };
  }),
};

// ---------------------------------------------------- curriculum depth matrix
const bySection = new Map<string, typeof entries>();
for (const entry of entries) {
  const list = bySection.get(entry.section) ?? [];
  list.push(entry);
  bySection.set(entry.section, list);
}

const depthMatrix = {
  generated_at: now(),
  review_scope:
    "Source extraction and structural depth only. This is not clinical sign-off, not whole-topic verification and not a claim that every claim was audited.",
  topics: entries.map((entry) => ({
    topic_id: entry.topic_id,
    title: entry.topic_title,
    section: entry.section,
    route: entry.route,
    source_revision: sha256(entry.text),
    text_chars: entry.text_chars,
    text_budget: entry.text_budget,
    truncated: entry.truncated,
    truncated_chars: entry.truncated_chars,
    source_file_count: entry.source_file_count,
    diagram_label_count: entry.diagram_labels.length,
    case_count: entry.case_ids.length,
    exam_tags: entry.exam_tags,
    clinical_signoff: false,
  })),
  sections: [...bySection.entries()].map(([section, list]) => ({
    section,
    section_label: sectionMeta[section as keyof typeof sectionMeta].label,
    topic_count: list.length,
    median_text_chars: median(list.map((e) => e.text_chars)),
    truncated_count: list.filter((e) => e.truncated).length,
    total_source_files: list.reduce((n, e) => n + e.source_file_count, 0),
    total_cases: list.reduce((n, e) => n + e.case_ids.length, 0),
  })),
};

// ---------------------------------------------------- podcast source revisions
const podcastRevisions = {
  generated_at: now(),
  note:
    "Records candidate topic-source hashes for future podcast reconciliation; these are NOT verified hashes of existing podcast scripts or audio. This does NOT approve audio: every entry is audio_reviewed=false and eligible_for_auto_approval=false. Existing audit holds are preserved and actual independent audio review is required before release.",
  entries: entries.map((entry) => ({
    topic_id: entry.topic_id,
    topic_title: entry.topic_title,
    source_revision: sha256(entry.text),
    text_chars: entry.text_chars,
    audio_reviewed: false,
    eligible_for_auto_approval: false,
  })),
};

const written = [
  writeJson("source-native-manifest.json", manifest),
  writeJson("curriculum-depth-matrix.json", depthMatrix),
  writeJson("podcast-source-revisions.json", podcastRevisions),
];

console.log(
  `[build-audit-manifests] ${manifest.topics.length} source topics, ${entries.length} extracted, ${totalCaseCount} cases`,
);
for (const path of written) console.log(`[build-audit-manifests] → ${path.replace(`${ROOT}/`, "")}`);
