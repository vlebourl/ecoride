import { ChevronRight, Download, LogOut, Shield, Trash2, Upload } from "lucide-react";
import { Link } from "react-router";
import { useT } from "@/i18n/provider";

export interface ProfileInlineMessage {
  tone: "success" | "error";
  text: string;
}

interface ProfileActionsSectionProps {
  isAdmin: boolean;
  onLogout: () => void;
  onExport: () => void;
  onImportClick: () => void;
  onDeleteAccount: () => void;
  exportPending: boolean;
  importPending: boolean;
  deletePending: boolean;
  /** Outcome of the last import, shown under the data buttons. */
  importMessage?: ProfileInlineMessage | null;
  /** Shown in the danger zone when the account deletion failed. */
  deleteError?: string | null;
}

const secondaryButton =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-surface-high px-4 text-sm font-bold text-text active:scale-95 disabled:opacity-50";

/**
 * Account actions (critique F13): Déconnexion is a plain neutral button, the
 * data actions sit together, and account deletion lives alone in a
 * danger-styled « Zone sensible » block at the very bottom.
 */
export function ProfileActionsSection({
  isAdmin,
  onLogout,
  onExport,
  onImportClick,
  onDeleteAccount,
  exportPending,
  importPending,
  deletePending,
  importMessage = null,
  deleteError = null,
}: ProfileActionsSectionProps) {
  const t = useT();

  return (
    <>
      <section className="space-y-3">
        {isAdmin && (
          <Link
            to="/admin"
            className="flex w-full items-center justify-between rounded-xl bg-surface-low p-4 transition-colors hover:bg-surface-high"
          >
            <span className="flex items-center gap-4">
              <Shield size={20} className="text-primary-light" />
              <span className="text-sm font-medium">{t("profile.admin")}</span>
            </span>
            <ChevronRight size={18} className="text-text-muted" />
          </Link>
        )}

        <div className="space-y-3 rounded-xl bg-surface-low p-4">
          <h2 className="text-sm font-bold text-text">{t("profile.data.title")}</h2>
          <button onClick={onExport} disabled={exportPending} className={secondaryButton}>
            <Download size={16} aria-hidden />
            {exportPending ? t("profile.export.exporting") : t("profile.export.label")}
          </button>
          <button onClick={onImportClick} disabled={importPending} className={secondaryButton}>
            <Upload size={16} aria-hidden />
            {importPending ? t("profile.import.importing") : t("profile.import.label")}
          </button>
          {importMessage && (
            <p
              role={importMessage.tone === "error" ? "alert" : "status"}
              className={`text-sm ${importMessage.tone === "error" ? "text-danger" : "text-primary-light"}`}
            >
              {importMessage.text}
            </p>
          )}
        </div>

        <button onClick={onLogout} className={secondaryButton}>
          <LogOut size={16} aria-hidden />
          {t("profile.logout")}
        </button>
      </section>

      <section
        aria-labelledby="profile-danger-zone"
        className="space-y-3 rounded-xl border border-danger/40 bg-danger/5 p-4"
      >
        <h2 id="profile-danger-zone" className="text-sm font-bold text-danger">
          {t("profile.dangerZone.title")}
        </h2>
        <p className="text-sm text-text-muted">{t("profile.dangerZone.body")}</p>
        <button
          onClick={onDeleteAccount}
          disabled={deletePending}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-danger-fill px-4 text-sm font-bold text-white active:scale-95 disabled:opacity-50"
        >
          <Trash2 size={16} aria-hidden />
          {deletePending ? t("profile.delete.deleting") : t("profile.delete.label")}
        </button>
        {deleteError && (
          <p role="alert" className="text-sm text-danger">
            {deleteError}
          </p>
        )}
      </section>
    </>
  );
}
