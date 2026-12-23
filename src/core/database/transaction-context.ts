import { AsyncLocalStorage } from 'node:async_hooks'
import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime'
import type { Contract } from '../../generated/prisma/contract.d.js'

export type TransactionClient = PostgresTransactionContext<Contract>

export class TransactionContext {
  private static readonly storage = new AsyncLocalStorage<TransactionClient>()

  static getClient(): TransactionClient | undefined {
    return TransactionContext.storage.getStore()
  }

  static run<T>(client: TransactionClient, fn: () => Promise<T>): Promise<T> {
    return TransactionContext.storage.run(client, fn)
  }
}
