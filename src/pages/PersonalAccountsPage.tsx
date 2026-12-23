import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Plus,
    Search,
    User,
    Calendar,
    CheckCircle,
    AlertCircle,
    Clock,
    DollarSign,
    Edit,
    Trash2,
    ArrowUp,
    ArrowDown
} from 'lucide-react';
import { usePersonalAccounts } from '../hooks/usePersonalAccounts';
import { PersonalAccount } from '../types';

const PersonalAccountsPage: React.FC = () => {
    const navigate = useNavigate();
    const { accounts, loading, deleteAccount, registerPayment } = usePersonalAccounts();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed' | 'late'>('all');
    const [sortBy, setSortBy] = useState<'upcoming' | 'name' | 'date'>('upcoming');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    const filteredAccounts = useMemo(() => {
        // 1. Filter
        const matches = accounts.filter((account: PersonalAccount) => {
            const matchesSearch =
                account.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                account.productDetails.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (account.dni && account.dni.includes(searchQuery));

            const matchesStatus = filterStatus === 'all' || account.status === filterStatus;

            return matchesSearch && matchesStatus;
        });

        // 2. Sort
        const getNextDueDate = (account: PersonalAccount) => {
            if (!account.startDate) return Infinity;
            const date = new Date(account.startDate);
            // Default to 1st installment date = startDate + 1 month typically?
            // Or if startDate is the purchase date, usually 1st installment is next month.
            // But let's assume due date logic:
            // "Next payment date" = startDate + (paidInstallments + 1) months?
            // Or if paidInstallments = 0, next is startDate + 1 month.
            // Let's stick to a simple proxy: startDate + paidInstallments (months) roughly indicates progress.
            // Actually, if I paid 0, next due is likely "now" or "next month".
            // If I paid 5, next due is 5 months after start.
            date.setMonth(date.getMonth() + (account.paidInstallments || 0));
            return date.getTime();
        };

        return matches.sort((a: PersonalAccount, b: PersonalAccount) => {
            let comparison = 0;

            if (sortBy === 'name') {
                comparison = a.customerName.localeCompare(b.customerName);
            } else if (sortBy === 'date') {
                // Default date sort: Newest (bigger time) < Oldest (smaller time) if we want "Newest First" as typical 'desc'?
                // Let's standardise: comparison > 0 means a > b.
                // Time: a.time - b.time -> Ascending (Oldest first)
                comparison = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
            } else if (sortBy === 'upcoming') {
                // Completed accounts always go to bottom regardless of order usually, but let's just sort by value
                if (a.status === 'completed' && b.status !== 'completed') return 1;
                if (b.status === 'completed' && a.status !== 'completed') return -1;

                comparison = getNextDueDate(a) - getNextDueDate(b);
            }

            return sortOrder === 'asc' ? comparison : -comparison;
        });
    }, [accounts, searchQuery, filterStatus, sortBy, sortOrder]);

    // Handling payment registration
    const handlePayment = async (account: PersonalAccount) => {
        if (window.confirm(`¿Registrar pago de una cuota para ${account.customerName}?`)) {
            try {
                await registerPayment(account);
            } catch (error) {
                alert('Error al registrar pago');
            }
        }
    };

    const handleDelete = async (account: PersonalAccount) => {
        const restock = account.items?.some(item => item.codigo)
            ? '\n\nLos productos de esta venta se devuelven al stock.'
            : '';
        if (window.confirm(`¿Estás seguro de ELIMINAR la cuenta de ${account.customerName}? Esta acción no se puede deshacer.${restock}`)) {
            try {
                await deleteAccount(account);
            } catch (error) {
                alert('Error al eliminar');
            }
        }
    };

    const handleEdit = (account: PersonalAccount) => {
        navigate(`/admin/cuentas/${account.id}/editar`);
    };

    const handleSort = (option: 'upcoming' | 'name' | 'date') => {
        if (sortBy === option) {
            setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(option);
            // Set reasonable defaults
            if (option === 'date') setSortOrder('desc'); // Newest first
            else if (option === 'upcoming') setSortOrder('asc'); // Nearest first
            else setSortOrder('asc'); // A-Z
        }
    };

    const statusColors = {
        active: 'bg-green-100 text-green-800',
        completed: 'bg-blue-100 text-blue-800',
        late: 'bg-red-100 text-red-800',
        canceled: 'bg-gray-100 text-gray-800'
    };

    const statusLabels = {
        active: 'Activa',
        completed: 'Completada',
        late: 'Atrasada',
        canceled: 'Cancelada'
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-12">
            {/* Header */}
            <div className="bg-white shadow-sm sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate('/admin')}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                title="Volver"
                            >
                                <ArrowLeft className="w-6 h-6 text-gray-600" />
                            </button>
                            <h1 className="text-2xl font-bold text-gray-900">Cuentas Corrientes</h1>
                        </div>
                        <button
                            onClick={() => navigate('/admin/cuentas/nueva')}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            <Plus className="w-5 h-5" />
                            <span className="hidden sm:inline">Nueva Cuenta</span>
                        </button>
                    </div>

                    {/* Filters and Sorting */}
                    <div className="mt-4 flex flex-col lg:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Buscar por cliente, DNI o producto..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4">
                            {/* Filter Buttons */}
                            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg overflow-x-auto">
                                {(['all', 'active', 'completed', 'late'] as const).map((status) => (
                                    <button
                                        key={status}
                                        onClick={() => setFilterStatus(status)}
                                        className={`px-3 sm:px-4 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${filterStatus === status
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        {status === 'all' ? 'Todas' : statusLabels[status]}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : filteredAccounts.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-gray-100">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <User className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-medium text-gray-900 mb-1">No se encontraron cuentas</h3>
                        <p className="text-gray-500">Intenta cambiar los filtros o crea una nueva cuenta.</p>
                    </div>
                ) : (
                    <>
                        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                            <p className="text-sm text-gray-500">
                                Mostrando <span className="font-medium text-gray-900">{filteredAccounts.length}</span> cuentas
                            </p>
                            <div className="flex items-center gap-2 bg-white border border-gray-200 p-1 rounded-lg shadow-sm">
                                <span className="text-xs font-medium text-gray-500 px-2 uppercase">Ordenar:</span>
                                {(['upcoming', 'name', 'date'] as const).map((option) => (
                                    <button
                                        key={option}
                                        onClick={() => handleSort(option)}
                                        className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1 ${sortBy === option
                                            ? 'bg-blue-50 text-blue-700 font-semibold shadow-sm ring-1 ring-blue-100'
                                            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                            }`}
                                    >
                                        {option === 'upcoming' ? 'Vencimiento' :
                                            option === 'name' ? 'Nombre' : 'Fecha'}

                                        {sortBy === option && (
                                            sortOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredAccounts.map((account: PersonalAccount) => (
                                <div key={account.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow relative group flex flex-col h-full">
                                    <div className="absolute top-14 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                        <button
                                            onClick={() => handleEdit(account)}
                                            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            title="Editar"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(account)}
                                            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Eliminar"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>

                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900">{account.customerName}</h3>
                                            <p className="text-sm text-gray-500 mt-1 line-clamp-2 h-10 overflow-hidden">{account.productDetails}</p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ml-2 ${statusColors[account.status]}`}>
                                            {statusLabels[account.status]}
                                        </span>
                                    </div>

                                    <div className="space-y-3 mb-6">
                                        {account.amount && (
                                            <div className="flex items-center gap-2 text-sm text-gray-900 bg-gray-50 p-2 rounded-lg mb-2 font-bold justify-between">
                                                <span>Total Venta:</span>
                                                <span className="text-blue-700">${account.amount.toLocaleString('es-AR')}</span>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <DollarSign className="w-4 h-4 text-gray-400" />
                                            <span>
                                                Cuota: <span className="font-semibold text-gray-900">${account.amountPerInstallment.toLocaleString('es-AR')}</span>
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Clock className="w-4 h-4 text-gray-400" />
                                            <span>
                                                Progreso: {account.paidInstallments} / {account.totalInstallments} cuotas
                                            </span>
                                        </div>
                                        {/* Progress Bar */}
                                        {/* Segmented Progress Bar */}
                                        <div className="flex gap-1 w-full">
                                            {Array.from({ length: account.totalInstallments }).map((_, index) => (
                                                <div
                                                    key={index}
                                                    className={`h-2 flex-1 rounded-full transition-colors duration-300 ${index < account.paidInstallments ? 'bg-blue-600' : 'bg-gray-200'
                                                        }`}
                                                    title={`Cuota ${index + 1}`}
                                                />
                                            ))}
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Calendar className="w-4 h-4 text-gray-400" />
                                            <span>
                                                Inicio: {new Date(account.startDate).toLocaleDateString('es-AR')}
                                            </span>
                                        </div>
                                        {account.isDelivered ? (
                                            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-2 py-1 rounded">
                                                <CheckCircle className="w-4 h-4" /> Entregado
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 px-2 py-1 rounded">
                                                <AlertCircle className="w-4 h-4" /> Pendiente de Entrega
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex gap-2 mt-auto">
                                        <button
                                            onClick={() => handlePayment(account)}
                                            disabled={account.status === 'completed'}
                                            className="flex-1 bg-blue-50 text-blue-700 py-2 rounded-lg font-medium hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Registrar Pago
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default PersonalAccountsPage;
