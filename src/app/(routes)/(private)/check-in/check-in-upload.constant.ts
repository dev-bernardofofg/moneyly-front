// O back aceita até 7.000.000 caracteres de base64url (3 bytes viram 4 caracteres).
export const MAX_STATEMENT_BYTES = (7_000_000 / 4) * 3;

export const STATEMENT_TOO_LARGE_MESSAGE = 'O extrato pode ter no máximo 5 MB.';
