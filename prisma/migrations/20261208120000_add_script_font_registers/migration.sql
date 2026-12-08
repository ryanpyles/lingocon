-- Script font registers: extra fonts a language can use beside its main script font.
-- Additive: nullable columns only, so existing languages and pages render as before.
ALTER TABLE "languages" ADD COLUMN     "scriptFonts" JSONB;
ALTER TABLE "texts" ADD COLUMN     "scriptFontId" TEXT;
ALTER TABLE "grammar_pages" ADD COLUMN     "scriptFontId" TEXT;
