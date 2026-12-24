import { Injectable } from '@nestjs/common'
import { NotFoundError } from '../../../shared/domain/not-found-error'
import { OrdemServicoRepository } from '../domain/repositories/ordem-servico.repository'
import { StatusOrdemServico } from '../domain/status-ordem-servico'

type Request = {
  ordemServicoId: string
}

type Response = {
  id: string
  numero: number
  status: StatusOrdemServico
}

@Injectable()
export class GetStatusOrdemServico {
  constructor(private readonly ordemServicoRepository: OrdemServicoRepository) {}

  async execute({ ordemServicoId }: Request): Promise<Response> {
    const ordem = await this.ordemServicoRepository.findById(ordemServicoId)

    if (!ordem) throw new NotFoundError('Ordem de serviço não encontrada.')

    return {
      id: ordem.id,
      numero: ordem.numero,
      status: ordem.status,
    }
  }
}
