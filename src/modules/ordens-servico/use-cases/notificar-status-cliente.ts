import { Injectable, Logger } from '@nestjs/common'
import { NotFoundError } from '../../../shared/domain/not-found-error'
import { NotificacaoError } from '../../../shared/domain/notificacao-error'
import { ClienteRepository } from '../../clientes/domain/repositories/cliente.repository'
import { VeiculoRepository } from '../../veiculos/domain/repositories/veiculo.repository'
import { NotificadorStatus } from '../domain/notificadores/notificador-status'
import type { OrdemServico } from '../domain/ordem-servico'

@Injectable()
export class NotificarStatusCliente {
  private readonly logger = new Logger(NotificarStatusCliente.name)

  constructor(
    private readonly clienteRepository: ClienteRepository,
    private readonly veiculoRepository: VeiculoRepository,
    private readonly notificadorStatus: NotificadorStatus,
  ) {}

  async execute(ordem: OrdemServico): Promise<void> {
    try {
      await this.notificar(ordem)
    } catch (error) {
      this.logger.error(`E-mail de status da OS nº ${ordem.numero} não enviado.`, error)
    }
  }

  private async notificar(ordem: OrdemServico): Promise<void> {
    const cliente = await this.clienteRepository.findById(ordem.clienteId)
    if (!cliente) throw new NotFoundError('Cliente não encontrado.')
    if (!cliente.email) throw new NotificacaoError('Cliente sem e-mail cadastrado.')

    const veiculo = await this.veiculoRepository.findById(ordem.veiculoId)
    if (!veiculo) throw new NotFoundError('Veículo não encontrado.')

    await this.notificadorStatus.notificar({
      email: cliente.email,
      nome: cliente.nome,
      numero: ordem.numero,
      status: ordem.status,
      veiculo: { placa: veiculo.placa.value, marca: veiculo.marca, modelo: veiculo.modelo },
    })
  }
}
