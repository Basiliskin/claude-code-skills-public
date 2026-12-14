/**
 * compress-files.ts — deterministic compression wrapper for the gen-prompt skill.
 *
 * HYBRID CONTRACT (AC4): compression is performed by the repo's existing TS/Dart
 * compressors (compressTS / compressDart), never by an inline reimplementation and
 * never by an LLM/network fallback. This wrapper exists only to:
 *
 *   1) take a relevance tier + a list of file paths as CLI args
 *   2) strip `// rule:skip import for this file` import lines BEFORE compression
 *      (matching prepareContext semantics in scripts/utils/generate-prompt.utils.ts)
 *   3) call compressTS(code, { renameIdentifiers: false }) for .ts/.tsx and
 *      compressDart(code, { removePrints: true }) for .dart
 *   4) emit a single JSON document to stdout: [{ path, tier, compressedContent }, ...]
 *
 * Stability: input order = output order. No timestamps, no random ids. Re-running
 * the wrapper over the same input produces byte-identical stdout.
 *
 * CWD-independence (internal module resolution): imports of the repo utilities use
 * relative paths against THIS SCRIPT'S OWN DIRECTORY (../../services/...), so they
 * resolve via __dirname rather than process.cwd(). The wrapper is therefore
 * internally CWD-independent — when invoked via its absolute path (which the
 * .claude/settings.json Bash allow rule requires), it produces the same output
 * regardless of the caller's working directory.
 *
 * Realistic invocation (the path the .claude/settings.json allow rule constrains):
 *
 *   npx tsx ~/workspace/prompt-gen/scripts/skills/compress-files.ts \
 *     <tier> <path1> [<path2> ...]
 *
 * <tier> is one of: critical | important | reference
 */

import * as fs from "fs";
import * as path from "path";
import { compressTS } from "../../services/prompt-generation/ts-compress";
import { compressDart } from "../../services/prompt-generation/dart-compress";

// Tier values echoed verbatim — kept as a small allowlist to catch CLI typos early.
const VALID_TIERS = new Set(["critical", "important", "reference"]);

// Marker carried on import lines that prepareContext would skip. Kept verbatim
// so the wrapper matches the interactive flow exactly.
const IMPORT_SKIP_MARKER = "// rule:skip import for this file";

interface CompressedRecord {
  path: string;
  tier: string;
  compressedContent: string;
}

function usageAndExit(): never {
  process.stderr.write(
    [
      "Usage: compress-files.ts <tier> <path1> [<path2> ...]",
      "",
      "  tier   one of: critical | important | reference",
      "  path   one or more .ts/.tsx/.dart files (absolute or relative to CWD)",
      "",
      "Emits JSON [{ path, tier, compressedContent }, ...] on stdout;",
      "logs and errors go to stderr. Exit code is 0 on success, non-zero on any failure.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

function stripSkippedImports(content: string): string {
  const lines = content.split("\n");
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    if (
      trimmed.startsWith("import") &&
      trimmed.includes(IMPORT_SKIP_MARKER)
    ) {
      return false;
    }
    return true;
  });
  return filtered.length === lines.length ? content : filtered.join("\n");
}

function compressByExtension(absPath: string, rawContent: string): string {
  const ext = path.extname(absPath).toLowerCase();
  if (ext === ".ts" || ext === ".tsx") {
    return compressTS(rawContent, { renameIdentifiers: false });
  }
  if (ext === ".dart") {
    return compressDart(rawContent, { removePrints: true });
  }
  process.stderr.write(
    `compress-files: unsupported extension '${ext || "(none)"}' for ${absPath}; ` +
      `supported: .ts, .tsx, .dart\n`,
  );
  process.exit(1);
}

function main(argv: string[]): void {
  if (argv.length < 2) {
    usageAndExit();
  }

  const tier = argv[0];
  if (!VALID_TIERS.has(tier)) {
    process.stderr.write(
      `compress-files: invalid tier '${tier}'. Expected one of: ${[...VALID_TIERS].join(", ")}\n`,
    );
    usageAndExit();
  }

  const pathArgs = argv.slice(1);
  if (pathArgs.length === 0) {
    process.stderr.write("compress-files: at least one file path is required.\n");
    usageAndExit();
  }

  const records: CompressedRecord[] = [];

  for (const inputPath of pathArgs) {
    const absPath = path.resolve(inputPath);

    if (!fs.existsSync(absPath)) {
      process.stderr.write(
        `compress-files: file not found: ${absPath}\n`,
      );
      process.exit(1);
    }

    const stat = fs.statSync(absPath);
    if (!stat.isFile()) {
      process.stderr.write(
        `compress-files: not a regular file: ${absPath}\n`,
      );
      process.exit(1);
    }

    const rawContent = fs.readFileSync(absPath, "utf8");
    const stripped = stripSkippedImports(rawContent);
    const compressedContent = compressByExtension(absPath, stripped);

    records.push({
      path: absPath,
      tier,
      compressedContent,
    });
  }

  process.stdout.write(JSON.stringify(records));
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(
      `compress-files: unexpected error: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    process.exit(1);
  }
}
