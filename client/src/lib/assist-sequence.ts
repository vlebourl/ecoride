/**
 * Assistance-button sequence that fires a headlight flash (Vincent: « si on
 * fait une séquence sur le niveau d'assistance, genre - + - + ça fait 2s
 * d'appel de phare »).
 *
 * Four one-level changes in alternating directions within SEQUENCE_WINDOW_MS
 * count: − + − + and, so it also works from level 0, + − + −. The rider ends on
 * the level they started from. A jump of more than one level (the connect
 * sequence writing 2 then 4, a poll catching up on several presses) breaks the
 * sequence, so only deliberate presses count.
 */
export const SEQUENCE_STEPS = 4;
export const SEQUENCE_WINDOW_MS = 4_000;

export interface AssistStep {
  at: number;
  dir: 1 | -1;
}

export interface AssistSequenceResult {
  steps: AssistStep[];
  triggered: boolean;
}

export function trackAssistChange(
  steps: AssistStep[],
  previous: number | null,
  next: number,
  now: number,
): AssistSequenceResult {
  if (previous === null || next === previous) return { steps, triggered: false };
  if (Math.abs(next - previous) !== 1) return { steps: [], triggered: false };

  const step: AssistStep = { at: now, dir: next > previous ? 1 : -1 };
  const last = steps[steps.length - 1];
  // A repeated direction starts a new sequence from this press.
  const kept = last && last.dir !== step.dir ? steps : [];
  const recent = [...kept, step].filter((s) => now - s.at <= SEQUENCE_WINDOW_MS);
  if (recent.length >= SEQUENCE_STEPS) return { steps: [], triggered: true };
  return { steps: recent, triggered: false };
}
