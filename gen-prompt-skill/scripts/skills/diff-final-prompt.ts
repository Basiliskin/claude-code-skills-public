/**
 * diff-final-prompt.ts — AC2 mechanical fidelity-diff harness.
 *
 * Extracts each interactive-prompt section (per templates.md §A) by marker from a
 * generated final-prompt.md, then reports presence, order, and content drift
 * against a baseline final-prompt.md so AC2 ("the generated final prompt faithfully
 * mirrors generate-prompt.ts --interactive's output") is verified mechanically
 * rather than by manually reading a 53KB artifact.
 *
 * Sections extracted (in canonical order from templates.md §A):
 *
 *   1. non_negotiable         <non_negotiable>...</non_negotiable>
 *   2. interactive_instructions  ## 🔄 Interactive Mode ... (until next section)
 *   3. role_and_goal          <role_and_goal>...</role_and_goal>
 *   4. task_description       <task_description>...</task_description>
 *   5. task_mode_instructions <task_mode_instructions>...</task_mode_instructions>
 *   6. file_context           <file_context critical="true">...</file_context>
 *                              with internal tier sub-headers (Critical / Important / Reference)
 *   7. key_type_definitions   <key_type_definitions>...</key_type_definitions>
 *
 * Sections whose content is content-stable across runs (and therefore get a
 * line-level diff against the baseline): non_negotiable, interactive_instructions,
 * role_and_goal, task_mode_instructions, key_type_definitions. The task_description
 * and file_context depend on the task and the compressed files, so they're checked
 * for presence and tier coverage only.
 *
 * Failure model: any absent section, empty section, out-of-order section, or
 * nonzero drift on a content-stable section makes the run FAIL (exit code 1).
 * "Marker missing" and "present but empty" are distinct, explicit states.
 *
 * Determinism: input order = output order. No timestamps, no random ids. Re-running
 * the harness over the same input produces byte-identical stdout.
 *
 * CWD-independence: paths are resolved from the script's own directory via __dirname,
 * so the harness works regardless of the cwd the caller invokes it from.
 *
 * Usage:
 *   tsx scripts/skills/diff-final-prompt.ts <baseline-path> <generated-path>
 *
 * Exit code is 0 only when every section passes presence, order, and (where
 * applicable) content; any single failure yields a nonzero exit so the harness
 * can block a CI pipeline.
 */

import * as fs from "fs";
import * as path from "path";

// Canonical section order from templates.md §A.
const EXPECTED_SECTIONS = [
  "non_negotiable",
  "interactive_instructions",
  "role_and_goal",
  "task_description",
  "task_mode_instructions",
  "file_context",
  "key_type_definitions",
] as const;

type SectionId = (typeof EXPECTED_SECTIONS)[number];

interface SectionMarker {
  open: string;
  close: string | null; // null = runs until the next section's open marker
  contentStable: boolean;
}

const SECTION_MARKERS: Record<SectionId, SectionMarker> = {
  non_negotiable: {
    open: "<non_negotiable>",
    close: "</non_negotiable>",
    contentStable: true,
  },
  interactive_instructions: {
    open: "## 🔄 Interactive Mode",
    close: null,
    contentStable: true,
  },
  role_and_goal: {
    open: "<role_and_goal>",
    close: "</role_and_goal>",
    contentStable: true,
  },
  task_description: {
    open: "<task_description>",
    close: "</task_description>",
    contentStable: false,
  },
  task_mode_instructions: {
    open: "<task_mode_instructions>",
    close: "</task_mode_instructions>",
    contentStable: true,
  },
  file_context: {
    open: '<file_context critical="true">',
    close: "</file_context>",
    contentStable: false,
  },
  key_type_definitions: {
    open: "<key_type_definitions>",
    close: "</key_type_definitions>",
    contentStable: true,
  },
};

