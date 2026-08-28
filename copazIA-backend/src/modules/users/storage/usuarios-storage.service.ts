import { randomUUID } from 'crypto';
import { createReadStream, existsSync } from 'fs';
import { extname, isAbsolute, relative, resolve, sep } from 'path';
import { mkdir, rm, writeFile } from 'fs/promises';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Storage } from '@google-cloud/storage';
import type { Response } from 'express';

export interface ArquivoUpload {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

const LOCAL_KEY_PREFIX = 'local:';
const TTL_URL_PADRAO_SEG = 43200;

@Injectable()
export class UsuariosStorageService {
  private gcsStorage: Storage | null = null;
  private nomeBucket: string;
  private readonly logger = new Logger(UsuariosStorageService.name);
  private readonly usaLocal: boolean;
  private readonly localDir: string;
  private readonly publicApiUrl: string;

  constructor() {
    this.nomeBucket = process.env.GCS_BUCKET_NAME ?? '';
    this.usaLocal = process.env.COPAZIA_STORAGE_LOCAL === 'true';
    this.localDir = resolve(process.env.COPAZIA_LOCAL_STORAGE_DIR || 'uploads');
    const porta = process.env.PORT || '3001';
    this.publicApiUrl = (process.env.COPAZIA_PUBLIC_API_URL || `http://localhost:${porta}`).replace(/\/$/, '');

    if (!this.usaLocal && this.nomeBucket) {
      try {
        this.gcsStorage = new Storage();
      } catch (err) {
        this.logger.error('Falha ao inicializar Google Cloud Storage:', err);
      }
    }

    if (this.usaLocal) {
      this.logger.log(`Armazenamento local de fotos ativo em ${this.localDir}`);
    }
  }

  estaDisponivel(): boolean {
    return this.usaLocal || !!(this.nomeBucket && this.gcsStorage);
  }

  private getPublicUrl(chave: string): string {
    const chaveEscapada = chave
      .split('/')
      .map((segmento) => encodeURIComponent(segmento))
      .join('/');
    return `https://storage.googleapis.com/${this.nomeBucket}/${chaveEscapada}`;
  }

  private extensaoSegura(arquivo: ArquivoUpload): string {
    const doMime: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    if (arquivo.mimetype && doMime[arquivo.mimetype]) {
      return doMime[arquivo.mimetype];
    }
    const ext = extname(String(arquivo.originalname ?? '')).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp') {
      return ext === '.jpeg' ? '.jpg' : ext;
    }
    return '.bin';
  }

  private montarNomeArquivo(arquivo: ArquivoUpload, pasta: string): string {
    const pastaLimpa = String(pasta ?? '')
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter((seg) => seg && seg !== '.' && seg !== '..')
      .join('/');
    return `${pastaLimpa}/${randomUUID()}${this.extensaoSegura(arquivo)}`;
  }

  private montarUrlLocal(relativePath: string): string {
    return `${this.publicApiUrl}/storage/local?key=${encodeURIComponent(relativePath)}`;
  }

