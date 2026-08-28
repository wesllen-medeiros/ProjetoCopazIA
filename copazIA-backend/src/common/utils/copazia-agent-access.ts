import { isAdminRole } from './is-admin-role';

export const COPAZIA_AGENT_TIPOS = ['default'] as const;
export type CopaziaAgentTipo = (typeof COPAZIA_AGENT_TIPOS)[number];

export function codigoRecursoParaAgenteCopazia(_tipo: string): string {
  return 'copazia';
}

export function podeUsarAgenteCopazia(
  tipo: string,
  recursos: string[] | undefined,
  funcao?: string,
): boolean {
  if (isAdminRole(funcao)) {
    return true;
  }
  const have = Array.isArray(recursos) ? recursos : [];
  if (have.includes('copazia')) {
    return true;
  }
  if (!COPAZIA_AGENT_TIPOS.includes(tipo as CopaziaAgentTipo)) {
    return false;
  }
  return have.includes(codigoRecursoParaAgenteCopazia(tipo));
}

export function podeLerConfigAgenteParaSessao(
  tipo: string,
  recursos: string[] | undefined,
  funcao?: string,
): boolean {
  if (isAdminRole(funcao)) return true;
  const have = Array.isArray(recursos) ? recursos : [];
  if (have.includes('agent-config')) return true;
  return podeUsarAgenteCopazia(tipo, recursos, funcao);
}

export function podeLerPerfilEmpresaParaSessao(
  recursos: string[] | undefined,
  funcao?: string,
): boolean {
  if (isAdminRole(funcao)) return true;
  const have = Array.isArray(recursos) ? recursos : [];
  return have.includes('company') || have.includes('copazia');
}
