const { formatPrice, pluralizeItems } = require('../src/formatter');

describe('formatPrice', () => {
  test.each([
    [1234.5, '1 234,50 ₽'],
    [0, '0,00 ₽'],
    [999, '999,00 ₽'],
    [1000, '1 000,00 ₽'],
    [1234567.89, '1 234 567,89 ₽'],
    [-1234.5, '-1 234,50 ₽'],
  ])('форматирует %p как %s', (amount, expected) => {
    expect(formatPrice(amount)).toBe(expected);
  });

  test.each(['100', null, undefined, NaN, {}, []]) (
    'бросает понятную ошибку для значения %p',
    (invalidAmount) => {
      expect(() => formatPrice(invalidAmount)).toThrow('Amount must be a number');
    },
  );
});

describe('pluralizeItems', () => {
  test.each([
    [1, '1 товар'],
    [3, '3 товара'],
    [11, '11 товаров'],
    [0, '0 товаров'],
    [2, '2 товара'],
    [4, '4 товара'],
    [5, '5 товаров'],
    [21, '21 товар'],
    [22, '22 товара'],
    [24, '24 товара'],
    [25, '25 товаров'],
    [101, '101 товар'],
    [111, '111 товаров'],
    [112, '112 товаров'],
    [114, '114 товаров'],
  ])('для %i выбирает форму «%s»', (count, expected) => {
    expect(pluralizeItems(count)).toBe(expected);
  });
});
