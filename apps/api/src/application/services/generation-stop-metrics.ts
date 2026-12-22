import { Logger } from '@nestjs/common';
import { currentRequestId } from './request-correlation';

export const GENERATION_STOP_EVENT = 'generation.stop';

export type GenerationStopReason = 'cancelled' | 'deadline';

const logger = new Logger('GenerationStop');

export function recordGenerationStop(
  reason: GenerationStopReason,
  stopToReleaseMs: number,
): void {
  logger.log(
    JSON.stringify({
      event: GENERATION_STOP_EVENT,
      requestId: currentRequestId(),
      reason,
      stopToReleaseMs: Math.max(0, Math.round(stopToReleaseMs)),
    }),
  );
}
