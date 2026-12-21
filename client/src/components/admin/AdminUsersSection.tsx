import type { AdminStatsUser } from "@/hooks/queries";
import { formatDate } from "@/lib/format-utils";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import type { TranslationKey } from "@/i18n/locales/fr";

type AdminUsersSectionProps = {
  users: AdminStatsUser[];
  statsPending: boolean;
  onSelectUser: (user: AdminStatsUser) => void;
};

function accessKey(user: AdminStatsUser): TranslationKey {
  if (user.isAdmin && user.super73Enabled) return "admin.users.accessAdminS73";
  if (user.isAdmin) return "admin.users.accessAdmin";
  if (user.super73Enabled) return "admin.users.accessS73";
  return "admin.users.accessStandard";
}

function totalCo2(user: AdminStatsUser): string {
  return fmt(typeof user.totalCo2 === "number" ? user.totalCo2 : 0, 1);
}

function UserBadges({ user }: { user: AdminStatsUser }) {
  const t = useT();
  return (
    <>
      {user.isAdmin && (
        <span className="ml-2 inline-flex items-center rounded bg-primary/20 px-1.5 py-0.5 text-xs font-bold text-primary-light">
          {t("admin.users.badgeAdmin")}
        </span>
      )}
      {user.super73Enabled && (
        <span className="ml-2 inline-flex items-center rounded bg-sky-500/20 px-1.5 py-0.5 text-xs font-bold text-sky-300">
          {t("admin.users.badgeS73")}
        </span>
      )}
    </>
  );
}

export function AdminUsersSection({ users, statsPending, onSelectUser }: AdminUsersSectionProps) {
  const t = useT();

  return (
    <section className="rounded-xl bg-surface-low p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xs font-bold uppercase tracking-widest text-text-muted">
          {t("admin.users.title")}
        </h2>
        <p className="text-xs text-pretty text-text-muted">{t("admin.users.hint")}</p>
      </div>
      {statsPending ? (
        <div className="flex justify-center py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : users.length > 0 ? (
        <>
          {/* Portrait phone: one card per user, nothing cut off (F37). */}
          <ul className="max-h-[28rem] space-y-2 overflow-auto sm:hidden land:hidden">
            {users.map((user) => (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => onSelectUser(user)}
                  className="w-full rounded-lg bg-surface-high p-3 text-left active:bg-surface-highest"
                >
                  <span className="flex items-center">
                    <span className="min-w-0 truncate text-sm font-bold text-text">
                      {user.name}
                    </span>
                    <UserBadges user={user} />
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-text-muted">
                    {user.email}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
                    <span className="font-bold text-text">
                      {t("admin.users.card.trips", { count: user.tripCount })}
                    </span>
                    <span className="font-bold text-text">
                      {t("admin.users.card.co2", { value: totalCo2(user) })}
                    </span>
                    <span>
                      {t("admin.users.card.signedUp", { date: formatDate(user.createdAt) })}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden max-h-80 overflow-auto sm:block land:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/5 text-xs font-bold uppercase tracking-widest text-text-muted">
                  <th className="pb-3 pr-4">{t("admin.users.col.name")}</th>
                  <th className="pb-3 pr-4">{t("admin.users.col.email")}</th>
                  <th className="pb-3 pr-4 text-right">{t("admin.users.col.trips")}</th>
                  <th className="pb-3 pr-4 text-right">{t("admin.users.col.co2")}</th>
                  <th className="pb-3 pr-4 text-right">{t("admin.users.col.access")}</th>
                  <th className="pb-3 text-right">{t("admin.users.col.signedUp")}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="cursor-pointer border-b border-white/5 transition-colors hover:bg-surface-high last:border-0"
                    onClick={() => onSelectUser(user)}
                  >
                    <td className="py-3 pr-4 font-medium text-text">
                      {user.name}
                      <UserBadges user={user} />
                    </td>
                    <td className="py-3 pr-4 text-text-muted">{user.email}</td>
                    <td className="py-3 pr-4 text-right text-text">{user.tripCount}</td>
                    <td className="py-3 pr-4 text-right text-text">{totalCo2(user)}</td>
                    <td className="py-3 pr-4 text-right text-text-muted">{t(accessKey(user))}</td>
                    <td className="py-3 text-right text-text-muted">
                      {formatDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="py-4 text-center text-sm text-text-muted">{t("admin.users.empty")}</p>
      )}
    </section>
  );
}
