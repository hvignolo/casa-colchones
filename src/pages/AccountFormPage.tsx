import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, ShoppingCart, CreditCard, AlertTriangle, CheckCircle } from 'lucide-react';
import { PersonalAccount, SaleItem } from '../types';
import { useProducts } from '../contexts/ProductContext';
import { usePersonalAccounts } from '../hooks/usePersonalAccounts';
import { NumberField, SaleItemsEditor } from '../components/admin/sales/SaleItemsEditor';
import {
    buildItemsSummary,
    cleanItems,
    computeStockUsage,
    diffStockUsage,
    findStockWarnings,
    formatStockWarnings,
    isoToDateInput,
    itemsSubtotal,
    todayInput,
} from '../sales/saleUtils';
import { formatCurrency } from '../utils';

interface CustomerForm {
    customerName: string;
    dni: string;
    phone: string;
    address: string;
}

interface PaymentForm {
    initialPayment: number;
    initialPaymentMethod: string;
    totalInstallments: number;
    amountPerInstallment: number;
    startDate: string;
    isDelivered: boolean;
    paidInstallments: number;
    notes: string;
}

const emptyCustomer: CustomerForm = { customerName: '', dni: '', phone: '', address: '' };
const emptyPayment = (): PaymentForm => ({
    initialPayment: 0,
    initialPaymentMethod: 'Efectivo',
    totalInstallments: 3,
    amountPerInstallment: 0,
    startDate: todayInput(),
    isDelivered: false,
    paidInstallments: 0,
    notes: '',
});

/**
 * Las cuentas cargadas antes del buscador no tienen `items`: su detalle de texto pasa a
 * ser un ítem libre (no toca stock) para poder editarlas con la misma pantalla.
 */