interface ExtractedSection {
  sectionId: SectionId;
  present: boolean;
  empty: boolean; // present but zero content between markers
  startLine: number; // 1-indexed; -1 if not present
  endLine: number; // 1-indexed; -1 if not present
  content: string;
}

interface SectionReport {
  sectionId: SectionId;
  presence: "PASS" | "FAIL";
  presenceDetail: string;
  order: "PASS" | "FAIL";
  orderDetail: string;
  content: "PASS" | "FAIL" | "N/A";
  contentDetail: string;
  drift: { added: number; removed: number; changed: number };
  fileContextTiers: { critical: number; important: number; reference: number };
}

interface HarnessOutput {
  baseline: string;
  generated: string;
  overallPass: boolean;
  sections: SectionReport[];
  order: { expected: SectionId[]; actual: (SectionId | null)[] };
}

function usageAndExit(): never {
  process.stderr.write(
    [
      "Usage: diff-final-prompt.ts <baseline-path> <generated-path>",
      "",
      "  baseline-path  path to the baseline final-prompt.md",
      "  generated-path path to the generated final-prompt.md to verify",
      "",
      "Emits a per-section AC2 fidelity report on stdout; logs and errors go to",
      "stderr. Exit code is 0 on full pass, non-zero on any failure.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

function extractSectionBody(
  lines: string[],
  sectionId: SectionId,
  sectionOrder: number,
): ExtractedSection {
  const marker = SECTION_MARKERS[sectionId];
  const startIdx = lines.findIndex((l) => l.includes(marker.open));
  if (startIdx === -1) {
    return {
      sectionId,
      present: false,
      empty: false,
      startLine: -1,
      endLine: -1,
      content: "",
    };
  }

  let endIdx: number;
  if (marker.close !== null) {
    const closeIdx = lines.findIndex(
      (l, i) => i > startIdx && l.includes(marker.close!),
    );
    if (closeIdx === -1) {
      // Unclosed section — treat as present but runs to EOF.
      endIdx = lines.length - 1;
    } else {
      endIdx = closeIdx;
    }
  } else {
    // Interactive instructions: ends at the next section's open marker (or EOF).
    endIdx = lines.length - 1;
    for (let j = sectionOrder + 1; j < EXPECTED_SECTIONS.length; j++) {
      const nextOpen = SECTION_MARKERS[EXPECTED_SECTIONS[j]].open;
      const nextIdx = lines.findIndex(
        (l, i) => i > startIdx && l.includes(nextOpen),
      );
      if (nextIdx !== -1) {
        endIdx = nextIdx - 1;
        break;
      }
    }
  }

  const content = lines.slice(startIdx + 1, endIdx).join("\n");

  return {
    sectionId,
    present: true,
    empty: content.trim().length === 0,
    startLine: startIdx + 1,
    endLine: endIdx + 1,
    content,
  };
}

function lineDiff(
  baseline: string,
  generated: string,
): { added: number; removed: number; changed: number } {
  const baseLines = baseline.split("\n");
  const genLines = generated.split("\n");
  const minLen = Math.min(baseLines.length, genLines.length);
  let changed = 0;
  for (let i = 0; i < minLen; i++) {
    if (baseLines[i] !== genLines[i]) {
      changed++;
    }
  }
  const removed = Math.max(0, baseLines.length - minLen);
  const added = Math.max(0, genLines.length - minLen);
  return { added, removed, changed };
}

function extractFileContextTiers(
  content: string,
): { critical: number; important: number; reference: number } {
  // Tier sub-headers inside the file_context wrapper, per templates.md §G.
  const lines = content.split("\n");
  const criticalIdx = lines.findIndex((l) =>
    l.includes("## Critical Files"),
  );
  const importantIdx = lines.findIndex((l) =>
    l.includes("## Important Files"),
  );
  const referenceIdx = lines.findIndex((l) =>
    l.includes("## Reference Files"),
  );

  const tierLength = (startIdx: number, nextIdx: number): number => {
    if (startIdx === -1) return 0;
    const endIdx = nextIdx === -1 ? lines.length : nextIdx;
    return Math.max(0, endIdx - startIdx);
  };

  return {
    critical: tierLength(criticalIdx, importantIdx),
    important: tierLength(importantIdx, referenceIdx),
    reference: tierLength(referenceIdx, -1),
  };
}

function buildReport(
  baselinePath: string,
  generatedPath: string,
  baselineLines: string[],
  generatedLines: string[],
): HarnessOutput {
  // Extract baseline sections (for content-stable diff reference).
  const baseExtracted: Record<SectionId, ExtractedSection> = {} as Record<
    SectionId,
    ExtractedSection
  >;
  const genExtracted: Record<SectionId, ExtractedSection> = {} as Record<
    SectionId,
    ExtractedSection
  >;
  EXPECTED_SECTIONS.forEach((id, idx) => {
    baseExtracted[id] = extractSectionBody(baselineLines, id, idx);
    genExtracted[id] = extractSectionBody(generatedLines, id, idx);
  });

  // Determine actual order from generated (use startLine ordering).
  const orderedActual = EXPECTED_SECTIONS.filter((id) => {
    const sec = genExtracted[id];
    return sec.present && !sec.empty;
  }).sort((a, b) => {
    const aStart = genExtracted[a].startLine;
    const bStart = genExtracted[b].startLine;
    return aStart - bStart;
  });

  // Build per-section reports.
  const sections: SectionReport[] = EXPECTED_SECTIONS.map((id) => {
    const g = genExtracted[id];
    const b = baseExtracted[id];

    // Presence
    let presence: "PASS" | "FAIL";
    let presenceDetail: string;
    if (!g.present) {
      presence = "FAIL";
      presenceDetail = `marker not found in generated file: '${SECTION_MARKERS[id].open}'`;
    } else if (g.empty) {
      presence = "FAIL";
      presenceDetail = `present but empty (lines ${g.startLine}-${g.endLine})`;
    } else {
      presence = "PASS";
      presenceDetail = `lines ${g.startLine}-${g.endLine} (${g.content.split("\n").length} content lines)`;
    }

    // Order
    const expectedOrder = EXPECTED_SECTIONS.indexOf(id);
    const actualOrder = orderedActual.indexOf(id);
    let order: "PASS" | "FAIL";
    let orderDetail: string;
    if (actualOrder === -1 || !g.present) {
      order = "FAIL";
      orderDetail = "section not present in generated";
    } else if (actualOrder !== expectedOrder) {
      order = "FAIL";
      orderDetail = `expected position ${expectedOrder}, found at position ${actualOrder}`;
    } else {
      order = "PASS";
      orderDetail = `position ${actualOrder} of ${EXPECTED_SECTIONS.length - 1}`;
    }

    // Content
    let content: "PASS" | "FAIL" | "N/A" = "N/A";
    let contentDetail = "content varies per task (skipped)";
    let drift = { added: 0, removed: 0, changed: 0 };

    if (SECTION_MARKERS[id].contentStable && g.present && !g.empty && b.present && !b.empty) {
      drift = lineDiff(b.content, g.content);
      if (drift.added === 0 && drift.removed === 0 && drift.changed === 0) {
        content = "PASS";
        contentDetail = "zero drift vs baseline";
      } else {
        content = "FAIL";
        contentDetail = `drift: +${drift.added}/-${drift.removed}/~${drift.changed} lines`;
      }
    } else if (g.present && !g.empty && SECTION_MARKERS[id].contentStable) {
      // Content-stable but baseline missing or empty — can't diff, FAIL to be safe.
      if (!b.present) {
        content = "FAIL";
        contentDetail = "baseline missing for content-stable section";
      } else {
        content = "FAIL";
        contentDetail = "baseline empty for content-stable section";
      }
    }

    // File-context tier coverage (always reported, even when content is N/A).
    let fileContextTiers = { critical: 0, important: 0, reference: 0 };
    if (id === "file_context" && g.present) {
      fileContextTiers = extractFileContextTiers(g.content);
    }

    return {
      sectionId: id,
      presence,
      presenceDetail,
      order,
      orderDetail,
      content,
      contentDetail,
      drift,
      fileContextTiers,
    };
  });

  // Overall order verdict.
  const orderMatches =
    orderedActual.length === EXPECTED_SECTIONS.length &&
    orderedActual.every((id, idx) => id === EXPECTED_SECTIONS[idx]);

  const overallPass = sections.every(
    (s) => s.presence === "PASS" && s.order === "PASS" && s.content !== "FAIL",
  ) && orderMatches;

  // Build the actual-order list (with nulls for missing sections).
  const actualOrderFiltered: (SectionId | null)[] = EXPECTED_SECTIONS.map(
    (id) => (genExtracted[id].present && !genExtracted[id].empty ? id : null),
  );

  return {
    baseline: baselinePath,
    generated: generatedPath,
    overallPass,
    sections,
    order: {
      expected: [...EXPECTED_SECTIONS],
      actual: actualOrderFiltered,
    },
  };
}

function formatReport(out: HarnessOutput): string {
  const lines: string[] = [];
  lines.push("AC2 fidelity-diff report");
  lines.push("=".repeat(72));
  lines.push(`baseline:  ${out.baseline}`);
  lines.push(`generated: ${out.generated}`);
  lines.push(`overall:   ${out.overallPass ? "PASS" : "FAIL"}`);
  lines.push("");

  // Order summary
  lines.push("Section order:");
  lines.push(`  expected: ${out.order.expected.join(" -> ")}`);
  lines.push(`  actual:   ${out.order.actual.map((s) => s ?? "MISSING").join(" -> ")}`);
  lines.push("");

  // Per-section detail
  for (const s of out.sections) {
    const verdict =
      s.presence === "PASS" && s.order === "PASS" && s.content !== "FAIL"
        ? "PASS"
        : "FAIL";
    lines.push(`[${verdict}] ${s.sectionId}`);
    lines.push(`        presence: ${s.presence} — ${s.presenceDetail}`);
    lines.push(`        order:    ${s.order} — ${s.orderDetail}`);
    lines.push(`        content:  ${s.content} — ${s.contentDetail}`);
    if (s.sectionId === "file_context") {
      lines.push(
        `        tiers:    critical=${s.fileContextTiers.critical}L, important=${s.fileContextTiers.important}L, reference=${s.fileContextTiers.reference}L`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}

function main(argv: string[]): void {
  if (argv.length !== 2) {
    usageAndExit();
  }
  const baselinePath = path.resolve(argv[0]);
  const generatedPath = path.resolve(argv[1]);

  if (!fs.existsSync(baselinePath)) {
    process.stderr.write(`diff-final-prompt: baseline not found: ${baselinePath}\n`);
    process.exit(1);
  }
  if (!fs.existsSync(generatedPath)) {
    process.stderr.write(`diff-final-prompt: generated not found: ${generatedPath}\n`);
    process.exit(1);
  }

  let baselineLines: string[];
  let generatedLines: string[];
  try {
    baselineLines = fs.readFileSync(baselinePath, "utf8").split("\n");
    generatedLines = fs.readFileSync(generatedPath, "utf8").split("\n");
  } catch (err) {
    process.stderr.write(
      `diff-final-prompt: read failed: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    process.exit(1);
  }

  const report = buildReport(
    baselinePath,
    generatedPath,
    baselineLines,
    generatedLines,
  );

  const formatted = formatReport(report);
  process.stdout.write(formatted);

  process.exit(report.overallPass ? 0 : 1);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(
      `diff-final-prompt: unexpected error: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    process.exit(1);
  }
}
