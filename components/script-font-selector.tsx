"use client"

import { useTranslations } from "next-intl"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useScriptFonts } from "@/components/script-fonts"

const MAIN = "__main"

interface ScriptFontSelectorProps {
  value: string | null
  onValueChange: (value: string | null) => void
  disabled?: boolean
}

/**
 * Picks the script font register a whole text or grammar page is set in. Hidden while the
 * language has no registers, so languages with one font see no change.
 */
export function ScriptFontSelector({ value, onValueChange, disabled }: ScriptFontSelectorProps) {
  const t = useTranslations("studio.scriptFonts")
  const fonts = useScriptFonts()
  if (fonts.length === 0) return null
  // A register deleted since this page was saved shows as the main font, which is what renders.
  const current = value && fonts.some((font) => font.id === value) ? value : MAIN

  return (
    <div className="space-y-2">
      <Label htmlFor="scriptFontId">{t("pageRegisterLabel")}</Label>
      <Select value={current} onValueChange={(next) => onValueChange(next === MAIN ? null : next)} disabled={disabled}>
        <SelectTrigger id="scriptFontId">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={MAIN}>{t("mainFont")}</SelectItem>
          {fonts.map((font) => (
            <SelectItem key={font.id} value={font.id}>
              {font.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{t("pageRegisterHint")}</p>
    </div>
  )
}
