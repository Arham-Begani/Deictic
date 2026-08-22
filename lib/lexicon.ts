/**
 * Cross-modal lexicon.
 *
 * A lecturer speaks words ("negative", "velocity", "change") while the board
 * shows glyphs ("−", "v", "Δ"). Resolving a spoken reference to a visual target
 * therefore requires expanding what is *visible* into what could be *said*.
 * This module owns that expansion. It is deliberately small and inspectable.
 */

/** Glyph or symbol on the board -> words a lecturer may use for it. */
const SYMBOL_TERMS: Record<string, string[]> = {
  "−": ["negative", "minus", "opposite", "reversed", "sign"],
  "-": ["negative", "minus", "opposite", "reversed", "sign"],
  "Δ": ["change", "delta", "difference"],
  "Σ": ["sum", "net", "total"],
  "+": ["plus", "positive", "terminal"],
  "→": ["arrow", "direction", "points", "into", "toward"],
  "×": ["times", "multiplied", "product"],
  "=": ["equals", "gives", "is"],
  "/": ["per", "divided", "divide", "over"],
};

/** Single-letter physics symbol -> words a lecturer may use for it. */
const VARIABLE_TERMS: Record<string, string[]> = {
  p: ["momentum"],
  m: ["mass"],
  v: ["velocity", "speed"],
  a: ["acceleration"],
  t: ["time"],
  F: ["force"],
  I: ["current"],
  V: ["voltage", "potential"],
  R: ["resistance"],
  P: ["power"],
  E: ["energy"],
};

/** Words that carry no referential signal and must not create false matches. */
const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "at", "by", "for",
  "with", "as", "is", "are", "was", "were", "be", "been", "we", "us", "our", "you",
  "it", "its", "now", "then", "so", "if", "can", "will", "get", "gets", "let", "lets",
  "our", "one", "ones", "notice", "first", "next", "shows", "show", "tells", "tell",
  "gives", "give", "read", "reads", "us", "into", "from", "what", "which", "this",
  "that", "here", "there", "these", "those", "his", "her", "their",
]);

/** Subscript/superscript digits normalize to their plain form. */
const SUBSCRIPT_DIGITS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

/**
 * Light suffix stripping so "reverses" and "reversed" collide, without pulling in
 * a full stemmer. Only applied to tokens long enough that the suffix is real.
 */
export function stem(token: string): string {
  if (token.length <= 4) return token;
  for (const suffix of ["ing", "ed", "es", "s"]) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 4) {
      return token.slice(0, token.length - suffix.length);
    }
  }
  return token;
}

/** Split spoken text into meaningful, stemmed content tokens. */
export function speechTokens(text: string): Set<string> {
  const tokens = text
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map(stem);
  return new Set(tokens);
}

/**
 * Expand text that is visibly rendered on the board into the words a lecturer
 * could use to refer to it. `p = mv` becomes {momentum, equals, mass, velocity}.
 */
export function boardTokens(surfaceText: string): Set<string> {
  const tokens = new Set<string>();
  const add = (word: string) => {
    const normalized = word.toLocaleLowerCase();
    if (normalized.length > 1 && !STOP_WORDS.has(normalized)) tokens.add(stem(normalized));
  };

  let buffer = "";
  const flushWord = () => {
    if (!buffer) return;
    // A run of letters is either a spoken word ("incoming", "load") or a short
    // cluster of physics variables ("mv", "IR"). Only the short cluster is
    // expanded per character, or "load" would emit "acceleration" for its `a`.
    if (buffer.length > 2) {
      add(buffer);
    } else {
      for (const character of buffer) {
        for (const term of VARIABLE_TERMS[character] ?? []) add(term);
      }
    }
    buffer = "";
  };

  for (const character of surfaceText) {
    if (SUBSCRIPT_DIGITS[character]) continue;
    // Symbols win over the letter test: Σ and Δ are Unicode letters but read as
    // operators on a board, not as variable names.
    if (SYMBOL_TERMS[character]) {
      flushWord();
      for (const term of SYMBOL_TERMS[character]) add(term);
      continue;
    }
    if (/\p{L}/u.test(character)) {
      buffer += character;
      continue;
    }
    flushWord();
  }
  flushWord();

  return tokens;
}

/** Count of tokens shared between spoken text and rendered board text. */
export function overlap(spoken: Set<string>, board: Set<string>): string[] {
  return [...board].filter((token) => spoken.has(token));
}
