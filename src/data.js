// ===== Справочники: продукты, магазины, варианты ответов =====
// nut: [ккал, белки, жиры, углеводы] на 100 г (для u:'pcs' — на 1 шт)
// g: отдел списка покупок, h: фильтр «Что уже есть дома», alt: [единица, граммов в ней]
const PRODUCTS = {
  chicken_fillet: { n: 'Куриное филе', e: '🍗', g: 'meat', h: 'meat', nut: [110, 23, 1.5, 0] },
  chicken_drum: { n: 'Куриные голени', e: '🍗', g: 'meat', h: 'meat', nut: [160, 18, 10, 0], alt: ['шт', 110] },
  turkey: { n: 'Филе индейки', e: '🦃', g: 'meat', h: 'meat', nut: [115, 24, 2, 0] },
  mince: { n: 'Фарш свино-говяжий', e: '🥩', g: 'meat', h: 'meat', nut: [260, 17, 21, 0] },
  pork: { n: 'Свинина (лопатка)', e: '🥓', g: 'meat', h: 'meat', nut: [230, 17, 18, 0] },
  beef: { n: 'Говядина (лопатка)', e: '🥩', g: 'meat', h: 'meat', nut: [190, 19, 12, 0] },
  liver: { n: 'Печень куриная', e: '🍖', g: 'meat', h: 'meat', nut: [135, 20, 5, 1] },
  sausages: { n: 'Сосиски молочные', e: '🌭', g: 'meat', h: 'meat', nut: [260, 11, 23, 2], alt: ['шт', 50] },
  hake: { n: 'Филе хека', e: '🐟', g: 'meat', h: 'meat', nut: [85, 17, 2, 0], al: ['fish'] },
  salmon: { n: 'Сёмга', e: '🍣', g: 'meat', h: 'meat', nut: [200, 20, 13, 0], al: ['fish'] },
  shrimp: { n: 'Креветки очищенные', e: '🦐', g: 'meat', h: 'meat', nut: [95, 20, 1.5, 0], al: ['seafood'] },
  tuna: { n: 'Тунец консервированный', e: '🐟', g: 'meat', h: 'meat', nut: [110, 24, 1, 0], al: ['fish'] },
  eggs: { n: 'Яйца', e: '🥚', g: 'meat', h: 'fridge', u: 'pcs', nut: [85, 7, 6, 0.4], al: ['eggs'] },
  milk: { n: 'Молоко 2,5%', e: '🥛', g: 'dairy', h: 'fridge', nut: [52, 2.9, 2.5, 4.7], alt: ['стакан', 250], al: ['milk'] },
  kefir: { n: 'Кефир 2,5%', e: '🥛', g: 'dairy', h: 'fridge', nut: [50, 2.9, 2.5, 4], alt: ['стакан', 250], al: ['milk'] },
  cottage: { n: 'Творог 5%', e: '🥣', g: 'dairy', h: 'fridge', nut: [120, 17, 5, 2], al: ['milk'] },
  sour_cream: { n: 'Сметана 15%', e: '🥄', g: 'dairy', h: 'fridge', nut: [160, 2.6, 15, 3], alt: ['ст. л.', 20], al: ['milk'] },
  yogurt: { n: 'Йогурт натуральный', e: '🍶', g: 'dairy', h: 'fridge', nut: [80, 8, 3, 4], alt: ['ст. л.', 20], al: ['milk'] },
  cheese: { n: 'Сыр твёрдый', e: '🧀', g: 'dairy', h: 'fridge', nut: [360, 25, 28, 0], al: ['milk'] },
  butter: { n: 'Сливочное масло', e: '🧈', g: 'dairy', h: 'fridge', nut: [740, 0.5, 82, 0.8], alt: ['ст. л.', 15], al: ['milk'] },
  feta: { n: 'Брынза', e: '🧀', g: 'dairy', h: 'fridge', nut: [260, 17, 21, 0.5], al: ['milk'] },
  potato: { n: 'Картофель', e: '🥔', g: 'veg', h: 'fresh', nut: [77, 2, 0.1, 17], alt: ['шт', 120] },
  onion: { n: 'Лук', e: '🧅', g: 'veg', h: 'fresh', nut: [40, 1.1, 0.1, 9], alt: ['шт', 90] },
  carrot: { n: 'Морковь', e: '🥕', g: 'veg', h: 'fresh', nut: [35, 0.9, 0.2, 8], alt: ['шт', 80] },
  cabbage: { n: 'Капуста', e: '🥬', g: 'veg', h: 'fresh', nut: [27, 1.3, 0.1, 6] },
  beet: { n: 'Свёкла', e: '🫜', fb: '🍠', g: 'veg', h: 'fresh', nut: [43, 1.6, 0.2, 9.6], alt: ['шт', 200] },
  tomato: { n: 'Помидоры', e: '🍅', g: 'veg', h: 'fresh', nut: [20, 0.9, 0.2, 3.9], alt: ['шт', 120] },
  cucumber: { n: 'Огурцы', e: '🥒', g: 'veg', h: 'fresh', nut: [15, 0.7, 0.1, 3], alt: ['шт', 120] },
  bell_pepper: { n: 'Болгарский перец', e: '🫑', fb: '🌶️', g: 'veg', h: 'fresh', nut: [27, 1, 0.3, 6], alt: ['шт', 150] },
  zucchini: { n: 'Кабачки', e: '🥒', g: 'veg', h: 'fresh', nut: [24, 1.2, 0.3, 4.6], alt: ['шт', 300] },
  eggplant: { n: 'Баклажаны', e: '🍆', g: 'veg', h: 'fresh', nut: [24, 1, 0.2, 5.9], alt: ['шт', 300] },
  broccoli: { n: 'Брокколи', e: '🥦', g: 'veg', h: 'fresh', nut: [34, 2.8, 0.4, 6.6] },
  mushrooms: { n: 'Шампиньоны', e: '🍄', g: 'veg', h: 'fresh', nut: [27, 4.3, 1, 0.1] },
  garlic: { n: 'Чеснок', e: '🧄', g: 'veg', h: 'fresh', nut: [149, 6.4, 0.5, 33], alt: ['зубчик', 5] },
  greens: { n: 'Зелень', e: '🌿', g: 'veg', h: 'fresh', nut: [40, 2.5, 0.5, 6], alt: ['пучок', 50] },
  pumpkin: { n: 'Тыква', e: '🎃', g: 'veg', h: 'fresh', nut: [26, 1, 0.1, 6.5] },
  avocado: { n: 'Авокадо', e: '🥑', g: 'veg', h: 'fresh', u: 'pcs', nut: [230, 3, 21, 4] },
  lemon: { n: 'Лимон', e: '🍋', g: 'veg', h: 'fresh', nut: [29, 1.1, 0.3, 9], alt: ['шт', 100] },
  banana: { n: 'Бананы', e: '🍌', g: 'veg', h: 'fresh', nut: [89, 1.1, 0.3, 23], alt: ['шт', 120] },
  apple: { n: 'Яблоки', e: '🍎', g: 'veg', h: 'fresh', nut: [52, 0.3, 0.2, 14], alt: ['шт', 160] },
  berries_frozen: { n: 'Ягоды замороженные', e: '🍓', g: 'veg', h: 'fresh', nut: [32, 0.7, 0.3, 7.7] },
  buckwheat: { n: 'Гречка', e: '🌾', g: 'grocery', h: 'grocery', nut: [343, 13, 3.4, 68], alt: ['стакан', 170] },
  rice: { n: 'Рис', e: '🍚', g: 'grocery', h: 'grocery', nut: [345, 7, 0.7, 78], alt: ['стакан', 180] },
  oats: { n: 'Овсяные хлопья', e: '🥣', g: 'grocery', h: 'grocery', nut: [370, 12, 6, 60], alt: ['стакан', 90], al: ['gluten'] },
  pasta: { n: 'Макароны', e: '🍝', g: 'grocery', h: 'grocery', nut: [350, 12, 1.5, 71], al: ['gluten'] },
  flour: { n: 'Мука', e: '🥞', g: 'grocery', h: 'grocery', nut: [340, 10, 1, 72], alt: ['ст. л.', 25], al: ['gluten'] },
  lentils: { n: 'Чечевица красная', e: '🫘', fb: '🥣', g: 'grocery', h: 'grocery', nut: [330, 24, 1.5, 53] },
  chickpeas: { n: 'Нут консервированный', e: '🫘', fb: '🥫', g: 'grocery', h: 'grocery', nut: [140, 7, 2.5, 20] },
  beans: { n: 'Фасоль консервированная', e: '🥫', g: 'grocery', h: 'grocery', nut: [100, 6.5, 0.5, 15] },
  corn: { n: 'Кукуруза консервированная', e: '🌽', g: 'grocery', h: 'grocery', nut: [80, 2.5, 1, 15] },
  tomato_paste: { n: 'Томатная паста', e: '🥫', g: 'grocery', h: 'grocery', nut: [100, 5, 0.5, 19], alt: ['ст. л.', 20] },
  sunflower_oil: { n: 'Подсолнечное масло', e: '🌻', g: 'grocery', h: 'grocery', nut: [899, 0, 99.9, 0], alt: ['ст. л.', 15] },
  olive_oil: { n: 'Оливковое масло', e: '🫒', fb: '🍾', g: 'grocery', h: 'grocery', nut: [898, 0, 99.8, 0], alt: ['ст. л.', 15] },
  honey: { n: 'Мёд', e: '🍯', g: 'grocery', h: 'grocery', nut: [304, 0.3, 0, 82], alt: ['ч. л.', 10] },
  walnuts: { n: 'Грецкие орехи', e: '🌰', g: 'grocery', h: 'grocery', nut: [654, 15, 65, 7], al: ['nuts'] },
  peanut_butter: { n: 'Арахисовая паста', e: '🥜', g: 'grocery', h: 'grocery', nut: [590, 25, 50, 15], alt: ['ст. л.', 20], al: ['peanut'] },
  chocolate: { n: 'Тёмный шоколад', e: '🍫', g: 'grocery', h: 'grocery', nut: [540, 6, 35, 48] },
  soy_sauce: { n: 'Соевый соус', e: '🥢', g: 'grocery', h: 'grocery', nut: [55, 8, 0, 5], alt: ['ст. л.', 15], al: ['soy', 'gluten'] },
  sesame: { n: 'Кунжут', e: '🥯', g: 'grocery', h: 'grocery', nut: [570, 18, 49, 12], alt: ['ч. л.', 5], al: ['sesame'] },
  bread: { n: 'Хлеб', e: '🍞', g: 'bread', h: 'grocery', nut: [260, 7.5, 3, 50], alt: ['ломтик', 30], al: ['gluten'] },
  lavash: { n: 'Лаваш тонкий', e: '🫓', fb: '🌯', g: 'bread', h: 'grocery', nut: [275, 9, 1, 56], alt: ['лист', 90], al: ['gluten'] },
};

