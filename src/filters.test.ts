import { NO_FILTER, matchesChips, toggleChip } from './filters';
import { Product } from './types';

const product = (tipo: string, subtipo: string) => ({ tipo, subtipo } as Product);
const pick = (...chips: string[]) => chips.reduce(toggleChip, NO_FILTER);

test('tipo y material se combinan', () => {
  expect(pick('COLCHONES', 'ESPUMA')).toEqual({ category: 'COLCHONES', material: 'ESPUMA' });
  expect(pick('RESORTES', 'SOMMIERS')).toEqual({ category: 'SOMMIERS', material: 'RESORTES' });
});

test('dentro de cada grupo se reemplazan, y tocar de nuevo quita', () => {
  expect(pick('COLCHONES', 'ESPUMA', 'SOMMIERS', 'RESORTES')).toEqual({ category: 'SOMMIERS', material: 'RESORTES' });
  expect(pick('COLCHONES', 'ESPUMA', 'COLCHONES')).toEqual({ category: '', material: 'ESPUMA' });
});

test('los demás chips funcionan solos', () => {
  expect(pick('COLCHONES', 'ESPUMA', 'ALMOHADAS')).toEqual({ category: 'ALMOHADAS', material: '' });
  expect(pick('ALMOHADAS', 'ESPUMA')).toEqual({ category: '', material: 'ESPUMA' });
  expect(pick('COLCHONES', 'ESPUMA', 'TODOS')).toEqual(NO_FILTER);
});

test('el filtro exige las dos condiciones', () => {
  const filter = pick('COLCHONES', 'ESPUMA');
  expect(matchesChips(product('COLCHONES', 'Espuma Alta Densidad'), filter)).toBe(true);
  expect(matchesChips(product('SOMMIERS', 'Espuma Alta Densidad'), filter)).toBe(false);
  expect(matchesChips(product('COLCHONES', 'Resortes Tradicionales'), filter)).toBe(false);
});
