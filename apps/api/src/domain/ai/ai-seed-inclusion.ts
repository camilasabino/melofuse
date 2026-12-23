import type { AiIntent, AiUnsupportedConstraint } from './ai-intent';

export function requestsSeedInclusion(
  constraints: readonly AiUnsupportedConstraint[],
): boolean {
  return constraints.some(isSeedInclusion);
}

export function withoutSeedInclusion(intent: AiIntent): AiIntent {
  return {
    ...intent,
    unsupportedConstraints: intent.unsupportedConstraints.filter(
      (constraint) => !isSeedInclusion(constraint),
    ),
  };
}

function isSeedInclusion(constraint: AiUnsupportedConstraint): boolean {
  return constraint.category === 'seed_inclusion';
}
