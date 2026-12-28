import { OmitType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsArray, IsInt, IsObject, IsOptional, IsUUID, ValidateNested } from 'class-validator'
import { CreateClienteDTO } from '../../../clientes/controllers/dtos/create-cliente.dto'
import { CreateVeiculoDTO } from '../../../veiculos/controllers/dtos/create-veiculo.dto'

export class VeiculoOrdemServicoDTO extends OmitType(CreateVeiculoDTO, ['clienteId']) {}

export class MaterialOrdemServicoDTO {
  @IsUUID()
  materialId: string

  @IsInt()
  quantidade: number
}

export class CreateOrdemServicoDTO {
  @IsObject()
  @ValidateNested()
  @Type(() => CreateClienteDTO)
  cliente: CreateClienteDTO

  @IsObject()
  @ValidateNested()
  @Type(() => VeiculoOrdemServicoDTO)
  veiculo: VeiculoOrdemServicoDTO

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  servicoIds?: string[]

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MaterialOrdemServicoDTO)
  materiais?: MaterialOrdemServicoDTO[]
}
