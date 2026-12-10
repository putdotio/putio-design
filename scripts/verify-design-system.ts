import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import { parse } from "yaml";

type TokenRecord = {
  cssName: string;
  type: string;
  mode: string;
  value: string | number;
  originalValue: string | number;
  description?: string;
  basis?: "viewport-width" | "viewport-height";
  deprecated?: boolean;
};

type DesignColors = {
  brand?: string;
  dark?: Record<string, string>;
  light?: Record<string, string>;
};

type TokenMode = "light" | "dark" | "global" | "tv";
type TokenAliasContract = { name: string; source: string; cssName: string; mode: TokenMode };
type TokenValueContract = { name: string; cssName: string; value: string; mode: TokenMode };

const root = process.cwd();
const brandYellowCss = "hsl(44.7, 97.9%, 63.1%)";
const tokenAliasContracts: TokenAliasContract[] = [
  { name: "component.button.primary.background", source: "color.brand.yellow", cssName: "--button-primary-bg", mode: "global" },
  { name: "component.button.success.background", source: "color.green.light.solid", cssName: "--button-success-bg", mode: "light" },
  { name: "component.button.success.backgroundDark", source: "color.green.dark.solid", cssName: "--button-success-bg", mode: "dark" },
  { name: "component.button.danger.background", source: "color.red.light.solid", cssName: "--button-danger-bg", mode: "light" },
  { name: "component.button.danger.backgroundDark", source: "color.red.dark.solid", cssName: "--button-danger-bg", mode: "dark" },
  { name: "component.button.primary.backgroundHover", source: "color.yellow.light.solidHover", cssName: "--button-primary-bg-hover", mode: "light" },
  { name: "component.button.primary.backgroundHoverDark", source: "color.yellow.dark.solidHover", cssName: "--button-primary-bg-hover", mode: "dark" },
  { name: "component.button.success.backgroundHover", source: "color.green.light.solidHover", cssName: "--button-success-bg-hover", mode: "light" },
  { name: "component.button.success.backgroundHoverDark", source: "color.green.dark.solidHover", cssName: "--button-success-bg-hover", mode: "dark" },
  { name: "component.button.danger.backgroundHover", source: "color.red.light.solidHover", cssName: "--button-danger-bg-hover", mode: "light" },
  { name: "component.button.danger.backgroundHoverDark", source: "color.red.dark.solidHover", cssName: "--button-danger-bg-hover", mode: "dark" },
  { name: "component.button.info.backgroundHover", source: "color.neutral.light.solidHover", cssName: "--button-info-bg-hover", mode: "light" },
  { name: "component.button.info.backgroundHoverDark", source: "color.neutral.dark.solidHover", cssName: "--button-info-bg-hover", mode: "dark" },
  { name: "component.button.primary.foreground", source: "component.alias.primaryForeground", cssName: "--button-primary-fg", mode: "global" },
  { name: "component.button.success.foreground", source: "component.alias.successForeground", cssName: "--button-success-fg", mode: "global" },
  { name: "component.button.danger.foreground", source: "component.alias.destructiveForeground", cssName: "--button-danger-fg", mode: "global" },
  { name: "component.alias.primary", source: "color.brand.yellow", cssName: "--primary", mode: "global" },
  { name: "component.alias.success", source: "color.green.light.solid", cssName: "--success", mode: "light" },
  { name: "component.alias.successDark", source: "color.green.dark.solid", cssName: "--success", mode: "dark" },
  { name: "component.alias.destructive", source: "color.red.light.solid", cssName: "--destructive", mode: "light" },
  { name: "component.alias.destructiveDark", source: "color.red.dark.solid", cssName: "--destructive", mode: "dark" },
  { name: "component.alias.invertForeground", source: "surface.light.appBg", cssName: "--invert-foreground", mode: "light" },
  { name: "component.alias.invertForegroundDark", source: "surface.dark.appBg", cssName: "--invert-foreground", mode: "dark" },
  { name: "component.field.radius", source: "radius.default", cssName: "--field-radius", mode: "global" },
  { name: "component.input.background", source: "component.field.background", cssName: "--input-bg", mode: "light" },
  { name: "component.input.backgroundDark", source: "component.field.backgroundDark", cssName: "--input-bg", mode: "dark" },
  { name: "component.input.border", source: "component.field.border", cssName: "--input-border", mode: "light" },
  { name: "component.input.borderDark", source: "component.field.borderDark", cssName: "--input-border", mode: "dark" },
  { name: "component.input.borderHover", source: "component.field.borderHover", cssName: "--input-border-hover", mode: "light" },
  { name: "component.input.borderHoverDark", source: "component.field.borderHoverDark", cssName: "--input-border-hover", mode: "dark" },
  { name: "component.input.borderFocus", source: "component.field.borderFocus", cssName: "--input-border-focus", mode: "light" },
  { name: "component.input.borderFocusDark", source: "component.field.borderFocusDark", cssName: "--input-border-focus", mode: "dark" },
  { name: "component.input.ring", source: "component.field.ring", cssName: "--input-ring", mode: "light" },
  { name: "component.input.ringDark", source: "component.field.ringDark", cssName: "--input-ring", mode: "dark" },
  { name: "component.input.text", source: "component.field.text", cssName: "--input-text", mode: "light" },
  { name: "component.input.textDark", source: "component.field.textDark", cssName: "--input-text", mode: "dark" },
  { name: "component.input.placeholder", source: "component.field.placeholder", cssName: "--input-placeholder", mode: "light" },
  { name: "component.input.placeholderDark", source: "component.field.placeholderDark", cssName: "--input-placeholder", mode: "dark" },
  { name: "component.input.radius", source: "component.field.radius", cssName: "--input-radius", mode: "global" },
  { name: "context.tv.text.tertiary", source: "context.tv.text.secondary", cssName: "--text-3", mode: "tv" },
  { name: "tv.focus.row.background", source: "surface.dark.listItemBg", cssName: "--tv-focus-row-bg", mode: "tv" },
  { name: "tv.focus.row.backgroundFocused", source: "color.neutral.dark.componentBgActive", cssName: "--tv-focus-row-bg-focused", mode: "tv" },
  { name: "tv.focus.control.background", source: "color.neutral.dark.componentBg", cssName: "--tv-focus-control-bg", mode: "tv" },
  { name: "tv.focus.control.backgroundFocused", source: "color.neutral.dark.componentBgActive", cssName: "--tv-focus-control-bg-focused", mode: "tv" },
  { name: "tv.focus.control.border", source: "color.neutral.dark.border", cssName: "--tv-focus-control-border", mode: "tv" },
  { name: "tv.focus.control.borderFocused", source: "color.neutral.dark.borderHover", cssName: "--tv-focus-control-border-focused", mode: "tv" },
];
const tokenValueContracts: TokenValueContract[] = [
  { name: "component.alias.primaryForeground", cssName: "--primary-foreground", value: "hsl(38, 65%, 10%)", mode: "global" },
  { name: "component.alias.successForeground", cssName: "--success-foreground", value: "hsl(0, 0%, 100%)", mode: "global" },
  { name: "component.alias.destructiveForeground", cssName: "--destructive-foreground", value: "hsl(0, 0%, 100%)", mode: "global" },
];

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertTokenAlias(flat: Record<string, TokenRecord>, contract: TokenAliasContract) {
  const token = flat[contract.name];
  const source = flat[contract.source];
  assert(token, `Missing ${contract.name} token`);
  assert(source, `Missing ${contract.source} source token`);
  assert(token.cssName === contract.cssName, `${contract.name} must export ${contract.cssName}`);
  assert(token.mode === contract.mode, `${contract.name} must be ${contract.mode} mode`);
  assert(token.originalValue === `{${contract.source}}`, `${contract.name} must alias {${contract.source}}`);
  assert(token.value === source.value, `${contract.name} must resolve to ${contract.source}`);
}

