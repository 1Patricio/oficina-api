import { Injectable } from '@nestjs/common'
import { UnauthorizedError } from '../../../shared/domain/unauthorized-error'
import { UsuarioRepository } from '../domain/repositories/usuario.repository'
import { SenhaHasher } from '../domain/senha-hasher'
import { TokenSigner } from '../domain/token-signer'
import { Usuario } from '../domain/usuario'

type Request = {
  email: string
  senha: string
}

type Response = {
  token: string
}

@Injectable()
export class AuthenticateUsuario {
  constructor(
    private readonly usuarioRepository: UsuarioRepository,
    private readonly senhaHasher: SenhaHasher,
    private readonly tokenSigner: TokenSigner,
  ) {}

  async execute({ email, senha }: Request): Promise<Response> {
    const usuario = await this.usuarioRepository.findByEmail(Usuario.normalizeEmail(email))

    if (!usuario) {
      throw new UnauthorizedError('E-mail/senha incorretos.')
    }

    const passwordMatches = await this.senhaHasher.compare(senha, usuario.senha)

    if (!passwordMatches) {
      throw new UnauthorizedError('E-mail/senha incorretos.')
    }

    const token = await this.tokenSigner.sign(usuario.id)

    return { token }
  }
}
