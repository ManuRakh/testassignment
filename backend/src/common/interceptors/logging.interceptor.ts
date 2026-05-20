import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

/** Structured logs for Amazon CloudWatch Logs (Lambda). */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{
      method: string;
      url: string;
    }>();
    const started = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const ms = Date.now() - started;
          this.logger.log(
            JSON.stringify({
              method: req.method,
              path: req.url,
              durationMs: ms,
            }),
          );
        },
        error: (err: Error) => {
          const ms = Date.now() - started;
          this.logger.error(
            JSON.stringify({
              method: req.method,
              path: req.url,
              durationMs: ms,
              error: err.message,
            }),
          );
        },
      }),
    );
  }
}
