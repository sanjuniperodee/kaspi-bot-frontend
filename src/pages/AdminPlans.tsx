import { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import api from '../services/auth.service';
import { Button, Input } from '../components/UIComponents';
import {
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  TagIcon,
  BuildingStorefrontIcon,
  SparklesIcon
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
  created_at: string;
  updated_at: string;
}

const AdminPlans = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState<Partial<Plan>>({
    name: '',
    description: '',
    shop_limit: 1,
    product_limit: 10,
    premium_support: false,
    display_name: '',
    display_description: '',
    features_text: '',
    price: 0,
    is_active: true,
    card_color: '#ffffff',
    accent_color: '#111827',
    badge_color: '#2563eb',
    is_popular: false,
  });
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
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await api.get('/admin/plans');
      setPlans(response.data || []);
    } catch (error: any) {
      console.error('Error loading plans:', error);
      showAlert('Ошибка', error.response?.data?.message || 'Не удалось загрузить планы', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (plan: Plan) => {
    setEditingPlan(plan.id);
    setFormData({
      name: plan.name,
      description: plan.description || '',
      shop_limit: plan.shop_limit,
      product_limit: plan.product_limit,
      premium_support: plan.premium_support,
      display_name: plan.display_name || '',
      display_description: plan.display_description || '',
      features_text: plan.features_text || '',
      price: plan.price,
      is_active: plan.is_active,
      card_color: plan.card_color,
      accent_color: plan.accent_color,
      badge_color: plan.badge_color,
      is_popular: plan.is_popular,
    });
    setShowCreateModal(true); // Reusing modal for edit
  };

  const handleCancelEdit = () => {
    setEditingPlan(null);
    setShowCreateModal(false);
    setFormData({
      name: '',
      description: '',
      shop_limit: 1,
      product_limit: 10,
      premium_support: false,
      display_name: '',
      display_description: '',
      features_text: '',
      price: 0,
      is_active: true,
      card_color: '#ffffff',
      accent_color: '#111827',
      badge_color: '#2563eb',
      is_popular: false,
    });
  };

  const handleSave = async () => {
    try {
      if (editingPlan) {
        await api.put(`/admin/plans/${editingPlan}`, formData);
        showAlert('Успешно', 'План успешно обновлен', 'success');
      } else {
        await api.post('/admin/plans', formData);
        showAlert('Успешно', 'План успешно создан', 'success');
      }
      await loadPlans();
      handleCancelEdit();
    } catch (error: any) {
      console.error('Error saving plan:', error);
      showAlert('Ошибка', error.response?.data?.message || 'Не удалось сохранить план', 'error');
    }
  };

  const handleDelete = (plan: Plan) => {
    setConfirmModal({
      show: true,
      title: 'Удалить план?',
      message: `Вы уверены, что хотите удалить план "${plan.display_name || plan.name}"? Это действие нельзя отменить.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/admin/plans/${plan.id}`);
          await loadPlans();
          showAlert('Успешно', 'План удален', 'success');
        } catch (error: any) {
          showAlert('Ошибка', error.response?.data?.message || 'Не удалось удалить план', 'error');
        } finally {
          setConfirmModal({ ...confirmModal, show: false });
        }
      },
    });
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
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Управление тарифами</h1>
            <p className="mt-1 text-sm text-gray-500">Создание и редактирование тарифных планов</p>
          </div>
          <Button
            variant="primary"
            icon={<PlusIcon className="w-4 h-4" />}
            onClick={() => {
              setEditingPlan(null);
              setFormData({
                name: '',
                description: '',
                shop_limit: 1,
                product_limit: 10,
                premium_support: false,
                display_name: '',
                display_description: '',
                features_text: '',
                price: 0,
                is_active: true,
                card_color: '#ffffff',
                accent_color: '#111827',
                badge_color: '#2563eb',
                is_popular: false,
              });
              setShowCreateModal(true);
            }}
          >
            Создать план
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan: Plan) => {
            const accentColor = plan.accent_color || '#111827';
            const badgeColor = plan.badge_color || '#2563eb';

            return (
              <div
                key={plan.id}
                className="relative flex flex-col bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
              >
                <div className="h-2 w-full" style={{ backgroundColor: accentColor }}></div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{plan.display_name || plan.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{plan.display_description || plan.description}</p>
                    </div>
                    {plan.is_popular && (
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white shadow-sm"
                        style={{ backgroundColor: badgeColor }}
                      >
                        Популярный
                      </span>
                    )}
                  </div>

                  <div className="mb-6">
                    <span className="text-3xl font-bold text-gray-900">
                      {plan.price > 0 ? `${plan.price} ₸` : 'Бесплатно'}
                    </span>
                    {plan.price > 0 && <span className="text-gray-500 text-sm ml-1">/мес</span>}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <div className="flex items-center gap-2 text-gray-500 mb-1">
                        <BuildingStorefrontIcon className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase">Магазинов</span>
                      </div>
                      <p className="text-lg font-bold text-gray-900">
                        {plan.shop_limit >= 999999 ? '∞' : plan.shop_limit}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <div className="flex items-center gap-2 text-gray-500 mb-1">
                        <TagIcon className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase">Товаров</span>
                      </div>
                      <p className="text-lg font-bold text-gray-900">
                        {plan.product_limit >= 999999 ? '∞' : plan.product_limit}
                      </p>
                    </div>
                  </div>

                  {plan.features_text && (
                    <div className="mb-6 flex-1">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">Функции</p>
                      <ul className="space-y-2">
                        {plan.features_text.split('\n').map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                            <CheckCircleIcon className="w-5 h-5 text-green-500 flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                        {plan.premium_support && (
                          <li className="flex items-start gap-2 text-sm text-purple-700 font-medium">
                            <SparklesIcon className="w-5 h-5 text-purple-500 flex-shrink-0" />
                            <span>Приоритетная поддержка</span>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  <div className="flex gap-3 mt-auto pt-6 border-t border-gray-100">
                    <Button
                      variant="secondary"
                      className="flex-1 justify-center"
                      onClick={() => handleEdit(plan)}
                      icon={<PencilSquareIcon className="w-4 h-4" />}
                    >
                      Изменить
                    </Button>
                    <button
                      onClick={() => handleDelete(plan)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Удалить план"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Create/Edit Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-10">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingPlan ? 'Редактировать план' : 'Создать новый план'}
                </h3>
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Название (ID) *</label>
                    <Input
                      type="text"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="free, basic, premium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Отображаемое название</label>
                    <Input
                      type="text"
                      value={formData.display_name || ''}
                      onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                      placeholder="Бесплатный"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
                  <Input
                    type="text"
                    value={formData.display_description || ''}
                    onChange={(e) => setFormData({ ...formData, display_description: e.target.value })}
                    placeholder="Для начинающих продавцов"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Лимит магазинов</label>
                    <Input
                      type="number"
                      value={formData.shop_limit || 1}
                      onChange={(e) => setFormData({ ...formData, shop_limit: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Лимит товаров</label>
                    <Input
                      type="number"
                      value={formData.product_limit || 10}
                      onChange={(e) => setFormData({ ...formData, product_limit: parseInt(e.target.value) || 10 })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Цена (₸)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.price || 0}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Цвет карточки</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formData.card_color || '#ffffff'}
                        onChange={(e) => setFormData({ ...formData, card_color: e.target.value })}
                        className="h-10 w-10 rounded-lg border border-gray-200 cursor-pointer"
                      />
                      <span className="text-sm text-gray-500 font-mono">{formData.card_color}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Цвет акцента</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formData.accent_color || '#111827'}
                        onChange={(e) => setFormData({ ...formData, accent_color: e.target.value })}
                        className="h-10 w-10 rounded-lg border border-gray-200 cursor-pointer"
                      />
                      <span className="text-sm text-gray-500 font-mono">{formData.accent_color}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Цвет бейджа</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formData.badge_color || '#2563eb'}
                        onChange={(e) => setFormData({ ...formData, badge_color: e.target.value })}
                        className="h-10 w-10 rounded-lg border border-gray-200 cursor-pointer"
                      />
                      <span className="text-sm text-gray-500 font-mono">{formData.badge_color}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Текст функций (каждая с новой строки)</label>
                  <textarea
                    value={formData.features_text || ''}
                    onChange={(e) => setFormData({ ...formData, features_text: e.target.value })}
                    rows={5}
                    className="block w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all bg-gray-50/50 focus:bg-white"
                    placeholder="До 1 Kaspi аккаунта&#10;До 10 товаров&#10;Базовое отслеживание цен"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.premium_support || false}
                      onChange={(e) => setFormData({ ...formData, premium_support: e.target.checked })}
                      className="w-5 h-5 text-system-blue border-gray-300 rounded focus:ring-system-blue"
                    />
                    <span className="text-sm font-medium text-gray-700">Приоритетная поддержка</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active !== false}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="w-5 h-5 text-system-blue border-gray-300 rounded focus:ring-system-blue"
                    />
                    <span className="text-sm font-medium text-gray-700">Активен</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_popular || false}
                      onChange={(e) => setFormData({ ...formData, is_popular: e.target.checked })}
                      className="w-5 h-5 text-system-blue border-gray-300 rounded focus:ring-system-blue"
                    />
                    <span className="text-sm font-medium text-gray-700">Популярный</span>
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    className="flex-1 justify-center"
                  >
                    {editingPlan ? 'Сохранить изменения' : 'Создать план'}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={handleCancelEdit}
                    className="flex-1 justify-center"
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

export default AdminPlans;
