import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { AI_RECOGNIZED_CRITERIA_HEADER } from '@melofuse/contracts';
import type { Request } from 'express';

export const AcceptsRecognizedCriteria = createParamDecorator(
  (_data: unknown, context: ExecutionContext): boolean => {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers[AI_RECOGNIZED_CRITERIA_HEADER.toLowerCase()];
    return header !== undefined;
  },
);
