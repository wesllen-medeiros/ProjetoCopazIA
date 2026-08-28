import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ExampleService } from './example.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('examples')
@UseGuards(JwtAuthGuard)
export class ExampleController {
  constructor(private readonly exampleService: ExampleService) { }

  @Get()
  async findAll() {
    return this.exampleService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.exampleService.findOne(+id);
  }

  @Post()
  async create(@Body() data: any) {
    return this.exampleService.create(data);
  }
}
