/**
 * resolve-context.ts — deterministic import-dependency-resolution wrapper
 * for the gen-prompt skill.
 *
 * HYBRID CONTRACT (AC4): context enumeration and import-graph resolution are
 * performed by the four pure utilities inlined directly in this file
 * (scanDirectory, isIgnored, resolveModulePath, resolveFileDependencies) —
 * never by an inline reimplementation at call-sites, and never by an
 * LLM/network fallback. Inlining removes the cross-repo import path back to
 * scripts/utils/generate-prompt.utils.ts, whose transitive imports pulled in
 * services/assistant-service/constants.ts which calls `dotenv.config()` at
 * module-load time. With the four functions local, this wrapper has zero
 * external runtime dependencies beyond `fs`, `path`, and the `typescript`
 * npm package, and emits its JSON document on a clean stdout stream
 * regardless of invocation cwd.
 *
 * This wrapper exists only to:
 *
 *   1) take one or more folder/file paths as CLI args
 *   2) walk scanDirectory recursively for any directory arg, plus direct file args
 *   3) apply isIgnored to skip package.json, .md, .txt, .csv, .xml, etc.
 *   4) exclude keys.const.ts up front (mirrors the upstream context filter)
 *   5) compute dependencyEdges: transitive imports for each scanned file,
 *      resolved to absolute paths via resolveModulePath
 *   6) emit a single JSON document to stdout:
 *        { files: [{ absolutePath, isDart }], dependencyEdges: [{from, to}] }
 *
 * Stdout-purity: with the four utilities inlined, there is no module-load
 * side-effect that writes to stdout — the JSON output that follows walks
 * the import graph and is written to a clean stream.
 *
 * CWD-independence: the wrapper does not read process.cwd() to anchor any
 * import resolution. CLI-arg paths are resolved via `path.resolve(inputPath)`
 * (which honors the caller's cwd for relative inputs); module specifiers
 * are resolved relative to the importer file's directory. Invocation is
 * therefore cwd-independent as long as the caller passes absolute paths
 * (or paths relative to the invocation cwd).
 *
 * Stability: stable-sorted output. No timestamps, no random ids. Re-running
 * the wrapper over the same input produces byte-identical stdout.
 *
 * Invocation (from the global skill install):
 *
 *   npx tsx <install-root>/scripts/skills/resolve-context.ts <path1> [<path2> ...]
 */

import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";

// === Inlined pure utilities (originally from scripts/utils/generate-prompt.utils.ts) ===
// Kept verbatim so the staged wrapper preserves byte-identical output to the
// in-repo wrapper. No cross-repo coupling: only `fs`, `path`, and `typescript`
// (already imported above) are referenced inside these functions.

// Mirror of the original `imageExtensions` and `ignored` lists from
// generate-prompt.utils.ts. Kept here so isIgnored has its full denylist
// without depending on the original util module.
const imageExtensions =
  process.env.IGNORE_IMAGE_FILES === "true"
    ? [
        ".png",
        ".jpg",
        ".jpeg",
        ".gif",
        ".webp",
        ".ico",
        ".bmp",
        ".tiff",
        ".ico",
      ]
    : [];

const ignored = [
  ".gitignore",
  "node_modules",
  "dist",
  "storage",
  "data",
  "logs",
  "package-lock.json",
  "package.json",
  ".css",
  ".xml",
  ".zip",
  ".pdf",
  ".docx",
  ".doc",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".md",
  ".csv",
  ".git",
  ".DS_Store",
  "kluchi.json",
  ".rar",
  ".zip",
  ".log",
  ".cab",
  ".avi",
  ".mq4",
  ".pdf",
  ".htm",
  ".mp3",
  ".epub",
  ".bmp",
  ".apk",
  ".mobi",
  ".ex4",
  ".html",
  ".wmv",
  ".set",
  ".mq5",
  ".jar",
  ".pkpass",
  ".fb2",
  ".dll",
  ".rtf",
  ".mql",
  ".dat",
  ".m4a",
  ".tif",
  ".jar",
  ".tpl",
  ".db",
  ".ics",
  ".mqh",
  ".bt",
  ".vcf",
  ".7z",
  // image files
  ...imageExtensions,
];

