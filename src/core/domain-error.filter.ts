import {
  ArgumentsHost,
  BadGatewayException,
  Catch,
  ConflictException,
  ExceptionFilter,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common'
import type { Response } from 'express'
import { ConflictError } from '../shared/domain/conflict-error'
import { DomainError } from '../shared/domain/domain-error'
import { NotFoundError } from '../shared/domain/not-found-error'
import { NotificacaoError } from '../shared/domain/notificacao-error'
import { UnauthorizedError } from '../shared/domain/unauthorized-error'

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>()
    const exception = toHttpException(error)

    response.status(exception.getStatus()).json(exception.getResponse())
  }
}

function toHttpException(error: DomainError) {
  if (error instanceof NotFoundError) return new NotFoundException(error.message)
  if (error instanceof ConflictError) return new ConflictException(error.message)
  if (error instanceof NotificacaoError) return new BadGatewayException(error.message)
  if (error instanceof UnauthorizedError) return new UnauthorizedException(error.message)
  return new UnprocessableEntityException(error.message)
}
