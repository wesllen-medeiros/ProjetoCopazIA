import { Controller, Get } from '@nestjs/common';
import { CopaziaSessaoService } from './common/sessao/copazia-sessao.service';

@Controller()
export class AppController {
  constructor(private readonly sessaoCopazia: CopaziaSessaoService) {}

  @Get()
  raiz() {
    return { servico: 'copazia-comercial' };
  }

  @Get('saude')
  async saude() {
    const copazia = await this.sessaoCopazia.ping();
    return {
      status: 'ok',
      servico: 'copazia-comercial',
      copazia,
    };
  }
}
