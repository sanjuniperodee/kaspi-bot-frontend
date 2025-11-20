import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Card } from '../components/UIComponents';
import api from '../services/auth.service';
import PriceTimelineChart from '../components/PriceTimelineChart';
import EffectivenessMetricsChart from '../components/EffectivenessMetricsChart';
import {
    ArrowTrendingUpIcon,
    ArrowTrendingDownIcon,
    ClockIcon,
    ChartBarIcon,
} from '@heroicons/react/24/outline';

interface PriceChange {
    id: number;
    kaspi_product_id: number;
    old_price: number;
    new_price: number;
    price_difference: number;
    percentage_change: number;
    reason: string;
    competitor_price: number | null;
    competitor_place: number | null;
    changed_by: { id: number; name: string } | null;
    created_at: string;
    product: {
        id: number;
        title: string;
        sku: string;
    };
}

interface Statistics {
    totalChanges: number;
    manualChanges: number;
    autoChanges: number;
    averageChange: number;
    totalIncrease: number;
    totalDecrease: number;
}

interface TimelineData {
    date: string;
    totalChanges: number;
    averagePriceChange: number;
    increases: number;
    decreases: number;
    manualChanges: number;
    autoChanges: number;
}

interface EffectivenessMetrics {
    totalPriceChanges: number;
    changesWithPlaceData: number;
    positionImproved: number;
    positionWorsened: number;
    positionUnchanged: number;
    averagePositionChange: number;
    effectivenessRate: number;
    changesByReason: Record<string, number>;
    averagePriceChangeByReason: Record<string, number>;
}

