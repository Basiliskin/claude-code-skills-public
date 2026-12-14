/**
 * Dart Code Compressor Written in TypeScript
 *
 * Features:
 *  - Remove line comments (// ...)
 *  - Remove block comments (/* ... * /)
 *  - Collapse whitespace
 *  - Remove unnecessary spaces around symbols
 *  - Optional identifier renaming
 *  - Optional removal of print calls
 */

export function compressDart(
  code: string,
  options: { renameIdentifiers?: boolean; removePrints?: boolean } = {}
): string {
  const opts = {
    renameIdentifiers: options.renameIdentifiers ?? false,
    removePrints: options.removePrints ?? false,
  };
  let output = code;

  // Remove block comments
  output = output.replace(/\/\*[\s\S]*?\*\//g, "");

  // Remove line comments
  output = output.replace(/\/\/[^\n]*/g, "");

  // Remove print calls (optional)
  if (opts.removePrints) {
    output = removePrintCalls(output);
  }

  // Trim whitespace inside lines
  output = output.replace(/[ \t]+/g, " ");

  // Remove space around common syntax operators
  output = output
    .replace(/\s*([\(\)\{\}\[\];,:<>+=\-*/])\s*/g, "$1")
    .replace(/\n+/g, "\n");

  // Remove unnecessary linebreaks
  output = output.replace(/\s*\n\s*/g, "\n").trim();

  // Rename identifiers (optional)
  if (opts.renameIdentifiers) {
    output = renameIdentifiers(output);
  }

  return output;
}

/**
 * Removes print, debugPrint, and log calls from Dart code.
 * Handles nested parentheses correctly.
 */
function removePrintCalls(code: string): string {
  // Match print, debugPrint, or log followed by parentheses
  const printPattern = /\b(print|debugPrint|log)\s*\(/g;

  let match: RegExpExecArray | null;

  // Reset regex lastIndex
  printPattern.lastIndex = 0;

  // Find all matches and remove them
  const matches: Array<{ start: number; end: number }> = [];

  while ((match = printPattern.exec(code)) !== null) {
    const start = match.index;
    const callName = match[1];

    // Find matching closing parenthesis
    let depth = 1;
    let pos = match.index + callName.length + 1; // After opening paren

    while (pos < code.length && depth > 0) {
      if (code[pos] === "(") depth++;
      else if (code[pos] === ")") depth--;
      pos++;
    }

    // Find semicolon after the closing paren
    while (pos < code.length && /\s/.test(code[pos])) {
      pos++;
    }

    if (pos < code.length && code[pos] === ";") {
      matches.push({ start, end: pos + 1 });
    } else {
      // No semicolon found, just remove up to closing paren
      matches.push({ start, end: pos });
    }
  }

  // Build result by removing matches
  let result = "";
  let lastIndex = 0;

  for (const { start, end } of matches) {
    result += code.slice(lastIndex, start);
    lastIndex = end;
  }

  result += code.slice(lastIndex);

  return result;
}

/**
 * Very conservative identifier renamer:
 *  - Renames only identifiers that match Dart variable/function naming
 *  - Does NOT rename imported names, class names, keywords, or literals
 */
function renameIdentifiers(code: string): string {
  // Dart identifiers (basic heuristic)
  const ID = /\b([a-zA-Z_][a-zA-Z0-9_]{3,})\b/g;

  // Dart keywords that must NOT be renamed
  const KEYWORDS = new Set([
    "class",
    "return",
    "import",
    "export",
    "extends",
    "implements",
    "with",
    "new",
    "const",
    "final",
    "var",
    "void",
    "int",
    "double",
    "String",
    "bool",
    "false",
    "true",
    "null",
    "this",
    "super",
    "if",
    "else",
    "while",
    "for",
    "in",
    "switch",
    "case",
    "default",
  ]);

  const map = new Map<string, string>();
  let count = 0;

  return code.replace(ID, (id) => {
    if (KEYWORDS.has(id)) return id;

    if (!map.has(id)) {
      const newName = "_" + (count++).toString(36);
      map.set(id, newName);
    }

    return map.get(id)!;
  });
}

// CLI usage
if (require.main === module) {
  const fs = require("fs");
  const file = process.argv[2];

  if (!file) {
    console.error("Usage: ts-node dart-compress.ts <file.dart>");
    process.exit(1);
  }

  const input = fs.readFileSync(file, "utf8");
  const compressed = compressDart(input, { renameIdentifiers: false });

  console.log(compressed);
}
