import { Injectable } from '@nestjs/common'
import type { Scalars } from '@prisma/orm-postgres/components/runtime'
import { PrismaService } from '../../../../core/database/prisma.service'
import type { Models } from '../../../../generated/prisma/contract.d.js'
import { Documento } from '../../../../shared/domain/documento'
import { Page } from '../../../../shared/domain/page'
import { Cliente } from '../../domain/cliente'
import { ClienteRepository } from '../../domain/repositories/cliente.repository'

@Injectable()
export class PrismaClienteRepository implements ClienteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(cliente: Cliente): Promise<void> {
    const data = {
      nome: cliente.nome,
      documento: cliente.documento.value,
      email: cliente.email,
      deletedAt: cliente.deletedAt,
    }

    await this.prisma.orm.Cliente.upsert({
      create: { id: cliente.id, ...data },
      update: data,
    })
  }

  async findById(id: string): Promise<Cliente | null> {
    const cliente = await this.prisma.orm.Cliente.where({ id, deletedAt: null }).first()
    return cliente ? toDomain(cliente) : null
  }

  async findByDocumento(
    documento: Documento,
    options?: { withDeleted?: boolean },
  ): Promise<Cliente | null> {
    const cliente = await this.prisma.orm.Cliente.where({ documento: documento.value })
      .with((query) => !options?.withDeleted && query.where({ deletedAt: null }))
      .first()
    return cliente ? toDomain(cliente) : null
  }

  async list(page: number, rpp: number, term?: string): Promise<Page<Cliente>> {
    const clientes = await this.prisma.orm.Cliente.where({ deletedAt: null })
      .with(
        (query) => term !== undefined && query.where((cliente) => cliente.nome.ilike(`%${term}%`)),
      )
      .orderBy((cliente) => cliente.nome.asc())
      .offset((page - 1) * rpp)
      .limit(rpp + 1)
      .all()
    return Page.create({ page, rpp, list: clientes.map((cliente) => toDomain(cliente)) })
  }
}

function toDomain(cliente: Scalars<Models.public_Cliente>): Cliente {
  return Cliente.restore(
    cliente.id,
    Documento.create(cliente.documento),
    cliente.nome,
    cliente.email,
    cliente.deletedAt,
  )
}
