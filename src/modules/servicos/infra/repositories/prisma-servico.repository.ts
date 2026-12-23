import { Injectable } from '@nestjs/common'
import type { Shape } from '@prisma/orm-postgres/components/runtime'
import { PrismaService } from '../../../../core/database/prisma.service'
import type { Models } from '../../../../generated/prisma/contract.d.js'
import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { Page } from '../../../../shared/domain/page'
import { MaterialNecessario } from '../../domain/material-necessario'
import { ServicoRepository } from '../../domain/repositories/servico.repository'
import { Servico } from '../../domain/servico'

@Injectable()
export class PrismaServicoRepository implements ServicoRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(servico: Servico): Promise<void> {
    const servicoId = servico.id
    const data = {
      nome: servico.nome,
      descricao: servico.descricao,
      precoCentavos: servico.preco.cents,
      deletedAt: servico.deletedAt,
    }

    const materiais = servico.materiais.map(({ materialId, quantidade }) => ({
      servicoId,
      materialId,
      quantidade,
    }))

    await this.prisma.transaction(async ({ orm }) => {
      const { Servico, ServicoMaterial } = orm.public

      await Servico.upsert({ create: { id: servicoId, ...data }, update: data })
      await ServicoMaterial.where({ servicoId }).deleteAndCount()
      await ServicoMaterial.createAndCount(materiais)
    })
  }

  async findById(id: string): Promise<Servico | null> {
    const servico = await this.prisma.orm.Servico.where({ id, deletedAt: null })
      .include('materiais')
      .first()
    return servico ? toDomain(servico) : null
  }

  async list(page: number, rpp: number, term?: string): Promise<Page<Servico>> {
    const servicos = await this.prisma.orm.Servico.where({ deletedAt: null })
      .with(
        (query) => term !== undefined && query.where((servico) => servico.nome.ilike(`%${term}%`)),
      )
      .include('materiais')
      .orderBy((servico) => servico.nome.asc())
      .offset((page - 1) * rpp)
      .limit(rpp + 1)
      .all()
    return Page.create({ page, rpp, list: servicos.map((servico) => toDomain(servico)) })
  }
}

function toDomain(servico: Shape<Models.public_Servico, { '+': 'materiais' }>): Servico {
  return Servico.restore(
    servico.id,
    servico.nome,
    servico.descricao,
    Dinheiro.fromCents(servico.precoCentavos),
    servico.materiais.map(({ materialId, quantidade }) =>
      MaterialNecessario.create(materialId, quantidade),
    ),
    servico.deletedAt,
  )
}
