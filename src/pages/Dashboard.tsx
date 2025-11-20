import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../services/auth.service';
import { Card, Badge } from '../components/UIComponents';

interface DashboardStats {
  products: number;
  accounts: number;
  jobs: number;
  activeProducts: number;
  orders: number;
  recentJobs: any[];
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    products: 0,
    accounts: 0,
    jobs: 0,
    activeProducts: 0,
    orders: 0,
    recentJobs: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      try {
        const [productsRes, accountsRes, jobsRes, ordersRes] = await Promise.all([
          api.get('/kaspi-products?page=1&pageSize=1').catch(() => ({ data: { total: 0, data: [] } })),
          api.get('/kaspi-accounts?page=1&pageSize=999999').catch(() => ({ data: { total: 0, data: [] } })),
          api.get('/kaspi-jobs/history?page=1&pageSize=999999').catch(() => ({ data: { total: 0, data: [] } })),
          api.get('/orders?page=1&pageSize=1').catch(() => ({ data: { total: 0, data: [] } })),
        ]);

        // Handle paginated responses
        const productsData = productsRes.data || {};
        const accountsData = accountsRes.data || {};
        const jobsData = jobsRes.data || {};
        const ordersData = ordersRes.data || {};

        const products = Array.isArray(productsData) ? productsData : (productsData.data || []);
        const accounts = Array.isArray(accountsData) ? accountsData : (accountsData.data || []);
        const jobs = Array.isArray(jobsData) ? jobsData : (jobsData.data || []);
        const orders = Array.isArray(ordersData) ? ordersData : (ordersData.data || []);

        // Get total counts from paginated response or array length
        const productsTotal = productsData.total !== undefined ? productsData.total : products.length;
        const accountsTotal = accountsData.total !== undefined ? accountsData.total : accounts.length;
        const jobsTotal = jobsData.total !== undefined ? jobsData.total : jobs.length;
        const ordersTotal = ordersData.total !== undefined ? ordersData.total : orders.length;

        // For active products, we need to fetch all products or use a separate endpoint
        // For now, let's fetch all products to count active ones
        let activeProducts = 0;
        try {
          const allProductsRes = await api.get('/kaspi-products?page=1&pageSize=999999');
          const allProductsData = allProductsRes.data || {};
          const allProducts = Array.isArray(allProductsData) ? allProductsData : (allProductsData.data || []);
          activeProducts = allProducts.filter((p: any) => p.is_active !== false).length;
        } catch (err) {
          console.error('Error loading all products for active count:', err);
        }

        setStats({
          products: productsTotal,
          accounts: accountsTotal,
          jobs: jobsTotal,
          activeProducts,
          orders: ordersTotal,
          recentJobs: jobs.slice(0, 5),
        });
      } catch (error) {
        console.error('Error loading stats:', error);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const statCards = [
    {
      title: 'Kaspi Аккаунты',
      value: stats.accounts,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      color: 'blue',
      link: '/accounts',
      gradient: 'from-system-blue to-blue-600',
    },
    {
      title: 'Всего товаров',
      value: stats.products,
      subtitle: `${stats.activeProducts} активных`,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      color: 'green',
      link: '/products',
      gradient: 'from-system-green to-green-600',
    },
    {
      title: 'Выполнено задач',
      value: stats.jobs,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'purple',
      link: '/jobs',
      gradient: 'from-system-purple to-purple-600',
    },
    {
      title: 'Заказы',
      value: stats.orders,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      color: 'orange',
      link: '/orders',
      gradient: 'from-system-orange to-orange-600',
    },
  ];

  const quickActions = [
    {
      title: 'Добавить Kaspi аккаунт',
      description: 'Подключите ваш аккаунт Kaspi для автоматизации',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
      ),
      link: '/accounts',
      color: 'blue',
    },
    {
      title: 'Синхронизировать товары',
      description: 'Обновите список товаров и цены с Kaspi',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      ),
      link: '/products',
      color: 'green',
    },
    {
      title: 'Изменить цены',
      description: 'Запустите задачу изменения цен вручную',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      link: '/jobs',
      color: 'purple',
    },
  ];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-system-blue rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Загрузка данных...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">Дашборд</h1>
        <p className="text-gray-500">Обзор вашей платформы Kaspi Bot</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, index) => (
          <Link
            key={index}
            to={card.link}
            className="group relative bg-white/60 backdrop-blur-xl rounded-2xl shadow-sm border border-white/20 p-6 hover:shadow-md hover:scale-[1.02] transition-all duration-300 overflow-hidden"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${card.gradient} opacity-[0.03] group-hover:opacity-[0.08] transition-opacity rounded-bl-full`}></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl transition-colors ${card.color === 'blue' ? 'bg-blue-50 group-hover:bg-blue-100' :
                    card.color === 'green' ? 'bg-green-50 group-hover:bg-green-100' :
                      card.color === 'purple' ? 'bg-purple-50 group-hover:bg-purple-100' :
                        'bg-orange-50 group-hover:bg-orange-100'
                  }`}>
                  <div className={
                    card.color === 'blue' ? 'text-system-blue' :
                      card.color === 'green' ? 'text-system-green' :
                        card.color === 'purple' ? 'text-system-purple' :
                          'text-system-orange'
                  }>
                    {card.icon}
                  </div>
                </div>
                <svg className="w-5 h-5 text-gray-300 group-hover:text-gray-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900 mb-1 tracking-tight">{card.value}</p>
                {card.subtitle && (
                  <p className="text-xs text-gray-400">{card.subtitle}</p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-2">
          <Card title="Быстрые действия" className="h-full glass-card">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {quickActions.map((action, index) => (
                <Link
                  key={index}
                  to={action.link}
                  className={`group p-5 border border-gray-100 rounded-xl transition-all duration-200 hover:shadow-md bg-white/50 hover:bg-white ${action.color === 'blue'
                      ? 'hover:border-blue-100'
                      : action.color === 'green'
                        ? 'hover:border-green-100'
                        : 'hover:border-purple-100'
                    }`}
                >
                  <div className={`inline-flex p-3 rounded-xl mb-3 transition-colors ${action.color === 'blue'
                      ? 'bg-blue-50 text-system-blue group-hover:bg-blue-100'
                      : action.color === 'green'
                        ? 'bg-green-50 text-system-green group-hover:bg-green-100'
                        : 'bg-purple-50 text-system-purple group-hover:bg-purple-100'
                    }`}>
                    {action.icon}
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-gray-700 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{action.description}</p>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Recent Activity */}
        <div>
          <Card title="Последние задачи" className="h-full glass-card" action={
            stats.recentJobs.length > 0 && (
              <Link to="/jobs" className="text-sm font-medium text-system-blue hover:text-blue-600 transition-colors">
                Все задачи
              </Link>
            )
          }>
            {stats.recentJobs.length > 0 ? (
              <div className="space-y-3">
                {stats.recentJobs.map((job: any, index: number) => (
                  <Link
                    key={index}
                    to="/jobs"
                    className="block p-3 rounded-xl hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100 group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900 group-hover:text-system-blue transition-colors">
                        {job.type === 'get-prices' ? 'Получение цен' : 'Изменение цен'}
                      </span>
                      <Badge variant={
                        job.status === 'completed' ? 'success' :
                          job.status === 'failed' ? 'error' : 'warning'
                      }>
                        {job.status === 'completed' ? 'Завершено' : job.status === 'failed' ? 'Ошибка' : 'В процессе'}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-400">
                      {job.created_at ? new Date(job.created_at).toLocaleString('ru-RU') : ''}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-50 mb-3">
                  <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <p className="text-sm text-gray-500">Нет выполненных задач</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
