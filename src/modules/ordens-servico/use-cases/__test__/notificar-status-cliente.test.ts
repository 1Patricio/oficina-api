import { Logger } from '@nestjs/common'
import { Documento } from '../../../../shared/domain/documento'
import { Placa } from '../../../../shared/domain/placa'
import { InMemoryClienteRepository } from '../../../clientes/__test__/double/in-memory-cliente.repository'
import { Cliente } from '../../../clientes/domain/cliente'
import { InMemoryVeiculoRepository } from '../../../veiculos/__test__/double/in-memory-veiculo.repository'
import { Veiculo } from '../../../veiculos/domain/veiculo'
import { InMemoryNotificadorStatus } from '../../__test__/double/in-memory-notificador-status'
import { OrdemServico } from '../../domain/ordem-servico'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'
import { NotificarStatusCliente } from '../notificar-status-cliente'

const clienteId = '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed'
const veiculoId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const documento = Documento.create('529.982.247-25')

function ordemEmDiagnostico(): OrdemServico {
  const ordem = OrdemServico.create(clienteId, veiculoId)
  ordem.atribuirNumero(7)
  ordem.iniciarDiagnostico()
  return ordem
}

describe('NotificarStatusCliente', () => {
  let clienteRepository: InMemoryClienteRepository
  let notificador: InMemoryNotificadorStatus
  let notificarStatusCliente: NotificarStatusCliente

  beforeEach(async () => {
    clienteRepository = new InMemoryClienteRepository()
    const veiculoRepository = new InMemoryVeiculoRepository()
    await veiculoRepository.save(
      Veiculo.restore(veiculoId, Placa.create('ABC1D23'), 2018, 'Fiat', 'Uno', clienteId, null),
    )
    notificador = new InMemoryNotificadorStatus()
    notificarStatusCliente = new NotificarStatusCliente(
      clienteRepository,
      veiculoRepository,
      notificador,
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('avisa o cliente do status atual da ordem', async () => {
    await clienteRepository.save(
      Cliente.restore(clienteId, documento, 'Maria Silva', 'maria@email.com', null),
    )

    await notificarStatusCliente.execute(ordemEmDiagnostico())

    expect(notificador.notificacoes).toEqual([
      {
        email: 'maria@email.com',
        nome: 'Maria Silva',
        numero: 7,
        status: StatusOrdemServico.DIAGNOSTICO,
        veiculo: { placa: 'ABC1D23', marca: 'Fiat', modelo: 'Uno' },
      },
    ])
  })

  it('só registra no log quando o e-mail falha', async () => {
    await clienteRepository.save(
      Cliente.restore(clienteId, documento, 'Maria Silva', 'maria@email.com', null),
    )
    notificador.falhando = true
    const logError = vi.spyOn(Logger.prototype, 'error').mockReturnValue(undefined)

    await notificarStatusCliente.execute(ordemEmDiagnostico())

    expect(logError).toHaveBeenCalledOnce()
  })

  it('só registra no log quando o cliente não tem e-mail', async () => {
    await clienteRepository.save(Cliente.restore(clienteId, documento, 'Maria Silva', null, null))
    const logError = vi.spyOn(Logger.prototype, 'error').mockReturnValue(undefined)

    await notificarStatusCliente.execute(ordemEmDiagnostico())

    expect(logError).toHaveBeenCalledOnce()
    expect(notificador.notificacoes).toEqual([])
  })
})