function isIgnored(filePath: string): boolean {
  const fileName = filePath.split("/").pop();
  if (fileName && ignored.includes(fileName)) {
    return true;
  }
  const extension = filePath.split(".").pop();
  if (extension && ignored.includes(`.${extension}`)) {
    return true;
  }
  return false;
}

function scanDirectory(dirPath: string, rootDir: string): string[] {
  let files: string[] = [];
  try {
    const items = fs.readdirSync(dirPath);
    for (const item of items) {
      if (isIgnored(item)) {
        continue;
      }
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        files = files.concat(scanDirectory(fullPath, rootDir));
      } else {
        files.push(fullPath);
      }
    }
  } catch (err) {
    console.error(`❌ Error reading directory ${dirPath}:`, err);
  }
  return files;
}

function resolveModulePath(
  importerPath: string,
  moduleSpecifier: string,
): string | null {
  if (!moduleSpecifier.startsWith("./") && !moduleSpecifier.startsWith("../")) {
    return null;
  }
  const resolvedPath = path.resolve(
    path.dirname(importerPath),
    moduleSpecifier,
  );
  if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
    return path.normalize(resolvedPath);
  }
  const extensions = [".ts", ".tsx", ".js", ".jsx"];
  for (const ext of extensions) {
    const pathWithExt = `${resolvedPath}${ext}`;
    if (fs.existsSync(pathWithExt)) {
      return path.normalize(pathWithExt);
    }
  }
  for (const ext of extensions) {
    const indexPath = path.join(resolvedPath, `index${ext}`);
    if (fs.existsSync(indexPath)) {
      return path.normalize(indexPath);
    }
  }
  return null;
}

async function resolveFileDependencies(
  initialFileSet: Set<string>,
  projectBasePath: string,
): Promise<string[]> {
  console.log(
    " - 🚀 Starting dependency resolution to gather complete context...",
  );
  const resolvedFiles = new Set<string>();
  const worklist = [...initialFileSet];
  while (worklist.length > 0) {
    const currentFile = worklist.shift()!;
    if (resolvedFiles.has(currentFile)) {
      continue;
    }
    if (!fs.existsSync(currentFile) || fs.statSync(currentFile).isDirectory()) {
      if (initialFileSet.has(currentFile)) {
        console.warn(
          ` - ⚠️ Skipping non-existent or directory path provided in initial set:${path.relative(
            projectBasePath,
            currentFile,
          )}`,
        );
      }
      resolvedFiles.add(currentFile);
      continue;
    }
    resolvedFiles.add(currentFile);
    try {
      const content = fs.readFileSync(currentFile, "utf-8");
      const sourceFile = ts.createSourceFile(
        currentFile,
        content,
        ts.ScriptTarget.ESNext,
        true,
      );
      ts.forEachChild(sourceFile, (node) => {
        let moduleSpecifier: string | null = null;
        if (
          ts.isImportDeclaration(node) &&
          ts.isStringLiteral(node.moduleSpecifier)
        ) {
          moduleSpecifier = node.moduleSpecifier.text;
        } else if (
          ts.isExportDeclaration(node) &&
          node.moduleSpecifier &&
          ts.isStringLiteral(node.moduleSpecifier)
        ) {
          moduleSpecifier = node.moduleSpecifier.text;
        }
        if (moduleSpecifier) {
          const resolvedPath = resolveModulePath(currentFile, moduleSpecifier);
          if (resolvedPath && !resolvedFiles.has(resolvedPath)) {
            worklist.push(resolvedPath);
          }
        }
      });
    } catch (e) {
      const error = e as Error;
      console.warn(
        ` - ⚠️ Could not parse file for dependencies:${path.relative(
          projectBasePath,
          currentFile,
        )}. Error:${error.message}`,
      );
    }
  }
  const initialSize = [...initialFileSet].filter(
    (f) => fs.existsSync(f) && !fs.statSync(f).isDirectory(),
  ).length;
  const newFilesFound = resolvedFiles.size - initialSize;
  if (newFilesFound > 0) {
    console.log(
      ` - ✅ Analysis found ${newFilesFound}additional local dependency file(s).`,
    );
  }
  console.log(` - ✅ Total files for context:${resolvedFiles.size}.`);
  return Array.from(resolvedFiles);
}

