import { Injectable } from '@nestjs/common'
import type { Scalars } from '@prisma/orm-postgres/components/runtime'
import { PrismaService } from '../../../../core/database/prisma.service'
import type { Models } from '../../../../generated/prisma/contract.d.js'
import { UsuarioRepository } from '../../domain/repositories/usuario.repository'
import { Usuario } from '../../domain/usuario'

@Injectable()
export class PrismaUsuarioRepository implements UsuarioRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(usuario: Usuario): Promise<void> {
    const data = {
      nome: usuario.nome,
      email: usuario.email,
      senha: usuario.senha,
    }

    await this.prisma.orm.Usuario.upsert({
      create: { id: usuario.id, ...data },
      update: data,
    })
  }

  async findByEmail(email: string): Promise<Usuario | null> {
    const usuario = await this.prisma.orm.Usuario.where({ email }).first()
    return usuario ? toDomain(usuario) : null
  }
}

function toDomain(usuario: Scalars<Models.public_Usuario>): Usuario {
  return Usuario.restore(usuario.id, usuario.nome, usuario.email, usuario.senha)
}
