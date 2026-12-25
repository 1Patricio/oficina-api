import { join } from 'node:path'
import { renderFile } from 'ejs'
import type { Transporter } from 'nodemailer'
import {
  type NotificacaoStatus,
  NotificadorStatus,
} from '../../domain/notificadores/notificador-status'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'

const template = join(__dirname, 'templates', 'status.ejs')

const situacoes: Record<StatusOrdemServico, string> = {
  [StatusOrdemServico.RECEBIDA]: 'recebida',
  [StatusOrdemServico.DIAGNOSTICO]: 'em diagnóstico',
  [StatusOrdemServico.AGUARDANDO_APROVACAO]: 'aguardando aprovação',
  [StatusOrdemServico.EXECUCAO]: 'em execução',
  [StatusOrdemServico.FINALIZADA]: 'finalizada',
  [StatusOrdemServico.ENTREGUE]: 'entregue',
}

export class SmtpNotificadorStatus implements NotificadorStatus {
  constructor(
    private readonly transporter: Transporter,
    private readonly from: string,
  ) {}

  async notificar({ email, nome, numero, status, veiculo }: NotificacaoStatus): Promise<void> {
    const situacao = situacoes[status]
    const mensagem = `A ordem de serviço nº ${numero}, do ${veiculo.marca} ${veiculo.modelo} (placa ${veiculo.placa}), está ${situacao}.`

    await this.transporter.sendMail({
      from: this.from,
      to: { name: nome, address: email },
      subject: `Ordem de serviço nº ${numero} ${situacao}`,
      html: await renderFile(template, { nome, numero, mensagem }),
      text: [`Olá, ${nome}.`, '', mensagem].join('\n'),
    })
  }
}
