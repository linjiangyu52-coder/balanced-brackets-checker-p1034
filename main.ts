// Balanced brackets checker for make.fun.
//
// The harness puts one input file in /input/<id>.in and expects the
// verdicts in /output/<id>.out: one lowercase "true" or "false" per
// input line, each followed by an LF, nothing else.
//
// Only the six bracket characters () [] {} count; every other byte is
// ignored. A line is balanced when each opener is closed by the same
// kind later on the same line and closers come in reverse opening
// order; an empty line, or a line with no brackets at all, is true.
//
// The scan is a single pass over the raw bytes. Lines end at LF only,
// and the bracket bytes and LF are ASCII, so they can never occur
// inside a multi-byte UTF-8 sequence: scanning bytes is exact for any
// script, emoji, byte-order mark, NUL or separator character in the
// file, and none of those needs decoding. The stack holds the closer
// each open bracket is waiting for, so a closer either matches the top
// of the stack or settles the line as false; once a line is settled
// false the rest of it is skipped without stack work, and the verdict
// is written when its LF arrives. Nothing carries across an LF.
//
// For local testing, two optional arguments name the input and output
// files directly: node main.ts <input.in> <output.out>

const fs = require("fs");
const path = require("path");

const LF = 10; // \n
const L_PAREN = 40; // (
const R_PAREN = 41; // )
const L_BRACKET = 91; // [
const R_BRACKET = 93; // ]
const L_BRACE = 123; // {
const R_BRACE = 125; // }

function verdicts(data) {
  const out = [];
  // Expected closers for the brackets currently open on this line.
  // The brief's deepest nest is 10,800; the stack still grows past
  // that rather than trusting the bound.
  let stack = new Uint8Array(16384);
  let depth = 0;
  let broken = false;
  let lineHasBytes = false;

  for (let i = 0; i < data.length; i++) {
    const b = data[i];
    if (b === LF) {
      out.push(!broken && depth === 0 ? "true\n" : "false\n");
      depth = 0;
      broken = false;
      lineHasBytes = false;
      continue;
    }
    lineHasBytes = true;
    if (broken) continue;
    if (b === L_PAREN || b === L_BRACKET || b === L_BRACE) {
      if (depth === stack.length) {
        const grown = new Uint8Array(stack.length * 2);
        grown.set(stack);
        stack = grown;
      }
      // The closer this opener waits for: ( waits for ), [ for ], { for }.
      stack[depth++] = b === L_PAREN ? R_PAREN : b === L_BRACKET ? R_BRACKET : R_BRACE;
    } else if (b === R_PAREN || b === R_BRACKET || b === R_BRACE) {
      if (depth === 0 || stack[--depth] !== b) broken = true;
    }
    // Every other byte is ignored, wherever it stands.
  }

  if (lineHasBytes) {
    // The brief ends every line with an LF; a final line without one
    // still gets its verdict instead of being dropped.
    out.push(!broken && depth === 0 ? "true\n" : "false\n");
  }
  return out.join("");
}

function main() {
  let inputPath = process.argv[2];
  let outputPath = process.argv[3];
  if (!inputPath) {
    const names = fs
      .readdirSync("/input")
      .filter((name) => name.endsWith(".in"))
      .sort();
    if (names.length === 0) throw new Error("no .in file in /input");
    inputPath = path.join("/input", names[0]);
    outputPath = path.join("/output", names[0].slice(0, -3) + ".out");
  }
  const data = fs.readFileSync(inputPath);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, verdicts(data));
}

main();
