// Limites iguais aos do back: sem eles o usuário só descobre o erro depois de enviar.
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 500;
export const COMPANY_NAME_MAX_LENGTH = 100;
export const ACCOUNT_NAME_MAX_LENGTH = 60;

// "9.999.999,99" = 999999999 centavos, o maior valor que a API aceita.
export const MONEY_INPUT_MAX_LENGTH = 12;
// "-9.999.999,99": a API aceita até -999999999 centavos onde o valor pode ser negativo.
export const SIGNED_MONEY_INPUT_MAX_LENGTH = MONEY_INPUT_MAX_LENGTH + 1;
