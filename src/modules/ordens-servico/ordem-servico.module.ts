import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createTransport } from 'nodemailer'
import { ClienteModule } from '../clientes/cliente.module'
import { EstoqueModule } from '../estoque/estoque.module'
import { ServicoModule } from '../servicos/servico.module'
import { VeiculoModule } from '../veiculos/veiculo.module'
import { OrcamentoWebhookController } from './controllers/orcamento-webhook.controller'
import { OrdemServicoController } from './controllers/ordem-servico.controller'
import { OrdemServicoPublicController } from './controllers/ordem-servico-public.controller'
import { NotificadorOrcamento } from './domain/notificadores/notificador-orcamento'
import { NotificadorStatus } from './domain/notificadores/notificador-status'
import { OrdemServicoRepository } from './domain/repositories/ordem-servico.repository'
import { SmtpNotificadorOrcamento } from './infra/notificadores/smtp-notificador-orcamento'
import { SmtpNotificadorStatus } from './infra/notificadores/smtp-notificador-status'
import { PrismaOrdemServicoRepository } from './infra/repositories/prisma-ordem-servico.repository'
import { AprovarOrcamento } from './use-cases/aprovar-orcamento.use-case'
import { AprovarOrcamentoPublic } from './use-cases/aprovar-orcamento-public.use-case'
import { CreateOrdemServico } from './use-cases/create-ordem-servico.use-case'
import { EnsureOrdemServicoCliente } from './use-cases/ensure-ordem-servico-cliente'
import { EntregarOrdemServico } from './use-cases/entregar-ordem-servico.use-case'
import { EnviarOrcamento } from './use-cases/enviar-orcamento.use-case'
import { FinalizarOrdemServico } from './use-cases/finalizar-ordem-servico.use-case'
import { GetOrdemServico } from './use-cases/get-ordem-servico.use-case'
import { GetStatusOrdemServico } from './use-cases/get-status-ordem-servico.use-case'
import { GetTempoMedio } from './use-cases/get-tempo-medio.use-case'
import { IncluirItens } from './use-cases/incluir-itens.use-case'
import { IniciarDiagnostico } from './use-cases/iniciar-diagnostico.use-case'
import { ListOrdemServico } from './use-cases/list-ordem-servico.use-case'
import { ListOrdensServicoPublic } from './use-cases/list-ordens-servico-public.use-case'
import { NotificarOrcamentoCliente } from './use-cases/notificar-orcamento-cliente'
import { NotificarStatusCliente } from './use-cases/notificar-status-cliente'
import { ReenviarOrcamento } from './use-cases/reenviar-orcamento.use-case'
import { RejeitarOrcamento } from './use-cases/rejeitar-orcamento.use-case'
import { RejeitarOrcamentoPublic } from './use-cases/rejeitar-orcamento-public.use-case'
import { ResponderOrcamento } from './use-cases/responder-orcamento.use-case'

function smtpTransporter(config: ConfigService) {
  return createTransport({
    host: config.get<string>('SMTP_HOST', 'localhost'),
    port: Number(config.get('SMTP_PORT', 1025)),
    connectionTimeout: 5000,
  })
}

function smtpFrom(config: ConfigService) {
  return config.get<string>('SMTP_FROM', 'oficina@oficina.local')
}

@Module({
  imports: [ClienteModule, VeiculoModule, ServicoModule, EstoqueModule],
  controllers: [OrdemServicoController, OrdemServicoPublicController, OrcamentoWebhookController],
  providers: [
    { provide: OrdemServicoRepository, useClass: PrismaOrdemServicoRepository },
    {
      provide: NotificadorOrcamento,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new SmtpNotificadorOrcamento(smtpTransporter(config), smtpFrom(config)),
    },
    {
      provide: NotificadorStatus,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new SmtpNotificadorStatus(smtpTransporter(config), smtpFrom(config)),
    },
    CreateOrdemServico,
    ListOrdemServico,
    ListOrdensServicoPublic,
    GetOrdemServico,
    GetStatusOrdemServico,
    GetTempoMedio,
    IncluirItens,
    NotificarStatusCliente,
    IniciarDiagnostico,
    NotificarOrcamentoCliente,
    EnviarOrcamento,
    ReenviarOrcamento,
    AprovarOrcamento,
    RejeitarOrcamento,
    EnsureOrdemServicoCliente,
    AprovarOrcamentoPublic,
    RejeitarOrcamentoPublic,
    ResponderOrcamento,
    FinalizarOrdemServico,
    EntregarOrdemServico,
  ],
  exports: [OrdemServicoRepository],
})
export class OrdemServicoModule {}
