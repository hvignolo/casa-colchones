import { Product, SaleItem } from '../types';
import {
    buildItemsSummary,
    cleanItems,
    computeStockUsage,
    diffStockUsage,
    findStockWarnings,
    itemsSubtotal,
    negateStockUsage,
} from './saleUtils';

jest.mock('../firebaseConfig', () => ({ db: {} }));

const product = (codigo: string, extra: Partial<Product> = {}): Product => ({
    id: 1,
    codigo,
    nombre: `Prod ${codigo}`,
    medidas: '140x190',
    tipo: 'COLCHONES',
    subtipo: '',
    precioContado: 100,
    precioTarjeta: 140,
    detalles: '',
    image: '',
    marca: 'X',
    stock: 5,
    ...extra,
});

const products: Product[] = [
    product('COL1', { stock: 2 }),
    product('BOX1', { stock: 1 }),
    product('SOM1', { tipo: 'SOMMIERS', componentes: ['COL1', 'BOX1', 'BOX1'], stock: 0 }),
    product('ALM1', { stock: 0 }),
];

const item = (codigo: string | undefined, cantidad: number, precio = 100): SaleItem => ({
    codigo,
    nombre: codigo || 'Flete',
    cantidad,
    precioUnitario: precio,
});

describe('saleUtils', () => {
    it('un sommier consume el stock de cada componente, no el suyo', () => {
        expect(computeStockUsage([item('SOM1', 1)], products)).toEqual({ COL1: 1, BOX1: 2 });
    });

    it('suma cantidades y no cuenta ítems libres', () => {
        expect(computeStockUsage([item('COL1', 1), item('SOM1', 1), item(undefined, 1)], products))
            .toEqual({ COL1: 2, BOX1: 2 });
    });

    it('al editar solo mueve la diferencia', () => {
        const prev = computeStockUsage([item('COL1', 2), item('ALM1', 1)], products);
        const next = computeStockUsage([item('COL1', 1), item('BOX1', 1)], products);
        expect(diffStockUsage(next, prev)).toEqual({ COL1: -1, ALM1: -1, BOX1: 1 });
        expect(negateStockUsage({ COL1: 2 })).toEqual({ COL1: -2 });
    });

    it('avisa cuando el stock no alcanza (incluido stock 0)', () => {
        const warnings = findStockWarnings(computeStockUsage([item('SOM1', 1), item('ALM1', 1)], products), products);
        expect(warnings.map(w => w.codigo).sort()).toEqual(['ALM1', 'BOX1']);
    });

    it('arma el resumen y el subtotal', () => {
        const items = [{ ...item('COL1', 2, 689), nombre: 'Colchón', medidas: '140x190' }, item(undefined, 1, 1)];
        expect(buildItemsSummary(items)).toBe('2x Colchón 140x190 + Flete');
        expect(itemsSubtotal(items)).toBe(1379);
    });

    it('cleanItems no deja undefined (Firestore los rechaza)', () => {
        const [clean] = cleanItems([item(undefined, 1)]);
        expect(Object.values(clean).includes(undefined)).toBe(false);
        expect('codigo' in clean).toBe(false);
    });
});
