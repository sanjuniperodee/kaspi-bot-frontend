import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import AlertModal from '../components/AlertModal';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/auth.service';
import { Button, Card, Badge } from '../components/UIComponents';
import {
  EnvelopeIcon,
  IdentificationIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  BuildingStorefrontIcon,
  TagIcon
} from '@heroicons/react/24/outline';

interface Plan {
  id: number;
  name: string;
  description: string | null;
  shop_limit: number;
  product_limit: number;
  premium_support: boolean;
  display_name: string | null;
  display_description: string | null;
  features_text: string | null;
  price: number;
  is_active: boolean;
  card_color: string;
  accent_color: string;
  badge_color: string;
  is_popular: boolean;
}

interface DisplayPlan {
  id: string;
  name: string;
  price: string;
  priceMonthly: number;
  description: string;
  features: string[];
  color: string;
  popular: boolean;
  shop_limit?: number;
  product_limit?: number;
  premium_support?: boolean;
  card_color?: string;
  accent_color?: string;
  badge_color?: string;
  is_popular?: boolean;
}

interface SubscriptionSummary {
  user_id: number;
  plan: {
    id: number | null;
    name: string;
    display_name: string;
    shop_limit: number | null;
    product_limit: number | null;
    premium_support: boolean;
    card_color: string;
    accent_color: string;
    badge_color: string;
    is_popular: boolean;
  };
  subscription: {
    status: 'active' | 'expired' | 'cancelled';
    expires_at: string | null;
    notes: string | null;
  };
  usage: {
    accounts: {
      used: number;
      limit: number | null;
      remaining: number | null;
    };
    products: {
      used: number;
      limit: number | null;
      remaining: number | null;
    };
  };
}

