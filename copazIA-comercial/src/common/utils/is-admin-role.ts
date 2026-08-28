export function isAdminRole(funcao: unknown): boolean {
  return (
    String(funcao ?? '')
      .trim()
      .toLowerCase() === 'admin'
  );
}