const MEAT_IDS = ['chicken_fillet', 'chicken_drum', 'turkey', 'mince', 'pork', 'beef', 'liver', 'sausages'];
const SEA_IDS = ['hake', 'salmon', 'shrimp', 'tuna'];
const ANIMAL_IDS = MEAT_IDS.concat(SEA_IDS, ['eggs', 'milk', 'kefir', 'cottage', 'sour_cream', 'yogurt', 'cheese', 'butter', 'feta', 'honey']);

const GROUPS = [
  ['meat', 'Мясо, рыба, яйца'],
  ['veg', 'Овощи, фрукты, зелень'],
  ['dairy', 'Молочное и сыр'],
  ['grocery', 'Крупы, макароны, бакалея'],
  ['bread', 'Хлеб'],
];

// Магазины: работают Сильпо и Варус, остальные — «скоро»
const STORES = [
  { id: 'silpo', n: 'Сильпо', l: 'С', bg: '#FF6B00', on: true, site: 'silpo.ua' },
  { id: 'varus', n: 'Варус', l: 'V', bg: '#E30613', on: true, site: 'varus.ua' },
  { id: 'atb', n: 'АТБ', l: 'АТБ', bg: '#D52B1E', fs: 13 },
  { id: 'novus', n: 'Novus', l: 'N', bg: '#6BAA2C' },
  { id: 'fora', n: 'Фора', l: 'Ф', bg: '#F39200' },
  { id: 'auchan', n: 'Ашан', l: 'А', bg: '#E1001A' },
  { id: 'metro', n: 'Metro', l: 'M', bg: '#0A3D7C', fg: '#FFE500' },
  { id: 'tavria', n: 'Таврия В', l: 'Т', bg: '#B5121B' },
  { id: 'nashkrai', n: 'Наш Край', l: 'НК', bg: '#2E8B3A', fs: 15 },
  { id: 'velmart', n: 'Велмарт', l: 'W', bg: '#0067B1' },
  { id: 'blyzenko', n: 'Близенько', l: 'Б', bg: '#E4002B' },
  { id: 'eko', n: 'ЭКО маркет', l: 'Э', bg: '#4F9E2A' },
];

