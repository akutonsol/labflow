/**
 * Operational-balance evaluation for the **shipped demonstration fixtures**.
 *
 * This is deliberately separate from `validateDataset.ts` (which enforces
 * universal structural integrity — schemas, references, timestamp ordering).
 * The bands below are **product-demonstration storytelling targets** that keep
 * "Northstar Diagnostics" reading as a busy-but-healthy fictional laboratory.
 *
 * They are **NOT** medical, regulatory, or industry benchmarks, and a buyer who
 * replaces the demo fixtures with their own data can freely ignore them — the
 * dashboard aggregation (Phase 2A) is unchanged and makes no such assumptions.
 *
 * The function is pure: it takes already-computed metrics (plain numbers, from
 * the unchanged dashboard model + dataset) and returns a structured report. It
 * performs no clinical calculation and reads no clock.
 */

/** Inclusive numeric band `[min, max]` (either side may be `null` = unbounded). */
export type Band = readonly [min: number | null, max: number | null];

/** The frozen demonstration-story bands (not clinical/industry standards). */
export const DEMONSTRATION_BALANCE_BANDS = {
  receivedToday: [14, 20] as Band,
  previousDayReceived: [10, 18] as Band,
  dayOverDayPercentAbs: [null, 60] as Band,
  pendingAccessioning: [1, 3] as Band,
  activeWork: [20, 34] as Band,
  /** Blocked / STAT / overdue are expressed as a *share* of active work. */
  blockedShare: [0, 0.15] as Band,
  statShare: [0, 0.15] as Band,
  overdueShare: [0, 0.25] as Band,
  blockedActiveMin: 1,
  statActiveMin: 1,
  overdueActiveMin: 2,
  awaitingReview: [3, 6] as Band,
  awaitingReviewCritical: [0, 1] as Band,
  tatPercent: [82, 95] as Band,
  tatDenominatorMin: 25,
  tatNoncompliantMin: 2,
  criticalResults: [2, 3] as Band,
  activeExceptionsMax: 5,
  exceptionCandidates: [10, 16] as Band,
  normalEquipmentIsMajority: true,
} as const;

/** All exception-feed variants that must be represented somewhere. */
export const REQUIRED_EXCEPTION_VARIANTS = [
  "critical-result",
  "work-item-exception",
  "rejected-specimen",
  "qc-run",
] as const;

/** The three equipment-attention statuses that must remain represented. */
export const REQUIRED_EQUIPMENT_ATTENTION_STATUSES = [
  "offline",
  "warning",
  "maintenance",
] as const;

export interface OperationalBalanceInput {
  readonly receivedToday: number;
  readonly previousDayReceived: number;
  readonly dayOverDayPercentAbs: number;
  readonly pendingAccessioning: number;
  readonly activeWork: number;
  readonly blockedActive: number;
  readonly statActive: number;
  readonly overdueActive: number;
  readonly awaitingReview: number;
  readonly awaitingReviewCritical: number;
  readonly tatPercent: number | null;
  readonly tatDenominator: number;
  readonly tatNoncompliant: number;
  readonly criticalResults: number;
  readonly activeExceptions: number;
  readonly exceptionCandidates: number;
  readonly exceptionVariants: readonly string[];
  readonly equipmentAttentionStatuses: readonly string[];
  readonly normalEquipment: number;
  readonly totalEquipment: number;
}

export interface BalanceCheck {
  readonly name: string;
  readonly pass: boolean;
  readonly detail: string;
}

export interface OperationalBalanceReport {
  readonly ok: boolean;
  readonly checks: readonly BalanceCheck[];
}

function inBand(value: number, [min, max]: Band): boolean {
  return (min === null || value >= min) && (max === null || value <= max);
}

/**
 * Evaluate the demonstration fixtures against the storytelling bands. Returns a
 * structured, deterministic report; never throws for data reasons.
 */
