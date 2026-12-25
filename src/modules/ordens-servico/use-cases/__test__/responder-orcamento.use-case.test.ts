import { InMemoryTransactionManager } from '../../../../shared/__test__/double/in-memory-transaction-manager'
import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { InMemoryMaterialRepository } from '../../../estoque/__test__/double/in-memory-material.repository'
import { InMemoryOrdemServicoRepository } from '../../__test__/double/in-memory-ordem-servico.repository'
import { ItemServico } from '../../domain/item-servico'
import { OrdemServico } from '../../domain/ordem-servico'
import { StatusOrcamento } from '../../domain/status-orcamento'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'
import { AprovarOrcamento } from '../aprovar-orcamento.use-case'
import type { NotificarStatusCliente } from '../notificar-status-cliente'
import { RejeitarOrcamento } from '../rejeitar-orcamento.use-case'
import { ResponderOrcamento } from '../responder-orcamento.use-case'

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

describe('ResponderOrcamento', () => {
  let ordem: OrdemServico
  let responderOrcamento: ResponderOrcamento

  beforeEach(async () => {
    const repository = new InMemoryOrdemServicoRepository()
    const notificarStatusCliente = { execute: vi.fn() } as unknown as NotificarStatusCliente
    ordem = ordemAguardandoAprovacao()
    await repository.save(ordem)

    responderOrcamento = new ResponderOrcamento(
      new AprovarOrcamento(
        repository,
        new InMemoryMaterialRepository(),
        new InMemoryTransactionManager(),
        notificarStatusCliente,
      ),
      new RejeitarOrcamento(repository, notificarStatusCliente),
    )
  })

  it('aprova o orçamento quando a resposta é aprovado', async () => {
    await responderOrcamento.execute({
      ordemServicoId: ordem.id,
      status: StatusOrcamento.APROVADO,
    })

    expect(ordem.status).toBe(StatusOrdemServico.EXECUCAO)
  })

  it('rejeita o orçamento quando a resposta é rejeitado', async () => {
    await responderOrcamento.execute({
      ordemServicoId: ordem.id,
      status: StatusOrcamento.REJEITADO,
    })

    expect(ordem.status).toBe(StatusOrdemServico.DIAGNOSTICO)
  })
})
