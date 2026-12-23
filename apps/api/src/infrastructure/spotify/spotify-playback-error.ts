import { BusinessRuleError } from '@/domain/errors/business-rule.error';

type PlaybackRefusal = {
  status: number | undefined;
  reason: string;
  message: string;
};

const PREMIUM_REQUIRED_REASON = 'PREMIUM_REQUIRED';
const DEVICE_RESTRICTION_REASONS: ReadonlySet<string> = new Set([
  'DEVICE_NOT_CONTROLLABLE',
  'REMOTE_CONTROL_DISALLOW',
]);

export function playbackRestrictedError(): BusinessRuleError {
  return new BusinessRuleError(
    'Spotify does not allow this playback command on that device.',
    'PLAYBACK_RESTRICTED',
  );
}

export function toRefusedPlaybackError({
  status,
  reason,
  message,
}: PlaybackRefusal): BusinessRuleError {
  if (
    reason === PREMIUM_REQUIRED_REASON ||
    (status === 403 && /premium required/i.test(message))
  ) {
    return new BusinessRuleError(
      'Playing on Spotify devices requires Spotify Premium.',
      'PREMIUM_REQUIRED',
    );
  }
  // Spotify reports restricted devices as a 403 whose reason is often UNKNOWN.
  if (
    status === 403 &&
    (DEVICE_RESTRICTION_REASONS.has(reason) ||
      /restricted device|restriction violated/i.test(message))
  ) {
    return playbackRestrictedError();
  }
  if (
    status === 401 ||
    (status === 403 && /insufficient client scope/i.test(message))
  ) {
    return new BusinessRuleError(
      'Spotify session expired or missing playback permission. Log out and back in once.',
      'PLAYBACK_UNAUTHORIZED',
    );
  }
  return new BusinessRuleError('Spotify playback failed.', 'PLAYBACK_FAILED');
}
