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

/** Normaliza códigos da planilha (Excel float "123.0", notação científica, espaços). */
export function normalizarCodigo(texto: string): string {
  let s = texto.trim();
  if (!s) return '';
  if (/^\d+(\.\d+)?e[+-]?\d+$/i.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n)) s = Number.isInteger(n) ? String(n) : String(Math.round(n));
  }
  if (/^\d+\.0+$/.test(s)) s = s.split('.')[0];
  return s;
}

export function codigoComoTexto(valor: unknown): string {
  if (valor == null || valor === '') return '';
  if (typeof valor === 'number') {
    if (!Number.isFinite(valor)) return '';
    return String(Number.isInteger(valor) ? valor : Math.round(valor));
  }
  return normalizarCodigo(String(valor));
}

export function datasIguais(a: string | null, b: string | null): boolean {
  return (a ?? '') === (b ?? '');
}
