import { Injectable } from '@nestjs/common';
import { CompanyProfile } from './entities/company-profile.entity';
import { CompanyRepository } from './company.repository';

@Injectable()
export class CompanyService {
  constructor(
    private readonly empresaRepositorio: CompanyRepository,
  ) {}

  async buscarPerfil(): Promise<CompanyProfile> {
    let perfil = await this.empresaRepositorio.buscarPerfil();
    if (!perfil) {
      perfil = this.empresaRepositorio.create({ nomeEmpresa: 'CopazIA' });
      await this.empresaRepositorio.save(perfil);
    }
    return perfil;
  }

  async atualizar(id: number, dados: Partial<CompanyProfile>): Promise<CompanyProfile> {
    await this.empresaRepositorio.update(id, dados);
    return this.empresaRepositorio.buscarPerfil();
  }

  async excluir(id: number): Promise<void> {
    await this.empresaRepositorio.softDelete(id);
  }
}