export function evaluateOperationalBalance(
  input: OperationalBalanceInput,
): OperationalBalanceReport {
  const B = DEMONSTRATION_BALANCE_BANDS;
  const checks: BalanceCheck[] = [];
  const check = (name: string, pass: boolean, detail: string) =>
    checks.push({ name, pass, detail });

  const share = (n: number) =>
    input.activeWork > 0 ? n / input.activeWork : 0;

  check(
    "received-today in band",
    inBand(input.receivedToday, B.receivedToday),
    `${input.receivedToday} in [${B.receivedToday.join(", ")}]`,
  );
  check(
    "previous-day received meaningful",
    inBand(input.previousDayReceived, B.previousDayReceived),
    `${input.previousDayReceived} in [${B.previousDayReceived.join(", ")}]`,
  );
  check(
    "day-over-day change moderate",
    inBand(input.dayOverDayPercentAbs, B.dayOverDayPercentAbs),
    `|Δ| ${input.dayOverDayPercentAbs}% ≤ ${B.dayOverDayPercentAbs[1]}%`,
  );
  check(
    "pending accessioning in band",
    inBand(input.pendingAccessioning, B.pendingAccessioning),
    `${input.pendingAccessioning} in [${B.pendingAccessioning.join(", ")}]`,
  );
  check(
    "active work in band",
    inBand(input.activeWork, B.activeWork),
    `${input.activeWork} in [${B.activeWork.join(", ")}]`,
  );
  check(
    "blocked share limited, ≥1 present",
    input.blockedActive >= B.blockedActiveMin &&
      inBand(share(input.blockedActive), B.blockedShare),
    `${input.blockedActive} (${(share(input.blockedActive) * 100).toFixed(1)}% ≤ ${B.blockedShare[1]! * 100}%)`,
  );
  check(
    "STAT share limited, ≥1 present",
    input.statActive >= B.statActiveMin &&
      inBand(share(input.statActive), B.statShare),
    `${input.statActive} (${(share(input.statActive) * 100).toFixed(1)}% ≤ ${B.statShare[1]! * 100}%)`,
  );
  check(
    "overdue share limited, ≥2 present",
    input.overdueActive >= B.overdueActiveMin &&
      inBand(share(input.overdueActive), B.overdueShare),
    `${input.overdueActive} (${(share(input.overdueActive) * 100).toFixed(1)}% ≤ ${B.overdueShare[1]! * 100}%)`,
  );
  check(
    "awaiting review in band",
    inBand(input.awaitingReview, B.awaitingReview),
    `${input.awaitingReview} in [${B.awaitingReview.join(", ")}]`,
  );
  check(
    "awaiting-review critical rare",
    inBand(input.awaitingReviewCritical, B.awaitingReviewCritical),
    `${input.awaitingReviewCritical} in [${B.awaitingReviewCritical.join(", ")}]`,
  );
  check(
    "TAT compliance in band",
    input.tatPercent !== null && inBand(input.tatPercent, B.tatPercent),
    `${input.tatPercent}% in [${B.tatPercent.join(", ")}]`,
  );
  check(
    "TAT denominator sufficient",
    input.tatDenominator >= B.tatDenominatorMin,
    `${input.tatDenominator} ≥ ${B.tatDenominatorMin}`,
  );
  check(
    "TAT keeps ≥2 misses",
    input.tatNoncompliant >= B.tatNoncompliantMin,
    `${input.tatNoncompliant} ≥ ${B.tatNoncompliantMin}`,
  );
  check(
    "critical results rare",
    inBand(input.criticalResults, B.criticalResults),
    `${input.criticalResults} in [${B.criticalResults.join(", ")}]`,
  );
  check(
    "active exceptions limited",
    input.activeExceptions <= B.activeExceptionsMax,
    `${input.activeExceptions} ≤ ${B.activeExceptionsMax}`,
  );
  check(
    "exception candidates in band",
    inBand(input.exceptionCandidates, B.exceptionCandidates),
    `${input.exceptionCandidates} in [${B.exceptionCandidates.join(", ")}]`,
  );
  check(
    "all exception variants present",
    REQUIRED_EXCEPTION_VARIANTS.every((v) =>
      input.exceptionVariants.includes(v),
    ),
    input.exceptionVariants.join(", ") || "(none)",
  );
  check(
    "equipment-attention statuses present",
    REQUIRED_EQUIPMENT_ATTENTION_STATUSES.every((s) =>
      input.equipmentAttentionStatuses.includes(s),
    ),
    input.equipmentAttentionStatuses.join(", ") || "(none)",
  );
  check(
    "normal equipment is the majority",
    input.normalEquipment * 2 > input.totalEquipment,
    `${input.normalEquipment}/${input.totalEquipment}`,
  );

  return { ok: checks.every((c) => c.pass), checks };
}
