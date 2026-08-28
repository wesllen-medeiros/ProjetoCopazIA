import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExampleController } from './example.controller';
import { ExampleService } from './example.service';
import { ExampleRepository } from './example.repository';
import { ExampleMapper } from './mappers/example.mapper';
import { Example } from './entities/example.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Example]),
  ],
  controllers: [ExampleController],
  providers: [
    ExampleService,
    ExampleRepository,
    ExampleMapper,
  ],
})
export class ExampleModule {}
