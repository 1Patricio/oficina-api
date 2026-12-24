import { Injectable } from '@nestjs/common'
import type { Shape } from '@prisma/orm-postgres/components/runtime'
import { PrismaService } from '../../../../core/database/prisma.service'
import type { Models } from '../../../../generated/prisma/contract.d.js'
import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { Page } from '../../../../shared/domain/page'
import { MaterialNecessario } from '../../../servicos/domain/material-necessario'
import { ItemMaterial } from '../../domain/item-material'
import { ItemServico } from '../../domain/item-servico'
import { Orcamento } from '../../domain/orcamento'
import { OrdemServico } from '../../domain/ordem-servico'
import { OrdemServicoRepository } from '../../domain/repositories/ordem-servico.repository'
import { StatusOrcamento } from '../../domain/status-orcamento'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'

type OrdemServicoRow = Shape<
  Models.public_OrdemServico,
  { '+': 'materiais' | 'orcamentos'; servicos: { '+': 'materiais' } }
>

@Injectable()
export class PrismaOrdemServicoRepository implements OrdemServicoRepository {
  constructor(private readonly prisma: PrismaService) {}

  private get ordens() {
    return this.prisma.orm.OrdemServico.include('servicos', (servicos) =>
      servicos.include('materiais'),
    )
      .include('materiais')
      .include('orcamentos', (orcamentos) =>
        orcamentos.orderBy([
          (orcamento) => orcamento.dataEnvio.asc(),
          (orcamento) => orcamento.id.asc(),
        ]),
      )
  }

  async save(ordem: OrdemServico): Promise<void> {
    const ordemServicoId = ordem.id
    const data = {
      clienteId: ordem.clienteId,
      veiculoId: ordem.veiculoId,
      status: ordem.status,
      dataRecebimento: ordem.dataRecebimento,
      dataInicio: ordem.dataInicio,
      dataFinalizacao: ordem.dataFinalizacao,
      dataEntrega: ordem.dataEntrega,
    }

    const servicos = ordem.servicos.map(({ servicoId, nome, preco }) => ({
      ordemServicoId,
      servicoId,
      nome,
      precoCentavos: preco.cents,
    }))

    const materiaisDosServicos = ordem.servicos.flatMap(({ servicoId, materiais }) =>
      materiais.map(({ materialId, quantidade }) => ({
        ordemServicoId,
        servicoId,
        materialId,
        quantidade,
      })),
    )

    const materiais = ordem.materiais.map(({ materialId, nome, precoUnitario, quantidade }) => ({
      ordemServicoId,
      materialId,
      nome,
      precoUnitarioCentavos: precoUnitario.cents,
      quantidade,
    }))

    const orcamentos = ordem.orcamentos.map(({ valor, status, dataEnvio, dataResposta }) => ({
      ordemServicoId,
      valorCentavos: valor.cents,
      status,
      dataEnvio,
      dataResposta,
    }))

    const { numero } = await this.prisma.transaction(async ({ orm }) => {
      const { OrdemServico, ItemServico, ItemServicoMaterial, ItemMaterial, Orcamento } = orm.public

      // upsert consumiria um número da sequência a cada save
      const ordemSalva =
        (await OrdemServico.where({ id: ordemServicoId }).updateFirst(data)) ??
        (await OrdemServico.create({ id: ordemServicoId, ...data }))

      await ItemServico.where({ ordemServicoId }).deleteAndCount()
      await ItemMaterial.where({ ordemServicoId }).deleteAndCount()
      await Orcamento.where({ ordemServicoId }).deleteAndCount()

      await ItemServico.createAndCount(servicos)
      await ItemServicoMaterial.createAndCount(materiaisDosServicos)
      await ItemMaterial.createAndCount(materiais)
      await Orcamento.createAndCount(orcamentos)

      return ordemSalva
    })
    ordem.atribuirNumero(numero)
  }

  async findById(id: string): Promise<OrdemServico | null> {
    const ordem = await this.ordens.where({ id }).first()
    return ordem ? toDomain(ordem) : null
  }

  async averageTempoExecucaoMinutos(): Promise<number | null> {
    const { client } = this.prisma
    const [{ minutos }] = await client.query(
      client.raw.sql`
        SELECT AVG(EXTRACT(EPOCH FROM data_finalizacao - data_inicio) / 60)::float8 AS minutos
        FROM ordens_servico
        WHERE data_finalizacao IS NOT NULL
      `
        .returnsRow({ minutos: { codecId: 'pg/float8@1', nullable: true } })
        .build(),
    )
    return minutos
  }

  async list(page: number, rpp: number, status: StatusOrdemServico[]): Promise<Page<OrdemServico>> {
    const ordens = await this.ordens
      .where((ordem) => ordem.status.in(status))
      // o PostgreSQL ordena o enum pela declaração no schema: desc traz EXECUCAO antes de RECEBIDA
      .orderBy([
        (ordem) => ordem.status.desc(),
        (ordem) => ordem.dataRecebimento.asc(),
        (ordem) => ordem.id.asc(),
      ])
      .offset((page - 1) * rpp)
      .limit(rpp + 1)
      .all()

    return Page.create({ page, rpp, list: ordens.map((ordem) => toDomain(ordem)) })
  }

  async listByClienteAndVeiculo(
    clienteId: string,
    veiculoId: string,
    page: number,
    rpp: number,
  ): Promise<Page<OrdemServico>> {
    const ordens = await this.ordens
      .where({ clienteId, veiculoId })
      .orderBy([(ordem) => ordem.dataRecebimento.desc(), (ordem) => ordem.id.desc()])
      .offset((page - 1) * rpp)
      .limit(rpp + 1)
      .all()

    return Page.create({ page, rpp, list: ordens.map((ordem) => toDomain(ordem)) })
  }
}

function toDomain(ordem: OrdemServicoRow): OrdemServico {
  return OrdemServico.restore({
    id: ordem.id,
    numero: ordem.numero,
    clienteId: ordem.clienteId,
    veiculoId: ordem.veiculoId,
    status: StatusOrdemServico[ordem.status],
    dataRecebimento: ordem.dataRecebimento,
    dataInicio: ordem.dataInicio,
    dataFinalizacao: ordem.dataFinalizacao,
    dataEntrega: ordem.dataEntrega,
    servicos: ordem.servicos.map(({ servicoId, nome, precoCentavos, materiais }) =>
      ItemServico.create(
        servicoId,
        nome,
        Dinheiro.fromCents(precoCentavos),
        materiais.map(({ materialId, quantidade }) =>
          MaterialNecessario.create(materialId, quantidade),
        ),
      ),
    ),
    materiais: ordem.materiais.map(({ materialId, nome, precoUnitarioCentavos, quantidade }) =>
      ItemMaterial.create(materialId, nome, Dinheiro.fromCents(precoUnitarioCentavos), quantidade),
    ),
    orcamentos: ordem.orcamentos.map(({ valorCentavos, status, dataEnvio, dataResposta }) =>
      Orcamento.restore(
        Dinheiro.fromCents(valorCentavos),
        StatusOrcamento[status],
        dataEnvio,
        dataResposta,
      ),
    ),
  })
}
