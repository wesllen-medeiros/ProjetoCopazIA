export function extrairOrigemRequisicao(headers: {
  origin?: string | string[];
  referer?: string | string[];
}): string | undefined {
  const origin = primeiroValor(headers.origin);
  if (origin) return origin.replace(/\/$/, '');
  const referer = primeiroValor(headers.referer);
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

function primeiroValor(valor?: string | string[]): string | undefined {
  if (Array.isArray(valor)) return valor[0]?.trim() || undefined;
  const texto = valor?.trim();
  return texto || undefined;
}
