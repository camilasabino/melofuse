import { GenerationStoppedError } from './generation-stopped.error';

export class GenerationDeadlineExceededError extends GenerationStoppedError {
  constructor() {
    super(
      'Building this playlist took too long, so it was stopped.',
      'GENERATION_DEADLINE_EXCEEDED',
    );
    this.name = 'GenerationDeadlineExceededError';
  }
}
