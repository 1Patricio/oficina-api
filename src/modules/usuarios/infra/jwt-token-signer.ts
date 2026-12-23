import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { TokenSigner } from '../domain/token-signer'

@Injectable()
export class JwtTokenSigner implements TokenSigner {
  constructor(private readonly jwtService: JwtService) {}

  sign(usuarioId: string): Promise<string> {
    return this.jwtService.signAsync({ sub: usuarioId })
  }
}
