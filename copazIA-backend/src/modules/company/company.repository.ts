import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CompanyProfile } from './entities/company-profile.entity';

@Injectable()
export class CompanyRepository extends Repository<CompanyProfile> {
  constructor(private dataSource: DataSource) {
    super(CompanyProfile, dataSource.createEntityManager());
  }

  async buscarPerfil(): Promise<CompanyProfile | undefined> {
    return this.findOne({ where: {} });
  }
}