  private resolverCaminhoLocalSeguro(relativePath: string): string | null {
    const limpo = String(relativePath ?? '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    if (!limpo) return null;
    if (limpo.split('/').some((seg) => seg === '..' || seg === '')) return null;

    const base = resolve(this.localDir);
    const alvo = resolve(base, ...limpo.split('/'));
    const rel = relative(base, alvo);
    if (!rel || rel.startsWith(`..${sep}`) || rel === '..' || isAbsolute(rel)) {
      return null;
    }
    return alvo;
  }

  private async uploadFileLocal(arquivo: ArquivoUpload, pasta: string): Promise<{ key: string; url: string }> {
    const nomeArquivo = this.montarNomeArquivo(arquivo, pasta);
    const destino = this.resolverCaminhoLocalSeguro(nomeArquivo);
    if (!destino) throw new BadRequestException('Caminho de arquivo inválido');

    await mkdir(resolve(destino, '..'), { recursive: true });
    await writeFile(destino, arquivo.buffer);

    const key = `${LOCAL_KEY_PREFIX}${nomeArquivo}`;
    return { key, url: this.montarUrlLocal(nomeArquivo) };
  }

  async uploadFile(arquivo: ArquivoUpload, pasta: string): Promise<{ key: string; url: string }> {
    if (this.usaLocal) {
      return this.uploadFileLocal(arquivo, pasta);
    }

    if (!this.gcsStorage) {
      throw new BadRequestException(
        'GCS não configurado. Defina COPAZIA_STORAGE_LOCAL=true para desenvolvimento local.',
      );
    }

    const nomeArquivo = this.montarNomeArquivo(arquivo, pasta);

    try {
      const bucket = this.gcsStorage.bucket(this.nomeBucket);
      const file = bucket.file(nomeArquivo);
      await file.save(arquivo.buffer, { contentType: arquivo.mimetype });

      const url = await this.getSignedUrl(nomeArquivo);
      return { key: nomeArquivo, url };
    } catch (error: unknown) {
      this.logger.error(`Erro ao fazer upload para GCS: ${this.mensagemErro(error)}`);
      throw error;
    }
  }

  async getSignedUrl(chave: string, expiraEm: number = TTL_URL_PADRAO_SEG): Promise<string> {
    if (!chave?.trim()) return '';

    if (chave.startsWith(LOCAL_KEY_PREFIX)) {
      return this.montarUrlLocal(chave.slice(LOCAL_KEY_PREFIX.length));
    }

    if (!this.gcsStorage) return '';

    try {
      const bucket = this.gcsStorage.bucket(this.nomeBucket);
      const file = bucket.file(chave);

      const [url] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + expiraEm * 1000,
      });
      return url;
    } catch (error: unknown) {
      const mensagem = this.mensagemErro(error);
      if (mensagem.includes('Cannot sign data without `client_email`')) {
        const urlPublica = this.getPublicUrl(chave);
        this.logger.warn(
          'Credenciais GCP sem client_email para assinatura. Retornando URL publica.',
        );
        return urlPublica;
      }
      this.logger.error(`Erro ao gerar URL assinada GCS: ${mensagem}`);
      return '';
    }
  }

  async deletarArquivo(chave: string): Promise<void> {
    if (!chave?.trim()) return;

    if (chave.startsWith(LOCAL_KEY_PREFIX)) {
      const destino = this.resolverCaminhoLocalSeguro(chave.slice(LOCAL_KEY_PREFIX.length));
      if (destino) await rm(destino, { force: true });
      return;
    }

    if (!this.gcsStorage) return;
    try {
      const bucket = this.gcsStorage.bucket(this.nomeBucket);
      await bucket.file(chave).delete({ ignoreNotFound: true });
    } catch (error: unknown) {
      this.logger.warn(`Erro ao deletar arquivo GCS (${chave}): ${this.mensagemErro(error)}`);
    }
  }

  private mensagemErro(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private mimePorExtensao(caminho: string): string {
    const ext = extname(caminho).toLowerCase();
    if (ext === '.png') return 'image/png';
    if (ext === '.webp') return 'image/webp';
    if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
    return 'application/octet-stream';
  }

  servirArquivoLocal(relativePath: string, res: Response): void {
    const destino = this.resolverCaminhoLocalSeguro(relativePath);
    if (!destino || !existsSync(destino)) {
      throw new NotFoundException('Arquivo não encontrado');
    }
    res.setHeader('Content-Type', this.mimePorExtensao(destino));
    res.setHeader('Cache-Control', 'public, max-age=3600');
    createReadStream(destino).pipe(res);
  }

  async enriquecerComFotoUrl<T extends { fotoGcsKey?: string | null }>(
    usuario: T,
  ): Promise<T & { fotoUrl: string | null }> {
    const fotoUrl = usuario.fotoGcsKey ? await this.getSignedUrl(usuario.fotoGcsKey) : null;
    return { ...usuario, fotoUrl: fotoUrl || null };
  }

  async enriquecerListaComFotoUrl<T extends { fotoGcsKey?: string | null }>(
    lista: T[],
  ): Promise<Array<T & { fotoUrl: string | null }>> {
    return Promise.all(lista.map((u) => this.enriquecerComFotoUrl(u)));
  }
}
