import { doc, increment, WriteBatch } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Product, SaleItem } from '../types';

/** Cantidad de stock que consume cada código: { codigo: unidades }. */
export type StockUsage = Record<string, number>;

export const itemSubtotal = (item: SaleItem): number =>
    (Number(item.cantidad) || 0) * (Number(item.precioUnitario) || 0);

export const itemsSubtotal = (items: SaleItem[]): number =>
    items.reduce((acc, item) => acc + itemSubtotal(item), 0);

/** Crea la línea de venta de un producto del catálogo, a precio de contado. */
export const productToItem = (product: Product, cantidad = 1): SaleItem => ({
    codigo: product.codigo,
    nombre: product.nombre,
    medidas: product.medidas || '',
    cantidad,
    precioUnitario: product.precioContado || 0,
    precioLista: product.precioContado || 0,
});

/** Texto legible de los ítems, para `description` / `productDetails` (historial y búsquedas). */
export const buildItemsSummary = (items: SaleItem[]): string =>
    items
        .map(item => {
            const name = item.medidas ? `${item.nombre} ${item.medidas}` : item.nombre;
            return item.cantidad > 1 ? `${item.cantidad}x ${name}` : name;
        })
        .join(' + ');

/**
 * Unidades de stock que consumen los ítems. Un sommier con `componentes` consume
 * el stock de cada componente (un código repetido, p. ej. 2 boxes, cuenta dos veces);
 * cualquier otro producto consume su propio stock. Los ítems libres no consumen nada.
 */
export const computeStockUsage = (items: SaleItem[], products: Product[]): StockUsage => {
    const byCode = new Map(products.map(p => [p.codigo, p]));
    const usage: StockUsage = {};
    const add = (codigo: string, qty: number) => {
        usage[codigo] = (usage[codigo] || 0) + qty;
    };

    items.forEach(item => {
        if (!item.codigo) return;
        const qty = Number(item.cantidad) || 0;
        if (qty === 0) return;
        const product = byCode.get(item.codigo);
        const componentes = product?.componentes;
        if (componentes && componentes.length > 0) {
            componentes.forEach(code => add(code, qty));
        } else {
            add(item.codigo, qty);
        }
    });

    return usage;
};

/** Diferencia de consumo entre una versión nueva y una vieja de la venta (para ediciones). */
export const diffStockUsage = (next: StockUsage, prev: StockUsage): StockUsage => {
    const result: StockUsage = {};
    new Set([...Object.keys(next), ...Object.keys(prev)]).forEach(codigo => {
        const delta = (next[codigo] || 0) - (prev[codigo] || 0);
        if (delta !== 0) result[codigo] = delta;
    });
    return result;
};

export const negateStockUsage = (usage: StockUsage): StockUsage =>
    Object.fromEntries(Object.entries(usage).map(([codigo, qty]) => [codigo, -qty]));

export interface StockWarning {
    codigo: string;
    nombre: string;
    stockActual: number;
    requerido: number;
}

/**
 * Productos que quedan sin stock suficiente si se aplica `usage`
 * (solo los que consumen unidades: `usage` positivo).
 */
export const findStockWarnings = (usage: StockUsage, products: Product[]): StockWarning[] => {
    const byCode = new Map(products.map(p => [p.codigo, p]));
    return Object.entries(usage)
        .filter(([, qty]) => qty > 0)
        .map(([codigo, requerido]) => {
            const product = byCode.get(codigo);
            return {
                codigo,
                nombre: product ? `${product.nombre}${product.medidas ? ' ' + product.medidas : ''}` : codigo,
                stockActual: product?.stock ?? 0,
                requerido,
            };
        })
        .filter(w => w.stockActual < w.requerido);
};

export const formatStockWarnings = (warnings: StockWarning[]): string =>
    warnings
        .map(w => `• ${w.nombre} (${w.codigo}): stock ${w.stockActual}, se usan ${w.requerido} → queda ${w.stockActual - w.requerido}`)
        .join('\n');

/**
 * Agrega al batch el descuento de stock (`usage` positivo descuenta, negativo devuelve).
 * Usa `increment` para que dos ventas simultáneas no se pisen. Solo toca productos que
 * existen en el catálogo cargado, para no crear documentos vacíos en `products`.
 */
export const applyStockUsage = (batch: WriteBatch, usage: StockUsage, products: Product[]) => {
    const known = new Set(products.map(p => p.codigo));
    Object.entries(usage).forEach(([codigo, qty]) => {
        if (!qty || !known.has(codigo)) return;
        batch.update(doc(db, 'products', codigo), { stock: increment(-qty) });
    });
};

/** Firestore no acepta `undefined`: limpia los ítems antes de guardar. */
export const cleanItems = (items: SaleItem[]): SaleItem[] =>
    items.map(item => {
        const clean: SaleItem = {
            nombre: item.nombre.trim(),
            cantidad: Number(item.cantidad) || 0,
            precioUnitario: Number(item.precioUnitario) || 0,
        };
        if (item.codigo) clean.codigo = item.codigo;
        if (item.medidas) clean.medidas = item.medidas;
        if (item.precioLista !== undefined) clean.precioLista = item.precioLista;
        return clean;
    });

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha de hoy en formato de <input type="date"> (YYYY-MM-DD), en hora local. */
export const todayInput = (): string => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** ISO guardado → YYYY-MM-DD local, para un <input type="date">. Acepta también 'YYYY-MM-DD'. */
export const isoToDateInput = (value?: string): string => {
    if (!value) return todayInput();
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const d = new Date(value);
    if (isNaN(d.getTime())) return todayInput();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** YYYY-MM-DD → ISO al mediodía local, para que la zona horaria no la corra al día anterior. */
export const dateInputToISO = (value: string): string => new Date(`${value}T12:00:00`).toISOString();
