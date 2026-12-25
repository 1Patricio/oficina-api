import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AppModule } from '../../../../app.module'
import { PrismaService } from '../../../../core/database/prisma.service'
import { InMemoryTransactionManager } from '../../../../shared/__test__/double/in-memory-transaction-manager'
import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { TransactionManager } from '../../../../shared/domain/transaction-manager'
import { InMemoryMaterialRepository } from '../../../estoque/__test__/double/in-memory-material.repository'
import { MaterialRepository } from '../../../estoque/domain/repositories/material.repository'
import { InMemoryOrdemServicoRepository } from '../../__test__/double/in-memory-ordem-servico.repository'
import { ItemServico } from '../../domain/item-servico'
import { OrdemServico } from '../../domain/ordem-servico'
import { OrdemServicoRepository } from '../../domain/repositories/ordem-servico.repository'
import { StatusOrcamento } from '../../domain/status-orcamento'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'
import { NotificarStatusCliente } from '../../use-cases/notificar-status-cliente'

const clienteId = '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed'
const veiculoId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const servicoId = '6f1d3c2a-8b4e-4f7a-9c1d-2e3f4a5b6c7d'
const webhookToken = 'token-do-sistema-externo'

function ordemAguardandoAprovacao(): OrdemServico {
  const ordem = OrdemServico.create(clienteId, veiculoId)
  ordem.incluirServico(ItemServico.create(servicoId, 'Troca de óleo', Dinheiro.fromReais(150)))
  ordem.iniciarDiagnostico()
  ordem.enviarOrcamento()
  return ordem
}

describe('POST /webhooks/orcamentos', () => {
  let app: INestApplication
  let ordem: OrdemServico

  beforeEach(async () => {
    vi.stubEnv('WEBHOOK_TOKEN', webhookToken)

    const repository = new InMemoryOrdemServicoRepository()
    ordem = ordemAguardandoAprovacao()
    await repository.save(ordem)

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(OrdemServicoRepository)
      .useValue(repository)
      .overrideProvider(MaterialRepository)
      .useValue(new InMemoryMaterialRepository())
      .overrideProvider(TransactionManager)
      .useValue(new InMemoryTransactionManager())
      .overrideProvider(NotificarStatusCliente)
      .useValue({ execute: vi.fn() })
      .compile()

    app = moduleRef.createNestApplication()
    await app.init()
  })

  afterEach(async () => {
    await app.close()
    vi.unstubAllEnvs()
  })

  it('responde 204 e move a ordem para execução quando o orçamento é aprovado', async () => {
    const response = await request(app.getHttpServer())
      .post('/webhooks/orcamentos')
      .auth(webhookToken, { type: 'bearer' })
      .send({ ordemServicoId: ordem.id, status: StatusOrcamento.APROVADO })

    expect(response.status).toBe(204)
    expect(ordem.status).toBe(StatusOrdemServico.EXECUCAO)
  })

  it('responde 204 e volta a ordem para o diagnóstico quando o orçamento é rejeitado', async () => {
    const response = await request(app.getHttpServer())
      .post('/webhooks/orcamentos')
      .auth(webhookToken, { type: 'bearer' })
      .send({ ordemServicoId: ordem.id, status: StatusOrcamento.REJEITADO })

    expect(response.status).toBe(204)
    expect(ordem.status).toBe(StatusOrdemServico.DIAGNOSTICO)
  })

  it('responde 401 com outro token e não altera a ordem', async () => {
    const response = await request(app.getHttpServer())
      .post('/webhooks/orcamentos')
      .auth('outro-token', { type: 'bearer' })
      .send({ ordemServicoId: ordem.id, status: StatusOrcamento.APROVADO })

    expect(response.status).toBe(401)
    expect(ordem.status).toBe(StatusOrdemServico.AGUARDANDO_APROVACAO)
  })

  it('responde 400 quando o status não é aprovado nem rejeitado', async () => {
    const response = await request(app.getHttpServer())
      .post('/webhooks/orcamentos')
      .auth(webhookToken, { type: 'bearer' })
      .send({ ordemServicoId: ordem.id, status: StatusOrcamento.PENDENTE })

    expect(response.status).toBe(400)
    expect(ordem.status).toBe(StatusOrdemServico.AGUARDANDO_APROVACAO)
  })
})
