import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../core/jwt-auth.guard'
import { ParseIdPipe } from '../../../core/parse-id.pipe'
import { AprovarOrcamento } from '../use-cases/aprovar-orcamento.use-case'
import { CreateOrdemServico } from '../use-cases/create-ordem-servico.use-case'
import { EntregarOrdemServico } from '../use-cases/entregar-ordem-servico.use-case'
import { EnviarOrcamento } from '../use-cases/enviar-orcamento.use-case'
import { FinalizarOrdemServico } from '../use-cases/finalizar-ordem-servico.use-case'
import { GetOrdemServico } from '../use-cases/get-ordem-servico.use-case'
import { GetStatusOrdemServico } from '../use-cases/get-status-ordem-servico.use-case'
import { GetTempoMedio } from '../use-cases/get-tempo-medio.use-case'
import { IncluirItens } from '../use-cases/incluir-itens.use-case'
import { IniciarDiagnostico } from '../use-cases/iniciar-diagnostico.use-case'
import { ListOrdemServico } from '../use-cases/list-ordem-servico.use-case'
import { ReenviarOrcamento } from '../use-cases/reenviar-orcamento.use-case'
import { RejeitarOrcamento } from '../use-cases/rejeitar-orcamento.use-case'
import { CreateOrdemServicoDTO } from './dtos/create-ordem-servico.dto'
import { IncluirItensDTO } from './dtos/incluir-itens.dto'
import { ListOrdensServicoQueryDTO } from './dtos/list-ordens-servico-query.dto'
import {
  CreateOrdemServicoResponseDTO,
  ListOrdensServicoResponseDTO,
  OrdemServicoResponseDTO,
  StatusOrdemServicoResponseDTO,
  TempoMedioResponseDTO,
} from './dtos/ordem-servico-response.dto'

@ApiTags('Ordens de serviço')
@ApiBearerAuth()
@Controller('/ordens-servico')
@UseGuards(JwtAuthGuard)
export class OrdemServicoController {
  @Inject(CreateOrdemServico)
  private readonly createOrdemServico: CreateOrdemServico

  @Inject(ListOrdemServico)
  private readonly listOrdemServico: ListOrdemServico

  @Inject(GetOrdemServico)
  private readonly getOrdemServico: GetOrdemServico

  @Inject(GetStatusOrdemServico)
  private readonly getStatusOrdemServico: GetStatusOrdemServico

  @Inject(GetTempoMedio)
  private readonly getTempoMedio: GetTempoMedio

  @Inject(IncluirItens)
  private readonly incluirItens: IncluirItens

  @Inject(IniciarDiagnostico)
  private readonly iniciarDiagnostico: IniciarDiagnostico

  @Inject(EnviarOrcamento)
  private readonly enviarOrcamento: EnviarOrcamento

  @Inject(ReenviarOrcamento)
  private readonly reenviarOrcamento: ReenviarOrcamento

  @Inject(AprovarOrcamento)
  private readonly aprovarOrcamento: AprovarOrcamento

  @Inject(RejeitarOrcamento)
  private readonly rejeitarOrcamento: RejeitarOrcamento

  @Inject(FinalizarOrdemServico)
  private readonly finalizarOrdemServico: FinalizarOrdemServico

  @Inject(EntregarOrdemServico)
  private readonly entregarOrdemServico: EntregarOrdemServico

  @Post('/')
  @ApiOperation({ summary: 'Abre uma ordem de serviço para um veículo' })
  @ApiCreatedResponse({ type: CreateOrdemServicoResponseDTO })
  create(@Body() ordemServico: CreateOrdemServicoDTO) {
    return this.createOrdemServico.execute(ordemServico)
  }

  @Get('/')
  @ApiOkResponse({ type: ListOrdensServicoResponseDTO })
  list(@Query() query: ListOrdensServicoQueryDTO) {
    return this.listOrdemServico.execute(query)
  }

  @Get('/tempo-medio')
  @ApiOkResponse({ type: TempoMedioResponseDTO })
  tempoMedio() {
    return this.getTempoMedio.execute()
  }

  @Get('/:id')
  @ApiOkResponse({ type: OrdemServicoResponseDTO })
  get(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.getOrdemServico.execute({ ordemServicoId })
  }

  @Get('/:id/status')
  @ApiOperation({ summary: 'Informa a situação atual da ordem de serviço' })
  @ApiOkResponse({ type: StatusOrdemServicoResponseDTO })
  getStatus(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.getStatusOrdemServico.execute({ ordemServicoId })
  }

  @Post('/:id/itens')
  @HttpCode(204)
  incluir(@Param('id', ParseIdPipe) ordemServicoId: string, @Body() itens: IncluirItensDTO) {
    return this.incluirItens.execute({ ordemServicoId, ...itens })
  }

  @Post('/:id/iniciar-diagnostico')
  @HttpCode(204)
  iniciar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.iniciarDiagnostico.execute({ ordemServicoId })
  }

  @Post('/:id/enviar-orcamento')
  @HttpCode(204)
  @ApiOperation({ summary: 'Envia o orçamento ao cliente por e-mail' })
  enviar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.enviarOrcamento.execute({ ordemServicoId })
  }

  @Post('/:id/reenviar-orcamento')
  @HttpCode(204)
  reenviar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.reenviarOrcamento.execute({ ordemServicoId })
  }

  @Post('/:id/aprovar-orcamento')
  @HttpCode(204)
  @ApiOperation({ summary: 'Aprova o orçamento e baixa os materiais do estoque' })
  aprovar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.aprovarOrcamento.execute({ ordemServicoId })
  }

  @Post('/:id/rejeitar-orcamento')
  @HttpCode(204)
  rejeitar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.rejeitarOrcamento.execute({ ordemServicoId })
  }

  @Post('/:id/finalizar')
  @HttpCode(204)
  finalizar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.finalizarOrdemServico.execute({ ordemServicoId })
  }

  @Post('/:id/entregar')
  @HttpCode(204)
  entregar(@Param('id', ParseIdPipe) ordemServicoId: string) {
    return this.entregarOrdemServico.execute({ ordemServicoId })
  }
}
