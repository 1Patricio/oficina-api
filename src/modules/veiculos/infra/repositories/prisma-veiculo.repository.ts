import { Injectable } from '@nestjs/common'
import type { Scalars } from '@prisma/orm-postgres/components/runtime'
import { or } from '@prisma/orm-postgres/orm-client'
import { PrismaService } from '../../../../core/database/prisma.service'
import type { Models } from '../../../../generated/prisma/contract.d.js'
import { Page } from '../../../../shared/domain/page'
import { Placa } from '../../../../shared/domain/placa'
import { VeiculoRepository } from '../../domain/repositories/veiculo.repository'
import { Veiculo } from '../../domain/veiculo'

@Injectable()
export class PrismaVeiculoRepository implements VeiculoRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(veiculo: Veiculo): Promise<void> {
    const data = {
      placa: veiculo.placa.value,
      ano: veiculo.ano,
      marca: veiculo.marca,
      modelo: veiculo.modelo,
      clienteId: veiculo.clienteId,
      deletedAt: veiculo.deletedAt,
    }

    await this.prisma.orm.Veiculo.upsert({
      create: { id: veiculo.id, ...data },
      update: data,
    })
  }

  async findById(id: string): Promise<Veiculo | null> {
    const veiculo = await this.prisma.orm.Veiculo.where({ id, deletedAt: null }).first()
    return veiculo ? toDomain(veiculo) : null
  }

  async findByPlaca(placa: Placa, options?: { withDeleted?: boolean }): Promise<Veiculo | null> {
    const veiculo = await this.prisma.orm.Veiculo.where({ placa: placa.value })
      .with((query) => !options?.withDeleted && query.where({ deletedAt: null }))
      .first()
    return veiculo ? toDomain(veiculo) : null
  }

  async list(page: number, rpp: number, term?: string): Promise<Page<Veiculo>> {
    const veiculos = await this.prisma.orm.Veiculo.where({ deletedAt: null })
      .with(
        (query) =>
          term !== undefined &&
          query.where((veiculo) =>
            or(veiculo.marca.ilike(`%${term}%`), veiculo.modelo.ilike(`%${term}%`)),
          ),
      )
      .orderBy([(veiculo) => veiculo.marca.asc(), (veiculo) => veiculo.modelo.asc()])
      .offset((page - 1) * rpp)
      .limit(rpp + 1)
      .all()
    return Page.create({ page, rpp, list: veiculos.map((veiculo) => toDomain(veiculo)) })
  }
}

function toDomain(veiculo: Scalars<Models.public_Veiculo>): Veiculo {
  return Veiculo.restore(
    veiculo.id,
    Placa.create(veiculo.placa),
    veiculo.ano,
    veiculo.marca,
    veiculo.modelo,
    veiculo.clienteId,
    veiculo.deletedAt,
  )
}
