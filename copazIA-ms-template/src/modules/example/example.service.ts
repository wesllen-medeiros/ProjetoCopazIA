import { Injectable, NotFoundException } from '@nestjs/common';
import { ExampleRepository } from './example.repository';
import { ExampleMapper } from './mappers/example.mapper';
import { Example } from './entities/example.entity';

@Injectable()
export class ExampleService {
  constructor(
    private readonly exampleRepository: ExampleRepository,
    private readonly mapper: ExampleMapper,
  ) {}

  async findAll() {
    const examples = await this.exampleRepository.findActive();
    return this.mapper.toResponseList(examples);
  }

  async findOne(id: number) {
    const example = await this.exampleRepository.findOne({ where: { id } });
    if (!example) throw new NotFoundException('Example item not found');
    return this.mapper.toResponse(example);
  }

  async create(data: Partial<Example>) {
    const example = this.exampleRepository.create(data);
    const saved = await this.exampleRepository.save(example);
    return this.mapper.toResponse(saved);
  }
}
