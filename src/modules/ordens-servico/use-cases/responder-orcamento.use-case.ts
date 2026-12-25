import { Injectable } from '@nestjs/common'
import { StatusOrcamento } from '../domain/status-orcamento'
import { AprovarOrcamento } from './aprovar-orcamento.use-case'
import { RejeitarOrcamento } from './rejeitar-orcamento.use-case'

type Request = {
  ordemServicoId: string
  status: StatusOrcamento.APROVADO | StatusOrcamento.REJEITADO
}

@Injectable()
export class ResponderOrcamento {
  constructor(
    private readonly aprovarOrcamento: AprovarOrcamento,
    private readonly rejeitarOrcamento: RejeitarOrcamento,
  ) {}

  async execute({ ordemServicoId, status }: Request): Promise<void> {
    if (status === StatusOrcamento.APROVADO) {
      await this.aprovarOrcamento.execute({ ordemServicoId })
    } else {
      await this.rejeitarOrcamento.execute({ ordemServicoId })
    }
  }
}
