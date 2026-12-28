import { IsolationLevel } from '@prisma/orm-postgres/runtime'
import { ConflictError } from '../../shared/domain/conflict-error'
import type { PrismaService } from '../database/prisma.service'
import { PrismaTransactionManager } from '../database/prisma-transaction-manager'
import { type TransactionClient, TransactionContext } from '../database/transaction-context'

const client = {} as TransactionClient

function createManager(transaction: unknown) {
  return new PrismaTransactionManager({ db: { transaction } } as unknown as PrismaService)
}

describe('PrismaTransactionManager', () => {
  it('executa o callback com o client da transação em isolamento serializável', async () => {
    const transaction = vi.fn((callback: (client: TransactionClient) => Promise<unknown>) =>
      callback(client),
    )
    const manager = createManager(transaction)

    const clientAtivo = await manager.runInTransaction(() =>
      Promise.resolve(TransactionContext.getClient()),
    )

    expect(clientAtivo).toBe(client)
    expect(TransactionContext.getClient()).toBeUndefined()
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: IsolationLevel.Serializable,
    })
  })

  it('repete a transação quando há conflito de escrita', async () => {
    const transaction = vi
      .fn()
      .mockRejectedValueOnce({ sqlState: '40001' })
      .mockResolvedValueOnce('concluída')
    const manager = createManager(transaction)

    await expect(manager.runInTransaction(() => Promise.resolve())).resolves.toBe('concluída')
    expect(transaction).toHaveBeenCalledTimes(2)
  })

  it('converte conflito de escrita persistente em ConflictError', async () => {
    const conflito = { sqlState: '40001' }
    const manager = createManager(() => Promise.reject(conflito))

    await expect(manager.runInTransaction(() => Promise.resolve())).rejects.toThrow(ConflictError)
  })

  it('converte conflito detectado no commit em ConflictError', async () => {
    const conflito = new Error('Conflito', { cause: { sqlState: '40001' } })
    const manager = createManager(() => Promise.reject(conflito))

    await expect(manager.runInTransaction(() => Promise.resolve())).rejects.toThrow(ConflictError)
  })

  it('repassa os demais erros', async () => {
    const erro = new Error('Falha no banco')
    const manager = createManager(() => Promise.reject(erro))

    await expect(manager.runInTransaction(() => Promise.resolve())).rejects.toBe(erro)
  })
})
