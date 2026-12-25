import { Injectable } from '@nestjs/common'
import { NotFoundError } from '../../../shared/domain/not-found-error'
import { OrdemServicoRepository } from '../domain/repositories/ordem-servico.repository'
import { NotificarStatusCliente } from './notificar-status-cliente'

type Request = {
  ordemServicoId: string
}

@Injectable()
export class RejeitarOrcamento {
  constructor(
    private readonly ordemServicoRepository: OrdemServicoRepository,
    private readonly notificarStatusCliente: NotificarStatusCliente,
  ) {}

  async execute({ ordemServicoId }: Request): Promise<void> {
    const ordem = await this.ordemServicoRepository.findById(ordemServicoId)
    if (!ordem) throw new NotFoundError('Ordem de serviço não encontrada.')

    ordem.rejeitarOrcamento()
    await this.ordemServicoRepository.save(ordem)
    await this.notificarStatusCliente.execute(ordem)
  }
}
