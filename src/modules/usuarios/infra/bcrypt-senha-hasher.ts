import { Injectable } from '@nestjs/common'
import bcryptjs from 'bcryptjs'
import { SenhaHasher } from '../domain/senha-hasher'

@Injectable()
export class BcryptSenhaHasher implements SenhaHasher {
  hash(senha: string): Promise<string> {
    return bcryptjs.hash(senha, 10)
  }

  compare(senha: string, hash: string): Promise<boolean> {
    return bcryptjs.compare(senha, hash)
  }
}
