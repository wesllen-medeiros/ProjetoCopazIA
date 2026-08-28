export type GrupoRecursoCatalogo = 'plataforma' | 'admin' | 'modulos';

export const RECURSOS_CATALOGO = [
  {
    codigo: 'copazia',
    label: 'CopazIA',
    grupo: 'plataforma' as const,
    hint: 'Ecrã CopazIA e agentes da plataforma.',
  },
  {
    codigo: 'processes',
    label: 'Processos',
    grupo: 'modulos' as const,
    hint: 'Ecrã de seleção de módulos e fluxos de trabalho.',
  },
  {
    codigo: 'comercial',
    label: 'Comercial',
    grupo: 'modulos' as const,
    hint: 'Faturamento e comissões das vendedoras.',
  },
  {
    codigo: 'analytics',
    label: 'Analytics',
    grupo: 'modulos' as const,
    hint: 'Painéis de faturamento, vendedoras e mix comercial.',
  },
  {
    codigo: 'company',
    label: 'Empresa',
    grupo: 'plataforma' as const,
    hint: 'Dados e perfil da empresa.',
  },
  {
    codigo: 'agent-config',
    label: 'Configuração do agente',
    grupo: 'plataforma' as const,
    hint: 'Parâmetros do agente de IA.',
  },
  {
    codigo: 'admin-users',
    label: 'Admin — Utilizadores',
    grupo: 'admin' as const,
    hint: 'Criar e editar utilizadores e perfis.',
  },
  {
    codigo: 'admin-config',
    label: 'Admin — Configurações',
    grupo: 'admin' as const,
    hint: 'Configurações gerais da aplicação, incluindo e-mail de recuperação de senha.',
  },
  {
    codigo: 'admin-perfis',
    label: 'Admin — Perfis de acesso',
    grupo: 'admin' as const,
    hint: 'Perfis e permissões por módulo.',
  },
] as const;

export type CodigoRecurso = (typeof RECURSOS_CATALOGO)[number]['codigo'];

export const TODOS_CODIGOS_RECURSOS: string[] = RECURSOS_CATALOGO.map((r) => r.codigo);

export const CODIGOS_RECURSO_PERFIL_OPERADOR_PADRAO: string[] = [
  'copazia',
  'company',
  'processes',
  'comercial',
  'analytics',
];
