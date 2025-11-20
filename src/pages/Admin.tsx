import { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import api from '../services/auth.service';
import { Button, Card, Badge, Input } from '../components/UIComponents';
import {
  TagIcon,
  ClipboardDocumentListIcon,
  CurrencyDollarIcon,
  TrashIcon,
  EllipsisHorizontalIcon,
  XCircleIcon,
  ClockIcon,
  ArrowPathIcon,
  UserIcon,
  BuildingStorefrontIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

interface Plan {
  id: number;
  name: string;
  display_name: string | null;
  shop_limit: number;
  product_limit: number;
  premium_support: boolean;
  card_color?: string;
  accent_color?: string;
  badge_color?: string;
  is_popular?: boolean;
}

interface UserStats {
  id: number;
  email: string;
  role: string;
  subscription_plan: string;
  plan_id: number | null;
  plan: Plan | null;
  subscription_expires_at: string | null;
  subscription_status: string;
  subscription_notes: string | null;
  created_at: string;
  stats: {
    accounts: number;
    products: number;
    jobs: number;
    price_changes: number;
  };
}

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

const Admin = () => {
  const [users, setUsers] = useState<UserStats[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserStats[]>([]);
  const [platformStats, setPlatformStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingRole, setUpdatingRole] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterPlan, setFilterPlan] = useState<string>('all');
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [subscriptionFormData, setSubscriptionFormData] = useState({
    plan_id: 0,
    duration_days: 30,
    notes: '',
  });
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserStats | null>(null);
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
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>({
    show: false,
    title: '',
    message: '',
    onConfirm: () => { },
    type: 'danger',
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setAlertModal({ show: true, title, message, type });
  };

  useEffect(() => {
    loadData();
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await api.get('/plans');
      setPlans(response.data || []);
    } catch (error: any) {
      console.error('Error loading plans:', error);
    }
  };

  useEffect(() => {
    filterUsers();
  }, [users, searchQuery, filterRole, filterPlan]);

  const filterUsers = () => {
    let filtered = [...users];

    if (searchQuery) {
      filtered = filtered.filter((user) =>
        user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterRole !== 'all') {
      filtered = filtered.filter((user) => user.role === filterRole);
    }

    if (filterPlan !== 'all') {
      filtered = filtered.filter((user) => user.subscription_plan === filterPlan);
    }

    setFilteredUsers(filtered);
  };

  const loadData = async () => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/stats'),
      ]);
      setUsers(usersRes.data || []);
      setPlatformStats(statsRes.data || null);
    } catch (error) {
      console.error('Error loading admin data:', error);
      showAlert('Ошибка', 'Не удалось загрузить данные', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadUserDetails = async (userId: number) => {
    try {
      const response = await api.get(`/admin/users/${userId}`);
      setUserDetails(response.data);
      setShowUserDetails(true);
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Не удалось загрузить детали пользователя', 'error');
    }
  };

  const handleAssignSubscription = (user: UserStats) => {
    if (!plans.length) {
      showAlert('Ошибка', 'Сначала создайте хотя бы один тарифный план', 'error');
      return;
    }
    setSelectedUser(user);
    setSubscriptionFormData({
      plan_id: user.plan_id || plans[0].id,
      duration_days: 30,
      notes: user.subscription_notes || '',
    });
    setShowSubscriptionModal(true);
  };

  const handleSaveSubscription = async () => {
    if (!selectedUser) return;
    try {
      await api.put(`/admin/users/${selectedUser.id}/subscription/assign`, subscriptionFormData);
      await loadData();
      showAlert('Успешно', 'Подписка назначена', 'success');
      setShowSubscriptionModal(false);
      setSelectedUser(null);
    } catch (error: any) {
      console.error('Error assigning subscription:', error);
      showAlert('Ошибка', error.response?.data?.message || error.message, 'error');
    }
  };

  const handleExtendSubscription = async (userId: number, days: number) => {
    try {
      await api.put(`/admin/users/${userId}/subscription/extend`, { duration_days: days });
      await loadData();
      showAlert('Успешно', `Подписка продлена на ${days} дней`, 'success');
    } catch (error: any) {
      console.error('Error extending subscription:', error);
      showAlert('Ошибка', error.response?.data?.message || error.message, 'error');
    }
  };

  const handleUpdateRole = async (userId: number, role: 'user' | 'admin') => {
    setUpdatingRole(userId);
    try {
      await api.put(`/admin/users/${userId}/role`, { role });
      await loadData();
      showAlert('Успешно', 'Роль успешно обновлена', 'success');
    } catch (error: any) {
      console.error('Error updating role:', error);
      showAlert('Ошибка', error.response?.data?.message || error.message, 'error');
    } finally {
      setUpdatingRole(null);
    }
  };

  const handleDeleteUser = (user: UserStats) => {
    setConfirmModal({
      show: true,
      title: 'Удалить пользователя?',
      message: `Вы уверены, что хотите удалить пользователя ${user.email}? Это действие нельзя отменить. Все данные пользователя будут удалены.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/admin/users/${user.id}`);
          await loadData();
          showAlert('Успешно', 'Пользователь удален', 'success');
        } catch (error: any) {
          showAlert('Ошибка', error.response?.data?.message || 'Не удалось удалить пользователя', 'error');
        } finally {
          setConfirmModal({ ...confirmModal, show: false });
        }
      },
    });
  };

  const getPlanName = (plan: string) => {
    const names: { [key: string]: string } = {
      free: 'Бесплатный',
      basic: 'Базовый',
      premium: 'Премиум',
    };
    return names[plan] || plan;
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

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Админ-панель</h1>
            <p className="mt-1 text-sm text-gray-500">Управление пользователями и подписками</p>
          </div>
          <Button
            variant="secondary"
            icon={<ArrowPathIcon className="w-4 h-4" />}
            onClick={loadData}
          >
            Обновить
          </Button>
        </div>

        {/* Platform Stats */}
        {platformStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-blue-500/10 rounded-full blur-xl"></div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Пользователей</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{platformStats.total_users}</p>
                  <p className="text-xs text-gray-400 mt-1">Админов: {platformStats.total_admins}</p>
                </div>
                <div className="p-2 bg-blue-50 rounded-lg">
                  <UserIcon className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </Card>
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-green-500/10 rounded-full blur-xl"></div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Аккаунтов</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{platformStats.total_accounts}</p>
                </div>
                <div className="p-2 bg-green-50 rounded-lg">
                  <BuildingStorefrontIcon className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </Card>
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-purple-500/10 rounded-full blur-xl"></div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Товаров</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{platformStats.total_products}</p>
                </div>
                <div className="p-2 bg-purple-50 rounded-lg">
                  <TagIcon className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </Card>
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-orange-500/10 rounded-full blur-xl"></div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Изменений цен</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{platformStats.total_price_changes}</p>
                </div>
                <div className="p-2 bg-orange-50 rounded-lg">
                  <CurrencyDollarIcon className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Filters and Search */}
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Поиск</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Поиск по email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all bg-gray-50/50 focus:bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Роль</label>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all bg-gray-50/50 focus:bg-white appearance-none"
              >
                <option value="all">Все</option>
                <option value="user">Пользователь</option>
                <option value="admin">Администратор</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Подписка</label>
              <select
                value={filterPlan}
                onChange={(e) => setFilterPlan(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all bg-gray-50/50 focus:bg-white appearance-none"
              >
                <option value="all">Все</option>
                <option value="free">Бесплатный</option>
                <option value="basic">Базовый</option>
                <option value="premium">Премиум</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Users Table */}
        <Card className="overflow-hidden !p-0">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h2 className="text-lg font-semibold text-gray-900">Пользователи <span className="text-gray-400 font-normal text-sm ml-1">{filteredUsers.length}</span></h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Роль</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Подписка</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Срок действия</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статистика</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-gray-500 font-medium text-xs mr-3">
                          {user.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{user.email}</div>
                          <div className="text-xs text-gray-500">
                            {new Date(user.created_at).toLocaleDateString('ru-RU')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={user.role}
                        onChange={(e) => handleUpdateRole(user.id, e.target.value as 'user' | 'admin')}
                        disabled={updatingRole === user.id}
                        className={`text-xs font-medium rounded-lg px-2 py-1 border-0 ring-1 ring-inset focus:ring-2 focus:ring-system-blue cursor-pointer ${user.role === 'admin'
                          ? 'bg-red-50 text-red-700 ring-red-600/20'
                          : 'bg-gray-50 text-gray-700 ring-gray-500/20'
                          }`}
                      >
                        <option value="user">Пользователь</option>
                        <option value="admin">Администратор</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <Badge variant={
                          user.subscription_plan === 'premium' ? 'purple' :
                            user.subscription_plan === 'basic' ? 'blue' :
                              'neutral'
                        }>
                          {user.plan?.display_name || getPlanName(user.subscription_plan)}
                        </Badge>
                        {user.plan?.premium_support && (
                          <span className="text-[10px] text-purple-600 font-medium px-1.5 py-0.5 bg-purple-50 rounded-md">
                            Premium Support
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col space-y-1">
                        {user.subscription_expires_at ? (
                          <>
                            <span className={`text-xs font-medium ${new Date(user.subscription_expires_at) < new Date()
                              ? 'text-red-600'
                              : new Date(user.subscription_expires_at) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                                ? 'text-orange-600'
                                : 'text-gray-900'
                              }`}>
                              {new Date(user.subscription_expires_at).toLocaleDateString('ru-RU')}
                            </span>
                            <span className={`text-[10px] uppercase tracking-wide font-semibold ${user.subscription_status === 'active' ? 'text-green-600' :
                              user.subscription_status === 'expired' ? 'text-red-600' :
                                'text-gray-500'
                              }`}>
                              {user.subscription_status === 'active' ? 'Активна' :
                                user.subscription_status === 'expired' ? 'Истекла' :
                                  'Отменена'}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">Бессрочно</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-3 text-xs text-gray-500">
                        <div className="flex flex-col items-center" title="Аккаунты">
                          <BuildingStorefrontIcon className="w-4 h-4 mb-0.5" />
                          <span>{user.stats.accounts}</span>
                        </div>
                        <div className="flex flex-col items-center" title="Товары">
                          <TagIcon className="w-4 h-4 mb-0.5" />
                          <span>{user.stats.products}</span>
                        </div>
                        <div className="flex flex-col items-center" title="Задачи">
                          <ClipboardDocumentListIcon className="w-4 h-4 mb-0.5" />
                          <span>{user.stats.jobs}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleAssignSubscription(user)}
                          className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Назначить подписку"
                        >
                          <CurrencyDollarIcon className="w-5 h-5" />
                        </button>
                        {user.subscription_expires_at && (
                          <button
                            onClick={() => handleExtendSubscription(user.id, 30)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Продлить на 30 дней"
                          >
                            <ClockIcon className="w-5 h-5" />
                          </button>
                        )}
                        <button
                          onClick={() => loadUserDetails(user.id)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Детали"
                        >
                          <EllipsisHorizontalIcon className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Удалить"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                Пользователи не найдены
              </div>
            )}
          </div>
        </Card>

        {/* User Details Modal */}
        {showUserDetails && userDetails && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-10">
                <h3 className="text-xl font-bold text-gray-900">Детали пользователя</h3>
                <button
                  onClick={() => {
                    setShowUserDetails(false);
                    setUserDetails(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-6 mb-8">
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</p>
                      <p className="text-lg font-medium text-gray-900">{userDetails.user.email}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Роль</p>
                      <Badge variant={userDetails.user.role === 'admin' ? 'error' : 'neutral'}>
                        {userDetails.user.role === 'admin' ? 'Администратор' : 'Пользователь'}
                      </Badge>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Подписка</p>
                      <p className="text-lg font-medium text-gray-900">{getPlanName(userDetails.user.subscription_plan)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Дата регистрации</p>
                      <p className="text-lg font-medium text-gray-900">
                        {new Date(userDetails.user.created_at).toLocaleDateString('ru-RU')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase">Аккаунты</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{userDetails.accounts.length}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase">Товары</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{userDetails.products}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase">Задачи</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{userDetails.jobs}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase">Изменения цен</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{userDetails.price_changes}</p>
                  </div>
                </div>

                {userDetails.recent_jobs && userDetails.recent_jobs.length > 0 && (
                  <div>
                    <h4 className="text-lg font-bold text-gray-900 mb-4">Последние задачи</h4>
                    <div className="space-y-3">
                      {userDetails.recent_jobs.map((job: any) => (
                        <div key={job.id} className="bg-white border border-gray-200 p-4 rounded-xl flex items-center justify-between">
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{job.type}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(job.created_at).toLocaleString('ru-RU')}
                            </p>
                          </div>
                          <Badge variant={
                            job.status === 'completed' ? 'success' :
                              job.status === 'failed' ? 'error' :
                                'warning'
                          }>
                            {job.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Subscription Modal */}
        {showSubscriptionModal && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900">Управление подпиской</h3>
                <button
                  onClick={() => {
                    setShowSubscriptionModal(false);
                    setSelectedUser(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Тарифный план *</label>
                  <select
                    value={subscriptionFormData.plan_id}
                    onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, plan_id: parseInt(e.target.value) })}
                    className="block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all bg-gray-50/50 focus:bg-white"
                  >
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.display_name || plan.name} ({plan.shop_limit >= 999999 ? '∞' : plan.shop_limit} магазинов, {plan.product_limit >= 999999 ? '∞' : plan.product_limit} товаров)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Срок действия (дней) *</label>
                  <Input
                    type="number"
                    min="1"
                    value={subscriptionFormData.duration_days}
                    onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, duration_days: parseInt(e.target.value) || 30 })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Примечания</label>
                  <textarea
                    value={subscriptionFormData.notes}
                    onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, notes: e.target.value })}
                    rows={3}
                    className="block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all bg-gray-50/50 focus:bg-white"
                    placeholder="Дополнительная информация о подписке..."
                  />
                </div>
                <div className="flex flex-col gap-3 pt-4">
                  <Button
                    variant="primary"
                    onClick={handleSaveSubscription}
                    className="w-full justify-center"
                  >
                    Сохранить
                  </Button>
                  <a
                    href="https://wa.me/77000000000"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-system-green bg-green-50 hover:bg-green-100 rounded-xl transition-colors"
                  >
                    Написать админу (WhatsApp)
                  </a>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setShowSubscriptionModal(false);
                      setSelectedUser(null);
                    }}
                    className="w-full justify-center"
                  >
                    Отмена
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Alert Modal */}
        <AlertModal
          show={alertModal.show}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type}
          onClose={() => setAlertModal({ ...alertModal, show: false })}
        />

        {/* Confirm Modal */}
        <ConfirmModal
          show={confirmModal.show}
          title={confirmModal.title}
          message={confirmModal.message}
          type={confirmModal.type}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal({ ...confirmModal, show: false })}
        />
      </div>
    </AdminLayout>
  );
};

export default Admin;
