export function paraNumero(valor: unknown, casas = 4): number {
  if (valor == null || valor === '') return 0;
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? arredondar(valor, casas) : 0;
  }
  const texto = String(valor).trim().replace(/\s/g, '');
  if (!texto) return 0;
  const normalizado = texto.includes(',')
    ? texto.replace(/\./g, '').replace(',', '.')
    : texto;
  const n = Number(normalizado);
  return Number.isFinite(n) ? arredondar(n, casas) : 0;
}

export function arredondar(valor: number, casas = 2): number {
  const fator = 10 ** casas;
  return Math.round((valor + Number.EPSILON) * fator) / fator;
}

export function variacaoPercentual(atual: number, anterior: number): number | null {
  if (anterior === 0) return atual === 0 ? 0 : null;
  return arredondar((atual - anterior) / anterior, 4);
}

export function codigoComoTexto(valor: unknown): string {
  if (valor == null || valor === '') return '';
  if (typeof valor === 'number') {
    return Number.isInteger(valor) ? String(valor) : String(Math.round(valor));
  }
  const texto = String(valor).trim();
  if (/^\d+\.0+$/.test(texto)) return texto.split('.')[0];
  return texto;
}

export function datasIguais(a: string | null, b: string | null): boolean {
  return (a ?? '') === (b ?? '');
}
