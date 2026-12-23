import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, Plus, Check, AlertTriangle, PenLine } from 'lucide-react';
import { Product } from '../../../types';
import { formatCurrency, normalizeText } from '../../../utils';

const MAX_RESULTS = 60;

/**
 * Stock disponible para vender un producto. Un sommier con componentes se arma con
 * colchón + box(es), así que su disponibilidad es la del componente que menos alcanza.
 */
export const availableStock = (product: Product, byCode: Map<string, Product>): number => {
    const componentes = product.componentes;
    if (!componentes || componentes.length === 0) return product.stock ?? 0;
    const counts = componentes.reduce<Record<string, number>>((acc, code) => {
        acc[code] = (acc[code] || 0) + 1;
        return acc;
    }, {});
    return Math.min(
        ...Object.entries(counts).map(([code, n]) => Math.floor((byCode.get(code)?.stock ?? 0) / n))
    );
};

interface ProductPickerDialogProps {
    isOpen: boolean;
    onClose: () => void;
    products: Product[];
    onSelect: (product: Product) => void;
    onAddCustom: (nombre: string, precio: number) => void;
}

export const ProductPickerDialog: React.FC<ProductPickerDialogProps> = ({
    isOpen,
    onClose,
    products,
    onSelect,
    onAddCustom,
}) => {
    const [query, setQuery] = useState('');
    const [mode, setMode] = useState<'catalog' | 'custom'>('catalog');
    const [customName, setCustomName] = useState('');
    const [customPrice, setCustomPrice] = useState('');
    const [added, setAdded] = useState<Record<string, number>>({});
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setMode('catalog');
            setCustomName('');
            setCustomPrice('');
            setAdded({});
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    const byCode = useMemo(() => new Map(products.map(p => [p.codigo, p])), [products]);

    const results = useMemo(() => {
        const words = normalizeText(query.trim()).split(/\s+/).filter(Boolean);
        const matches = words.length === 0
            ? products
            : products.filter(p => {
                const haystack = normalizeText(
                    [p.nombre, p.codigo, p.marca, p.medidas, p.tipo, p.subtipo].filter(Boolean).join(' ')
                );
                return words.every(w => haystack.includes(w));
            });
        return matches.slice(0, MAX_RESULTS);
    }, [products, query]);

    if (!isOpen) return null;

    const handleSelect = (product: Product) => {
        onSelect(product);
        setAdded(prev => ({ ...prev, [product.codigo]: (prev[product.codigo] || 0) + 1 }));
    };

    const handleAddCustom = (e: React.FormEvent) => {
        e.preventDefault();
        const price = parseFloat(customPrice);
        if (!customName.trim() || isNaN(price)) return;
        onAddCustom(customName.trim(), price);
        onClose();
    };

    const totalAdded = Object.values(added).reduce((a, b) => a + b, 0);

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 sm:p-4"
            onClick={onClose}
        >
            <div
                className="bg-white w-full sm:max-w-2xl h-[90vh] sm:h-auto sm:max-h-[85vh] rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden shadow-xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900">Agregar producto</h3>
                    <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full" title="Cerrar">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                <div className="px-5 pt-3 flex gap-2">
                    <button
                        type="button"
                        onClick={() => setMode('catalog')}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium ${mode === 'catalog' ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        Catálogo
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('custom')}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 ${mode === 'custom' ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <PenLine className="w-4 h-4" /> Ítem libre
                    </button>
                </div>

                {mode === 'catalog' ? (
                    <>
                        <div className="px-5 py-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    placeholder="Buscar por nombre, marca, medida o código..."
                                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto px-2 pb-2">
                            {results.length === 0 ? (
                                <p className="text-center text-gray-500 py-10">No se encontraron productos.</p>
                            ) : (
                                <ul className="divide-y divide-gray-100">
                                    {results.map(product => {
                                        const stock = availableStock(product, byCode);
                                        const isSommier = !!product.componentes?.length;
                                        const low = stock > 0 && (product.minStock ?? 0) > 0 && stock <= (product.minStock ?? 0);
                                        const count = added[product.codigo];
                                        return (
                                            <li key={product.codigo}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelect(product)}
                                                    className="w-full text-left px-3 py-3 rounded-xl hover:bg-blue-50 flex items-center gap-3 transition-colors"
                                                >
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-medium text-gray-900 truncate">
                                                            {product.nombre} {product.medidas && <span className="text-gray-500 font-normal">{product.medidas}</span>}
                                                        </div>
                                                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-2 mt-0.5">
                                                            <span>{product.marca}</span>
                                                            <span>· {product.codigo}</span>
                                                            <span
                                                                className={`font-medium ${stock <= 0 ? 'text-red-600' : low ? 'text-amber-600' : 'text-green-700'}`}
                                                                title={isSommier ? 'Según el stock de sus componentes' : undefined}
                                                            >
                                                                · {stock <= 0 && <AlertTriangle className="w-3 h-3 inline -mt-0.5 mr-0.5" />}
                                                                {stock <= 0 ? 'Sin stock' : `Stock ${stock}`}{isSommier ? ' (comp.)' : ''}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <div className="font-semibold text-gray-900">{formatCurrency(product.precioContado || 0)}</div>
                                                        {count ? (
                                                            <div className="text-xs text-green-700 flex items-center justify-end gap-1"><Check className="w-3 h-3" /> {count} agregado{count > 1 ? 's' : ''}</div>
                                                        ) : (
                                                            <div className="text-xs text-blue-600 flex items-center justify-end gap-1"><Plus className="w-3 h-3" /> Agregar</div>
                                                        )}
                                                    </div>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>

                        <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                            <span className="text-sm text-gray-500">
                                {totalAdded > 0 ? `${totalAdded} agregado${totalAdded > 1 ? 's' : ''}` : 'Tocá un producto para agregarlo'}
                            </span>
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                            >
                                Listo
                            </button>
                        </div>
                    </>
                ) : (
                    <form onSubmit={handleAddCustom} className="p-5 space-y-4">
                        <p className="text-sm text-gray-500">
                            Para algo que no está en el catálogo (flete, armado, etc.). No descuenta stock.
                        </p>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                            <input
                                type="text"
                                required
                                value={customName}
                                onChange={e => setCustomName(e.target.value)}
                                className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                                placeholder="Ej: Flete"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Precio ($)</label>
                            <input
                                type="number"
                                required
                                step="0.01"
                                value={customPrice}
                                onChange={e => setCustomPrice(e.target.value)}
                                className="w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="flex justify-end">
                            <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">
                                Agregar
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};
