"use client"

import { createContext, useContext, type ReactNode } from "react"
import { scriptFontCss, type ScriptFont } from "@/lib/constants/script-fonts"

const ScriptFontsContext = createContext<ScriptFont[]>([])

/** The language's script font registers, for pickers (text/grammar editors, rich-text toolbar). */
export function useScriptFonts(): ScriptFont[] {
    return useContext(ScriptFontsContext)
}

/**
 * Provides a language's registers to the tree below and emits their CSS. The fonts are declared
 * with @font-face, so a register's file only downloads on a page that uses it.
 */
export function ScriptFontsProvider({ fonts, children }: { fonts: ScriptFont[]; children: ReactNode }) {
    const css = scriptFontCss(fonts)
    return (
        <ScriptFontsContext.Provider value={fonts}>
            {/* Generated from validated ids and URLs only (see scriptFontCss). */}
            {css && <style data-script-fonts="" dangerouslySetInnerHTML={{ __html: css }} />}
            {children}
        </ScriptFontsContext.Provider>
    )
}
