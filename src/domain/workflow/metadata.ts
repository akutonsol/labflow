/**
 * Shared metadata vocabulary for workflow statuses and classifications.
 *
 * `tone` is a **constrained, UI-agnostic** semantic vocabulary — never a raw
 * color and never a CSS class. Phase 1C maps a tone (and, for lab-specific
 * cases, the concrete status value) onto Badge/StatusBadge tokens. `critical`
 * is retained here as domain metadata even though the current Badge component
 * does not yet expose it; the Phase 1C StatusBadge provides that mapping.
 *
 * `indicator` is an abstract, icon-library-agnostic key or short text so the
 * domain layer never imports lucide-react (or any UI). The UI resolves it.
 */
import { z } from "zod";

export const SEMANTIC_TONES = [
  "neutral",
  "info",
  "brand",
  "success",
  "warning",
  "danger",
  "critical",
] as const;

export const SemanticToneSchema = z.enum(SEMANTIC_TONES);
export type SemanticTone = z.infer<typeof SemanticToneSchema>;

export const EMPHASIS_LEVELS = ["low", "medium", "high"] as const;
export const EmphasisSchema = z.enum(EMPHASIS_LEVELS);
export type Emphasis = z.infer<typeof EmphasisSchema>;

/** Metadata for one status in a workflow state machine. */
export interface WorkflowStatusMeta<S extends string> {
  readonly value: S;
  readonly label: string;
  readonly description: string;
  readonly tone: SemanticTone;
  /** No documented outgoing transitions. */
  readonly terminal: boolean;
  /**
   * Transitions **out of** this state are demonstration/presentation-only in V1
   * (they render but perform no real action). See docs/THEMEFOREST_SCOPE.md.
   */
  readonly presentationOnlyTransition: boolean;
}

/** Metadata for a classification value (priority, integrity, interpretation, exception). */
export interface ClassificationMeta<V extends string> {
  readonly value: V;
  readonly label: string;
  readonly description: string;
  readonly tone: SemanticTone;
  /**
   * Non-color indicator: an abstract icon key (e.g. `"alert"`, `"clock"`) or a
   * short flag glyph (e.g. `"H"`, `"▲"`). Never a color; the UI resolves icons.
   */
  readonly indicator: string;
  readonly emphasis?: Emphasis;
}
