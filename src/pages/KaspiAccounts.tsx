import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import api from '../services/auth.service';
import { Button, Input, Card, Badge } from '../components/UIComponents';

interface KaspiAccount {
  id: number;
  kaspi_email: string;
  merchant_id?: string;
  status: string;
  auto_get_prices_enabled: boolean;
  created_at: string;
  kaspi_api_token?: string;
}

const KaspiAccounts = () => {
  const [accounts, setAccounts] = useState<KaspiAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    kaspi_email: '',
    kaspi_password: '',
    kaspi_api_token: '',
  });
  const [loginLoading, setLoginLoading] = useState<number | null>(null);
  const [editingTokenAccount, setEditingTokenAccount] = useState<number | null>(null);
  const [apiTokenValue, setApiTokenValue] = useState('');
  const [savingToken, setSavingToken] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{ show: boolean; accountId: number | null }>({
    show: false,
    accountId: null,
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

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setAlertModal({ show: true, title, message, type });
  };

  useEffect(() => {
    loadAccounts();
  }, [currentPage]);

  const loadAccounts = async () => {
    try {
      const response = await api.get('/kaspi-accounts', {
        params: { page: currentPage, pageSize },
      });
      const data = response.data || {};
      setAccounts(data.data || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Error loading accounts:', error);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await api.post('/kaspi-accounts', formData);
      setShowModal(false);
      setFormData({ kaspi_email: '', kaspi_password: '', kaspi_api_token: '' });
      loadAccounts();

      if (response.data.message) {
        showAlert('Успешно', response.data.message, 'success');
        // If login was successful, redirect to products page
        if (response.data.status === 'active') {
          setTimeout(() => {
            window.location.href = '/products';
          }, 2000);
        }
      } else {
        showAlert('Успешно', 'Аккаунт добавлен! Выполняется вход и синхронизация товаров...', 'success');
        setTimeout(() => {
          loadAccounts();
          window.location.href = '/products';
        }, 3000);
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при добавлении аккаунта', 'error');
    }
  };

  const handleDelete = (id: number) => {
    setDeleteConfirmModal({ show: true, accountId: id });
  };

  const confirmDelete = async () => {
    if (!deleteConfirmModal.accountId) return;
    try {
      await api.delete(`/kaspi-accounts/${deleteConfirmModal.accountId}`);
      loadAccounts();
      setDeleteConfirmModal({ show: false, accountId: null });
    } catch (error) {
      showAlert('Ошибка', 'Ошибка при удалении аккаунта', 'error');
      setDeleteConfirmModal({ show: false, accountId: null });
    }
  };

  const handleKaspiLogin = async (account: KaspiAccount) => {
    const password = prompt('Введите пароль Kaspi для входа:');
    if (!password) return;

    setLoginLoading(account.id);
    try {
      const response = await api.post('/auth/kaspi-login', {
        email: account.kaspi_email,
        password: password,
      });
      if (response.data.success) {
        showAlert('Успешно', 'Вход выполнен! Товары синхронизируются...', 'success');
        // Reload accounts to see updated status
        setTimeout(() => {
          loadAccounts();
          window.location.href = '/products';
        }, 2000);
      }
    } catch (error: any) {
      showAlert(
        'Ошибка',
        error.response?.data?.message ||
        'Ошибка при входе. Убедитесь, что пароль аккаунта актуален.',
        'error'
      );
    } finally {
      setLoginLoading(null);
    }
  };

  const handleEditApiToken = (account: KaspiAccount) => {
    setEditingTokenAccount(account.id);
    setApiTokenValue('');
  };

  const handleSaveApiToken = async (accountId: number) => {
    if (!apiTokenValue.trim()) {
      showAlert('Ошибка', 'Введите API токен', 'error');
      return;
    }

    setSavingToken(true);
    try {
      await api.put(`/kaspi-accounts/${accountId}`, {
        kaspi_api_token: apiTokenValue.trim(),
      });
      showAlert('Успешно', 'API токен успешно сохранен!', 'success');
      setEditingTokenAccount(null);
      setApiTokenValue('');
      loadAccounts();
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при сохранении API токена', 'error');
    } finally {
      setSavingToken(false);
    }
  };

  const handleCancelEditToken = () => {
    setEditingTokenAccount(null);
    setApiTokenValue('');
  };

  return (
    <Layout>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Kaspi Аккаунты</h1>
          <p className="mt-2 text-gray-500">Управление подключенными аккаунтами Kaspi</p>
        </div>
        <Button
          onClick={() => setShowModal(true)}
          variant="primary"
          icon={
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          }
        >
          Добавить аккаунт
        </Button>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gray-200 border-t-system-blue"></div>
          <p className="mt-4 text-gray-500">Загрузка...</p>
        </div>
      ) : accounts.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-gray-50 rounded-full">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Нет аккаунтов</h3>
          <p className="text-gray-500 mb-6">У вас пока нет подключенных аккаунтов Kaspi</p>
          <Button onClick={() => setShowModal(true)} variant="primary">
            Добавить первый аккаунт
          </Button>
        </div>
      ) : (
        <Card className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200/50">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Merchant ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Статус
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Авто-получение цен
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    API Токен
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Действия
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white/50 divide-y divide-gray-200/50">
                {accounts.map((account) => (
                  <tr key={account.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{account.kaspi_email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500 font-mono">{account.merchant_id || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={account.status === 'active' ? 'success' : 'neutral'}>
                        {account.status === 'active' ? 'Активен' : 'Неактивен'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm ${account.auto_get_prices_enabled ? 'text-system-green font-medium' : 'text-gray-400'}`}>
                        {account.auto_get_prices_enabled ? 'Включено' : 'Выключено'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {editingTokenAccount === account.id ? (
                        <div className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={apiTokenValue}
                            onChange={(e) => setApiTokenValue(e.target.value)}
                            placeholder="Введите API токен"
                            className="flex-1 px-3 py-1.5 text-sm border border-system-blue rounded-lg focus:outline-none focus:ring-2 focus:ring-system-blue/20 bg-white"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveApiToken(account.id)}
                            disabled={savingToken || !apiTokenValue.trim()}
                            className="p-1.5 text-system-green hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                          <button
                            onClick={handleCancelEditToken}
                            className="p-1.5 text-system-red hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span className="text-sm">
                            {account.kaspi_api_token ? (
                              <span className="text-system-green font-medium">Установлен</span>
                            ) : (
                              <span className="text-gray-400 italic">Не установлен</span>
                            )}
                          </span>
                          <button
                            onClick={() => handleEditApiToken(account)}
                            className="p-1 text-system-blue hover:bg-blue-50 rounded-lg transition-colors"
                            title="Редактировать API токен"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        {account.status !== 'active' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleKaspiLogin(account)}
                            isLoading={loginLoading === account.id}
                            disabled={loginLoading === account.id}
                          >
                            Войти
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-system-red hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDelete(account.id)}
                        >
                          Удалить
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            total={total}
            pageSize={pageSize}
          />
        </Card>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm transition-opacity">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all scale-100">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900">Добавить Kaspi аккаунт</h3>
              <p className="mt-1 text-sm text-gray-500">Введите данные для подключения аккаунта</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email Kaspi"
                type="email"
                required
                value={formData.kaspi_email}
                onChange={(e) => setFormData({ ...formData, kaspi_email: e.target.value })}
                placeholder="example@kaspi.kz"
              />
              <Input
                label="Пароль Kaspi"
                type="password"
                required
                value={formData.kaspi_password}
                onChange={(e) => setFormData({ ...formData, kaspi_password: e.target.value })}
                placeholder="••••••••"
              />
              <div>
                <Input
                  label="Kaspi API Токен (опционально)"
                  type="text"
                  value={formData.kaspi_api_token}
                  onChange={(e) => setFormData({ ...formData, kaspi_api_token: e.target.value })}
                  placeholder="Введите токен интеграции Kaspi"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Токен можно получить в{' '}
                  <a
                    href="https://idmc.shop.kaspi.kz/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-system-blue hover:text-blue-700 underline"
                  >
                    Кабинете продавца Kaspi
                  </a>
                  {' '}в разделе Настройки → Интеграция
                </p>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowModal(false)}
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                >
                  Добавить
                </Button>
              </div>
            </form>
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

      {/* Delete Confirm Modal */}
      <ConfirmModal
        show={deleteConfirmModal.show}
        title="Удаление аккаунта"
        message="Вы уверены, что хотите удалить этот аккаунт? Все связанные данные (товары, заказы, история) будут удалены."
        confirmText="Удалить"
        cancelText="Отмена"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirmModal({ show: false, accountId: null })}
        type="danger"
      />
    </Layout>
  );
};

export default KaspiAccounts;
