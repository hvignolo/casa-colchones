
import { useState, useEffect } from 'react';
import {
    collection,
    query,
    onSnapshot,
    updateDoc,
    doc,
    orderBy,
    writeBatch
} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { PersonalAccount } from '../types';
import { useProducts } from '../contexts/ProductContext';
import { applyStockUsage, computeStockUsage, diffStockUsage, negateStockUsage } from '../sales/saleUtils';

export const usePersonalAccounts = () => {
    const [accounts, setAccounts] = useState<PersonalAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { products } = useProducts();

    useEffect(() => {
        setLoading(true);
        // Construct query to get accounts ordered by creation date
        const q = query(
            collection(db, 'personal_accounts'),
            orderBy('createdAt', 'desc')
        );

        const unsubscribe = onSnapshot(q,
            (snapshot) => {
                const accountsData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                })) as PersonalAccount[];

                setAccounts(accountsData);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching personal accounts:", err);
                setError("Error al cargar las cuentas corrientes.");
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    const addAccount = async (account: Omit<PersonalAccount, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            const newAccount = {
                ...account,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                // Default status if not provided, though type requires it. 
                // We'll trust the input respects the type.
            };
            // La cuenta y el descuento de stock de sus ítems se guardan juntos.
            const docRef = doc(collection(db, 'personal_accounts'));
            const batch = writeBatch(db);
            batch.set(docRef, newAccount);
            applyStockUsage(batch, computeStockUsage(account.items || [], products), products);
            await batch.commit();
            return docRef.id;
        } catch (err) {
            console.error("Error adding account:", err);
            throw new Error("No se pudo crear la cuenta.");
        }
    };

    const updateAccount = async (id: string, updates: Partial<PersonalAccount>) => {
        try {
            const accountRef = doc(db, 'personal_accounts', id);
            await updateDoc(accountRef, {
                ...updates,
                updatedAt: new Date().toISOString()
            });
        } catch (err) {
            console.error("Error updating account:", err);
            throw new Error("No se pudo actualizar la cuenta.");
        }
    };

    /**
     * Guarda una edición de la cuenta ajustando el stock por la diferencia de ítems
     * (si se agregó un producto se descuenta, si se quitó se devuelve).
     */
    const saveAccountEdit = async (previous: PersonalAccount, updates: Partial<PersonalAccount>) => {
        try {
            const batch = writeBatch(db);
            batch.update(doc(db, 'personal_accounts', previous.id!), {
                ...updates,
                updatedAt: new Date().toISOString()
            });
            if (updates.items) {
                const usage = diffStockUsage(
                    computeStockUsage(updates.items, products),
                    computeStockUsage(previous.items || [], products)
                );
                applyStockUsage(batch, usage, products);
            }
            await batch.commit();
        } catch (err) {
            console.error("Error updating account:", err);
            throw new Error("No se pudo actualizar la cuenta.");
        }
    };

    /** Elimina la cuenta y devuelve al stock los productos que tenía cargados. */
    const deleteAccount = async (account: PersonalAccount) => {
        try {
            const batch = writeBatch(db);
            batch.delete(doc(db, 'personal_accounts', account.id!));
            applyStockUsage(batch, negateStockUsage(computeStockUsage(account.items || [], products)), products);
            await batch.commit();
        } catch (err) {
            console.error("Error deleting account:", err);
            throw new Error("No se pudo eliminar la cuenta.");
        }
    };

    // Helper to register a payment
    const registerPayment = async (account: PersonalAccount) => {
        if (account.paidInstallments >= account.totalInstallments) {
            throw new Error("La cuenta ya está pagada completamente.");
        }

        const newPaid = account.paidInstallments + 1;
        const isCompleted = newPaid >= account.totalInstallments;

        await updateAccount(account.id!, {
            paidInstallments: newPaid,
            lastPaymentDate: new Date().toISOString(),
            status: isCompleted ? 'completed' : account.status
        });
    };

    return {
        accounts,
        loading,
        error,
        addAccount,
        updateAccount,
        saveAccountEdit,
        deleteAccount,
        registerPayment
    };
};
