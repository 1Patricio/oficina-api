import bcryptjs from 'bcryptjs'
import { InMemoryTransactionManager } from '../../../../shared/__test__/double/in-memory-transaction-manager'
import { InMemoryUsuarioRepository } from '../../__test__/double/in-memory-usuario.repository'
import { Usuario } from '../../domain/usuario'
import { BcryptSenhaHasher } from '../../infra/bcrypt-senha-hasher'
import { CreateAdmin } from '../create-admin.use-case'

const fakeAdmin = {
  nome: 'Administrador',
  email: 'Admin@Oficina.Local',
  senha: 'admin12345',
}

describe('CreateAdmin', () => {
  let repository: InMemoryUsuarioRepository
  let transactionManager: InMemoryTransactionManager
  let createAdmin: CreateAdmin

  beforeEach(() => {
    repository = new InMemoryUsuarioRepository()
    transactionManager = new InMemoryTransactionManager()
    createAdmin = new CreateAdmin(repository, new BcryptSenhaHasher(), transactionManager)
  })

  it('salva o administrador em uma transação, com o e-mail normalizado e a senha em hash', async () => {
    const runInTransaction = vi.spyOn(transactionManager, 'runInTransaction')

    await createAdmin.execute(fakeAdmin)

    const salvo = await repository.findByEmail('admin@oficina.local')
    expect(await bcryptjs.compare('admin12345', salvo?.senha ?? '')).toBe(true)
    expect(runInTransaction).toHaveBeenCalledOnce()
  })

  it('mantém o usuário existente sem alterar a senha', async () => {
    const existingUsuario = Usuario.create('Administrador', 'admin@oficina.local', 'hash-antigo')
    await repository.save(existingUsuario)

    await createAdmin.execute(fakeAdmin)

    expect(repository.usuarios).toHaveLength(1)
    expect(repository.usuarios[0].senha).toBe('hash-antigo')
  })
})
