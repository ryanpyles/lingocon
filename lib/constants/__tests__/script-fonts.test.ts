import { describe, expect, it } from "vitest"
import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"

import { updateLanguageSchema } from "../../validations/language"
import { CustomFont } from "../../tiptap/custom-font-extension"
import {
  MAX_SCRIPT_FONTS,
  findScriptFont,
  newScriptFontId,
  parseScriptFonts,
  scriptFontCss,
  scriptFontFamily,
  scriptFontsSchema,
  toRegisterId,
} from "../script-fonts"

const cursive = { id: "cursive", name: "Cursive", fontUrl: "/uploads/fonts/cursive.ttf", fontScale: 1.2, scriptDirection: "vertical-rl-sideways" }
const formal = { id: "formal", name: "Formal", fontUrl: "https://cdn.example.com/formal.otf", fontScale: 1, scriptDirection: "ltr" }

describe("script font registers", () => {
  it("validates registers on the language update schema", () => {
    expect(updateLanguageSchema.parse({ id: "l1", scriptFonts: [cursive] }).scriptFonts).toEqual([cursive])
    expect(() => updateLanguageSchema.parse({ id: "l1", scriptFonts: [cursive, cursive] })).toThrow()
    expect(() => updateLanguageSchema.parse({ id: "l1", scriptFonts: [{ ...cursive, id: "Bad Id" }] })).toThrow()
    expect(() => updateLanguageSchema.parse({ id: "l1", scriptFonts: [{ ...cursive, fontUrl: 'x");}</style>' }] })).toThrow()
    expect(() => updateLanguageSchema.parse({ id: "l1", scriptFonts: [{ ...cursive, scriptDirection: "up" }] })).toThrow()
    const many = Array.from({ length: MAX_SCRIPT_FONTS + 1 }, (_, i) => ({ ...formal, id: `r${i}` }))
    expect(scriptFontsSchema.safeParse(many).success).toBe(false)
  })

  it("reads stored JSON leniently, dropping invalid and duplicate entries", () => {
    expect(parseScriptFonts(null)).toEqual([])
    expect(parseScriptFonts({})).toEqual([])
    expect(parseScriptFonts([cursive, { id: "x y" }, cursive, formal])).toEqual([cursive, formal])
  })

  it("finds registers and ignores malformed ids", () => {
    const fonts = parseScriptFonts([cursive, formal])
    expect(findScriptFont(fonts, "formal")?.name).toBe("Formal")
    expect(findScriptFont(fonts, "gone")).toBeNull()
    expect(findScriptFont(fonts, null)).toBeNull()
    expect(toRegisterId("cursive")).toBe("cursive")
    expect(toRegisterId('a"]')).toBeNull()
    expect(toRegisterId(3)).toBeNull()
  })

  it("makes ids that pass its own pattern", () => {
    for (let i = 0; i < 20; i++) expect(toRegisterId(newScriptFontId())).not.toBeNull()
  })

  it("emits @font-face and scoped rules, page rules before inline rules", () => {
    const css = scriptFontCss(parseScriptFonts([cursive, formal]))
    expect(css).toContain(`@font-face { font-family: "${scriptFontFamily("cursive")}"; src: url("/uploads/fonts/cursive.ttf")`)
    expect(css).toContain(`[data-script-font="cursive"] { --language-font: "${scriptFontFamily("cursive")}", sans-serif; --language-font-scale: 1.2; }`)
    expect(css).toMatch(/\[data-script-font="cursive"\] \.font-custom-script[^{]*\{ writing-mode: vertical-rl; text-orientation: sideways;/)
    expect(css).toMatch(/\[data-script-font="formal"\] \.font-custom-script[^{]*\{ writing-mode: horizontal-tb;/)
    const lastPage = css.lastIndexOf('[data-script-font="formal"] .font-custom-script')
    const firstInline = css.indexOf('.font-custom-script[data-script-font="cursive"]')
    expect(lastPage).toBeGreaterThan(-1)
    expect(firstInline).toBeGreaterThan(lastPage)
  })

  it("never writes an unsafe URL or id into the stylesheet", () => {
    const unsafe = [{ ...formal, fontUrl: "https://x.test/a.ttf\"); } </style><script>" }, { ...formal, id: 'a"]{}' }]
    expect(scriptFontCss(unsafe as never)).toBe("")
  })

  it("keeps a run's register through the editor's HTML round trip", () => {
    const editor = new Editor({
      extensions: [StarterKit, CustomFont],
      content: '<p><span class="font-custom-script" data-script-font="cursive">sira</span> <span class="font-custom-script">tu</span></p>',
    })
    const html = editor.getHTML()
    expect(html).toContain('<span class="font-custom-script" data-script-font="cursive">sira</span>')
    expect(html).toContain('<span class="font-custom-script">tu</span>')
    editor.destroy()
  })
})
