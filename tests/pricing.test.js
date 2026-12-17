const {
  getSubtotal,
  getQuantityDiscount,
  getCategoryDiscount,
  getBulkDiscount,
  getTotal,
  buildSummary,
} = require('../src/pricing');

const item = (overrides = {}) => ({
  id: 'product-1',
  title: 'Товар',
  price: 100,
  quantity: 1,
  category: 'clothing',
  ...overrides,
});

describe('getSubtotal', () => {
  test('суммирует price × quantity по всем строкам корзины', () => {
    const cart = [
      item({ price: 1200, quantity: 3 }),
      item({ id: 'product-2', price: 450.5, quantity: 2 }),
    ];
    expect(getSubtotal(cart)).toBe(4501);
  });

  test('для пустой корзины возвращает 0', () => {
    expect(getSubtotal([])).toBe(0);
  });
});

describe('getQuantityDiscount: границы и ставки скидки за количество', () => {
  test.each([
    [1, 0],
    [2, 0],
    [3, 0.05],
    [4, 0.05],
    [5, 0.10],
    [9, 0.10],
    [10, 0.15],
    [25, 0.15],
  ])('количество %i даёт ставку %p', (quantity, rate) => {
    const product = item({ price: 200, quantity });
    const lineTotal = product.price * quantity;

    expect(getQuantityDiscount(product)).toBeCloseTo(lineTotal * rate, 10);
  });

  test('скидка применяется к строке конкретного товара, а не ко всей корзине', () => {
    const product = item({ price: 2500, quantity: 5 });
    expect(getQuantityDiscount(product)).toBe(1250);
  });
});

describe('getCategoryDiscount', () => {
  test('книги получают 5% даже при подытоге меньше 10 000', () => {
    const cart = [item({ category: 'books', price: 1000, quantity: 1 })];
    expect(getCategoryDiscount(cart)).toBeCloseTo(50, 10);
  });

  test('электроника при подытоге меньше 10 000 не получает категорийную скидку', () => {
    const cart = [item({ category: 'electronics', price: 9999.99, quantity: 1 })];
    expect(getCategoryDiscount(cart)).toBe(0);
  });

  test('на подытоге ровно 10 000 работают обе категории, а 7% берутся только с электроники', () => {
    const cart = [
      item({ id: 'book', category: 'books', price: 500, quantity: 4 }),
      item({ id: 'laptop', category: 'electronics', price: 4000, quantity: 2 }),
      item({ id: 'shirt', category: 'clothing', price: 1500, quantity: 1 }),
    ];

    expect(getSubtotal(cart)).toBe(11500);
    expect(getCategoryDiscount(cart)).toBeCloseTo(660, 10);
  });

  test('оба условия срабатывают: 5% на книги и 7% только на электронику', () => {
    const cart = [
      item({ id: 'book', category: 'books', price: 500, quantity: 4 }),
      item({ id: 'laptop', category: 'electronics', price: 4000, quantity: 2 }),
    ];
    const booksTotal = 2000;
    const electronicsTotal = 8000;
    expect(getSubtotal(cart)).toBe(10000);
    expect(getCategoryDiscount(cart)).toBeCloseTo(booksTotal * 0.05 + electronicsTotal * 0.07, 10);
    expect(getCategoryDiscount(cart)).toBeCloseTo(660, 10);
  });

  test('при подытоге ниже порога на книги начисляется 5%, на электронику 0%', () => {
    const cart = [
      item({ id: 'book', category: 'books', price: 1000, quantity: 2 }),
      item({ id: 'phone', category: 'electronics', price: 4000, quantity: 1 }),
    ];
    expect(getSubtotal(cart)).toBeLessThan(10000);
    expect(getCategoryDiscount(cart)).toBeCloseTo(100, 10);
  });

  test('одежда и другие категории не получают категорийную скидку', () => {
    const cart = [item({ category: 'clothing', price: 20000, quantity: 1 })];
    expect(getCategoryDiscount(cart)).toBe(0);
  });
});

describe('getBulkDiscount', () => {
  test.each([
    [9, 0],
    [10, 0.03],
    [19, 0.03],
    [20, 0.05],
    [100, 0.05],
  ])('при %i единицах в корзине ставка равна %p', (quantity, rate) => {
    const cart = [item({ price: 100, quantity })];
    expect(getBulkDiscount(cart)).toBeCloseTo(100 * quantity * rate, 10);
  });

  test('учитывает суммарное количество единиц в нескольких строках', () => {
    const cart = [item({ price: 100, quantity: 6 }), item({ id: 'product-2', price: 100, quantity: 4 })];
    expect(getBulkDiscount(cart)).toBeCloseTo(30, 10);
  });
});

describe('getTotal', () => {
  test('обычная корзина: итог равен subtotal минус сумма всех скидок', () => {
    const cart = [
      item({ id: 'laptop', category: 'electronics', price: 2000, quantity: 5 }),
      item({ id: 'book', category: 'books', price: 500, quantity: 3 }),
      item({ id: 'shirt', category: 'clothing', price: 300, quantity: 2 }),
    ];
    const subtotal = getSubtotal(cart);
    const quantityDiscount = cart.reduce((sum, product) => sum + getQuantityDiscount(product), 0);
    const categoryDiscount = getCategoryDiscount(cart);
    const bulkDiscount = getBulkDiscount(cart);

    expect(subtotal).toBe(12100);
    expect(quantityDiscount).toBeCloseTo(1075, 10);
    expect(categoryDiscount).toBeCloseTo(775, 10);
    expect(bulkDiscount).toBeCloseTo(363, 10);
    expect(getTotal(cart)).toBeCloseTo(subtotal - quantityDiscount - categoryDiscount - bulkDiscount, 10);
    expect(getTotal(cart)).toBeCloseTo(9887, 2);
  });

  test('округляет итог до копеек', () => {
    expect(getTotal([item({ price: 19.99, quantity: 3 })])).toBe(56.97);
  });

  test('очень большое количество не приводит к отрицательной сумме', () => {
    const cart = [item({ price: 100, quantity: 1_000_000_000, category: 'electronics' })];
    const total = getTotal(cart);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeCloseTo(100_000_000_000 - 15_000_000_000 - 7_000_000_000 - 5_000_000_000, 2);
  });

  test('защитная граница Math.max возвращает 0, если исходные данные дают отрицательный итог', () => {
    const invalidCart = [item({ price: 100, quantity: -5, category: 'books' })];
    expect(getTotal(invalidCart)).toBe(0);
  });
});

describe('buildSummary', () => {
  test('формирует строки подытога, итога, экономии и склоняет количество', () => {
    const cart = [item({ category: 'books', price: 1000, quantity: 3 })];
    expect(buildSummary(cart)).toEqual({
      subtotal: '3 000,00 ₽',
      total: '2 700,00 ₽',
      itemsLabel: '3 товара',
      savings: '300,00 ₽',
    });
  });
});
