import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { mergeMap, catchError } from 'rxjs/operators';
import Redis from 'ioredis';
import { Request, Response } from 'express';

interface RequestWithUser extends Request {
  user?: {
    sub: string;
    username?: string;
  };
}

interface CachedResponse {
  statusCode: number;
  body: unknown;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly redis = new Redis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  });

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const idempotencyKeyHeader = request.headers['idempotency-key'];

    if (!idempotencyKeyHeader) {
      throw new BadRequestException('Missing Idempotency-Key header');
    }

    const idempotencyKey = Array.isArray(idempotencyKeyHeader)
      ? idempotencyKeyHeader[0]
      : idempotencyKeyHeader;

    const userSub = request.user?.sub || 'anonymous';
    const cacheKey = `idempotency:orders:${userSub}:${idempotencyKey}`;

    const acquired = await this.redis.set(
      cacheKey,
      'in_progress',
      'EX',
      3600,
      'NX',
    );

    if (!acquired) {
      const existingValue = await this.redis.get(cacheKey);
      if (!existingValue || existingValue === 'in_progress') {
        throw new ConflictException(
          'A request with this idempotency key is already in progress.',
        );
      }

      const cachedResponse = JSON.parse(existingValue) as CachedResponse;
      const response = context.switchToHttp().getResponse<Response>();
      response.status(cachedResponse.statusCode);
      return of(cachedResponse.body);
    }

    return next.handle().pipe(
      mergeMap(async (body: unknown) => {
        const responsePayload: CachedResponse = { statusCode: 201, body };
        await this.redis.set(
          cacheKey,
          JSON.stringify(responsePayload),
          'EX',
          86400,
        );
        return body;
      }),
      catchError(async (err: unknown) => {
        await this.redis.del(cacheKey);
        throw err;
      }),
    );
  }
}
