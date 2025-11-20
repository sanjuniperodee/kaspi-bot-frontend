import React from 'react';
import { XMarkIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

interface CompetitorOffer {
    price: number;
    merchant_id: string;
    merchant_name: string;
}

interface CompetitorPricesModalProps {
    isOpen: boolean;
    onClose: () => void;
    productTitle: string;
    ourPrice: number;
    price0?: number | null;
    price1?: number | null;
    price2?: number | null;
    merchant_name_1?: string | null;
    merchant_name_2?: string | null;
    merchant_name_3?: string | null;
    place: number;
    offers?: CompetitorOffer[];
    pricesReceivedAt?: Date | null;
    onRefresh?: () => void;
    isLoading?: boolean;
}

export const CompetitorPricesModal: React.FC<CompetitorPricesModalProps> = ({
    isOpen,
    onClose,
    productTitle,
    ourPrice,
    price0,
    price1,
    price2,
    merchant_name_1,
    merchant_name_2,
    merchant_name_3,
    place,
    offers,
    pricesReceivedAt,
    onRefresh,
    isLoading = false,
}) => {
    if (!isOpen) return null;

    const competitors = [
        { price: price0, name: merchant_name_1, position: 1 },
        { price: price1, name: merchant_name_2, position: 2 },
        { price: price2, name: merchant_name_3, position: 3 },
    ].filter(c => c.price !== null && c.price !== undefined);

    const formatDate = (date: Date | null | undefined) => {
        if (!date) return 'Никогда';
        const d = new Date(date);
        return d.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/30 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-2xl bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl ring-1 ring-black/5 animate-scale-in">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200/50">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900">
                            Цены конкурентов
                        </h2>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                            {productTitle}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-gray-100/80 transition-colors"
                    >
                        <XMarkIcon className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
                    {/* Our Price */}
                    <div className="mb-6 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 ring-1 ring-blue-400/30">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-xs font-medium text-blue-600 uppercase tracking-wide mb-1">
                                    Наша цена
                                </div>
                                <div className="text-2xl font-bold text-blue-900">
                                    {ourPrice.toLocaleString()} ₸
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-blue-600 mb-1">Позиция</div>
                                <div className="text-3xl font-bold text-blue-900">
                                    {place === 0 ? '—' : `#${place}`}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Competitors List */}
                    <div className="space-y-3 mb-4">
                        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                            Топ 3 конкурентов
                        </h3>
                        {competitors.length > 0 ? (
                            competitors.map((competitor, idx) => {
                                const priceDiff = ourPrice - (competitor.price || 0);
                                const isWeCheaper = priceDiff < 0;

                                return (
                                    <div
                                        key={idx}
                                        className="p-4 rounded-xl bg-white/60 ring-1 ring-gray-200/50 hover:ring-gray-300/50 transition-all"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-xs font-bold text-gray-500">
                                                        #{competitor.position}
                                                    </span>
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {competitor.name || 'Неизвестный продавец'}
                                                    </span>
                                                </div>
                                                <div className="text-lg font-semibold text-gray-800">
                                                    {competitor.price?.toLocaleString()} ₸
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                {isWeCheaper ? (
                                                    <div className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                                                        ✓ Мы дешевле
                                                    </div>
                                                ) : priceDiff === 0 ? (
                                                    <div className="text-xs font-medium text-gray-600 bg-gray-50 px-2 py-1 rounded">
                                                        = Равные
                                                    </div>
                                                ) : (
                                                    <div className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded">
                                                        Дороже на {priceDiff.toLocaleString()}₸
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-8 text-gray-500">
                                Нет данных о конкурентах
                            </div>
                        )}
                    </div>

                    {/* Last Updated */}
                    <div className="text-xs text-gray-500 text-center">
                        Обновлено: {formatDate(pricesReceivedAt)}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-center gap-3 px-6 py-4 border-t border-gray-200/50">
                    <button
                        onClick={onRefresh}
                        disabled={isLoading}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-system-blue text-white font-medium hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <ArrowPathIcon className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                        {isLoading ? 'Обновление...' : 'Обновить цены'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CompetitorPricesModal;
