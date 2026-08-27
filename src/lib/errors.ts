/**
 * LexGuard AI — Extensible Application Error Hierarchy
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: Record<string, unknown>) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Unauthorized access to resource', details?: Record<string, unknown>) {
    super(message, 403, 'AUTHORIZATION_ERROR', details);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string) {
    const message = identifier ? `${resource} with identifier '${identifier}' was not found.` : `${resource} not found.`;
    super(message, 404, 'NOT_FOUND_ERROR', { resource, identifier });
  }
}

export class ExternalServiceError extends AppError {
  constructor(serviceName: string, originalError?: string) {
    super(`External service error in ${serviceName}`, 502, 'EXTERNAL_SERVICE_ERROR', { serviceName, originalError });
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 500, 'DATABASE_ERROR', details);
  }
}

export class InternalError extends AppError {
  constructor(message = 'An unexpected internal error occurred', details?: Record<string, unknown>) {
    super(message, 500, 'INTERNAL_SERVER_ERROR', details);
  }
}
