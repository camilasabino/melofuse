import { GenerationStoppedError } from './generation-stopped.error';

export class GenerationCancelledError extends GenerationStoppedError {
  constructor() {
    super('This generation was cancelled.', 'GENERATION_CANCELLED');
    this.name = 'GenerationCancelledError';
  }
}