const Settings = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [summary, setSummary] = useState<SubscriptionSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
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
    loadPlans();
    loadSummary();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await api.get('/plans');
      setPlans((response.data || []).filter((p: Plan) => p.is_active));
    } catch (error: any) {
      console.error('Error loading plans:', error);
      showAlert('Ошибка', 'Не удалось загрузить тарифные планы', 'error');
    } finally {
      setLoadingPlans(false);
    }
  };

  const loadSummary = async () => {
    try {
      setLoadingSummary(true);
      const response = await api.get('/users/subscription/summary');
      setSummary(response.data);
    } catch (error: any) {
      console.error('Error loading subscription summary:', error);
      showAlert('Ошибка', 'Не удалось загрузить информацию о подписке', 'error');
    } finally {
      setLoadingSummary(false);
    }
  };

  const currentPlan = summary?.plan?.name || user?.subscription_plan || 'free';



  // Map backend plans to display format
  const displayPlans: DisplayPlan[] = plans.map((plan: Plan) => {
    const roundedPrice = Math.round(plan.price || 0);
    return {
      id: plan.name,
      name: plan.display_name || plan.name,
      price: roundedPrice > 0 ? `${roundedPrice} ₸` : '0 ₸',
      priceMonthly: roundedPrice,
      description: plan.display_description || plan.description || '',
      features: plan.features_text ? plan.features_text.split('\n').filter((f: string) => f.trim()) : [],
      color: plan.accent_color || '#111827',
      popular: plan.is_popular,
      shop_limit: plan.shop_limit,
      product_limit: plan.product_limit,
      premium_support: plan.premium_support,
      card_color: plan.card_color,
      accent_color: plan.accent_color,
      badge_color: plan.badge_color,
      is_popular: plan.is_popular,
    };
  });

  const handleUpgrade = async (plan: string) => {
    setLoading(true);
    try {
      showAlert(
        'Информация',
        `Для активации тарифа "${displayPlans.find((p) => p.id === plan)?.name || 'выбранный план'}" обратитесь к администратору или используйте админ-панель.`,
        'info',
      );
    } catch (error) {
      console.error('Error upgrading subscription:', error);
      showAlert('Ошибка', 'Ошибка при обновлении подписки', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Настройки</h1>
          <p className="mt-1 text-sm text-gray-500">Управление подпиской и настройками аккаунта</p>
        </div>

        {/* Current Subscription Card */}
        <div className="relative overflow-hidden rounded-2xl shadow-card bg-gradient-to-br from-gray-900 to-gray-800 text-white p-8">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <p className="text-gray-300 text-sm font-medium uppercase tracking-wide">Текущая подписка</p>
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/20 backdrop-blur-sm text-white border border-white/10"
                >
                  {summary?.subscription.status === 'expired'
                    ? 'Истекла'
                    : summary?.subscription.status === 'cancelled'
                      ? 'Отключена'
                      : 'Активна'}
                </span>
              </div>
              <h2 className="text-4xl font-bold mb-2 tracking-tight">
                {summary?.plan?.display_name || displayPlans.find((p) => p.id === currentPlan)?.name || 'Бесплатный'}
              </h2>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-medium text-gray-200">
                  {displayPlans.find((p) => p.id === currentPlan)?.price || '0 ₸'}
                </p>
                {summary?.subscription.expires_at && (
                  <p className="text-gray-400 text-sm">
                    до {new Date(summary.subscription.expires_at).toLocaleDateString('ru-RU')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              {summary && (
                <>
                  <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10 min-w-[140px]">
                    <div className="flex items-center gap-2 text-gray-300 mb-1">
                      <BuildingStorefrontIcon className="w-4 h-4" />
                      <span className="text-xs font-medium">Магазинов</span>
                    </div>
                    <p className="text-xl font-bold">
                      {summary.usage.accounts.used} <span className="text-gray-400 text-sm font-normal">/ {summary.plan.shop_limit ?? '∞'}</span>
                    </p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10 min-w-[140px]">
                    <div className="flex items-center gap-2 text-gray-300 mb-1">
                      <TagIcon className="w-4 h-4" />
                      <span className="text-xs font-medium">Товаров</span>
                    </div>
                    <p className="text-xl font-bold">
                      {summary.usage.products.used} <span className="text-gray-400 text-sm font-normal">/ {summary.plan.product_limit ?? '∞'}</span>
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Account Info */}
        <Card title="Информация об аккаунте">
          <div className="divide-y divide-gray-100">
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <EnvelopeIcon className="w-5 h-5 text-gray-500" />
                </div>
                <span className="text-sm font-medium text-gray-600">Email</span>
              </div>
              <span className="text-sm font-semibold text-gray-900">{user?.email || 'Не указан'}</span>
            </div>
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <ShieldCheckIcon className="w-5 h-5 text-gray-500" />
                </div>
                <span className="text-sm font-medium text-gray-600">Роль</span>
              </div>
              <Badge variant={user?.role === 'admin' ? 'success' : 'neutral'}>
                {user?.role === 'admin' ? 'Администратор' : 'Пользователь'}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <IdentificationIcon className="w-5 h-5 text-gray-500" />
                </div>
                <span className="text-sm font-medium text-gray-600">ID пользователя</span>
              </div>
              <span className="text-sm font-mono text-gray-500 bg-gray-50 px-2 py-1 rounded">#{user?.id || 'N/A'}</span>
            </div>
          </div>
        </Card>

        {/* Subscription Plans */}
        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">Тарифные планы</h3>
          {(loadingPlans || loadingSummary) ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-system-blue"></div>
            </div>
          ) : displayPlans.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-gray-500">Тарифные планы не найдены.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayPlans.map((plan) => {
                const isCurrent = currentPlan === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col p-6 rounded-2xl transition-all duration-300 ${isCurrent
                      ? 'bg-white ring-2 ring-system-blue shadow-lg scale-[1.02]'
                      : 'bg-white border border-gray-200 hover:shadow-lg hover:-translate-y-1'
                      }`}
                  >
                    {plan.is_popular && !isCurrent && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <span className="bg-system-blue text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                          Популярный
                        </span>
                      </div>
                    )}

                    <div className="mb-6">
                      <h4 className="text-xl font-bold text-gray-900">{plan.name}</h4>
                      <p className="text-sm text-gray-500 mt-2 min-h-[40px]">{plan.description}</p>
                    </div>

                    <div className="mb-6">
                      <div className="flex items-baseline">
                        <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                        {plan.priceMonthly > 0 && (
                          <span className="text-gray-500 text-sm ml-1">/мес</span>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-3 mb-8 flex-1">
                      {plan.features.length > 0 ? plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <CheckCircleIcon className={`w-5 h-5 flex-shrink-0 ${isCurrent ? 'text-system-blue' : 'text-system-green'}`} />
                          <span className="text-sm text-gray-600">{feature}</span>
                        </li>
                      )) : (
                        <li className="text-sm text-gray-400 italic">Нет описания функций</li>
                      )}
                    </ul>

                    {isCurrent ? (
                      <Button
                        variant="secondary"
                        className="w-full justify-center cursor-default bg-gray-100 text-gray-600 hover:bg-gray-100"
                        disabled
                      >
                        Текущий план
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <Button
                          variant="primary"
                          className="w-full justify-center"
                          onClick={() => handleUpgrade(plan.id)}
                          disabled={loading}
                        >
                          Связаться с менеджером
                        </Button>
                        <a
                          href="https://wa.me/77000000000"
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-system-green bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                        >
                          <span className="mr-2">WhatsApp</span>
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
          <InformationCircleIcon className="w-5 h-5 text-system-blue flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-900">
            <strong>Примечание:</strong> Для активации платных тарифов обратитесь к администратору через админ-панель.
            Платежная система находится в разработке.
          </p>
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
    </Layout>
  );
};

export default Settings;
