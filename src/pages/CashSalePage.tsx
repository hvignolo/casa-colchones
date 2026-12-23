import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, CreditCard, User, Calendar, FileText, ShoppingCart } from 'lucide-react';
import { SaleItem } from '../types';
import { useProducts } from '../contexts/ProductContext';
import { useCashSales } from '../hooks/useCashSales';
import { SaleItemsEditor } from '../components/admin/sales/SaleItemsEditor';
import {
    buildItemsSummary,
    cleanItems,
    dateInputToISO,
    todayInput,
    computeStockUsage,
    findStockWarnings,
    formatStockWarnings,
    itemsSubtotal,
} from '../sales/saleUtils';
import { formatCurrency } from '../utils';

const CashSalePage: React.FC = () => {
    const navigate = useNavigate();
    const { products } = useProducts();
    const { addCashSale } = useCashSales();

    const [items, setItems] = useState<SaleItem[]>([]);
    const [adjustment, setAdjustment] = useState(0);
    const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Transferencia'>('Efectivo');
    const [clientName, setClientName] = useState('');
    const [notes, setNotes] = useState('');
    const [date, setDate] = useState(todayInput());
    const [saving, setSaving] = useState(false);

    const total = itemsSubtotal(items) + (adjustment || 0);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (items.length === 0) {
            alert('Agregá al menos un producto.');
            return;
        }
        if (total <= 0) {
            alert('El total de la venta tiene que ser mayor a 0.');
            return;
        }

        const warnings = findStockWarnings(computeStockUsage(items, products), products);
        if (warnings.length > 0 && !window.confirm(
            `Estos productos no tienen stock suficiente:\n\n${formatStockWarnings(warnings)}\n\n¿Registrar la venta igual?`
        )) {
            return;
        }

        setSaving(true);
        try {
            const summary = buildItemsSummary(items);
            await addCashSale({
                amount: total,
                description: notes.trim() ? `${summary} · ${notes.trim()}` : summary,
                clientName: clientName.trim(),
                paymentMethod,
                date: dateInputToISO(date),
                items: cleanItems(items),
                adjustment: adjustment || 0,
            });
            navigate('/admin', { state: { toast: 'Venta registrada exitosamente' } });
        } catch (error) {
            console.error(error);
            alert('Error al guardar la venta.');
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-28">
            <div className="bg-white shadow-sm sticky top-0 z-40">
                <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full" title="Volver">
                        <ArrowLeft className="w-6 h-6 text-gray-600" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900">Venta Contado</h1>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-3xl mx-auto px-4 py-6 space-y-6">
                <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                        <ShoppingCart className="w-5 h-5 text-blue-600" /> Productos
                    </h2>
                    <SaleItemsEditor
                        items={items}
                        onChange={setItems}
                        adjustment={adjustment}
                        onAdjustmentChange={setAdjustment}
                        products={products}
                    />
                </section>

                <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Medio de Pago</label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('Efectivo')}
                                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border transition-all ${paymentMethod === 'Efectivo'
                                    ? 'bg-green-50 border-green-200 text-green-700 ring-2 ring-green-500 ring-opacity-50'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                <Banknote className="w-5 h-5" />
                                <span className="font-medium">Efectivo</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('Transferencia')}
                                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border transition-all ${paymentMethod === 'Transferencia'
                                    ? 'bg-blue-50 border-blue-200 text-blue-700 ring-2 ring-blue-500 ring-opacity-50'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                <CreditCard className="w-5 h-5" />
                                <span className="font-medium">Transferencia</span>
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Cliente (Opcional)</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="text"
                                    value={clientName}
                                    onChange={e => setClientName(e.target.value)}
                                    placeholder="Nombre del cliente"
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="date"
                                    required
                                    value={date}
                                    onChange={e => setDate(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nota (Opcional)</label>
                        <div className="relative">
                            <FileText className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                            <textarea
                                rows={2}
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                placeholder="Se agrega al detalle de la venta"
                                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </section>

                <div className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 shadow-lg z-40">
                    <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-4">
                        <div className="flex-1">
                            <div className="text-xs text-gray-500">Total</div>
                            <div className="text-xl font-bold text-gray-900">{formatCurrency(total)}</div>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="px-4 py-3 border border-gray-300 rounded-xl text-gray-700 font-medium hover:bg-gray-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-200"
                        >
                            {saving ? 'Guardando...' : 'Registrar Venta'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default CashSalePage;
