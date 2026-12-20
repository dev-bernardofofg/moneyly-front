export const maskMoney = (value: string, allowNegative = false) => {
  const masked = value
    .replace(/\D/g, '')
    .replace(/(\d)(\d{2})$/, '$1,$2')
    .replace(/(?=(\d{3})+(\D))\B/g, '.');
  if (allowNegative && value.includes('-')) return `-${masked}`;
  return masked;
};
