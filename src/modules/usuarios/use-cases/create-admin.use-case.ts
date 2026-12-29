import { Injectable } from '@nestjs/common'
import { TransactionManager } from '../../../shared/domain/transaction-manager'
import { UsuarioRepository } from '../domain/repositories/usuario.repository'
import { SenhaHasher } from '../domain/senha-hasher'
import { Usuario } from '../domain/usuario'

type Request = {
  nome: string
  email: string
  senha: string
}

@Injectable()
export class CreateAdmin {
  constructor(
    private readonly usuarioRepository: UsuarioRepository,
    private readonly senhaHasher: SenhaHasher,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute({ nome, email, senha }: Request): Promise<void> {
    // com mais de uma réplica, todas tentam criar o administrador ao subir
    await this.transactionManager.runInTransaction(async () => {
      const existingUsuario = await this.usuarioRepository.findByEmail(
        Usuario.normalizeEmail(email),
      )

      if (existingUsuario) return

      const usuario = Usuario.create(nome, email, await this.senhaHasher.hash(senha))
      await this.usuarioRepository.save(usuario)
    })
  }
}
