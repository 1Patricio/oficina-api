import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { NotFoundError } from '../../../../shared/domain/not-found-error'
import { InMemoryOrdemServicoRepository } from '../../__test__/double/in-memory-ordem-servico.repository'
import { ItemServico } from '../../domain/item-servico'
import { OrdemServico } from '../../domain/ordem-servico'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'
import { GetStatusOrdemServico } from '../get-status-ordem-servico.use-case'

const clienteId = '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed'
const veiculoId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const servicoId = '6f1d3c2a-8b4e-4f7a-9c1d-2e3f4a5b6c7d'

function ordemAguardandoAprovacao(): OrdemServico {
  const ordem = OrdemServico.create(clienteId, veiculoId)
  ordem.incluirServico(ItemServico.create(servicoId, 'Troca de óleo', Dinheiro.fromReais(150)))
  ordem.iniciarDiagnostico()
  ordem.enviarOrcamento()
  return ordem
}

describe('GetStatusOrdemServico', () => {
  let repository: InMemoryOrdemServicoRepository
  let getStatusOrdemServico: GetStatusOrdemServico

  beforeEach(() => {
    repository = new InMemoryOrdemServicoRepository()
    getStatusOrdemServico = new GetStatusOrdemServico(repository)
  })

  it('devolve o id, o número e o status atual da ordem', async () => {
    const ordem = ordemAguardandoAprovacao()
    await repository.save(ordem)

    const situacao = await getStatusOrdemServico.execute({ ordemServicoId: ordem.id })

    expect(situacao).toEqual({
      id: ordem.id,
      numero: 1,
      status: StatusOrdemServico.AGUARDANDO_APROVACAO,
    })
  })

  it('rejeita ordem inexistente', async () => {
    await expect(
      getStatusOrdemServico.execute({ ordemServicoId: '6f1d3c2a-8b4e-4f7a-9c1d-2e3f4a5b6c7d' }),
    ).rejects.toThrow(NotFoundError)
  })
})
