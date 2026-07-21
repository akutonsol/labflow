/** Minimal classname joiner — no clsx / class-variance-authority dependency. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
