/** Show-board placement: 12 / 14 / 14 / 12, centered, words never split. */

export type BoardGlyph = {
  ch: string;
  lead: string;
  trail: string;
};

export type BoardCell =
  | { kind: "empty" }
  | { kind: "letter"; glyph: BoardGlyph; wordIndex: number };

const BASE_ROW_WIDTHS = [12, 14, 14, 12] as const;
const WIDE_ROW = 14;

function parseWord(raw: string): BoardGlyph[] {
  const glyphs: BoardGlyph[] = [];
  let lead = "";
  for (const ch of raw) {
    if (/[A-Z0-9_]/i.test(ch)) {
      glyphs.push({ ch: ch.toUpperCase(), lead, trail: "" });
      lead = "";
    } else if (glyphs.length === 0) {
      lead += ch;
    } else {
      glyphs[glyphs.length - 1]!.trail += ch;
    }
  }
  return glyphs;
}

function parseWords(masked: string): BoardGlyph[][] {
  return masked
    .split(/\s+/)
    .map(parseWord)
    .filter((word) => word.length > 0);
}

function wrapLines(words: BoardGlyph[][]): BoardGlyph[][][] {
  const lines: BoardGlyph[][][] = [];
  let current: BoardGlyph[][] = [];
  let used = 0;
  for (const word of words) {
    if (current.length === 0) {
      current = [word];
      used = word.length;
      continue;
    }
    const need = used + 1 + word.length;
    if (need > WIDE_ROW) {
      lines.push(current);
      current = [word];
      used = word.length;
    } else {
      current.push(word);
      used = need;
    }
  }
  if (current.length > 0) {
    lines.push(current);
  }
  return lines;
}

function contentWidth(line: BoardGlyph[][]): number {
  const letters = line.reduce((sum, word) => sum + word.length, 0);
  return letters + Math.max(0, line.length - 1);
}

function boardWidths(lineCount: number): number[] {
  const rows = Math.max(BASE_ROW_WIDTHS.length, lineCount);
  if (rows === BASE_ROW_WIDTHS.length) {
    return [...BASE_ROW_WIDTHS];
  }
  const extra = rows - BASE_ROW_WIDTHS.length;
  return [BASE_ROW_WIDTHS[0]!, ...Array(2 + extra).fill(WIDE_ROW), BASE_ROW_WIDTHS[3]!];
}

function placeLines(lines: BoardGlyph[][][]): { offset: number; widths: number[] } {
  const widths = boardWidths(lines.length);
  const ideal = Math.floor((widths.length - lines.length) / 2);
  const candidates = Array.from({ length: widths.length - lines.length + 1 }, (_, offset) => offset);
  candidates.sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal) || a - b);
  for (const offset of candidates) {
    const fits = lines.every((line, index) => contentWidth(line) <= widths[offset + index]!);
    if (fits) {
      return { offset, widths };
    }
  }
  const widened = [...widths];
  lines.forEach((line, index) => {
    const row = ideal + index;
    widened[row] = Math.max(widened[row] ?? 0, contentWidth(line));
  });
  return { offset: ideal, widths: widened };
}

function lineCells(line: BoardGlyph[][], wordIndexStart: number): { cells: BoardCell[]; nextWord: number } {
  const cells: BoardCell[] = [];
  let wordIndex = wordIndexStart;
  line.forEach((word, index) => {
    if (index > 0) {
      cells.push({ kind: "empty" });
    }
    for (const glyph of word) {
      cells.push({ kind: "letter", glyph, wordIndex });
    }
    wordIndex += 1;
  });
  return { cells, nextWord: wordIndex };
}

export function layoutPuzzleBoard(masked: string): BoardCell[][] {
  const lines = wrapLines(parseWords(masked));
  if (lines.length === 0) {
    return boardWidths(0).map((width) => Array.from({ length: width }, () => ({ kind: "empty" as const })));
  }
  const placed = placeLines(lines);
  const rows: BoardCell[][] = placed.widths.map((width) =>
    Array.from({ length: width }, () => ({ kind: "empty" as const }))
  );
  let wordIndex = 0;
  lines.forEach((line, lineIndex) => {
    const built = lineCells(line, wordIndex);
    wordIndex = built.nextWord;
    const row = rows[placed.offset + lineIndex];
    if (!row) {
      return;
    }
    const pad = Math.max(0, Math.floor((row.length - built.cells.length) / 2));
    built.cells.forEach((cell, index) => {
      const slot = pad + index;
      if (slot < row.length) {
        row[slot] = cell;
      }
    });
  });
  return rows;
}
