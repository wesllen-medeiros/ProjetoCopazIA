import { Injectable } from '@nestjs/common';
import { Example } from './entities/example.entity';

@Injectable()
export class ExampleMapper {
  toResponse(example: Example) {
    if (!example) return null;
    
    // Filtra campos sensíveis ou internos aqui
    return {
      id: example.id,
      name: example.name,
      description: example.description,
      status: example.isActive ? 'active' : 'inactive',
      createdAt: example.createdAt,
    };
  }

  toResponseList(examples: Example[]) {
    return examples.map(e => this.toResponse(e));
  }
}
