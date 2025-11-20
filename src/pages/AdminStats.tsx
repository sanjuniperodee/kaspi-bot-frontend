import { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import AlertModal from '../components/AlertModal';
import api from '../services/auth.service';
import { Button, Card } from '../components/UIComponents';
import {
  UserIcon,
  BuildingStorefrontIcon,
  TagIcon,
  CurrencyDollarIcon,
  ArrowPathIcon,
  ChartBarIcon,
  BriefcaseIcon
} from '@heroicons/react/24/outline';

interface PlatformStats {
  total_users: number;
  total_admins: number;
  total_accounts: number;
  total_products: number;
  total_jobs: number;
  total_price_changes: number;
  users_by_plan: {
    free: number;
    basic: number;
    premium: number;
  };
}

const AdminStats = () => {
  const [platformStats, setPlatformStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [alertModal, setAlertModal] = useState<{
    show: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
  }>({
    show: false,
    title: '',
    message: '',
    type: 'info',
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setAlertModal({ show: true, title, message, type });
  };

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/admin/stats');
      setPlatformStats(response.data || null);
    } catch (error: any) {
      console.error('Error loading stats:', error);
      showAlert('Ошибка', error.response?.data?.message || 'Не удалось загрузить статистику', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-system-blue"></div>
        </div>
      </AdminLayout>
    );
  }

  if (!platformStats) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-gray-500">Статистика недоступна</p>
        </div>
      </AdminLayout>
    );
  }

  const totalUsers = platformStats.total_users;
  const freePercentage = totalUsers > 0 ? ((platformStats.users_by_plan.free / totalUsers) * 100).toFixed(1) : 0;
  const basicPercentage = totalUsers > 0 ? ((platformStats.users_by_plan.basic / totalUsers) * 100).toFixed(1) : 0;
  const premiumPercentage = totalUsers > 0 ? ((platformStats.users_by_plan.premium / totalUsers) * 100).toFixed(1) : 0;

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Статистика платформы</h1>
            <p className="mt-1 text-sm text-gray-500">Общая статистика по всей платформе</p>
          </div>
          <Button
            variant="secondary"
            icon={<ArrowPathIcon className="w-4 h-4" />}
            onClick={loadStats}
          >
            Обновить
          </Button>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20 group hover:scale-[1.02] transition-transform duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <UserIcon className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full backdrop-blur-sm">
                  Всего
                </span>
              </div>
              <p className="text-blue-100 text-sm font-medium uppercase tracking-wide">Пользователей</p>
              <p className="text-4xl font-bold mt-1 tracking-tight">{platformStats.total_users}</p>
              <p className="text-blue-100 text-xs mt-2 font-medium bg-blue-700/30 inline-block px-2 py-0.5 rounded">Админов: {platformStats.total_admins}</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg shadow-green-500/20 group hover:scale-[1.02] transition-transform duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <BuildingStorefrontIcon className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full backdrop-blur-sm">
                  Актив
                </span>
              </div>
              <p className="text-green-100 text-sm font-medium uppercase tracking-wide">Аккаунтов Kaspi</p>
              <p className="text-4xl font-bold mt-1 tracking-tight">{platformStats.total_accounts}</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/20 group hover:scale-[1.02] transition-transform duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <TagIcon className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full backdrop-blur-sm">
                  База
                </span>
              </div>
              <p className="text-purple-100 text-sm font-medium uppercase tracking-wide">Товаров</p>
              <p className="text-4xl font-bold mt-1 tracking-tight">{platformStats.total_products}</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/20 group hover:scale-[1.02] transition-transform duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <CurrencyDollarIcon className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full backdrop-blur-sm">
                  Действия
                </span>
              </div>
              <p className="text-orange-100 text-sm font-medium uppercase tracking-wide">Изменений цен</p>
              <p className="text-4xl font-bold mt-1 tracking-tight">{platformStats.total_price_changes}</p>
            </div>
          </div>
        </div>

        {/* Subscription Plans Distribution */}
        <Card title="Распределение по подпискам" className="overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Бесплатный</h3>
                <span className="text-2xl font-bold text-gray-600">{platformStats.users_by_plan.free}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 mb-3 overflow-hidden">
                <div
                  className="bg-gray-600 h-full rounded-full transition-all duration-1000 ease-out relative"
                  style={{ width: `${freePercentage}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div>
                </div>
              </div>
              <p className="text-xs font-medium text-gray-500">{freePercentage}% от всех пользователей</p>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-6 border border-blue-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-blue-900">Базовый</h3>
                <span className="text-2xl font-bold text-blue-600">{platformStats.users_by_plan.basic}</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2.5 mb-3 overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-1000 ease-out relative"
                  style={{ width: `${basicPercentage}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div>
                </div>
              </div>
              <p className="text-xs font-medium text-blue-600">{basicPercentage}% от всех пользователей</p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-6 border border-purple-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-purple-900">Премиум</h3>
                <span className="text-2xl font-bold text-purple-600">{platformStats.users_by_plan.premium}</span>
              </div>
              <div className="w-full bg-purple-200 rounded-full h-2.5 mb-3 overflow-hidden">
                <div
                  className="bg-purple-500 h-full rounded-full transition-all duration-1000 ease-out relative"
                  style={{ width: `${premiumPercentage}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div>
                </div>
              </div>
              <p className="text-xs font-medium text-purple-600">{premiumPercentage}% от всех пользователей</p>
            </div>
          </div>
        </Card>

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Активность">
            <div className="mb-6 flex items-center gap-2 text-gray-500">
              <BriefcaseIcon className="w-5 h-5" />
              <span className="text-xs font-medium uppercase tracking-wide">Обзор выполнения задач</span>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                <span className="text-sm font-medium text-gray-600">Всего задач выполнено</span>
                <span className="text-xl font-bold text-gray-900 font-mono">{platformStats.total_jobs.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                <span className="text-sm font-medium text-gray-600">Среднее задач на пользователя</span>
                <span className="text-xl font-bold text-gray-900 font-mono">
                  {platformStats.total_users > 0
                    ? Math.round(platformStats.total_jobs / platformStats.total_users).toLocaleString()
                    : 0}
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                <span className="text-sm font-medium text-gray-600">Среднее товаров на аккаунт</span>
                <span className="text-xl font-bold text-gray-900 font-mono">
                  {platformStats.total_accounts > 0
                    ? Math.round(platformStats.total_products / platformStats.total_accounts).toLocaleString()
                    : 0}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Показатели">
            <div className="mb-6 flex items-center gap-2 text-gray-500">
              <ChartBarIcon className="w-5 h-5" />
              <span className="text-xs font-medium uppercase tracking-wide">Ключевые метрики эффективности</span>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                <span className="text-sm font-medium text-gray-600">Среднее изменений на товар</span>
                <span className="text-xl font-bold text-gray-900 font-mono">
                  {platformStats.total_products > 0
                    ? (platformStats.total_price_changes / platformStats.total_products).toFixed(2)
                    : 0}
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                <span className="text-sm font-medium text-gray-600">Аккаунтов на пользователя</span>
                <span className="text-xl font-bold text-gray-900 font-mono">
                  {platformStats.total_users > 0
                    ? (platformStats.total_accounts / platformStats.total_users).toFixed(2)
                    : 0}
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                <span className="text-sm font-medium text-gray-600">Товаров на пользователя</span>
                <span className="text-xl font-bold text-gray-900 font-mono">
                  {platformStats.total_users > 0
                    ? Math.round(platformStats.total_products / platformStats.total_users).toLocaleString()
                    : 0}
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Alert Modal */}
        <AlertModal
          show={alertModal.show}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type}
          onClose={() => setAlertModal({ ...alertModal, show: false })}
        />
      </div>
    </AdminLayout>
  );
};

export default AdminStats;
