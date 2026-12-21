export type PreviewErrorCode =
  | 'PREVIEW_NOT_FOUND'
  | 'PREVIEW_SAVE_IN_PROGRESS'
  | 'PREVIEW_INTERRUPTED_CONFIRMATION_REQUIRED';

export class PreviewError extends Error {
  private constructor(
    readonly code: PreviewErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'PreviewError';
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static notFound(): PreviewError {
    return new PreviewError(
      'PREVIEW_NOT_FOUND',
      'This playlist preview is no longer available. Generate it again.',
    );
  }

  static confirmationRequired(): PreviewError {
    return new PreviewError(
      'PREVIEW_INTERRUPTED_CONFIRMATION_REQUIRED',
      'Confirm the songs you want to save from this interrupted preview.',
    );
  }

  static saveInProgress(): PreviewError {
    return new PreviewError(
      'PREVIEW_SAVE_IN_PROGRESS',
      'This playlist is already being saved to Spotify.',
    );
  }
}
