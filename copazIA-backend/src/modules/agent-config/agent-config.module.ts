import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentConfig } from './entities/agent-config.entity';
import { AgentConfigService } from './agent-config.service';
import { AgentConfigController } from './agent-config.controller';
import { AgentConfigRepository } from './agent-config.repository';

@Module({
  imports: [TypeOrmModule.forFeature([AgentConfig])],
  providers: [AgentConfigService, AgentConfigRepository],
  controllers: [AgentConfigController],
  exports: [AgentConfigService, AgentConfigRepository],
})
export class AgentConfigModule {}
