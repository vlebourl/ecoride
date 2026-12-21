import type { TranslationKey } from "@/i18n/locales/fr";
import { ApiError } from "@/lib/api";

/**
 * Turns an import failure into a translated message key, so the user never
 * reads a raw `error.message` (critique F14). The two client-side checks in
 * `useImportData` throw fixed French messages; everything else is mapped from
 * the HTTP status, or falls back to a generic "check your connection" line.
 */
export function importErrorKey(error: unknown): TranslationKey {
  if (error instanceof ApiError) {
    if (error.status === 413) return "profile.import.errorTooLarge";
    if (error.status === 400 || error.status === 422) return "profile.import.errorRejected";
    return "profile.import.error";
  }
  const message = error instanceof Error ? error.message : "";
  if (message === "Fichier JSON invalide") return "profile.import.errorInvalidJson";
  if (message === "Format d'export non reconnu") return "profile.import.errorFormat";
  return "profile.import.error";
}
