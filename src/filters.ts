import { Product } from './types';

/**
 * Selección de los chips. El tipo (colchón, sommier, respaldo…) y el material
 * (espuma o resortes) son independientes, para poder combinarlos.
 */
export interface ChipFilter {
  category: string; // '' = cualquiera
  material: string; // '' = cualquiera
}

export const NO_FILTER: ChipFilter = { category: '', material: '' };

const MATERIALS = ['ESPUMA', 'RESORTES'];
const SLEEP_TYPES = ['COLCHONES', 'SOMMIERS'];

export const isChipActive = (filter: ChipFilter, chipId: string) =>
  chipId === 'TODOS'
    ? !filter.category && !filter.material
    : filter.category === chipId || filter.material === chipId;

/** Nueva selección al tocar un chip. Volver a tocar uno activo lo quita. */
export const toggleChip = (filter: ChipFilter, chipId: string): ChipFilter => {
  if (chipId === 'TODOS') return NO_FILTER;

  if (MATERIALS.includes(chipId)) {
    return {
      // Respaldos, almohadas y otros no se combinan con un material
      category: SLEEP_TYPES.includes(filter.category) ? filter.category : '',
      material: filter.material === chipId ? '' : chipId,
    };
  }

  return {
    category: filter.category === chipId ? '' : chipId,
    material: SLEEP_TYPES.includes(chipId) ? filter.material : '',
  };
};

export const matchesChips = (product: Product, { category, material }: ChipFilter) => {
  if (category && product.tipo !== category) return false;
  if (!material) return true;
  return SLEEP_TYPES.includes(product.tipo) && product.subtipo.toLowerCase().includes(material.toLowerCase());
};
