import { randomInt } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'
import { Injectable } from '@nestjs/common'
import { IsolationLevel } from '@prisma/orm-postgres/runtime'
import { ConflictError } from '../../shared/domain/conflict-error'
import { TransactionManager } from '../../shared/domain/transaction-manager'
import { PrismaService } from './prisma.service'
import { TransactionContext } from './transaction-context'

const SERIALIZATION_FAILURE = '40001'
const DEADLOCK_DETECTED = '40P01'
const MAX_TENTATIVAS = 5
const ESPERA_MAXIMA_MS = 50

@Injectable()
export class PrismaTransactionManager implements TransactionManager {
  constructor(private readonly prisma: PrismaService) {}

  async runInTransaction<T>(callback: () => Promise<T>): Promise<T> {
    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
      try {
        return await this.prisma.db.transaction(
          (client) => TransactionContext.run(client, callback),
          { isolationLevel: IsolationLevel.Serializable },
        )
      } catch (error) {
        if (!isWriteConflict(error)) throw error
      }
      // a espera aleatória evita que as transações em conflito colidam de novo
      await setTimeout(randomInt(ESPERA_MAXIMA_MS * tentativa))
    }
    throw new ConflictError('Operação em conflito. Tente novamente.')
  }
}

function isWriteConflict(error: unknown): boolean {
  const sqlState = getSqlState(error)
  return sqlState === SERIALIZATION_FAILURE || sqlState === DEADLOCK_DETECTED
}

function getSqlState(error: unknown): unknown {
  if (typeof error !== 'object' || error === null) return undefined
  if ('sqlState' in error) return error.sqlState
  return 'cause' in error ? getSqlState(error.cause) : undefined
}