const PriceHistory = () => {
    const [changes, setChanges] = useState<PriceChange[]>([]);
    const [statistics, setStatistics] = useState<Statistics | null>(null);
    const [timelineData, setTimelineData] = useState<TimelineData[]>([]);
    const [effectivenessData, setEffectivenessData] = useState<EffectivenessMetrics | null>(null);
    const [loading, setLoading] = useState(true);
    const [chartsLoading, setChartsLoading] = useState(true);
    const [days, setDays] = useState(30);
    const [activeTab, setActiveTab] = useState<'table' | 'timeline' | 'effectiveness'>('table');

    useEffect(() => {
        loadData();
    }, [days]);

    const loadData = async () => {
        try {
            setLoading(true);
            setChartsLoading(true);

            const [changesResponse, statsResponse, timelineResponse, effectivenessResponse] = await Promise.all([
                api.get(`/price-changes/recent?limit=100`).catch(() => ({ data: [] })),
                api.get(`/price-changes/statistics?days=${days}`).catch(() => ({ data: null })),
                api.get(`/price-changes/timeline?days=${days}`).catch(() => ({ data: [] })),
                api.get(`/price-changes/effectiveness?days=${days}`).catch(() => ({ data: null })),
            ]);

            setChanges(changesResponse.data || []);
            setStatistics(statsResponse.data || null);
            setTimelineData(Array.isArray(timelineResponse.data) ? timelineResponse.data : []);
            setEffectivenessData(effectivenessResponse.data || null);
        } catch (error) {
            console.error('Error loading price changes:', error);
            // Set empty data on error
            setChanges([]);
            setStatistics(null);
            setTimelineData([]);
            setEffectivenessData(null);
        } finally {
            setLoading(false);
            setChartsLoading(false);
        }
    };

    const getReasonText = (reason: string) => {
        const reasons: Record<string, string> = {
            manual: 'Вручную',
            auto_competitor: 'Авто (конкурент)',
            auto_scheduled: 'Авто (расписание)',
            bulk_update: 'Массовое обновление',
            system: 'Система',
        };
        return reasons[reason] || reason;
    };

    const getReasonBadge = (reason: string) => {
        const styles: Record<string, string> = {
            manual: 'bg-blue-100 text-blue-800',
            auto_competitor: 'bg-green-100 text-green-800',
            auto_scheduled: 'bg-purple-100 text-purple-800',
            bulk_update: 'bg-orange-100 text-orange-800',
            system: 'bg-gray-100 text-gray-800',
        };
        return styles[reason] || styles.manual;
    };

    return (
        <Layout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">История изменений цен</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Отслеживайте все изменения цен на ваши товары
                        </p>
                    </div>

                    <div className="flex items-center gap-4">
                        <select
                            value={days}
                            onChange={(e) => setDays(parseInt(e.target.value))}
                            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue"
                        >
                            <option value={7}>7 дней</option>
                            <option value={30}>30 дней</option>
                            <option value={90}>90 дней</option>
                        </select>
                    </div>
                </div>

                {/* Tabs */}
                <div className="border-b border-system-separator">
                    <nav className="-mb-px flex space-x-1">
                        <button
                            onClick={() => setActiveTab('table')}
                            className={`py-3.5 px-4 border-b-2 font-semibold text-sm rounded-t-xl transition-all duration-200 ${
                                activeTab === 'table'
                                    ? 'border-system-blue text-system-blue bg-system-background-secondary'
                                    : 'border-transparent text-system-secondary hover:text-system-label hover:bg-system-background-secondary/50'
                            }`}
                            style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
                        >
                            Таблица
                        </button>
                        <button
                            onClick={() => setActiveTab('timeline')}
                            className={`py-3.5 px-4 border-b-2 font-semibold text-sm rounded-t-xl transition-all duration-200 flex items-center gap-2 ${
                                activeTab === 'timeline'
                                    ? 'border-system-blue text-system-blue bg-system-background-secondary'
                                    : 'border-transparent text-system-secondary hover:text-system-label hover:bg-system-background-secondary/50'
                            }`}
                            style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
                        >
                            <ChartBarIcon className="w-4 h-4" />
                            Timeline
                        </button>
                        <button
                            onClick={() => setActiveTab('effectiveness')}
                            className={`py-3.5 px-4 border-b-2 font-semibold text-sm rounded-t-xl transition-all duration-200 flex items-center gap-2 ${
                                activeTab === 'effectiveness'
                                    ? 'border-system-blue text-system-blue bg-system-background-secondary'
                                    : 'border-transparent text-system-secondary hover:text-system-label hover:bg-system-background-secondary/50'
                            }`}
                            style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
                        >
                            <ChartBarIcon className="w-4 h-4" />
                            Эффективность
                        </button>
                    </nav>
                </div>

                {/* Statistics Cards */}
                {statistics && (
                    <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                        <Card className="p-4">
                            <p className="text-xs font-medium text-gray-500 uppercase">Всего изменений</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">{statistics.totalChanges}</p>
                        </Card>
                        <Card className="p-4">
                            <p className="text-xs font-medium text-gray-500 uppercase">Вручную</p>
                            <p className="text-2xl font-bold text-blue-700 mt-1">{statistics.manualChanges}</p>
                        </Card>
                        <Card className="p-4">
                            <p className="text-xs font-medium text-gray-500 uppercase">Авто</p>
                            <p className="text-2xl font-bold text-green-700 mt-1">{statistics.autoChanges}</p>
                        </Card>
                        <Card className="p-4">
                            <p className="text-xs font-medium text-gray-500 uppercase">Средн. изм.</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">
                                {Math.round(statistics.averageChange)} ₸
                            </p>
                        </Card>
                        <Card className="p-4">
                            <p className="text-xs font-medium text-gray-500 uppercase">Повышений</p>
                            <p className="text-2xl font-bold text-red-700 mt-1">{statistics.totalIncrease}</p>
                        </Card>
                        <Card className="p-4">
                            <p className="text-xs font-medium text-gray-500 uppercase">Понижений</p>
                            <p className="text-2xl font-bold text-green-700 mt-1">{statistics.totalDecrease}</p>
                        </Card>
                    </div>
                )}

                {/* Content based on active tab */}
                {activeTab === 'table' && (
                    <Card>
                    <div className="overflow-x-auto">
                        {loading ? (
                            <div className="p-12 text-center text-gray-500">Загрузка...</div>
                        ) : changes.length === 0 ? (
                            <div className="p-12 text-center text-gray-500">Нет данных за выбранный период</div>
                        ) : (
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Товар</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Стара цена</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Новая цена</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Изменение</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Причина</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Дата</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {changes.map((change) => (
                                        <tr key={change.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900 max-w-xs truncate">
                                                    {change.product?.title || 'Unknown'}
                                                </div>
                                                <div className="text-xs text-gray-500">{change.product?.sku}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-semibold text-gray-700">
                                                    {Math.round(change.old_price).toLocaleString('ru-RU')} ₸
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-semibold text-gray-900">
                                                    {Math.round(change.new_price).toLocaleString('ru-RU')} ₸
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-1">
                                                    {change.price_difference > 0 ? (
                                                        <ArrowTrendingUpIcon className="w-4 h-4 text-red-500" />
                                                    ) : (
                                                        <ArrowTrendingDownIcon className="w-4 h-4 text-green-500" />
                                                    )}
                                                    <span className={`text-sm font-semibold ${change.price_difference > 0 ? 'text-red-700' : 'text-green-700'
                                                        }`}>
                                                        {change.price_difference > 0 ? '+' : ''}
                                                        {Math.round(change.price_difference)} ₸
                                                    </span>
                                                    <span className="text-xs text-gray-500 ml-1">
                                                        ({change.percentage_change > 0 ? '+' : ''}{change.percentage_change.toFixed(1)}%)
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getReasonBadge(change.reason)}`}>
                                                    {getReasonText(change.reason)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-1 text-sm text-gray-600">
                                                    <ClockIcon className="w-4 h-4" />
                                                    {new Date(change.created_at).toLocaleDateString('ru-RU', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </Card>
                )}

                {activeTab === 'timeline' && (
                    <Card className="p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">Timeline изменений цен</h2>
                        <PriceTimelineChart data={timelineData} loading={chartsLoading} />
                    </Card>
                )}

                {activeTab === 'effectiveness' && effectivenessData && (
                    <Card className="p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">Метрики эффективности</h2>
                        <EffectivenessMetricsChart data={effectivenessData} loading={chartsLoading} />
                    </Card>
                )}
            </div >
        </Layout >
    );
};

export default PriceHistory;
