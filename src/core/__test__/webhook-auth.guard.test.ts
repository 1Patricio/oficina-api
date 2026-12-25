import { ExecutionContext, UnauthorizedException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import { WebhookAuthGuard } from '../webhook-auth.guard'

const config = { getOrThrow: () => 'token-correto' }

function contextWithAuthorization(authorization?: string) {
  const getRequest = () => ({ headers: { authorization } })
  return { switchToHttp: () => ({ getRequest }) } as ExecutionContext
}

describe('WebhookAuthGuard', () => {
  const guard = new WebhookAuthGuard(config as unknown as ConfigService)

  it('libera quando o token é o do webhook', () => {
    expect(guard.canActivate(contextWithAuthorization('Bearer token-correto'))).toBe(true)
  })

  it('bloqueia quando não há token', () => {
    expect(() => guard.canActivate(contextWithAuthorization())).toThrow(UnauthorizedException)
  })

  it('bloqueia quando o token é inválido', () => {
    expect(() => guard.canActivate(contextWithAuthorization('Bearer token-trocado'))).toThrow(
      UnauthorizedException,
    )
  })
})
