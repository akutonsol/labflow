/**
 * LabFlow design foundation — public entry for the token/theme layer.
 * The product imports tokens, the theme, and the CSS generator from here.
 */
export { primitive } from "./tokens/primitive.js";
export { CSS_VAR } from "./tokens/semantic.js";
export type {
  Theme,
  SemanticScheme,
  SemanticColorTokens,
  SemanticRadiusTokens,
  SemanticFontTokens,
  SemanticShadowTokens,
  SemanticMotionTokens,
  CssVarName,
} from "./tokens/semantic.js";
export { labflow } from "./themes/labflow.js";
export { themeToCss } from "./build/css.js";