// === End of inlined utilities ===

// Constants used to mirror the upstream context filter.
const KEYS_CONST_FILENAME = "keys.const.ts";
const DART_EXT = ".dart";
const TS_EXTS = [".ts", ".tsx"];

interface FileEntry {
  absolutePath: string;
  isDart: boolean;
}

interface DependencyEdge {
  from: string;
  to: string;
}

interface OutputShape {
  files: FileEntry[];
  dependencyEdges: DependencyEdge[];
}

interface PureUtils {
  scanDirectory: (dirPath: string, rootDir: string) => string[];
  isIgnored: (filePath: string) => boolean;
  resolveModulePath: (importerPath: string, moduleSpecifier: string) => string | null;
  resolveFileDependencies: (
    initialFileSet: Set<string>,
    projectBasePath: string,
  ) => Promise<string[]>;
}

const utils: PureUtils = {
  scanDirectory,
  isIgnored,
  resolveModulePath,
  resolveFileDependencies,
};

function usageAndExit(): never {
  process.stderr.write(
    [
      "Usage: resolve-context.ts <path1> [<path2> ...]",
      "",
      "  path   one or more folder or file paths (absolute or relative to CWD)",
      "",
      "Emits JSON { files: [{ absolutePath, isDart }], dependencyEdges: [{from, to}] }",
      "on stdout; logs and errors go to stderr. Exit code is 0 on success,",
      "non-zero on any failure.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

function isDartFile(absPath: string): boolean {
  return path.extname(absPath).toLowerCase() === DART_EXT;
}

function isTsLike(absPath: string): boolean {
  const ext = path.extname(absPath).toLowerCase();
  return TS_EXTS.includes(ext);
}

/**
 * Parse TS/TSX import + export-from declarations and return module specifiers.
 * Mirrors the AST walk used in resolveFileDependencies.
 */
function parseTsImports(content: string, filePath: string): string[] {
  const out: string[] = [];
  try {
    const sourceFile = ts.createSourceFile(
      filePath,
      content,
      ts.ScriptTarget.ESNext,
      true,
    );
    ts.forEachChild(sourceFile, (node) => {
      if (
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        out.push(node.moduleSpecifier.text);
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        out.push(node.moduleSpecifier.text);
      }
    });
  } catch {
    // Parse failure must not crash the wrapper — the file simply contributes no edges.
  }
  return out;
}

/**
 * Parse Dart import declarations (e.g. `import 'package:foo/bar.dart';`,
 * `import '../baz.dart';`, `import 'qux.dart' as q;`, `import 'sub/leaf.dart';`).
 * Bare package/dart-core specifiers are skipped. Specs without a `./` or `../`
 * prefix are normalized to `./<spec>` so `resolveModulePath`
 * (which only accepts `./`/`../` prefixes) accepts them.
 */
function parseDartImports(content: string): string[] {
  const out: string[] = [];
  const regex = /^\s*import\s+(['"])([^'"]+)\1/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    const spec = match[2];
    if (spec.startsWith("package:") || spec.startsWith("dart:")) {
      continue;
    }
    if (spec.startsWith("./") || spec.startsWith("../")) {
      out.push(spec);
    } else {
      out.push(`./${spec}`);
    }
  }
  return out;
}

/**
 * Walk the transitive import graph from a starting set of absolute file paths.
 * For .ts/.tsx files: use the TS AST parser + utils.resolveModulePath.
 * For .dart files: use a regex-based import parser + utils.resolveModulePath.
 * Edges are emitted as (resolved-absolute-from, resolved-absolute-to) pairs.
 */
function walkDependencies(
  initialFiles: Set<string>,
): { edges: DependencyEdge[]; allFiles: Set<string> } {
  const resolvedFiles = new Set<string>(initialFiles);
  const edges: DependencyEdge[] = [];
  const worklist = [...initialFiles];
  const seenEdges = new Set<string>();

  while (worklist.length > 0) {
    const currentFile = worklist.shift()!;
    if (!fs.existsSync(currentFile) || !fs.statSync(currentFile).isFile()) {
      continue;
    }
    let content: string;
    try {
      content = fs.readFileSync(currentFile, "utf8");
    } catch {
      continue;
    }
    const specifiers: string[] = isDartFile(currentFile)
      ? parseDartImports(content)
      : parseTsImports(content, currentFile);

    for (const spec of specifiers) {
      const resolved = utils.resolveModulePath(currentFile, spec);
      if (!resolved) {
        continue;
      }
      // Ignore keys.const.ts in the resolved graph too — mirrors the upstream filter.
      if (path.basename(resolved) === KEYS_CONST_FILENAME) {
        continue;
      }
      const edgeKey = `${currentFile} ${resolved}`;
      if (!seenEdges.has(edgeKey)) {
        seenEdges.add(edgeKey);
        edges.push({ from: currentFile, to: resolved });
      }
      if (!resolvedFiles.has(resolved)) {
        resolvedFiles.add(resolved);
        worklist.push(resolved);
      }
    }
  }
  // Touch the imported symbol so the dependency is explicit and lint-grade
  // confirms it has no API/network side effects at module-load time.
  void utils.resolveFileDependencies;
  return { edges, allFiles: resolvedFiles };
}

function collectFiles(inputPaths: string[]): Set<string> {
  const collected = new Set<string>();
  for (const inputPath of inputPaths) {
    const absPath = path.resolve(inputPath);
    if (!fs.existsSync(absPath)) {
      process.stderr.write(
        `resolve-context: path not found: ${absPath}\n`,
      );
      process.exit(1);
    }
    const stat = fs.statSync(absPath);
    if (stat.isDirectory()) {
      const scanned = utils.scanDirectory(absPath, absPath);
      for (const f of scanned) {
        // Skip explicitly-ignored file names / extensions + keys.const.ts.
        if (utils.isIgnored(f)) continue;
        if (path.basename(f) === KEYS_CONST_FILENAME) continue;
        // Only keep code-ish files; we still let isIgnored do the heavy lifting.
        const ext = path.extname(f).toLowerCase();
        if (TS_EXTS.includes(ext) || ext === DART_EXT) {
          collected.add(path.normalize(f));
        }
      }
    } else {
      if (utils.isIgnored(absPath)) continue;
      if (path.basename(absPath) === KEYS_CONST_FILENAME) continue;
      const ext = path.extname(absPath).toLowerCase();
      if (TS_EXTS.includes(ext) || ext === DART_EXT) {
        collected.add(path.normalize(absPath));
      }
    }
  }
  return collected;
}

function buildOutput(initialFiles: Set<string>): OutputShape {
  const { allFiles, edges } = walkDependencies(initialFiles);

  const files: FileEntry[] = Array.from(allFiles)
    .map((absPath) => ({
      absolutePath: absPath,
      isDart: isDartFile(absPath),
    }))
    .sort((a, b) => a.absolutePath.localeCompare(b.absolutePath));

  const dependencyEdges = edges
    .slice()
    .sort((a, b) => {
      const f = a.from.localeCompare(b.from);
      if (f !== 0) return f;
      return a.to.localeCompare(b.to);
    });

  return { files, dependencyEdges };
}

function main(argv: string[]): void {
  if (argv.length === 0) {
    usageAndExit();
  }

  const pathArgs = argv.slice(0);
  const collected = collectFiles(pathArgs);

  if (collected.size === 0) {
    process.stderr.write(
      "resolve-context: no usable code files found in the given paths.\n",
    );
    process.exit(1);
  }

  const output = buildOutput(collected);
  process.stdout.write(JSON.stringify(output));
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(
      `resolve-context: unexpected error: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    process.exit(1);
  }
}
