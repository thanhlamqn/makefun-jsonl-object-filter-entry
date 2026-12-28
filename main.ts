// JSONL object filter: keep only lines that are JSON objects (RFC 8259).
//
// The grader starts this program with no argument: it reads the only file
// in /input (<id>.in) and writes the passing lines to /output/<id>.out.
// A line ends at LF (0x0A) and nowhere else, so a CR stays part of its
// line and is written back with it. Each passing line is written exactly
// as read, byte for byte, followed by one LF. When nothing passes (an
// empty input included) the output is an empty file, still written.
//
// A line can only be an object when its first non-whitespace byte (JSON
// white space is space, tab and CR here; LF ends the line) is '{', so
// other lines are dropped without parsing. Candidate lines go through
// JSON.parse, which accepts exactly the RFC 8259 grammar: duplicate
// keys, __proto__, 1e400 and escaped lone surrogates pass, while raw
// control characters in strings, bad escapes, leading-zero numbers and
// trailing content are rejected. The parsed value must be a plain
// object: not null and not an array.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = readdirSync(inDir);
const name = names.find((n) => n.endsWith(".in")) ?? names[0];
const buf = readFileSync(inDir + "/" + name);

const kept: Buffer[] = [];
const LF = Buffer.from([10]);
let start = 0;
while (start < buf.length) {
  let end = buf.indexOf(10, start);
  if (end === -1) end = buf.length;
  // First byte that is not JSON white space within the line.
  let i = start;
  while (i < end && (buf[i] === 32 || buf[i] === 9 || buf[i] === 13)) i++;
  if (i < end && buf[i] === 123) {
    // '{' — parse the whole line exactly as written.
    try {
      const value: unknown = JSON.parse(buf.toString("utf8", start, end));
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        // Reuse the line's own LF when it has one; only a passing last
        // line with no LF needs the extra byte appended.
        if (end < buf.length) kept.push(buf.subarray(start, end + 1));
        else kept.push(buf.subarray(start, end), LF);
      }
    } catch {
      // Malformed JSON: the line is dropped.
    }
  }
  start = end + 1;
}

const id = name.endsWith(".in") ? name.slice(0, -3) : name;
writeFileSync(outDir + "/" + id + ".out", Buffer.concat(kept));
