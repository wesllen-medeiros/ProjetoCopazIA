export type UtilizadorCopazia = {
  id: number;
  nomeUsuario: string;
  email?: string;
  funcao: string;
  perfilId: number | null;
  recursos: string[];
  recursosPerfil: string[];
};

export type RespostaSessaoCopazia = {
  access_token: string;
  user: UtilizadorCopazia;
};
