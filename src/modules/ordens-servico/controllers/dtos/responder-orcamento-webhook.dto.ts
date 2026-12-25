import { IsIn, IsUUID } from 'class-validator'
import { StatusOrcamento } from '../../domain/status-orcamento'

export class ResponderOrcamentoWebhookDTO {
  @IsUUID()
  ordemServicoId: string

  @IsIn([StatusOrcamento.APROVADO, StatusOrcamento.REJEITADO])
  status: StatusOrcamento.APROVADO | StatusOrcamento.REJEITADO
}
