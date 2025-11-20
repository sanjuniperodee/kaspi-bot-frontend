import React from 'react';

interface CompetitorBadgeProps {
    place: number;
    ourPrice: number;
    price0?: number | null;
    price1?: number | null;
    price2?: number | null;
    className?: string;
}

export const CompetitorBadge: React.FC<CompetitorBadgeProps> = ({
    place,
    ourPrice,
    price0,
    price1,
    price2,
    className = '',
}) => {
    // Determine badge styling based on position
    const getBadgeStyle = () => {
        if (place === 0) {
            // Not in top 5
            return {
                bgGradient: 'from-gray-100 to-gray-200',
                textColor: 'text-gray-600',
                icon: '—',
                label: 'Не в топе',
                ring: 'ring-gray-300/30',
            };
        } else if (place === 1) {
            // 1st place - green (success)
            return {
                bgGradient: 'from-green-50 to-emerald-100',
                textColor: 'text-green-700',
                icon: '🏆',
                label: '1 место',
                ring: 'ring-green-400/40',
            };
        } else if (place <= 3) {
            // 2nd-3rd place - orange (warning)
            return {
                bgGradient: 'from-orange-50 to-amber-100',
                textColor: 'text-orange-700',
                icon: '🥈',
                label: `${place} место`,
                ring: 'ring-orange-400/40',
            };
        } else {
            // 4th-5th place - red (danger)
            return {
                bgGradient: 'from-red-50 to-rose-100',
                textColor: 'text-red-700',
                icon: '⚠️',
                label: `${place} место`,
                ring: 'ring-red-400/40',
            };
        }
    };

    const style = getBadgeStyle();

    // Calculate price difference if we have competitor price
    const priceDiff = price0 ? ourPrice - price0 : null;
    const isPriceHigher = priceDiff && priceDiff > 0;

    return (
        <div className={`inline-flex items-center gap-2 ${className}`}>
            {/* Position Badge */}
            <div
                className={`
          inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg
          bg-gradient-to-br ${style.bgGradient}
          ${style.textColor} font-medium text-sm
          ring-1 ${style.ring}
          transition-all duration-300 hover:scale-105
          shadow-sm hover:shadow-md
        `}
            >
                <span className="text-base">{style.icon}</span>
                <span>{style.label}</span>
            </div>

            {/* Price Comparison (if available) */}
            {price0 !== null && price0 !== undefined && (
                <div className="flex items-center gap-1 text-xs text-gray-500">
                    {isPriceHigher ? (
                        <>
                            <span className="text-red-500">↑</span>
                            <span>+{priceDiff?.toLocaleString()}₸</span>
                        </>
                    ) : priceDiff === 0 ? (
                        <>
                            <span className="text-green-500">=</span>
                            <span>Равные цены</span>
                        </>
                    ) : (
                        <>
                            <span className="text-green-500">↓</span>
                            <span>Дешевле на {Math.abs(priceDiff || 0).toLocaleString()}₸</span>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default CompetitorBadge;