const MEALS = [
  { id: 'b', n: 'Завтрак', s: 'быстро и без хлопот', e: '🍳', bg: '#F5E6C8' },
  { id: 'l', n: 'Обед', s: 'можно взять с собой', e: '🥗', bg: '#D8EBD1' },
  { id: 'd', n: 'Ужин', s: 'главное блюдо дня', e: '🥘', bg: '#F7D6C3' },
  { id: 's', n: 'Перекусы', s: 'по желанию', e: '🍎', bg: '#F5CFC9' },
];
const MEAL_NAME = { b: 'Завтрак', l: 'Обед', d: 'Ужин', s: 'Перекус' };
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const APPLIANCES = {
  microwave: 'Микроволновка', toaster: 'Тостер', blender: 'Блендер', grill: 'Электрогриль',
  airfryer: 'Аэрогриль', stove: 'Плита', multicooker: 'Мультиварка', oven: 'Духовка',
};

const DIETS = [
  { id: 'any', n: 'Без ограничений', s: 'ем всё', e: '🍽️' },
  { id: 'veg', n: 'Вегетарианское', s: 'без мяса и рыбы', e: '🥦' },
  { id: 'vegan', n: 'Веганское', s: 'только растительное', e: '🌱' },
  { id: 'pesc', n: 'С рыбой, без мяса', s: 'рыба и морепродукты', e: '🐟' },
  { id: 'keto', n: 'Кето', s: 'мало углеводов', e: '🔥' },
  { id: 'protein', n: 'Больше белка', s: 'белок в каждом блюде', e: '💪' },
  { id: 'light', n: 'Порции поменьше', s: 'лёгкие блюда', e: '🥗' },
  { id: 'lent', n: 'Постное', s: 'без животных продуктов', e: '🌿' },
  { id: 'med', n: 'Средиземноморское', s: 'овощи, рыба, масло', e: '🫒', fb: '🍅' },
  { id: 'home', n: 'Домашняя кухня', s: 'супы, каши, котлеты', e: '🥘' },
];

