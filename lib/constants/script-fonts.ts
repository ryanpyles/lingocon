/**
 * Script font registers: extra fonts a language can use beside its main script font, for
 * scripts written in more than one register (a formal and a cursive hand, a vertical and a
 * horizontal setting, a ceremonial variant, ...).
 *
 * Each register carries its own font file, size scale and writing direction. They are stored
 * on Language.scriptFonts as a JSON array and applied in two ways:
 *
 * - a whole text or grammar page picks one (Text.scriptFontId / GrammarPage.scriptFontId), and
 *   its content is wrapped in an element with data-script-font="<id>";
 * - a run inside the rich-text editor picks one, and the custom-font span gets the attribute.
 *
 * scriptFontCss() turns the list into CSS that re-points the custom-font variables and the
 * writing direction for everything inside such an element. Fonts are declared with @font-face,
 * so a register's file is only downloaded on pages that use it.
 */
import { z } from "zod"
import { assetUrlSchema } from "@/lib/validations/url"
import { SCRIPT_DIRECTIONS, toScriptDirection, type ScriptDirection } from "@/lib/constants/script-direction"

export const MAX_SCRIPT_FONTS = 8

/** Ids end up in CSS selectors and font-family names, so they are kept to a safe alphabet. */
export const SCRIPT_FONT_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/

export const scriptFontSchema = z.object({
    id: z.string().regex(SCRIPT_FONT_ID_PATTERN),
    name: z.string().trim().min(1).max(60),
    fontUrl: assetUrlSchema,
    fontScale: z.number().min(0.5).max(3.0).default(1),
    scriptDirection: z.enum(SCRIPT_DIRECTIONS).default("ltr"),
})

export const scriptFontsSchema = z
    .array(scriptFontSchema)
    .max(MAX_SCRIPT_FONTS)
    .refine((fonts) => new Set(fonts.map((font) => font.id)).size === fonts.length, "Register ids must be unique")

export interface ScriptFont {
    id: string
    name: string
    fontUrl: string
    fontScale: number
    scriptDirection: ScriptDirection
}

/**
 * Reads the stored JSON leniently: entries that no longer validate are dropped rather than
 * failing the page, so one bad row never blanks a language's texts.
 */
export function parseScriptFonts(value: unknown): ScriptFont[] {
    if (!Array.isArray(value)) return []
    const fonts: ScriptFont[] = []
    const seen = new Set<string>()
    for (const entry of value) {
        const parsed = scriptFontSchema.safeParse(entry)
        if (!parsed.success || seen.has(parsed.data.id)) continue
        seen.add(parsed.data.id)
        fonts.push({ ...parsed.data, scriptDirection: toScriptDirection(parsed.data.scriptDirection) })
        if (fonts.length === MAX_SCRIPT_FONTS) break
    }
    return fonts
}

/** A short random id for a new register. */
export function newScriptFontId(): string {
    const bytes = new Uint8Array(6)
    globalThis.crypto.getRandomValues(bytes)
    return "r" + Array.from(bytes, (byte) => byte.toString(36).padStart(2, "0")).join("").slice(0, 10)
}

/** A register id if `value` is a well-formed one, else null. */
export function toRegisterId(value: unknown): string | null {
    return typeof value === "string" && SCRIPT_FONT_ID_PATTERN.test(value) ? value : null
}

/** The register with this id, or null (unknown, deleted, or no id). */
export function findScriptFont(fonts: ScriptFont[], id: string | null | undefined): ScriptFont | null {
    if (!id) return null
    return fonts.find((font) => font.id === id) ?? null
}

export function scriptFontFamily(id: string): string {
    return `LingoConScript-${id}`
}

const SCRIPT_CLASSES = [".font-custom-script", ".font-custom-script-mono"]
const INLINE_ELEMENTS = "span, a, em, strong, b, i, label"

/** Property sets that undo the language-wide direction and apply the register's own. */
function directionDeclarations(direction: ScriptDirection): string {
    switch (direction) {
        case "rtl":
            return "writing-mode: horizontal-tb; text-orientation: mixed; max-height: none; direction: rtl; unicode-bidi: bidi-override;"
        case "vertical-rl":
            return "writing-mode: vertical-rl; text-orientation: upright; max-height: 70vh; direction: ltr; unicode-bidi: normal;"
        case "vertical-rl-sideways":
            return "writing-mode: vertical-rl; text-orientation: sideways; max-height: 70vh; direction: ltr; unicode-bidi: normal;"
        default:
            return "writing-mode: horizontal-tb; text-orientation: mixed; max-height: none; direction: ltr; unicode-bidi: normal;"
    }
}

/**
 * Selectors for script text governed by register `id`: script text inside a wrapper with the
 * attribute (a page), or a script span carrying it (an inline run). "html body" lifts them above
 * the language-wide html[data-script-direction] rules in app/globals.css.
 */
function selectors(id: string, scope: "page" | "inline", elements?: string): string {
    const attr = `[data-script-font="${id}"]`
    const parts = SCRIPT_CLASSES.map((cls) => {
        const target = elements ? `:is(${elements})${cls}` : cls
        return scope === "page" ? `${attr} ${target}` : `${target}${attr}`
    })
    return `html body :is(${parts.join(", ")}):not(input, textarea)`
}

function rulesFor(font: ScriptFont, scope: "page" | "inline"): string {
    const attr = `[data-script-font="${font.id}"]`
    const vertical = font.scriptDirection.startsWith("vertical")
    return [
        // Variables cascade, so a page wrapper re-points every script run inside it.
        `${attr} { --language-font: "${scriptFontFamily(font.id)}", sans-serif; --language-font-scale: ${font.fontScale}; }`,
        `${selectors(font.id, scope)} { ${directionDeclarations(font.scriptDirection)} }`,
        `${selectors(font.id, scope, INLINE_ELEMENTS)} { ${vertical ? "display: inline-block; vertical-align: top;" : "display: inline; vertical-align: baseline;"} }`,
    ].join("\n")
}

const SAFE_URL = /^[^"'()\\\s<>]+$/

/**
 * CSS for a language's registers. Page rules come first and inline rules last, so a run marked
 * with one register inside a page set in another follows its own register.
 */
export function scriptFontCss(fonts: ScriptFont[]): string {
    const usable = fonts.filter((font) => SCRIPT_FONT_ID_PATTERN.test(font.id) && SAFE_URL.test(font.fontUrl))
    if (usable.length === 0) return ""
    const faces = usable.map(
        (font) =>
            `@font-face { font-family: "${scriptFontFamily(font.id)}"; src: url("${font.fontUrl}"); font-weight: 1 1000; font-display: swap; }`
    )
    return [
        ...faces,
        ...usable.map((font) => rulesFor(font, "page")),
        ...usable.map((font) => rulesFor(font, "inline")),
    ].join("\n")
}
