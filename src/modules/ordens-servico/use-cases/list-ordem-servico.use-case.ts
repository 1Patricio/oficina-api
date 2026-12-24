import { Injectable } from '@nestjs/common'
import { Page } from '../../../shared/domain/page'
import { OrdemServicoRepository } from '../domain/repositories/ordem-servico.repository'
import { StatusOrdemServico } from '../domain/status-ordem-servico'

type Request = {
  page: number
  rpp: number
  status?: StatusOrdemServico
}

type Response = {
  id: string
  numero: number
  clienteId: string
  veiculoId: string
  status: StatusOrdemServico
  dataRecebimento: Date
  total: number
}

const STATUS_EM_ABERTO = [
  StatusOrdemServico.EXECUCAO,
  StatusOrdemServico.AGUARDANDO_APROVACAO,
  StatusOrdemServico.DIAGNOSTICO,
  StatusOrdemServico.RECEBIDA,
]

@Injectable()
export class ListOrdemServico {
  constructor(private readonly ordemServicoRepository: OrdemServicoRepository) {}

  async execute({ page, rpp, status }: Request): Promise<Page<Response>> {
    const statusListados = status ? [status] : STATUS_EM_ABERTO
    const ordens = await this.ordemServicoRepository.list(page, rpp, statusListados)
    return ordens.map((ordem) => ({
      id: ordem.id,
      numero: ordem.numero,
      clienteId: ordem.clienteId,
      veiculoId: ordem.veiculoId,
      status: ordem.status,
      dataRecebimento: ordem.dataRecebimento,
      total: ordem.total.reais,
    }))
  }
}
