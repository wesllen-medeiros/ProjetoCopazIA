import { SetMetadata } from '@nestjs/common';

export const RECURSOS_KEY = 'recursos_requeridos';

export const RequireRecursos = (...codigos: string[]) => SetMetadata(RECURSOS_KEY, codigos);
