import { Injectable } from '@nestjs/common'
import type { Scalars } from '@prisma/orm-postgres/components/runtime'
import { or } from '@prisma/orm-postgres/orm-client'
import { PrismaService } from '../../../../core/database/prisma.service'
import type { Models } from '../../../../generated/prisma/contract.d.js'
import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { Page } from '../../../../shared/domain/page'
import { Material } from '../../domain/material'
import { MaterialRepository } from '../../domain/repositories/material.repository'

@Injectable()
export class PrismaMaterialRepository implements MaterialRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(material: Material): Promise<void> {
    const data = {
      nome: material.nome,
      precoUnitarioCentavos: material.precoUnitario.cents,
      estoque: material.estoque,
      deletedAt: material.deletedAt,
    }

    await this.prisma.orm.Material.upsert({
      create: { id: material.id, ...data },
      update: data,
    })
  }

  async findById(id: string): Promise<Material | null> {
    const material = await this.prisma.orm.Material.where({ id, deletedAt: null }).first()
    return material ? toDomain(material) : null
  }

  async findManyByIds(ids: string[]): Promise<Material[]> {
    const materiais = await this.prisma.orm.Material.where({ deletedAt: null })
      .where((material) => material.id.in(ids))
      .all()
    return materiais.map((material) => toDomain(material))
  }

  async isUsedInServico(id: string): Promise<boolean> {
    const servicoMaterial = await this.prisma.orm.ServicoMaterial.where({ materialId: id })
      .where((item) => item.servico.some((servico) => servico.deletedAt.isNull()))
      .first()
    return servicoMaterial !== null
  }

  async isUsedInOrdemServicoPendente(id: string): Promise<boolean> {
    const ordemServico = await this.prisma.orm.OrdemServico.where((ordem) =>
      ordem.status.in(['RECEBIDA', 'DIAGNOSTICO', 'AGUARDANDO_APROVACAO']),
    )
      .where((ordem) =>
        or(
          ordem.materiais.some((item) => item.materialId.eq(id)),
          ordem.servicos.some((item) =>
            item.materiais.some((material) => material.materialId.eq(id)),
          ),
        ),
      )
      .first()
    return ordemServico !== null
  }

  async list(page: number, rpp: number, term?: string): Promise<Page<Material>> {
    const materiais = await this.prisma.orm.Material.where({ deletedAt: null })
      .with(
        (query) =>
          term !== undefined && query.where((material) => material.nome.ilike(`%${term}%`)),
      )
      .orderBy((material) => material.nome.asc())
      .offset((page - 1) * rpp)
      .limit(rpp + 1)
      .all()
    return Page.create({ page, rpp, list: materiais.map((material) => toDomain(material)) })
  }
}

function toDomain(material: Scalars<Models.public_Material>): Material {
  return Material.restore(
    material.id,
    material.nome,
    Dinheiro.fromCents(material.precoUnitarioCentavos),
    material.estoque,
    material.deletedAt,
  )
}
