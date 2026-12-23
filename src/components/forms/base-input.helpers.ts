export const maskMoney = (value: string, allowNegative = false) => {
  const rawDigits = value.replace(/\D/g, '');
  const digits = rawDigits.replace(/^0+/, '');
  let masked = '';
  // "00" só aparece ao apagar o último dígito de "0,0x": esvazia o campo em vez de prender em "0,00".
  // Zero digitado de propósito ("0", "000") continua valendo.
  const erasedToZero = rawDigits.length === 2 && !digits;
  if (rawDigits && !erasedToZero) {
    // Os dígitos são centavos desde o primeiro: "5" → "0,05", o mesmo valor que vai para a API.
    masked = digits
      .padStart(3, '0')
      .replace(/(\d)(\d{2})$/, '$1,$2')
      .replace(/(?=(\d{3})+(\D))\B/g, '.');
  }
  if (allowNegative && value.includes('-')) return `-${masked}`;
  return masked;
};
