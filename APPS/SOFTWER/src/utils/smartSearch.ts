/**
 * Fast, non-exact fuzzy & multi-token search optimized for large tables/datasets.
 * Supports:
 * - Out-of-order multi-word queries ("upi 500", "darshan ramu")
 * - Case-insensitive partial substring matching
 * - Ordered character subsequence matching
 * - Lightweight bounded edit-distance typo tolerance for short/medium words
 */

const normalizeText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map(normalizeText).join(' ');
    return Object.values(value as Record<string, unknown>)
      .map(normalizeText)
      .join(' ');
  }
  return String(value).toLowerCase().trim();
};

const isSubsequence = (needle: string, haystack: string): boolean => {
  if (!needle) return true;
  let j = 0;
  for (let i = 0; i < haystack.length && j < needle.length; i++) {
    if (haystack[i] === needle[j]) j++;
  }
  return j === needle.length;
};

const boundedEditDistance = (a: string, b: string, maxDist: number): number => {
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > maxDist) return maxDist + 1;
  if (al === 0) return bl;
  if (bl === 0) return al;

  let prev = new Array<number>(bl + 1);
  let curr = new Array<number>(bl + 1);
  for (let j = 0; j <= bl; j++) prev[j] = j;

  for (let i = 1; i <= al; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= bl; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[bl];
};

const scoreToken = (token: string, haystack: string, words: string[]): number => {
  if (!token) return 1;
  const exactIdx = haystack.indexOf(token);
  if (exactIdx !== -1) {
    // Prefix or start-of-string matches score highest
    return exactIdx === 0 || haystack[exactIdx - 1] === ' ' ? 100 : 80;
  }

  // Subsequence match inside a single word or compact phrase
  if (token.length >= 3) {
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (w.startsWith(token)) return 90;
      const allowedDist = token.length >= 6 ? 2 : 1;
      if (token.length >= 4 && boundedEditDistance(token, w, allowedDist) <= allowedDist) {
        return 60 - allowedDist * 10;
      }
      if (token.length <= w.length + 1 && isSubsequence(token, w)) {
        return 45;
      }
    }
    if (haystack.length <= 240 && isSubsequence(token, haystack)) {
      return 30;
    }
  }

  return 0;
};

export function scoreRecordMatch<T>(
  item: T,
  query: string,
  extractor?: (item: T) => unknown[]
): number {
  const q = query.toLowerCase().trim();
  if (!q) return 1;

  const rawText = extractor
    ? extractor(item).map(normalizeText).join(' ')
    : normalizeText(item);

  if (!rawText) return 0;

  // Fast exact full-query path
  const directIdx = rawText.indexOf(q);
  if (directIdx !== -1) {
    return directIdx === 0 ? 200 : 160;
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;

  const words = rawText.split(/[\s,._\-/|:@#()]+/).filter(Boolean);
  let totalScore = 0;

  for (let i = 0; i < tokens.length; i++) {
    const s = scoreToken(tokens[i], rawText, words);
    if (s === 0) return 0; // Every search word must fuzzy-match
    totalScore += s;
  }

  return totalScore / tokens.length;
}

export function smartFilterAndSort<T>(
  items: T[],
  query: string,
  extractor?: (item: T) => unknown[]
): T[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const trimmed = query.trim();
  if (!trimmed) return items;

  const scored: { item: T; score: number }[] = [];
  for (let i = 0; i < items.length; i++) {
    const s = scoreRecordMatch(items[i], trimmed, extractor);
    if (s > 0) scored.push({ item: items[i], score: s });
  }

  // Higher relevance first; preserve original order for ties
  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.item);
}
