import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Card } from '../components/UIComponents';
import api from '../services/auth.service';
import {
    ChartBarIcon,
    TrophyIcon,
    ExclamationTriangleIcon,
    EyeSlashIcon,
} from '@heroicons/react/24/outline';

interface MonitoringStats {
    totalProducts: number;
    monitoredProducts: number;
    firstPlace: number;
    losing: number;
    noCompetitors: number;
    competitorDistribution: Record<string, number>;
}

const MonitoringDashboard = () => {
    const [stats, setStats] = useState<MonitoringStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            setLoading(true);
            const response = await api.get('/kaspi-products/monitoring-stats');
            setStats(response.data);
        } catch (error) {
            console.error('Error loading monitoring stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading || !stats) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <div className="text-gray-500">Загрузка...</div>
                </div>
            </Layout>
        );
    }

    const winRate = stats.monitoredProducts > 0
        ? ((stats.firstPlace / stats.monitoredProducts) * 100).toFixed(1)
        : '0.0';

    return (
        <Layout>
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Мониторинг конкурентов</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Обзор позиций ваших товаров относительно конкурентов
                    </p>
                </div>

                {/* Overview Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <Card className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-gray-500 uppercase">Всего товаров</p>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalProducts}</p>
                            </div>
                            <ChartBarIcon className="w-10 h-10 text-gray-400" />
                        </div>
                    </Card>

                    <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-blue-700 uppercase">Мониторинг</p>
                                <p className="text-3xl font-bold text-blue-900 mt-2">{stats.monitoredProducts}</p>
                            </div>
                            <EyeSlashIcon className="w-10 h-10 text-blue-400" />
                        </div>
                    </Card>

                    <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100/50 border-green-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-green-700 uppercase">1-е место</p>
                                <p className="text-3xl font-bold text-green-900 mt-2">{stats.firstPlace}</p>
                                <p className="text-xs text-green-600 mt-1">{winRate}% товаров</p>
                            </div>
                            <TrophyIcon className="w-10 h-10 text-green-400" />
                        </div>
                    </Card>

                    <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100/50 border-orange-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-orange-700 uppercase">Проигрываем</p>
                                <p className="text-3xl font-bold text-orange-900 mt-2">{stats.losing}</p>
                            </div>
                            <ExclamationTriangleIcon className="w-10 h-10 text-orange-400" />
                        </div>
                    </Card>

                    <Card className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-gray-500 uppercase">Нет данных</p>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.noCompetitors}</p>
                            </div>
                            <EyeSlashIcon className="w-10 h-10 text-gray-400" />
                        </div>
                    </Card>
                </div>

                {/* Competitor Distribution */}
                {Object.keys(stats.competitorDistribution).length > 0 && (
                    <Card className="p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">
                            Топ конкурентов (где мы не на 1-м месте)
                        </h2>
                        <div className="space-y-3">
                            {Object.entries(stats.competitorDistribution)
                                .sort(([, a], [, b]) => b - a)
                                .map(([merchant, count]) => {
                                    const percentage = stats.losing > 0
                                        ? ((count / stats.losing) * 100).toFixed(1)
                                        : '0.0';
                                    return (
                                        <div key={merchant} className="flex items-center justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-sm font-medium text-gray-900">{merchant}</span>
                                                    <span className="text-sm text-gray-600">
                                                        {count} товаров ({percentage}%)
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full transition-all duration-300"
                                                        style={{ width: `${percentage}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </Card>
                )}

                {/* Recommendations */}
                <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-3">💡 Рекомендации</h2>
                    <ul className="space-y-2 text-sm text-gray-700">
                        {stats.losing > 0 && (
                            <li className="flex items-start gap-2">
                                <span className="text-orange-500 mt-0.5">•</span>
                                <span>
                                    У вас {stats.losing} товаров не на первом месте. Проверьте цены конкурентов и рассмотрите корректировку.
                                </span>
                            </li>
                        )}
                        {stats.noCompetitors > 0 && (
                            <li className="flex items-start gap-2">
                                <span className="text-blue-500 mt-0.5">•</span>
                                <span>
                                    {stats.noCompetitors} товаров без данных о конкурентах. Убедитесь, что у них указана ссылка на магазин Kaspi.
                                </span>
                            </li>
                        )}
                        {stats.firstPlace > 0 && (
                            <li className="flex items-start gap-2">
                                <span className="text-green-500 mt-0.5">•</span>
                                <span>
                                    Отличная работа! {stats.firstPlace} товаров на первом месте ({winRate}%).
                                </span>
                            </li>
                        )}
                    </ul>
                </Card>
            </div>
        </Layout>
    );
};

export default MonitoringDashboard;
