import type { ImportPreviewItem, IImportRowState } from '@/types/routes-check-in.type';

// base64url sem padding: é o formato que o back exige (o sanitizer global remove "=").
export const toBase64Url = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const suggestedCategoryOf = (item: ImportPreviewItem) => {
  if (item.suggestedCategoryId != null) return item.suggestedCategoryId;
  return '';
};

// Nada identificou a compra e o usuário ainda não trocou a categoria sugerida ("Outros").
export const isUncategorized = (item: ImportPreviewItem, row: IImportRowState) =>
  item.status !== 'imported' &&
  row.mode === 'create' &&
  item.suggestionSource === 'fallback' &&
  row.categoryId === suggestedCategoryOf(item);

// Já importada nunca entra; pagamento de fatura (não é renda) começa desmarcado. Linha que já
// está no app vem marcada para confirmar, não para duplicar.
// Transferência sugerida nunca vem escolhida: o par é só valor e data, e aceitar apaga o
// lançamento da outra conta.
export const initialRowState = (item: ImportPreviewItem): IImportRowState => ({
  selected: ['new', 'transfer', 'possible_duplicate', 'savings'].includes(item.status),
  categoryId: suggestedCategoryOf(item),
  mode:
    item.status === 'savings'
      ? 'savings'
      : item.status === 'possible_duplicate' && item.duplicateOf
        ? 'link'
        : 'create',
  // API antiga não manda o campo: sem sugestão, nenhuma entrada é salário.
  salary: item.salarySuggested === true,
  salaryTouched: false,
  modeTouched: false,
  categoryTouched: false,
});
