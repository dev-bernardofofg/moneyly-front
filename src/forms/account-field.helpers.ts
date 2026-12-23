// undefined = não mexe na conta; null = limpa. O back recusa conta desativada, então reenviar a
// mesma conta de uma transação antiga falharia mesmo quando o usuário só mudou outro campo.
export const changedAccountId = (
  next: string | undefined,
  original: string | null | undefined
): string | null | undefined => {
  const current = next || null;
  const initial = original || null;
  if (current === initial) return undefined;
  return current;
};
