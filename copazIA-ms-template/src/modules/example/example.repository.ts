import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Example } from './entities/example.entity';

@Injectable()
export class ExampleRepository extends Repository<Example> {
  constructor(private dataSource: DataSource) {
    super(Example, dataSource.createEntityManager());
  }

  async findActive(): Promise<Example[]> {
    return this.find({ where: { isActive: true } });
  }
}