const STYLES = [
  { id: 'fast', n: 'Быстро и просто', s: 'готово за 20 минут', e: '⚡' },
  { id: 'onepan', n: 'Одна сковорода', s: 'минимум посуды', e: '🍳' },
  { id: 'prep', n: 'Готовлю впрок', s: 'готовишь раз — ешь дважды', e: '🍱' },
  { id: 'family', n: 'Любимое семьёй', s: 'дети едят без уговоров', e: '👨‍👩‍👧' },
  { id: 'classic', n: 'Домашняя классика', s: 'сытно, как у мамы', e: '🥟' },
  { id: 'fresh', n: 'Свежее и лёгкое', s: 'больше овощей', e: '🥒' },
  { id: 'fiber', n: 'Больше клетчатки', s: 'крупы, бобовые, зелень', e: '🌾' },
  { id: 'takeaway', n: 'Как из доставки', s: 'только дешевле', e: '🥡' },
];

const ALLERGENS = [
  { id: 'nuts', n: 'Орехи', e: '🌰' }, { id: 'peanut', n: 'Арахис', e: '🥜' },
  { id: 'eggs', n: 'Яйца', e: '🥚' }, { id: 'gluten', n: 'Глютен', e: '🌾' },
  { id: 'soy', n: 'Соя', e: '🌱' }, { id: 'seafood', n: 'Морепродукты', e: '🦐' },
  { id: 'fish', n: 'Рыба', e: '🐟' }, { id: 'sesame', n: 'Кунжут', e: '🥯' },
  { id: 'milk', n: 'Молоко', e: '🥛' },
];

// «Что не любишь?»: чип → продукты (или флаг острого)
const DISLIKES = [
  { id: 'beef', n: 'Говядина', e: '🥩', p: ['beef', 'mince'] },
  { id: 'bell_pepper', n: 'Болгарский перец', e: '🫑', fb: '🌶️', p: ['bell_pepper'] },
  { id: 'mushrooms', n: 'Грибы', e: '🍄', p: ['mushrooms'] },
  { id: 'spicy', n: 'Острое', e: '🌶️', spicy: true },
  { id: 'pork', n: 'Свинина', e: '🥓', p: ['pork', 'mince', 'sausages'] },
  { id: 'tomato', n: 'Помидоры', e: '🍅', p: ['tomato'] },
  { id: 'eggplant', n: 'Баклажаны', e: '🍆', p: ['eggplant'] },
  { id: 'avocado', n: 'Авокадо', e: '🥑', p: ['avocado'] },
  { id: 'liver', n: 'Печень', e: '🍖', p: ['liver'] },
  { id: 'seafood', n: 'Морепродукты', e: '🦐', p: ['shrimp'] },
  { id: 'chicken', n: 'Курица', e: '🍗', p: ['chicken_fillet', 'chicken_drum'] },
  { id: 'broccoli', n: 'Брокколи', e: '🥦', p: ['broccoli'] },
  { id: 'turkey', n: 'Индейка', e: '🦃', p: ['turkey'] },
  { id: 'salmon', n: 'Лосось', e: '🍣', p: ['salmon'] },
  { id: 'pumpkin', n: 'Тыква', e: '🎃', p: ['pumpkin'] },
  { id: 'zucchini', n: 'Кабачки', e: '🥒', p: ['zucchini'] },
  { id: 'cabbage', n: 'Капуста', e: '🥬', p: ['cabbage'] },
  { id: 'beet', n: 'Свёкла', e: '🫜', fb: '🍠', p: ['beet'] },
  { id: 'cottage', n: 'Творог', e: '🥣', p: ['cottage'] },
  { id: 'onion', n: 'Лук', e: '🧅', p: ['onion'] },
  { id: 'fish', n: 'Рыба', e: '🐟', p: ['hake', 'tuna', 'salmon'] },
  { id: 'honey', n: 'Мёд', e: '🍯', p: ['honey'] },
  { id: 'buckwheat', n: 'Гречка', e: '🌾', p: ['buckwheat'] },
  { id: 'beans', n: 'Фасоль', e: '🥫', p: ['beans'] },
];

