export type JwtUser = {
  id: number;
  nomeUsuario: string;
  funcao: string;
  perfilId?: number | null;
  recursos?: string[];
  legacyJwt?: boolean;
};
