"use client"

import { useTranslations } from "next-intl"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { FileUpload } from "@/components/ui/file-upload"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SCRIPT_DIRECTIONS, isVerticalScriptDirection, toScriptDirection } from "@/lib/constants/script-direction"
import { MAX_SCRIPT_FONTS, newScriptFontId, scriptFontCss, type ScriptFont } from "@/lib/constants/script-fonts"

/** A register being edited: the font file may still be missing until one is uploaded. */
export type ScriptFontDraft = Omit<ScriptFont, "fontUrl"> & { fontUrl: string }

interface ScriptFontRegistersProps {
  value: ScriptFontDraft[]
  onChange: (value: ScriptFontDraft[]) => void
  disabled?: boolean
  canEdit?: boolean
}

/** Drafts that can be saved: named and with a font file. */
export function completeScriptFonts(drafts: ScriptFontDraft[]): ScriptFont[] {
  return drafts
    .filter((draft) => draft.name.trim() && draft.fontUrl)
    .map((draft) => ({ ...draft, name: draft.name.trim() }))
}

/**
 * Settings › Font: extra fonts ("registers") beside the main script font, each with its own file,
 * size and writing direction. Texts and grammar pages can be set in one, and the rich-text
 * editor can switch a run to one.
 */
export function ScriptFontRegisters({ value, onChange, disabled, canEdit = true }: ScriptFontRegistersProps) {
  const t = useTranslations("studio.scriptFonts")
  const ts = useTranslations("studio.settings")

  const update = (id: string, patch: Partial<ScriptFontDraft>) =>
    onChange(value.map((font) => (font.id === id ? { ...font, ...patch } : font)))
  const remove = (id: string) => onChange(value.filter((font) => font.id !== id))
  const add = () =>
    onChange([...value, { id: newScriptFontId(), name: "", fontUrl: "", fontScale: 1, scriptDirection: "ltr" }])

  // Previews use the drafts' own rules (emitted after the saved ones, so they win while editing).
  const previewCss = scriptFontCss(completeScriptFonts(value))

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-sm font-medium">{t("heading")}</Label>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      {previewCss && <style dangerouslySetInnerHTML={{ __html: previewCss }} />}

      {value.length === 0 && <p className="text-sm text-muted-foreground">{t("empty")}</p>}

      {value.map((font) => (
        <div key={font.id} className="space-y-4 rounded-xl border border-border/40 p-4">
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-2">
              <Label htmlFor={`register-name-${font.id}`}>{t("nameLabel")}</Label>
              <Input
                id={`register-name-${font.id}`}
                value={font.name}
                maxLength={60}
                placeholder={t("namePlaceholder")}
                onChange={(e) => update(font.id, { name: e.target.value })}
                disabled={disabled}
              />
            </div>
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("remove")}
                title={t("remove")}
                onClick={() => remove(font.id)}
                disabled={disabled}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{ts("fontFileLabel")}</Label>
              {canEdit ? (
                <FileUpload
                  type="font"
                  value={font.fontUrl}
                  onChange={(url) => update(font.id, { fontUrl: url || "" })}
                  placeholder={ts("fontFilePlaceholder")}
                  maxSize={15 * 1024 * 1024}
                />
              ) : (
                <p className="truncate text-sm">{font.fontUrl.split("/").pop() || "—"}</p>
              )}
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`register-scale-${font.id}`}>
                  {ts("fontScaleLabel", { scale: font.fontScale.toFixed(1) })}
                </Label>
                <Slider
                  id={`register-scale-${font.id}`}
                  min={0.5}
                  max={3.0}
                  step={0.1}
                  value={[font.fontScale]}
                  onValueChange={(vals) => update(font.id, { fontScale: vals[0] })}
                  disabled={disabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`register-direction-${font.id}`}>{ts("scriptDirectionLabel")}</Label>
                <Select
                  value={font.scriptDirection}
                  onValueChange={(next) => update(font.id, { scriptDirection: toScriptDirection(next) })}
                  disabled={disabled}
                >
                  <SelectTrigger id={`register-direction-${font.id}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCRIPT_DIRECTIONS.map((direction) => (
                      <SelectItem key={direction} value={direction}>
                        {ts(`scriptDirection_${direction.replaceAll("-", "_")}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {font.fontUrl && (
            <div className="overflow-hidden rounded-lg border border-border/40 bg-secondary/20 p-4">
              <p
                data-script-font={font.id}
                className={isVerticalScriptDirection(font.scriptDirection) ? "font-custom-script text-2xl" : "font-custom-script text-2xl break-all"}
                style={isVerticalScriptDirection(font.scriptDirection) ? { height: "12em" } : undefined}
                contentEditable
                suppressContentEditableWarning
              >
                {ts("fontPreviewSample")} 1234567890
              </p>
            </div>
          )}
        </div>
      ))}

      {canEdit && value.length < MAX_SCRIPT_FONTS && (
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={disabled}>
          <Plus className="mr-2 h-4 w-4" />
          {t("add")}
        </Button>
      )}
    </div>
  )
}
