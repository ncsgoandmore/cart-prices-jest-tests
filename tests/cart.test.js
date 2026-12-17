const {
  createCart,
  addItem,
  removeItem,
  updateQuantity,
  countItems,
} = require('../src/cart');

const laptop = {
  id: 'laptop-1',
  title: 'Ноутбук',
  price: 50000,
  quantity: 1,
  category: 'electronics',
};

const book = {
  id: 'book-1',
  title: 'JavaScript. Подробное руководство',
  price: 2000,
  quantity: 2,
  category: 'books',
};

describe('createCart', () => {
  test('возвращает пустой массив', () => {
    const cart = createCart();
    expect(cart).toEqual([]);
    expect(cart).toHaveLength(0);
  });

  test('каждый вызов создаёт независимый массив', () => {
    expect(createCart()).not.toBe(createCart());
  });
});

describe('addItem', () => {
  test('добавляет новый товар в пустую корзину и сохраняет все поля', () => {
    const cart = addItem(createCart(), laptop);

    expect(cart).toHaveLength(1);
    expect(cart[0]).toEqual(laptop);
  });

  test('добавляет второй товар с другим id', () => {
    const cart = addItem(addItem([], laptop), book);
    expect(cart).toHaveLength(2);
    expect(cart).toEqual([laptop, book]);
  });

  test('увеличивает quantity существующего товара и не создаёт дубль', () => {
    const first = addItem([], { ...laptop, quantity: 2 });
    const second = addItem(first, { ...laptop, quantity: 3 });

    expect(second).toHaveLength(1);
    expect(second[0]).toEqual({ ...laptop, quantity: 5 });
    expect(second[0].id).toBe('laptop-1');
  });

  test('не изменяет исходный массив и исходный товар', () => {
    const source = [{ ...laptop, quantity: 2 }];
    const snapshot = structuredClone(source);

    const result = addItem(source, { ...laptop, quantity: 4 });

    expect(source).toEqual(snapshot);
    expect(result).not.toBe(source);
    expect(result[0]).not.toBe(source[0]);
  });
});

describe('removeItem', () => {
  test('удаляет только товар с указанным id', () => {
    const cart = [laptop, book];
    const result = removeItem(cart, 'laptop-1');

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(book);
    expect(result.some((item) => item.id === 'laptop-1')).toBe(false);
    expect(cart).toHaveLength(2);
  });

  test('возвращает корзину без изменений, если id не найден', () => {
    expect(removeItem([laptop, book], 'unknown')).toEqual([laptop, book]);
  });
});

describe('updateQuantity', () => {
  test('устанавливает новое положительное количество', () => {
    expect(updateQuantity([laptop], 'laptop-1', 7)).toEqual([{ ...laptop, quantity: 7 }]);
  });

  test.each([0, -1, -10])('удаляет товар при количестве %i', (quantity) => {
    expect(updateQuantity([laptop, book], 'laptop-1', quantity)).toEqual([book]);
  });
});

describe('countItems', () => {
  test('суммирует количество единиц всех товаров', () => {
    expect(countItems([laptop, book, { ...laptop, id: 'laptop-2', quantity: 3 }])).toBe(6);
  });

  test('для пустой корзины возвращает 0', () => {
    expect(countItems(createCart())).toBe(0);
  });
});
