window.GRILL_SERIES = {
  assemblyTime: '15 секунд',
  material: 'Сталь Ст3 толщиной 1,5 мм с термостойкой эмалью',
  included: 'Мангал, кованая кочерга, поперечины из нержавеющей стали и огнеупорный брезентовый чехол',
  optional: 'Шампуры, решётка-гриль, крышка и столики'
};

// Размеры в сантиметрах, длина × ширина × высота.
window.MODELS = [
  {
    code: 'A',
    name: 'Складень',
    url: 'https://kolundrov.ru/catalog/mangal-skladen/',
    summary: 'Для поездок с полным багажником. Плоский кейс удобно уложить под сумки.',
    capacity: 8,
    size: '66 × 35 × 49 или 78',
    packed: '44,5 × 35 × 4',
    bowl: '44 × 30 × 15',
    weight: '8,5 кг',
    grate: false,
    photos: {
      ready: ['skladen.webp', 'Мангал с вырезами для переноски'],
      cooking: ['skladen-grill.webp', 'Мясо на решётке'],
      packed: ['skladen-case.webp', 'Сложенный мангал с чехлом и кочергой']
    }
  },
  {
    code: 'B',
    name: 'Дипломат',
    url: 'https://kolundrov.ru/catalog/mangal-diplomat/',
    summary: 'Для частых выездов на природу. В сложенном виде мангал удобно нести за ручку.',
    capacity: 8,
    size: '63 × 32,5 × 50 или 78',
    packed: '46 × 32,5 × 9,5',
    bowl: '44 × 30 × 16',
    weight: '11,5 кг',
    grate: true,
    photos: {
      ready: ['diplomat.webp', 'Жаровня и поперечины на мангале'],
      cooking: ['diplomat-grill.webp', 'Рыба на решётке'],
      packed: ['diplomat-case.webp', 'Кейс в брезентовом чехле']
    }
  },
  {
    code: 'C',
    name: 'Дипломат Профи',
    url: 'https://kolundrov.ru/catalog/mangal-diplomat-profi/',
    summary: 'Для большой компании. Пока на одной стороне жарится шашлык, на другой можно запечь овощи.',
    capacity: 13,
    size: '92 × 32 × 78',
    packed: '72 × 32 × 9',
    bowl: '70 × 30 × 16',
    weight: '15,2 кг',
    grate: true,
    photos: {
      ready: ['profi.webp', 'Мангал с удлинённой жаровней'],
      cooking: ['profi-grill.webp', 'Шампуры и сковорода на мангале у реки'],
      packed: ['profi-case.webp', 'Чехол с ручкой для переноски']
    }
  }
];
