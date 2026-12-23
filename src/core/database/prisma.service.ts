import { Injectable, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import type { Contract } from '../../generated/prisma/contract.d.js'
import contractJson from '../../generated/prisma/contract.json'
import { type TransactionClient, TransactionContext } from './transaction-context'

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly db: PostgresClient<Contract>

  constructor(config: ConfigService) {
    this.db = postgres({
      contract: contractFromJson<Contract>(contractJson),
      url: config.getOrThrow<string>('DATABASE_URL'),
    })
  }

  get client() {
    return TransactionContext.getClient() ?? this.db
  }

  get orm() {
    return this.client.orm.public
  }

  transaction<T>(callback: (client: TransactionClient) => Promise<T>): Promise<T> {
    const client = TransactionContext.getClient()
    return client ? callback(client) : this.db.transaction(callback)
  }

  async onModuleDestroy() {
    await this.db.close()
  }
}
