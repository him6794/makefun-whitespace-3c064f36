// Whitespace Squeezer: collapse runs of space (0x20) / tab (0x09) to a
// single space between other bytes of a line; drop leading/trailing runs;
// preserve LF (0x0A) exactly. Byte-level single pass: every UTF-8
// continuation/lead byte is >= 0x80, so no decoding is ever needed.
// Revised in-session after local grading: the fast path below skips the
// scan entirely when the file holds no blanks at all.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || process.env.INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || process.env.OUTPUT_DIR || '/output';
mkdirSync(outputDir, { recursive: true });

const SP = 0x20, TAB = 0x09, LF = 0x0a;

function squeeze(buf) {
  if (buf.length === 0) return buf; // empty input -> empty output
  // Fast path: no blanks at all -> output is byte-identical to input.
  if (!buf.includes(SP) && !buf.includes(TAB)) return buf;
  const out = Buffer.allocUnsafe(buf.length);
  let w = 0;
  let i = 0;
  const n = buf.length;
  // lineStart: at file start or just after an LF.
  let lineStart = true;
  while (i < n) {
    const b = buf[i];
    if (b === LF) { out[w++] = LF; lineStart = true; i++; continue; }
    if (b === SP || b === TAB) {
      const wasStart = lineStart;
      while (i < n && (buf[i] === SP || buf[i] === TAB)) i++;
      if (i >= n || buf[i] === LF) continue; // trailing run: drop
      if (!wasStart) out[w++] = SP; // interior run: one space
      lineStart = false;
      continue;
    }
    out[w++] = b;
    lineStart = false;
    i++;
  }
  return out.subarray(0, w);
}

for (const name of readdirSync(inputDir).sort()) {
  if (!name.endsWith('.in')) continue;
  const data = readFileSync(join(inputDir, name));
  writeFileSync(join(outputDir, name.slice(0, -3) + '.out'), squeeze(data));
}
