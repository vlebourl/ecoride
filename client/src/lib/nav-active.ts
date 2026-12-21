import { NAV_ROUTES } from "@/lib/navTabs";

export type NavRoute = (typeof NAV_ROUTES)[number];

/** Pages reached from Profil that have no tab of their own (critique F30). */
const PROFILE_SUB_ROUTES = ["/vehicle", "/admin"];

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * The bottom-nav tab to highlight for a pathname: the tab's own route and its
 * sub-routes, with Mon vélo and Admin counted under Profil.
 */
export function activeNavRoute(pathname: string): NavRoute | null {
  if (pathname === "/") return "/";
  if (PROFILE_SUB_ROUTES.some((base) => isUnder(pathname, base))) return "/profile";
  return NAV_ROUTES.find((route) => route !== "/" && isUnder(pathname, route)) ?? null;
}
