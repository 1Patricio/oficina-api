import {
  type NotificacaoStatus,
  NotificadorStatus,
} from '../../domain/notificadores/notificador-status'

export class InMemoryNotificadorStatus extends NotificadorStatus {
  readonly notificacoes: NotificacaoStatus[] = []
  falhando = false

  notificar(notificacao: NotificacaoStatus): Promise<void> {
    if (this.falhando) return Promise.reject(new Error('SMTP indisponível.'))
    this.notificacoes.push(notificacao)
    return Promise.resolve()
  }
}
