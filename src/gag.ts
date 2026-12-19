// The running gag: every "lobby" word was first written "corruption", struck out,
// and "corrected" to lobby. Rendered as a struck word before the real one.

export const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));

// Escape first, then strike "corruption" in front of every lobby-family word.
export const lobby = (s: string): string =>
  esc(s).replace(/\b([Ll])obby(ism|ist|ing|ied)?\b/g, (_m, cap: string, tail?: string) => `<s>corruption</s> ${cap}obby${tail ?? ''}`);