function extractFrontmatter(markdown: string): string {
  assert(markdown.startsWith("---\n"), "DESIGN.md must start with YAML frontmatter");
  const end = markdown.indexOf("\n---\n", 4);
  assert(end > 0, "DESIGN.md frontmatter must close with ---");
  return markdown.slice(4, end);
}

function cssDeclarations(css: string, selector: string): Map<string, string> {
  const declarations = new Map<string, string>();
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selectors, body] of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(",").some((value) => value.trim() === selector)) continue;
    for (const declaration of body.split(";")) {
      const separator = declaration.indexOf(":");
      if (separator < 0) continue;
      declarations.set(declaration.slice(0, separator).trim(), declaration.slice(separator + 1).trim());
    }
  }
  assert(declarations.size > 0, `Missing ${selector} CSS rule`);
  return declarations;
}

function cssRule(css: string, selector: string): string {
  return [...cssDeclarations(css, selector)].map(([property, value]) => `${property}: ${value};`).join("\n");
}

function assertIncludes(source: string, value: string, label: string) {
  assert(source.includes(value), `${label} must include ${value}`);
}

// WCAG relative luminance of an opaque hsl() colour; field chrome is all neutral.
function hslLuminance(value: string | number): number {
  const match = /^hsl\(\s*([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\s*\)$/.exec(String(value));
  assert(match, `Expected an opaque hsl() colour, got ${value}`);
  const [h, s, l] = [Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100];
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(channel(0)) + 0.7152 * linear(channel(8)) + 0.0722 * linear(channel(4));
}

function contrastRatio(a: string | number, b: string | number): number {
  const [hi, lo] = [hslLuminance(a), hslLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function checkTokens(flat: Record<string, TokenRecord>) {
  const yellow = flat["color.brand.yellow"];
  assert(yellow, "Missing color.brand.yellow token");
  assert(yellow.value === brandYellowCss, "color.brand.yellow must stay hsl(44.7, 97.9%, 63.1%), the CSS form of #FDCE45");
  for (const contract of tokenAliasContracts) {
    assertTokenAlias(flat, contract);
  }
  for (const contract of tokenValueContracts) {
    const token = flat[contract.name];
    assert(token, `Missing ${contract.name} token`);
    assert(token.cssName === contract.cssName, `${contract.name} must export ${contract.cssName}`);
    assert(token.mode === contract.mode, `${contract.name} must be ${contract.mode} mode`);
    assert(token.value === contract.value, `${contract.name} must resolve to ${contract.value}`);
  }
  for (const [hover, resting] of [
    ["component.button.success.backgroundHover", "component.alias.success"],
    ["component.button.success.backgroundHoverDark", "component.alias.successDark"],
    ["component.button.danger.backgroundHover", "component.alias.destructive"],
    ["component.button.danger.backgroundHoverDark", "component.alias.destructiveDark"],
  ]) {
    assert(flat[hover]?.value !== flat[resting]?.value, `${hover} must differ from the resting ${resting}`);
  }
  // Fields are filled, and focus stands on its own: a border past hover, ringed in the same colour, at 3:1
  // against every colour beside it, the fill inside and the page or panel outside (WCAG 1.4.11).
  for (const mode of ["", "Dark"]) {
    const scheme = mode ? "dark" : "light";
    const fill = flat[`component.field.background${mode}`]?.value ?? "";
    const focus = flat[`component.field.borderFocus${mode}`]?.value ?? "";
    assert(fill !== flat[`surface.${scheme}.appBg`]?.value, `component.field.background${mode} must not equal the app background`);
    assert(focus !== flat[`component.field.borderHover${mode}`]?.value, `component.field.borderFocus${mode} must differ from the hover border`);
    assert(flat[`component.field.ring${mode}`]?.value === `0 0 0 1px ${focus}`, `component.field.ring${mode} must be a 1px ring in the focus border colour`);
    for (const [surface, value] of [
      ["field fill", fill],
      ["page", flat[`color.neutral.${scheme}.bg`]?.value ?? ""],
      ["app background", flat[`surface.${scheme}.appBg`]?.value ?? ""],
      ["panel", flat[`component.panel.background${mode}`]?.value ?? ""],
    ]) {
      assert(contrastRatio(focus, value) >= 3, `component.field.borderFocus${mode} must reach 3:1 against the ${surface}`);
    }
    // Invalid fields and codes focus at --red-solid.
    const red = flat[`color.red.${scheme}.solid`]?.value ?? "";
    assert(contrastRatio(red, fill) >= 3, `color.red.${scheme}.solid must reach 3:1 against the field fill for invalid focus`);
    // Buttons, links and nav: --shadow-focus ends in an opaque ring that must hold 3:1 on page and panel.
    const ring = /(hsl\([^)]*\))\s*$/.exec(String(flat[`elevation.focus${mode}`]?.value ?? ""))?.[1] ?? "";
    assert(ring, `elevation.focus${mode} must end in an opaque hsl() ring`);
    for (const [surface, value] of [
      ["page", flat[`color.neutral.${scheme}.bg`]?.value ?? ""],
      ["panel", flat[`component.panel.background${mode}`]?.value ?? ""],
    ]) {
      assert(contrastRatio(ring, value) >= 3, `elevation.focus${mode} ring must reach 3:1 against the ${surface}`);
    }
  }
  // Spacing follows Tailwind's keys: spacing.N is N × 4px, so --space-N matches p-N.
  for (const [name, token] of Object.entries(flat).filter(([name]) => /^spacing\.\d+$/.test(name))) {
    const steps = Number(name.slice("spacing.".length));
    assert(String(token.value) === (steps === 0 ? "0" : `${steps * 4}px`), `${name} must equal ${steps} × 4px, got ${token.value}`);
  }
  assert(flat["context.tv.text.tertiary"]?.deprecated === true, "context.tv.text.tertiary must remain marked deprecated");
  for (const [name, value, basis] of [
    ["tv.overscan.x", 0.04, "viewport-width"],
    ["tv.overscan.y", 0.02, "viewport-height"],
  ] as const) {
    assert(flat[name]?.type === "number", `${name} must be a portable number ratio`);
    assert(flat[name]?.value === value, `${name} must equal ${value}`);
    assert(flat[name]?.basis === basis, `${name} must declare ${basis} basis`);
  }
  assert(flat["tv.focus.borderWidth"]?.mode === "tv", "tv.focus.borderWidth must be tv mode");
  assert(flat["tv.focus.borderWidth"]?.value === "3px", "tv.focus.borderWidth must equal 3px, a multiple of Roku's 3px FHD grid");
  for (const [row, control] of [
    ["tv.focus.row.background", "tv.focus.row.backgroundFocused"],
    ["tv.focus.control.background", "tv.focus.control.backgroundFocused"],
    ["tv.focus.control.border", "tv.focus.control.borderFocused"],
  ]) {
    assert(flat[row]?.value !== flat[control]?.value, `${control} must step away from ${row}`);
  }

  for (const [name, token] of Object.entries(flat)) {
    assert(token.cssName.startsWith("--"), `${name} cssName must be a CSS custom property`);
    assert(token.type.length > 0 && token.type !== "unknown", `${name} must include a supported type`);
    assert(token.mode.length > 0, `${name} must include a mode`);
    assert(!String(token.value).includes("var(--"), `${name} public token value must not depend on CSS custom properties`);
    assert(!String(token.originalValue).includes("var(--"), `${name} public token source must not depend on CSS custom properties`);
    if (token.type === "color") {
      assert(/^(?:hsl|hsla)\(/.test(String(token.value)), `${name} color token must resolve to hsl() or hsla()`);
    }
    if (token.mode === "tv" && token.type === "dimension") {
      assert(!/calc\(|%/.test(String(token.value)), `${name} TV dimension must be portable and must not contain CSS-only calc() or percentages`);
    }
  }
}

async function checkDesignMd(flat: Record<string, TokenRecord>) {
  const designMd = await readFile(path.join(root, "DESIGN.md"), "utf8");
  const data = parse(extractFrontmatter(designMd)) as {
    colors?: DesignColors;
    typography?: Record<string, { family?: string; weight?: number; size?: string; lineHeight?: number }>;
    rounded?: Record<string, string>;
    spacing?: Record<string, string | number>;
    components?: Record<string, Record<string, string>>;
  };

  const expectations: Array<[unknown, string, string]> = [
    [data.colors?.brand, "color.brand.yellow", "DESIGN.md colors.brand"],
    [data.colors?.dark?.["app-bg"], "surface.dark.appBg", "DESIGN.md colors.dark.app-bg"],
    [data.colors?.dark?.["page-bg"], "surface.dark.htmlBg", "DESIGN.md colors.dark.page-bg"],
    [data.colors?.dark?.text, "color.neutral.dark.text", "DESIGN.md colors.dark.text"],
    [data.colors?.dark?.["text-muted"], "color.neutral.dark.textSecondary", "DESIGN.md colors.dark.text-muted"],
    [data.colors?.dark?.border, "color.neutral.dark.border", "DESIGN.md colors.dark.border"],
    [data.colors?.dark?.success, "color.green.dark.solid", "DESIGN.md colors.dark.success"],
    [data.colors?.dark?.danger, "color.red.dark.solid", "DESIGN.md colors.dark.danger"],
    [data.colors?.light?.["app-bg"], "surface.light.appBg", "DESIGN.md colors.light.app-bg"],
    [data.colors?.light?.["page-bg"], "surface.light.htmlBg", "DESIGN.md colors.light.page-bg"],
    [data.colors?.light?.text, "color.neutral.light.text", "DESIGN.md colors.light.text"],
    [data.colors?.light?.["text-muted"], "color.neutral.light.textSecondary", "DESIGN.md colors.light.text-muted"],
    [data.colors?.light?.border, "color.neutral.light.border", "DESIGN.md colors.light.border"],
    [data.colors?.light?.success, "color.green.light.solid", "DESIGN.md colors.light.success"],
    [data.colors?.light?.danger, "color.red.light.solid", "DESIGN.md colors.light.danger"],
    [data.typography?.ui?.family, "typography.fontFamily.sans", "DESIGN.md typography.ui.family"],
    [data.typography?.ui?.weight, "typography.fontWeight.regular", "DESIGN.md typography.ui.weight"],
    [data.typography?.ui?.size, "typography.role.ui", "DESIGN.md typography.ui.size"],
    [data.typography?.ui?.lineHeight, "typography.lineHeight.normal", "DESIGN.md typography.ui.lineHeight"],
    [data.typography?.display?.family, "typography.fontFamily.display", "DESIGN.md typography.display.family"],
    [data.typography?.display?.weight, "typography.fontWeight.black", "DESIGN.md typography.display.weight"],
    [data.typography?.display?.size, "typography.fontSize.display", "DESIGN.md typography.display.size"],
    [data.typography?.display?.lineHeight, "typography.lineHeight.tight", "DESIGN.md typography.display.lineHeight"],
    [data.typography?.mono?.family, "typography.fontFamily.mono", "DESIGN.md typography.mono.family"],
    [data.typography?.mono?.weight, "typography.fontWeight.regular", "DESIGN.md typography.mono.weight"],
    [data.typography?.mono?.size, "typography.fontSize.sm", "DESIGN.md typography.mono.size"],
    [data.typography?.mono?.lineHeight, "typography.lineHeight.normal", "DESIGN.md typography.mono.lineHeight"],
    [data.rounded?.sm, "radius.sm", "DESIGN.md rounded.sm"],
    [data.rounded?.default, "radius.default", "DESIGN.md rounded.default"],
    [data.rounded?.md, "radius.md", "DESIGN.md rounded.md"],
    [data.rounded?.lg, "radius.lg", "DESIGN.md rounded.lg"],
    [data.rounded?.pill, "radius.pill", "DESIGN.md rounded.pill"],
    [data.spacing?.xs, "spacing.1", "DESIGN.md spacing.xs"],
    [data.spacing?.sm, "spacing.2", "DESIGN.md spacing.sm"],
    [data.spacing?.md, "spacing.4", "DESIGN.md spacing.md"],
    [data.spacing?.lg, "spacing.8", "DESIGN.md spacing.lg"],
    [data.spacing?.xl, "spacing.16", "DESIGN.md spacing.xl"],
  ];

  for (const [actual, tokenName, label] of expectations) {
    assert(flat[tokenName], `${label} references missing canonical token ${tokenName}`);
    assert(String(actual) === String(flat[tokenName].value), `${label} must match ${tokenName}`);
  }

  assert(data.components?.button?.["primary-bg"] === "{colors.brand}", "DESIGN.md button.primary-bg must alias colors.brand");
  assert(data.components?.button?.radius === "{rounded.default}", "DESIGN.md button.radius must alias rounded.default");
  assert(data.components?.input?.radius === "{rounded.default}", "DESIGN.md input.radius must alias rounded.default");
  assert(data.components?.["file-row"]?.icon === "{colors.brand}", "DESIGN.md file-row.icon must alias colors.brand");
}

// Web spacing follows Tailwind's 4px unit: padding, margin and gap are multiples of 4px, with 1px and 2px
// left for hairline nudges.
const spacingGridFiles = async () => {
  const preview = (await readdir(path.join(root, "system/preview"))).filter(
    (file) => /^(web-|[01]\d)/.test(file),
  );
  return ["system/components.css", "system/design-system.html", ...preview.map((file) => `system/preview/${file}`)];
};
const spacingDeclaration = /(?<![-\w])((?:padding|margin)(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?|gap|row-gap|column-gap)\s*:\s*([^;"}{]+)/g;

function offGridSpacing(css: string): string[] {
  const found: string[] = [];
  for (const [, selector, body] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    for (const [declaration, , value] of body.matchAll(spacingDeclaration)) {
      for (const [, amount] of value.matchAll(/(?<![\w.#])-?(\d+(?:\.\d+)?)px/g)) {
        const px = Number(amount);
        if (px > 2 && px % 4 !== 0) found.push(`${selector.trim().split("\n").at(-1)?.trim()} { ${declaration.trim()} }`);
      }
    }
  }
  return found;
}

async function checkSpacingGrid() {
  for (const file of await spacingGridFiles()) {
    const source = await readFile(path.join(root, file), "utf8");
    const css = file.endsWith(".css")
      ? source
      : [
          ...[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, block]) => block),
          ...[...source.matchAll(/\sstyle="([^"]*)"/g)].map(([, inline]) => `inline { ${inline} }`),
        ].join("\n");
    const offGrid = offGridSpacing(css);
    assert(offGrid.length === 0, `${file} spacing must sit on the 4px grid: ${offGrid.slice(0, 3).join("; ")}`);
  }
}

// A literal "\n" pasted into CSS parses as an escaped "n", so the selector
// after it silently stops matching.
async function checkCssEscapes() {
  const systemDir = path.join(root, "system");
  const files = (await readdir(systemDir, { recursive: true })).filter((file) => /\.(?:css|html)$/.test(file));
  for (const file of files) {
    const source = await readFile(path.join(systemDir, file), "utf8");
    const css = file.endsWith(".css")
      ? source
      : [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, block]) => block).join("\n");
    const code = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
    assert(!code.includes("\\n"), `system/${file} has a literal \\n in CSS; it parses as an escaped "n"`);
  }
}

async function checkHtmlLinks() {
  const systemDir = path.join(root, "system");
  const htmlFiles = (await readdir(systemDir, { recursive: true })).filter((file) => file.endsWith(".html"));

  for (const file of htmlFiles) {
    const label = path.join("system", file);
    const html = await readFile(path.join(systemDir, file), "utf8");
    assert(!/^<!--\s*@dsCard/.test(html), `${label} still carries a design-tool @dsCard marker — strip it on import`);
    for (const [, target] of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) {
      if (/^(?:https?:|mailto:|data:|#)/.test(target)) continue;
      const resolved = path.resolve(systemDir, path.dirname(file), target.split(/[?#]/, 1)[0]);
      const info = await stat(resolved).catch(() => undefined);
      assert(info?.isFile() || info?.isDirectory(), `${target} from ${label} does not exist`);
    }
  }
}

async function checkCss(flat: Record<string, TokenRecord>) {
  // The red-pair contrast check above holds only while invalid focus reads --red-solid.
  const componentCss = await readFile(path.join(root, "system/components.css"), "utf8");
  for (const selector of ['.field[aria-invalid="true"]:focus-visible', '.otp:has(.otp-input[aria-invalid="true"]):focus-within .otp-slot[data-state="active"]']) {
    assertIncludes(cssRule(componentCss, selector), "var(--red-solid)", `${selector} focus colour`);
  }
}

// Deprecated names stay published for consumers; the guide reads their replacements.
async function checkDeprecatedReads(flat: Record<string, TokenRecord>) {
  const deprecated = new Set(Object.values(flat).filter((token) => token.deprecated).map((token) => token.cssName));
  const systemDir = path.join(root, "system");
  const files = (await readdir(systemDir, { recursive: true })).filter((file) => /\.(css|html)$/.test(file) && file !== "tokens.css");
  for (const file of files) {
    const source = (await readFile(path.join(systemDir, file), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, name] of source.matchAll(/var\(\s*(--[a-z0-9-]+)/g)) {
      assert(!deprecated.has(name), `system/${file} reads deprecated ${name}; use the replacement its token names`);
    }
  }
}

await Promise.all(
  [
    "dist/css/tokens.css",
    "dist/tokens.dtcg.json",
    "dist/tokens.flat.json",
    "dist/tokens.js",
    "dist/tokens.d.ts",
    "dist/figma/putio.tokens.json",
    "DESIGN.md",
    "system/assets/app-icon-beta.png",
  ].map((file) => access(path.join(root, file))),
);

const flat = JSON.parse(await readFile(path.join(root, "dist/tokens.flat.json"), "utf8")) as Record<string, TokenRecord>;
checkTokens(flat);
await checkDesignMd(flat);
await checkHtmlLinks();
await checkCssEscapes();
await checkCss(flat);
await checkSpacingGrid();
await checkDeprecatedReads(flat);
console.log("Design system checks passed");