const itemsFromAccount = (account: PersonalAccount): SaleItem[] => {
    if (account.items && account.items.length > 0) return account.items;
    const amount = Number(account.amount) ||
        (Number(account.initialPayment) || 0) + (Number(account.totalInstallments) || 0) * (Number(account.amountPerInstallment) || 0);
    return [{ nombre: account.productDetails || 'Venta', cantidad: 1, precioUnitario: amount }];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

const inputClass = 'w-full border border-gray-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500';

const AccountFormPage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;
    const { products } = useProducts();
    const { accounts, loading, addAccount, saveAccountEdit } = usePersonalAccounts();

    const original = useMemo(
        () => (isEdit ? accounts.find(a => a.id === id) || null : null),
        [accounts, id, isEdit]
    );

    const [customer, setCustomer] = useState<CustomerForm>(emptyCustomer);
    const [items, setItems] = useState<SaleItem[]>([]);
    const [adjustment, setAdjustment] = useState(0);
    const [payment, setPayment] = useState<PaymentForm>(emptyPayment);
    const [loadedId, setLoadedId] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Carga la cuenta una sola vez (los snapshots posteriores no pisan lo que se está editando).
    useEffect(() => {
        if (!original || loadedId === original.id) return;
        setCustomer({
            customerName: original.customerName || '',
            dni: original.dni || '',
            phone: original.phone || '',
            address: original.address || '',
        });
        setItems(itemsFromAccount(original));
        setAdjustment(original.items?.length ? original.adjustment || 0 : 0);
        setPayment({
            initialPayment: Number(original.initialPayment) || 0,
            initialPaymentMethod: original.initialPaymentMethod || '',
            totalInstallments: Number(original.totalInstallments) || 1,
            amountPerInstallment: Number(original.amountPerInstallment) || 0,
            startDate: isoToDateInput(original.startDate),
            isDelivered: !!original.isDelivered,
            paidInstallments: Number(original.paidInstallments) || 0,
            notes: original.notes || '',
        });
        setLoadedId(original.id || null);
    }, [original, loadedId]);

    const total = round2(itemsSubtotal(items) + (adjustment || 0));
    const subtotal = itemsSubtotal(items);
    const financed = round2(payment.initialPayment + payment.totalInstallments * payment.amountPerInstallment);
    const difference = round2(financed - total);
    const matches = Math.abs(difference) <= 0.1;
    const remaining = round2(total - payment.initialPayment);

    const setPay = (changes: Partial<PaymentForm>) => setPayment(prev => ({ ...prev, ...changes }));

    /** Valor de cuota para cubrir el saldo, redondeado hacia arriba al peso. */
    const suggestInstallment = () => {
        if (payment.totalInstallments <= 0) return;
        setPay({ amountPerInstallment: Math.ceil(remaining / payment.totalInstallments) });
    };

    /** Lleva el total a lo que suman entrega + cuotas (redondeo hacia arriba o abajo). */
    const applyFinancedAsTotal = () => setAdjustment(round2(financed - subtotal));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!customer.customerName.trim()) {
            alert('Ingresá el nombre del cliente.');
            return;
        }
        if (items.length === 0) {
            alert('Agregá al menos un producto.');
            return;
        }
        if (!payment.amountPerInstallment || payment.totalInstallments < 1) {
            alert('Completá la cantidad de cuotas y el valor de la cuota.');
            return;
        }
        if (!matches) {
            alert(
                `El total de la venta (${formatCurrency(total)}) no coincide con entrega + cuotas (${formatCurrency(financed)}).\n\n` +
                'Corregí el valor de la cuota o usá "Usar como total" para redondear.'
            );
            return;
        }

        const newUsage = computeStockUsage(items, products);
        const usage = original
            ? diffStockUsage(newUsage, computeStockUsage(original.items || [], products))
            : newUsage;
        const warnings = findStockWarnings(usage, products);
        if (warnings.length > 0 && !window.confirm(
            `Estos productos no tienen stock suficiente:\n\n${formatStockWarnings(warnings)}\n\n¿Guardar la venta igual?`
        )) {
            return;
        }

        const paidInstallments = isEdit ? Math.min(payment.paidInstallments, payment.totalInstallments) : 0;
        const data: Omit<PersonalAccount, 'id' | 'createdAt' | 'updatedAt'> = {
            customerName: customer.customerName.trim(),
            dni: customer.dni.trim(),
            phone: customer.phone.trim(),
            address: customer.address.trim(),
            productDetails: buildItemsSummary(items),
            items: cleanItems(items),
            adjustment: adjustment || 0,
            amount: total,
            initialPayment: payment.initialPayment || 0,
            initialPaymentMethod: payment.initialPaymentMethod.trim(),
            totalInstallments: payment.totalInstallments,
            amountPerInstallment: payment.amountPerInstallment,
            paidInstallments,
            startDate: payment.startDate,
            isDelivered: payment.isDelivered,
            notes: payment.notes,
            status: original
                ? (paidInstallments >= payment.totalInstallments ? 'completed'
                    : original.status === 'completed' ? 'active' : original.status)
                : 'active',
        };
        if (original?.lastPaymentDate) data.lastPaymentDate = original.lastPaymentDate;

        setSaving(true);
        try {
            if (original) {
                await saveAccountEdit(original, data);
            } else {
                await addAccount(data);
            }
            navigate('/admin/cuentas');
        } catch (error) {
            console.error(error);
            alert('Error al guardar la cuenta.');
            setSaving(false);
        }
    };

    if (isEdit && !original) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                {loading ? (
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                    <div className="text-center">
                        <p className="text-gray-700 mb-4">No se encontró la cuenta.</p>
                        <button onClick={() => navigate('/admin/cuentas')} className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                            Volver a Cuentas
                        </button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-28">
            <div className="bg-white shadow-sm sticky top-0 z-40">
                <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button onClick={() => navigate('/admin/cuentas')} className="p-2 hover:bg-gray-100 rounded-full" title="Volver">
                        <ArrowLeft className="w-6 h-6 text-gray-600" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900">
                        {isEdit ? 'Editar Cuenta' : 'Nueva Cuenta Corriente'}
                    </h1>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-3xl mx-auto px-4 py-6 space-y-6">
                {/* Cliente */}
                <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                        <User className="w-5 h-5 text-blue-600" /> Datos del Cliente
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo *</label>
                            <input type="text" required value={customer.customerName}
                                onChange={e => setCustomer({ ...customer, customerName: e.target.value })} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">DNI</label>
                            <input type="text" value={customer.dni}
                                onChange={e => setCustomer({ ...customer, dni: e.target.value })} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                            <input type="tel" value={customer.phone}
                                onChange={e => setCustomer({ ...customer, phone: e.target.value })} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
                            <input type="text" value={customer.address}
                                onChange={e => setCustomer({ ...customer, address: e.target.value })} className={inputClass} />
                        </div>
                    </div>
                </section>

                {/* Productos */}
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
                        baselineItems={original ? original.items || [] : undefined}
                    />
                </section>

                {/* Pago */}
                <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-green-600" /> Forma de Pago
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Entrega Inicial ($)</label>
                            <NumberField value={payment.initialPayment} min={0}
                                onChange={v => setPay({ initialPayment: v })} className={inputClass} placeholder="0" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Medio de Pago de la Entrega</label>
                            <input type="text" list="payment-methods" value={payment.initialPaymentMethod}
                                onChange={e => setPay({ initialPaymentMethod: e.target.value })}
                                placeholder="Efectivo, Transferencia, etc." className={inputClass} />
                            <datalist id="payment-methods">
                                <option value="Efectivo" />
                                <option value="Transferencia" />
                                <option value="Tarjeta de débito" />
                            </datalist>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad de Cuotas</label>
                            <NumberField value={payment.totalInstallments} min={1} step="1"
                                onChange={v => setPay({ totalInstallments: Math.max(0, Math.floor(v)) })} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Valor Cuota ($)
                                {payment.totalInstallments > 0 && remaining > 0 && (
                                    <button type="button" onClick={suggestInstallment} className="ml-2 text-blue-600 text-xs hover:underline">
                                        calcular
                                    </button>
                                )}
                            </label>
                            <NumberField value={payment.amountPerInstallment} min={0}
                                onChange={v => setPay({ amountPerInstallment: v })} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
                            <input type="date" required value={payment.startDate}
                                onChange={e => setPay({ startDate: e.target.value })} className={inputClass} />
                        </div>
                    </div>

                    {/* Control: entrega + cuotas vs total */}
                    {items.length > 0 && (
                        <div className={`rounded-xl p-3 text-sm border ${matches ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                            <div className="flex items-start gap-2">
                                {matches ? <CheckCircle className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
                                <div className="flex-1">
                                    <div>
                                        Entrega {formatCurrency(payment.initialPayment)} + {payment.totalInstallments} cuota{payment.totalInstallments === 1 ? '' : 's'} de {formatCurrency(payment.amountPerInstallment)} = <b>{formatCurrency(financed)}</b>
                                    </div>
                                    {matches ? (
                                        <div>Coincide con el total de la venta.</div>
                                    ) : (
                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                            <span>
                                                Total de la venta {formatCurrency(total)} · diferencia {difference > 0 ? '+' : ''}{formatCurrency(difference)}
                                            </span>
                                            {payment.amountPerInstallment > 0 && (
                                                <button type="button" onClick={applyFinancedAsTotal}
                                                    className="px-2 py-1 bg-white border border-amber-300 rounded-lg text-amber-900 font-medium hover:bg-amber-100">
                                                    Usar {formatCurrency(financed)} como total
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-6 py-1">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={payment.isDelivered}
                                onChange={e => setPay({ isDelivered: e.target.checked })}
                                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500" />
                            <span className="text-gray-700 font-medium">Mercadería Entregada</span>
                        </label>
                        {isEdit && (
                            <div className="flex items-center gap-2">
                                <label className="text-sm font-medium text-gray-700">Cuotas Pagas:</label>
                                <NumberField value={payment.paidInstallments} min={0} step="1"
                                    onChange={v => setPay({ paidInstallments: Math.max(0, Math.floor(v)) })}
                                    className="w-20 border border-gray-200 rounded-lg p-1 text-sm focus:ring-2 focus:ring-blue-500" />
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Notas Adicionales</label>
                        <textarea rows={3} value={payment.notes}
                            onChange={e => setPay({ notes: e.target.value })} className={inputClass} />
                    </div>
                </section>

                <div className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 shadow-lg z-40">
                    <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-4">
                        <div className="flex-1">
                            <div className="text-xs text-gray-500">Total</div>
                            <div className="text-xl font-bold text-gray-900">{formatCurrency(total)}</div>
                        </div>
                        <button type="button" onClick={() => navigate('/admin/cuentas')}
                            className="px-4 py-3 border border-gray-300 rounded-xl text-gray-700 font-medium hover:bg-gray-50">
                            Cancelar
                        </button>
                        <button type="submit" disabled={saving}
                            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-200">
                            {saving ? 'Guardando...' : 'Guardar'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default AccountFormPage;
