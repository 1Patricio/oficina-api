import type { ConfigService } from '@nestjs/config'
import { PrismaService } from '../database/prisma.service'
import { type TransactionClient, TransactionContext } from '../database/transaction-context'

const config = { getOrThrow: () => 'postgresql://oficina@localhost/oficina' }

describe('PrismaService', () => {
  const prisma = new PrismaService(config as unknown as ConfigService)

  it('devolve os modelos fora de transação', () => {
    expect(prisma.orm.Material).toBeDefined()
  })

  it('devolve os modelos da transação ativa', async () => {
    const client = { orm: { public: {} } } as TransactionClient

    const ormAtivo = await TransactionContext.run(client, () => Promise.resolve(prisma.orm))

    expect(ormAtivo).toBe(client.orm.public)
  })

  it('reaproveita a transação ativa', async () => {
    const client = {} as TransactionClient

    const clientAtivo = await TransactionContext.run(client, () =>
      prisma.transaction((transactionClient) => Promise.resolve(transactionClient)),
    )

    expect(clientAtivo).toBe(client)
  })
})
