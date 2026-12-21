import type { SpotifyThrottleDetails } from '@melofuse/contracts';
import { BusinessRuleError } from './business-rule.error';

export class SpotifyQuotaStopError extends BusinessRuleError {
  constructor(
    message: string,
    readonly quotaCode: 'SPOTIFY_RATE_LIMITED' | 'SPOTIFY_QUOTA_EXCEEDED',
    readonly throttle: SpotifyThrottleDetails,
    readonly causeType: 'rate_limit' | 'cooldown',
  ) {
    super(message, quotaCode, throttle);
  }
}
