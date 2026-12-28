import { InMemoryTransactionManager } from '../../../../shared/__test__/double/in-memory-transaction-manager'
import { Dinheiro } from '../../../../shared/domain/dinheiro'
import { Documento } from '../../../../shared/domain/documento'
import { DomainError } from '../../../../shared/domain/domain-error'
import { NotFoundError } from '../../../../shared/domain/not-found-error'
import { Placa } from '../../../../shared/domain/placa'
import { InMemoryClienteRepository } from '../../../clientes/__test__/double/in-memory-cliente.repository'
import { Cliente } from '../../../clientes/domain/cliente'
import { CreateCliente } from '../../../clientes/use-cases/create-cliente.use-case'
import { InMemoryMaterialRepository } from '../../../estoque/__test__/double/in-memory-material.repository'
import { Material } from '../../../estoque/domain/material'
import { InMemoryServicoRepository } from '../../../servicos/__test__/double/in-memory-servico.repository'
import { MaterialNecessario } from '../../../servicos/domain/material-necessario'
import { Servico } from '../../../servicos/domain/servico'
import { InMemoryVeiculoRepository } from '../../../veiculos/__test__/double/in-memory-veiculo.repository'
import { Veiculo } from '../../../veiculos/domain/veiculo'
import { CreateVeiculo } from '../../../veiculos/use-cases/create-veiculo.use-case'
import { InMemoryOrdemServicoRepository } from '../../__test__/double/in-memory-ordem-servico.repository'
import { StatusOrdemServico } from '../../domain/status-ordem-servico'
import { CreateOrdemServico } from '../create-ordem-servico.use-case'

const idInexistente = '6f1d3c2a-8b4e-4f7a-9c1d-2e3f4a5b6c7d'

const fakeMaria = { documento: '529.982.247-25', nome: 'Maria Silva', email: 'maria@email.com' }
const fakeJoao = { documento: '111.444.777-35', nome: 'João Souza', email: 'joao@email.com' }
const fakeGol = { placa: 'ABC1234', ano: 2010, marca: 'Volkswagen', modelo: 'Gol' }
const fakeUno = { placa: 'XYZ9876', ano: 2015, marca: 'Fiat', modelo: 'Uno' }

describe('CreateOrdemServico', () => {
  let repository: InMemoryOrdemServicoRepository
  let clienteRepository: InMemoryClienteRepository
  let veiculoRepository: InMemoryVeiculoRepository
  let servicoRepository: InMemoryServicoRepository
  let materialRepository: InMemoryMaterialRepository
  let createOrdemServico: CreateOrdemServico
  let maria: Cliente
  let gol: Veiculo

  beforeEach(async () => {
    repository = new InMemoryOrdemServicoRepository()
    clienteRepository = new InMemoryClienteRepository()
    veiculoRepository = new InMemoryVeiculoRepository()
    servicoRepository = new InMemoryServicoRepository()
    materialRepository = new InMemoryMaterialRepository()
    createOrdemServico = new CreateOrdemServico(
      repository,
      clienteRepository,
      veiculoRepository,
      servicoRepository,
      materialRepository,
      new CreateCliente(clienteRepository),
      new CreateVeiculo(veiculoRepository, clienteRepository),
      new InMemoryTransactionManager(),
    )

    maria = Cliente.create(Documento.create('529.982.247-25'), 'Maria Silva', 'maria@email.com')
    await clienteRepository.save(maria)
    gol = Veiculo.create(Placa.create('ABC1234'), 2010, 'Volkswagen', 'Gol', maria.id)
    await veiculoRepository.save(gol)
  })

  it('cadastra o cliente e o veículo novos e abre a ordem como recebida', async () => {
    const { id } = await createOrdemServico.execute({ cliente: fakeJoao, veiculo: fakeUno })

    const joao = await clienteRepository.findByDocumento(Documento.create(fakeJoao.documento))
    const uno = await veiculoRepository.findByPlaca(Placa.create(fakeUno.placa))
    expect(joao?.email).toBe('joao@email.com')
    expect(uno?.clienteId).toBe(joao?.id)

    const salva = await repository.findById(id)
    expect(salva?.status).toBe(StatusOrdemServico.RECEBIDA)
    expect(salva?.clienteId).toBe(joao?.id)
    expect(salva?.veiculoId).toBe(uno?.id)
    expect(salva?.servicos).toHaveLength(0)
    expect(salva?.materiais).toHaveLength(0)
  })

  it('reaproveita o cliente e o veículo já cadastrados sem alterar os dados', async () => {
    const { id } = await createOrdemServico.execute({
      cliente: { ...fakeMaria, nome: 'Maria Souza' },
      veiculo: { ...fakeGol, modelo: 'Fox' },
    })

    const salva = await repository.findById(id)
    expect(salva?.clienteId).toBe(maria.id)
    expect(salva?.veiculoId).toBe(gol.id)
    expect((await clienteRepository.findById(maria.id))?.nome).toBe('Maria Silva')
    expect((await veiculoRepository.findById(gol.id))?.modelo).toBe('Gol')
  })

  it('inclui serviços com os materiais que consomem e materiais com o nome e o preço do catálogo', async () => {
    const filtro = Material.create('Filtro de óleo', Dinheiro.fromReais(25), 10)
    await materialRepository.save(filtro)
    const troca = Servico.create('Troca de óleo', 'Com 1L de óleo', Dinheiro.fromReais(150), [
      MaterialNecessario.create(filtro.id, 1),
    ])
    await servicoRepository.save(troca)

    const { id } = await createOrdemServico.execute({
      cliente: fakeMaria,
      veiculo: fakeGol,
      servicoIds: [troca.id],
      materiais: [{ materialId: filtro.id, quantidade: 3 }],
    })

    const salva = await repository.findById(id)
    expect(salva?.servicos[0]?.nome).toBe('Troca de óleo')
    expect(salva?.servicos[0]?.materiais).toEqual([MaterialNecessario.create(filtro.id, 1)])
    expect(salva?.materiais[0]?.nome).toBe('Filtro de óleo')
    expect(salva?.materiais[0]?.quantidade).toBe(3)
    expect(salva?.total.cents).toBe(22500)
  })

  it('aceita veículo sem cliente vinculado', async () => {
    const semDono = Veiculo.create(Placa.create('XYZ9876'), 2015, 'Fiat', 'Uno')
    await veiculoRepository.save(semDono)

    const { id } = await createOrdemServico.execute({ cliente: fakeMaria, veiculo: fakeUno })

    expect((await repository.findById(id))?.veiculoId).toBe(semDono.id)
  })

  it('rejeita veículo de outro cliente sem salvar', async () => {
    await expect(
      createOrdemServico.execute({ cliente: fakeJoao, veiculo: fakeGol }),
    ).rejects.toThrow(DomainError)
    expect(repository.ordens).toHaveLength(0)
  })

  it('rejeita serviço inexistente sem salvar', async () => {
    await expect(
      createOrdemServico.execute({
        cliente: fakeMaria,
        veiculo: fakeGol,
        servicoIds: [idInexistente],
      }),
    ).rejects.toThrow(NotFoundError)
    expect(repository.ordens).toHaveLength(0)
  })

  it('rejeita material inexistente sem salvar', async () => {
    await expect(
      createOrdemServico.execute({
        cliente: fakeMaria,
        veiculo: fakeGol,
        materiais: [{ materialId: idInexistente, quantidade: 1 }],
      }),
    ).rejects.toThrow(NotFoundError)
    expect(repository.ordens).toHaveLength(0)
  })
})
