import { timingSafeEqual } from 'node:crypto'
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Request } from 'express'

@Injectable()
export class WebhookAuthGuard implements CanActivate {
  private readonly webhookToken: Buffer

  constructor(config: ConfigService) {
    this.webhookToken = Buffer.from(config.getOrThrow<string>('WEBHOOK_TOKEN'))
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>()
    const [type, token] = request.headers.authorization?.split(' ') ?? []

    if (type !== 'Bearer' || !token || !this.isWebhookToken(token)) {
      throw new UnauthorizedException('Acesso não autorizado.')
    }

    return true
  }

  private isWebhookToken(token: string): boolean {
    const received = Buffer.from(token)
    return (
      received.length === this.webhookToken.length && timingSafeEqual(received, this.webhookToken)
    )
  }
}
