import 'dotenv/config'
import {
  defineConfig,
  postgres18,
  postgresDriver,
  prisma7Schema,
} from '@prisma/orm-postgres/config'
import { definePrismaConfig } from 'prisma/config'

// biome-ignore lint/style/noDefaultExport: formato exigido pelo Prisma
export default definePrismaConfig({
  orm: defineConfig({
    contract: prisma7Schema('prisma/schema.prisma', {
      requiredCapabilities: [...postgres18, ...postgresDriver],
    }),
    output: 'src/generated/prisma',
    db: { connection: process.env.DATABASE_URL },
  }),
})
