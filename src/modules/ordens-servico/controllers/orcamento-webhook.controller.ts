import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { WebhookAuthGuard } from '../../../core/webhook-auth.guard'
import { ResponderOrcamento } from '../use-cases/responder-orcamento.use-case'
import { ResponderOrcamentoWebhookDTO } from './dtos/responder-orcamento-webhook.dto'

@ApiTags('Webhooks')
@ApiBearerAuth('webhook')
@Controller('/webhooks/orcamentos')
@UseGuards(WebhookAuthGuard)
export class OrcamentoWebhookController {
  @Inject(ResponderOrcamento)
  private readonly responderOrcamento: ResponderOrcamento

  @Post('/')
  @HttpCode(204)
  @ApiOperation({ summary: 'Recebe de um sistema externo a aprovação ou a recusa do orçamento' })
  responder(@Body() resposta: ResponderOrcamentoWebhookDTO) {
    return this.responderOrcamento.execute(resposta)
  }
}
