export const SEVERITIES = ['error', 'warn'] as const;

export type Severity = (typeof SEVERITIES)[number];

/**
 * Severity option for the rules this package configures itself (`jsisques/*`, `project-structure/*`
 * and our chosen `warn`s). Upstream preset severities (typescript-eslint, react, next, astro,
 * jsx-a11y) are never touched by this flag.
 */
export interface ISeverityOptions {
  /** Defaults to `error`; `warn` downgrades our own rules back to warnings. */
  severity?: Severity;
}

/** Resolves the severity option, defaulting to `error`, and rejects values outside the closed list. */
export function resolveSeverity(options: ISeverityOptions | undefined): Severity {
  const severity = options?.severity ?? 'error';
  if (!SEVERITIES.includes(severity)) {
    throw new Error(
      `@jsisques/eslint-config: severity must be one of ${SEVERITIES.join(', ')} (received ${JSON.stringify(severity)}).`,
    );
  }
  return severity;
}
