import { isHandwritable } from '@/lib/handwriting'

describe('isHandwritable', () => {
  it.each([
    'What goes into your mix?',
    '¿Qué ponemos en tu mezcla?',
    'O que entra na sua mistura?',
    'Señorita Cumbia y Los Príncipes del Puerto Sur',
    'L’Été des Machines à Écrire',
    'Łódź Żywiec Şehir',
    '',
  ])('writes %j by hand', (text) => {
    expect(isHandwritable(text)).toBe(true)
  })

  it.each([
    '100% Pure',
    '≈ 30 songs',
    'Țăndărică',
    'Nguyễn Đức',
    'ŋoma',
    'Fatma Işık',
    'Полночный трамвай',
    'Μίκης Θεοδωράκης',
    '夜の電話ボックス',
    '방탄소년단',
    'Love ❤',
    'Mix · 夜',
  ])('switches the whole of %j to the interface font', (text) => {
    expect(isHandwritable(text)).toBe(false)
  })
})
