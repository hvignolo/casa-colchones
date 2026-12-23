import { useState, useEffect } from 'react';
import {
    collection,
    query,
    onSnapshot,
    orderBy,
    doc,
    writeBatch
} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { CashSale } from '../types';
import { useProducts } from '../contexts/ProductContext';
import { applyStockUsage, computeStockUsage } from '../sales/saleUtils';

export const useCashSales = () => {
    const [sales, setSales] = useState<CashSale[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { products } = useProducts();

    useEffect(() => {
        setLoading(true);
        // Get sales ordered by date descending
        const q = query(
            collection(db, 'cash_sales'),
            orderBy('date', 'desc')
        );

        const unsubscribe = onSnapshot(q,
            (snapshot) => {
                const salesData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                })) as CashSale[];

                setSales(salesData);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching cash sales:", err);
                setError("Error al cargar las ventas al contado.");
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    /** Registra la venta y descuenta el stock de sus ítems en una sola operación. */
    const addCashSale = async (sale: Omit<CashSale, 'id' | 'createdAt'>) => {
        try {
            const newSale = {
                ...sale,
                createdAt: new Date().toISOString(),
            };
            const batch = writeBatch(db);
            batch.set(doc(collection(db, 'cash_sales')), newSale);
            applyStockUsage(batch, computeStockUsage(sale.items || [], products), products);
            await batch.commit();
        } catch (err) {
            console.error("Error adding cash sale:", err);
            throw new Error("No se pudo registrar la venta.");
        }
    };

    return {
        sales,
        loading,
        error,
        addCashSale
    };
};
