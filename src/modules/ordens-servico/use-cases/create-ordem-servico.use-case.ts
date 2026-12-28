import { Injectable } from '@nestjs/common'
import { Documento } from '../../../shared/domain/documento'
import { DomainError } from '../../../shared/domain/domain-error'
import { NotFoundError } from '../../../shared/domain/not-found-error'
import { Placa } from '../../../shared/domain/placa'
import { TransactionManager } from '../../../shared/domain/transaction-manager'
import { ClienteRepository } from '../../clientes/domain/repositories/cliente.repository'
import { CreateCliente } from '../../clientes/use-cases/create-cliente.use-case'
import { MaterialRepository } from '../../estoque/domain/repositories/material.repository'
import { ServicoRepository } from '../../servicos/domain/repositories/servico.repository'
import { VeiculoRepository } from '../../veiculos/domain/repositories/veiculo.repository'
import { CreateVeiculo } from '../../veiculos/use-cases/create-veiculo.use-case'
import { ItemMaterial } from '../domain/item-material'
import { ItemServico } from '../domain/item-servico'
import { OrdemServico } from '../domain/ordem-servico'
import { OrdemServicoRepository } from '../domain/repositories/ordem-servico.repository'

type Request = {
  cliente: { documento: string; nome: string; email: string }
  veiculo: { placa: string; ano: number; marca: string; modelo: string }
  servicoIds?: string[]
  materiais?: { materialId: string; quantidade: number }[]
}

type Response = {
  id: string
}

@Injectable()
export class CreateOrdemServico {
  constructor(
    private readonly ordemServicoRepository: OrdemServicoRepository,
    private readonly clienteRepository: ClienteRepository,
    private readonly veiculoRepository: VeiculoRepository,
    private readonly servicoRepository: ServicoRepository,
    private readonly materialRepository: MaterialRepository,
    private readonly createCliente: CreateCliente,
    private readonly createVeiculo: CreateVeiculo,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute({ cliente, veiculo, servicoIds = [], materiais = [] }: Request): Promise<Response> {
    const itensServico = await Promise.all(
      servicoIds.map(async (servicoId) => {
        const servico = await this.servicoRepository.findById(servicoId)
        if (!servico) throw new NotFoundError('Serviço não encontrado.')
        return ItemServico.create(servico.id, servico.nome, servico.preco, servico.materiais)
      }),
    )
    const itensMaterial = await Promise.all(
      materiais.map(async ({ materialId, quantidade }) => {
        const material = await this.materialRepository.findById(materialId)
        if (!material) throw new NotFoundError('Material não encontrado.')
        return ItemMaterial.create(material.id, material.nome, material.precoUnitario, quantidade)
      }),
    )

    return this.transactionManager.runInTransaction(async () => {
      const clienteId = await this.getOrCreateCliente(cliente)
      const veiculoId = await this.getOrCreateVeiculo(veiculo, clienteId)

      const ordem = OrdemServico.create(clienteId, veiculoId)
      for (const item of itensServico) ordem.incluirServico(item)
      for (const item of itensMaterial) ordem.incluirMaterial(item)
      await this.ordemServicoRepository.save(ordem)
      return { id: ordem.id }
    })
  }

  private async getOrCreateCliente(cliente: Request['cliente']): Promise<string> {
    const existingCliente = await this.clienteRepository.findByDocumento(
      Documento.create(cliente.documento),
    )
    if (existingCliente) return existingCliente.id

    const { id } = await this.createCliente.execute(cliente)
    return id
  }

  private async getOrCreateVeiculo(
    veiculo: Request['veiculo'],
    clienteId: string,
  ): Promise<string> {
    const existingVeiculo = await this.veiculoRepository.findByPlaca(Placa.create(veiculo.placa))
    if (existingVeiculo?.clienteId && existingVeiculo.clienteId !== clienteId) {
      throw new DomainError('Veículo pertence a outro cliente.')
    }
    if (existingVeiculo) return existingVeiculo.id

    const { id } = await this.createVeiculo.execute({ ...veiculo, clienteId })
    return id
  }
}
