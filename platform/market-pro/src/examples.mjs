export const EXAMPLE_LISTINGS = [
  {
    id: "ex_iphone",
    example: true,
    title: "Пример карточки: iPhone 13 128 ГБ",
    model: "iPhone 13",
    category: "apple",
    price: 35000,
    city: "Калуга",
    condition: "хорошее",
    kit: "коробка, кабель",
    photos: ["/assets/cat-apple-vivid.jpg", "/assets/sell-vivid.jpg"],
    sellerName: "Пример витрины",
    sellerKind: "private",
    note: "Это пример оформления, не товар в продаже.",
  },
  {
    id: "ex_android",
    example: true,
    title: "Пример карточки: Android-смартфон",
    model: "Android",
    category: "android",
    price: 18000,
    city: "Калуга",
    condition: "хорошее",
    kit: "не указан",
    photos: ["/assets/cat-android-vivid.jpg"],
    sellerName: "Пример витрины",
    sellerKind: "pro",
    note: "Это пример оформления, не товар в продаже.",
  },
  {
    id: "ex_pc",
    example: true,
    title: "Пример карточки: ноутбук для работы",
    model: "Ноутбук",
    category: "pc",
    price: 42000,
    city: "Калуга",
    condition: "хорошее",
    kit: "зарядка",
    photos: ["/assets/cat-pc-vivid.jpg"],
    sellerName: "Пример витрины",
    sellerKind: "pro",
    note: "Это пример оформления, не товар в продаже.",
  },
];

export function exampleById(id) {
  return EXAMPLE_LISTINGS.find((item) => item.id === id) || null;
}

export function publicExamples() {
  return EXAMPLE_LISTINGS.map((item) => ({
    ...item,
    phone: "",
    phoneHidden: true,
    contactsHidden: true,
    example: true,
  }));
}
