const TITLE_BEFORE_DOT = /\b(Mr|Mrs|Ms|Miss|Dr|Rev|Prof|Pastor)\.(?=\S)/gi;

function capitalizeSegment(segment: string): string {
  if (!segment) return segment;
  if (/^\p{L}\.$/u.test(segment)) return segment.toLocaleUpperCase();
  if (!/^\p{L}/u.test(segment)) return segment;
  const lower = segment.toLocaleLowerCase();
  return lower.replace(/^\p{L}/u, (first) => first.toLocaleUpperCase());
}

/**
 * Formats a person's name into consistent Proper Case:
 * trims/collapses whitespace, lowercases then capitalizes each word part,
 * and preserves initials, hyphens, apostrophes, titles and non-ASCII letters.
 */
export function toProperName(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(TITLE_BEFORE_DOT, (_match, title: string) => `${title}. `)
    .split(" ")
    .map((word) => word.split("-").map((part) => part.split("'").map(capitalizeSegment).join("'")).join("-"))
    .join(" ");
}
