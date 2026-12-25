import { createTransport } from 'nodemailer'
import { StatusOrdemServico } from '../../../domain/status-ordem-servico'
import { SmtpNotificadorStatus } from '../smtp-notificador-status'

describe('SmtpNotificadorStatus', () => {
  it('envia ao e-mail do cliente o status da ordem de serviço e o veículo', async () => {
    const transporter = createTransport({ jsonTransport: true })
    const sendMail = vi.spyOn(transporter, 'sendMail')
    const notificador = new SmtpNotificadorStatus(transporter, 'oficina@oficina.local')

    await notificador.notificar({
      email: 'maria@email.com',
      nome: 'Maria Silva',
      numero: 7,
      status: StatusOrdemServico.EXECUCAO,
      veiculo: { placa: 'ABC1D23', marca: 'Fiat', modelo: 'Uno' },
    })

    const mensagem = 'A ordem de serviço nº 7, do Fiat Uno (placa ABC1D23), está em execução.'
    expect(sendMail).toHaveBeenCalledWith({
      from: 'oficina@oficina.local',
      to: { name: 'Maria Silva', address: 'maria@email.com' },
      subject: 'Ordem de serviço nº 7 em execução',
      html: expect.stringContaining(mensagem),
      text: `Olá, Maria Silva.\n\n${mensagem}`,
    })
  })
})
