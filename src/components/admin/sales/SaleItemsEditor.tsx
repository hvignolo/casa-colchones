import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Minus, Trash2, AlertTriangle, ShoppingCart } from 'lucide-react';
import { Product, SaleItem } from '../../../types';
import { formatCurrency } from '../../../utils';
import {
    computeStockUsage,
    diffStockUsage,
    findStockWarnings,
    itemSubtotal,
    itemsSubtotal,
    productToItem,
} from '../../../sales/saleUtils';
import { ProductPickerDialog } from './ProductPickerDialog';

/** Input numérico que permite dejarlo vacío mientras se escribe. */
export const NumberField: React.FC<{
    value: number;
    onChange: (value: number) => void;
    className?: string;
    min?: number;
    step?: string;
    placeholder?: string;
}> = ({ value, onChange, className, min, step = '0.01', placeholder }) => {
    const [text, setText] = useState(String(value ?? ''));
    useEffect(() => {
        if ((parseFloat(text) || 0) !== (value || 0)) setText(value ? String(value) : '');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);
    return (
        <input
            type="number"
            inputMode="decimal"
            min={min}
            step={step}
            value={text}
            placeholder={placeholder}
            onChange={e => {
                setText(e.target.value);
                onChange(parseFloat(e.target.value) || 0);
            }}
            className={className}
        />
    );
};

interface SaleItemsEditorProps {
    items: SaleItem[];
    onChange: React.Dispatch<React.SetStateAction<SaleItem[]>>;
    adjustment: number;
    onAdjustmentChange: (value: number) => void;
    products: Product[];
    /** Ítems ya guardados (al editar): las alertas de stock se calculan sobre la diferencia. */
    baselineItems?: SaleItem[];
}

export const SaleItemsEditor: React.FC<SaleItemsEditorProps> = ({
    items,
    onChange,
    adjustment,
    onAdjustmentChange,
    products,
    baselineItems,
}) => {
    const [pickerOpen, setPickerOpen] = useState(false);
    const byCode = useMemo(() => new Map(products.map(p => [p.codigo, p])), [products]);

    const warnings = useMemo(() => {
        const usage = computeStockUsage(items, products);
        const delta = baselineItems ? diffStockUsage(usage, computeStockUsage(baselineItems, products)) : usage;
        return findStockWarnings(delta, products);
    }, [items, products, baselineItems]);
    const warnedCodes = useMemo(() => new Set(warnings.map(w => w.codigo)), [warnings]);

    const lineHasWarning = (item: SaleItem) => {
        if (!item.codigo) return false;
        const componentes = byCode.get(item.codigo)?.componentes;
        const codes = componentes && componentes.length > 0 ? componentes : [item.codigo];
        return codes.some(c => warnedCodes.has(c));
    };

    const subtotal = itemsSubtotal(items);
    const total = subtotal + (adjustment || 0);

    const addProduct = (product: Product) => {
        onChange(prev => {
            const index = prev.findIndex(i => i.codigo === product.codigo);
            if (index >= 0) {
                return prev.map((item, i) => (i === index ? { ...item, cantidad: item.cantidad + 1 } : item));
            }
            return [...prev, productToItem(product)];
        });
    };

    const addCustom = (nombre: string, precio: number) => {
        onChange(prev => [...prev, { nombre, cantidad: 1, precioUnitario: precio }]);
    };

    const updateItem = (index: number, changes: Partial<SaleItem>) => {
        onChange(prev => prev.map((item, i) => (i === index ? { ...item, ...changes } : item)));
    };

    const removeItem = (index: number) => {
        onChange(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <div className="space-y-3">
            {items.length === 0 ? (
                <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="w-full border-2 border-dashed border-gray-200 rounded-xl py-8 flex flex-col items-center gap-2 text-gray-500 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50/40 transition-colors"
                >
                    <ShoppingCart className="w-8 h-8" />
                    <span className="font-medium">Agregar productos</span>
                </button>
            ) : (
                <>
                    <ul className="space-y-2">
                        {items.map((item, index) => {
                            const warn = lineHasWarning(item);
                            const priceChanged = item.precioLista !== undefined && item.precioLista !== item.precioUnitario;
                            return (
                                <li
                                    key={`${item.codigo || 'libre'}-${index}`}
                                    className={`border rounded-xl p-3 ${warn ? 'border-amber-300 bg-amber-50/50' : 'border-gray-200 bg-white'}`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="font-medium text-gray-900">
                                                {item.nombre} {item.medidas && <span className="text-gray-500 font-normal">{item.medidas}</span>}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                {item.codigo ? item.codigo : 'Ítem libre (no descuenta stock)'}
                                                {warn && (
                                                    <span className="text-amber-700 font-medium ml-2">
                                                        <AlertTriangle className="w-3 h-3 inline -mt-0.5" /> Sin stock suficiente
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeItem(index)}
                                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                            title="Quitar"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>

                                    <div className="mt-2 flex flex-wrap items-end gap-3">
                                        <div>
                                            <label className="block text-xs text-gray-500 mb-1">Cantidad</label>
                                            <div className="flex items-center border border-gray-200 rounded-lg bg-white">
                                                <button
                                                    type="button"
                                                    onClick={() => updateItem(index, { cantidad: Math.max(1, item.cantidad - 1) })}
                                                    className="p-2 text-gray-600 hover:bg-gray-50 rounded-l-lg"
                                                >
                                                    <Minus className="w-4 h-4" />
                                                </button>
                                                <span className="w-8 text-center font-semibold">{item.cantidad}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateItem(index, { cantidad: item.cantidad + 1 })}
                                                    className="p-2 text-gray-600 hover:bg-gray-50 rounded-r-lg"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-[120px]">
                                            <label className="block text-xs text-gray-500 mb-1">
                                                Precio unit. ($)
                                                {priceChanged && (
                                                    <button
                                                        type="button"
                                                        onClick={() => updateItem(index, { precioUnitario: item.precioLista! })}
                                                        className="ml-2 text-blue-600 hover:underline"
                                                        title="Volver al precio de lista"
                                                    >
                                                        lista {formatCurrency(item.precioLista!)}
                                                    </button>
                                                )}
                                            </label>
                                            <NumberField
                                                value={item.precioUnitario}
                                                onChange={v => updateItem(index, { precioUnitario: v })}
                                                min={0}
                                                className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div className="text-right ml-auto">
                                            <div className="text-xs text-gray-500 mb-1">Subtotal</div>
                                            <div className="font-semibold text-gray-900 py-2">{formatCurrency(itemSubtotal(item))}</div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 border border-blue-200 text-blue-700 rounded-xl font-medium hover:bg-blue-50"
                    >
                        <Plus className="w-4 h-4" /> Agregar otro producto
                    </button>
                </>
            )}

            {warnings.length > 0 && (
                <div className="flex gap-2 text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <div>
                        <div className="font-medium">Hay productos sin stock suficiente. Podés registrar la venta igual; el stock quedará negativo.</div>
                        <ul className="mt-1 space-y-0.5">
                            {warnings.map(w => (
                                <li key={w.codigo}>
                                    {w.nombre}: stock {w.stockActual}, se usan {w.requerido}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal productos</span>
                    <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-gray-600 gap-3">
                    <span>Ajuste / redondeo ($)</span>
                    <NumberField
                        value={adjustment}
                        onChange={onAdjustmentChange}
                        step="0.01"
                        placeholder="0"
                        className="w-32 text-right border border-gray-200 rounded-lg p-1.5 focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t border-gray-200">
                    <span>Total</span>
                    <span className="text-blue-700">{formatCurrency(total)}</span>
                </div>
            </div>

            <ProductPickerDialog
                isOpen={pickerOpen}
                onClose={() => setPickerOpen(false)}
                products={products}
                onSelect={addProduct}
                onAddCustom={addCustom}
            />
        </div>
    );
};
