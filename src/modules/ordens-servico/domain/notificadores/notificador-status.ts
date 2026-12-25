import type { StatusOrdemServico } from '../status-ordem-servico'

export type NotificacaoStatus = {
  email: string
  nome: string
  numero: number
  status: StatusOrdemServico
  veiculo: { placa: string; marca: string; modelo: string }
}

export abstract class NotificadorStatus {
  abstract notificar(notificacao: NotificacaoStatus): Promise<void>
}
