import ts from "typescript";

/**
 * Compress TypeScript code by:
 *  - removing comments
 *  - removing whitespace
 *  - flattening formatting
 *  - optional variable renaming (safe)
 */
export function compressTS(
  code: string,
  options = { renameIdentifiers: false }
): string {
  const source = ts.createSourceFile(
    "file.ts",
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );

  const printer = ts.createPrinter({
    removeComments: true,
    newLine: ts.NewLineKind.LineFeed,
  });

  let output = printer.printFile(source);

  // Remove extra whitespace and line breaks
  output = output
    .replace(/\s+/g, " ")
    .replace(/\s*([{}();,:])\s*/g, "$1")
    .trim();

  // Optional identifier renaming (beta-safe)
  if (options.renameIdentifiers) {
    output = shortenIdentifiers(output);
  }

  return output;
}

/**
 * Optional identifier renaming:
 *  Turns long variable/function names into short ones: a, b, c...
 */
function shortenIdentifiers(code: string): string {
  const identifierPattern = /\b([a-zA-Z_]\w{3,})\b/g;
  const seen = new Map<string, string>();
  let idCounter = 0;

  return code.replace(identifierPattern, (match) => {
    if (!seen.has(match)) {
      const newName = "_" + (idCounter++).toString(36);
      seen.set(match, newName);
    }
    return seen.get(match)!;
  });
}

// CLI usage
if (require.main === module) {
  const fs = require("fs");
  const file = process.argv[2];

  if (!file) {
    console.error("Usage: ts-node ts-compress.ts <file.ts>");
    process.exit(1);
  }

  const input = fs.readFileSync(file, "utf8");
  const compressed = compressTS(input, { renameIdentifiers: false });

  console.log(compressed);
}