const HOME_FILTERS = [['all', 'Всё'], ['fresh', 'Свежее'], ['meat', 'Мясо'], ['fridge', 'Холодильник'], ['grocery', 'Бакалея']];
const HOME_ORDER = ['eggs', 'milk', 'banana', 'bread', 'chicken_fillet', 'apple', 'cheese', 'potato', 'onion', 'tomato',
  'yogurt', 'rice', 'pasta', 'mince', 'butter', 'carrot', 'buckwheat', 'cucumber', 'cottage', 'oats', 'sour_cream',
  'sunflower_oil', 'flour', 'kefir', 'garlic', 'cabbage', 'beet', 'greens', 'tomato_paste', 'honey', 'lemon',
  'chicken_drum', 'pork', 'beef', 'sausages', 'liver', 'turkey', 'hake', 'tuna', 'salmon', 'shrimp', 'feta',
  'bell_pepper', 'zucchini', 'eggplant', 'broccoli', 'mushrooms', 'pumpkin', 'avocado', 'berries_frozen',
  'lentils', 'chickpeas', 'beans', 'corn', 'olive_oil', 'walnuts', 'peanut_butter', 'chocolate', 'soy_sauce',
  'sesame', 'lavash'];

// Как покупают «на вес»: piece — только целыми штуками (г за штуку), иначе min и step в граммах
const BUY_RULES = {
  chicken_fillet: { min: 200, step: 50 }, turkey: { min: 200, step: 50 }, mince: { min: 200, step: 50 },
  pork: { min: 200, step: 50 }, beef: { min: 200, step: 50 }, liver: { min: 200, step: 50 },
  sausages: { min: 200, step: 50 }, hake: { min: 200, step: 50 }, salmon: { piece: 250, word: 'стейк' },
  chicken_drum: { piece: 110 }, cheese: { min: 100, step: 50 }, feta: { min: 100, step: 50 },
  potato: { piece: 120 }, onion: { piece: 90 }, carrot: { piece: 80 }, beet: { piece: 200 }, tomato: { piece: 120 },
  cucumber: { piece: 120 }, bell_pepper: { piece: 150 }, zucchini: { piece: 300 }, eggplant: { piece: 300 },
  broccoli: { piece: 400, word: 'кочан' }, cabbage: { piece: 1200, word: 'кочан' }, garlic: { piece: 50, word: 'головка' },
  pumpkin: { piece: 1000, word: 'кусок' }, lemon: { piece: 100 }, banana: { piece: 120 }, apple: { piece: 160 },
  mushrooms: { min: 200, step: 50 }, sesame: { min: 50, step: 50 },
};
const DEFAULT_BUY = { min: 100, step: 50 };
// Скоропорт: при переносе на следующую неделю помечаем «проверь свежесть»
const PERISHABLE = ['milk', 'kefir', 'cottage', 'sour_cream', 'yogurt', 'greens', 'mushrooms', 'tomato', 'cucumber',
  'banana', 'avocado', 'chicken_fillet', 'chicken_drum', 'turkey', 'mince', 'pork', 'beef', 'liver', 'sausages',
  'salmon', 'bread', 'lavash', 'zucchini', 'eggplant', 'broccoli', 'bell_pepper'];

const LOADING_STEPS =['Смотрим скидки недели...', 'Подбираем рецепты...', 'Считаем корзину...', 'Сверяем с бюджетом...', 'Собираем план...'];
const ORBIT = ['🥕', '🥦', '🍋', '🍅', '🥑', '🌽', '🍆', '🧄'];
const PRICE_DATE = '02.12.2026';
