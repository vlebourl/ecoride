import type { Achievement } from "@ecoride/shared/types";
import { NextBadgesStrip } from "@/components/badges/NextBadgesStrip";
import { useProfile } from "@/hooks/queries";

interface ProfileBadgesSectionProps {
  achievements: Achievement[];
}

/**
 * Profil shows only the three badges closest to unlock and links to the full
 * grid, which lives on Stats (critique F3).
 */
export function ProfileBadgesSection({ achievements }: ProfileBadgesSectionProps) {
  const { data: profileData } = useProfile();

  return (
    <NextBadgesStrip achievements={achievements} stats={profileData?.stats} headingLevel="h2" />
  );
}
