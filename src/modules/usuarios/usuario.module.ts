import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import { AuthController } from './controllers/auth.controller'
import { UsuarioRepository } from './domain/repositories/usuario.repository'
import { SenhaHasher } from './domain/senha-hasher'
import { TokenSigner } from './domain/token-signer'
import { BcryptSenhaHasher } from './infra/bcrypt-senha-hasher'
import { JwtTokenSigner } from './infra/jwt-token-signer'
import { PrismaUsuarioRepository } from './infra/repositories/prisma-usuario.repository'
import { AuthenticateUsuario } from './use-cases/authenticate-usuario.use-case'
import { CreateAdmin } from './use-cases/create-admin.use-case'

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: UsuarioRepository, useClass: PrismaUsuarioRepository },
    { provide: SenhaHasher, useClass: BcryptSenhaHasher },
    { provide: TokenSigner, useClass: JwtTokenSigner },
    AuthenticateUsuario,
    CreateAdmin,
  ],
  exports: [UsuarioRepository],
})
export class UsuarioModule {}
