import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../services/auth.service';
import {
  Cog6ToothIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';

interface Account {
  id: number;
  kaspi_email: string;
  auto_get_prices_enabled: boolean;
  get_prices_interval_minutes: number;
  get_prices_batch_size: number;
  status: string;
}

const AutoPricingSettings = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/kaspi-accounts');
      setAccounts(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading accounts:', error);
      setMessage({ type: 'error', text: 'Ошибка при загрузке аккаунтов' });
    } finally {
      setLoading(false);
    }
  };

  const updateAccountSettings = async (accountId: number, settings: Partial<Account>) => {
    try {
      setSaving(accountId);
      setMessage(null);
      const response = await api.put(`/kaspi-accounts/${accountId}/auto-pricing`, settings);
      
      // Update local state
      setAccounts(accounts.map(acc => 
        acc.id === accountId ? { ...acc, ...settings } : acc
      ));
      
      setMessage({ type: 'success', text: 'Настройки успешно обновлены' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      console.error('Error updating settings:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Ошибка при обновлении настроек' 
      });
    } finally {
      setSaving(null);
    }
  };

  const handleToggle = (accountId: number, enabled: boolean) => {
    updateAccountSettings(accountId, { auto_get_prices_enabled: enabled });
  };

  const handleIntervalChange = (accountId: number, interval: number) => {
    if (interval >= 5 && interval <= 60) {
      updateAccountSettings(accountId, { get_prices_interval_minutes: interval });
    }
  };

  const handleBatchSizeChange = (accountId: number, batchSize: number) => {
    if (batchSize >= 10 && batchSize <= 200) {
      updateAccountSettings(accountId, { get_prices_batch_size: batchSize });
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <ArrowPathIcon className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Cog6ToothIcon className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Настройки автоматического ценообразования</h1>
          </div>
          <p className="text-gray-600 mt-2">
            Управляйте автоматическим получением и изменением цен для ваших Kaspi аккаунтов
          </p>
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-800 border border-green-200' 
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        {/* Accounts List */}
        {accounts.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-500 text-lg">У вас пока нет Kaspi аккаунтов</p>
            <p className="text-gray-400 text-sm mt-2">
              Добавьте аккаунт на странице <a href="/accounts" className="text-blue-600 hover:underline">Аккаунты</a>
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                {/* Account Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      account.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                    }`} />
                    <h2 className="text-xl font-semibold text-gray-900">{account.kaspi_email}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {account.auto_get_prices_enabled ? (
                      <CheckCircleIcon className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircleIcon className="h-5 w-5 text-gray-400" />
                    )}
                    <span className={`text-sm font-medium ${
                      account.auto_get_prices_enabled ? 'text-green-600' : 'text-gray-500'
                    }`}>
                      {account.auto_get_prices_enabled ? 'Включено' : 'Выключено'}
                    </span>
                  </div>
                </div>

                {/* Settings */}
                <div className="space-y-6">
                  {/* Toggle Switch */}
                  <div className="flex items-center justify-between py-3 border-b border-gray-100">
                    <div>
                      <label className="text-sm font-medium text-gray-900">
                        Автоматическое получение цен
                      </label>
                      <p className="text-xs text-gray-500 mt-1">
                        Включите для автоматического получения цен конкурентов
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggle(account.id, !account.auto_get_prices_enabled)}
                      disabled={saving === account.id}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        account.auto_get_prices_enabled ? 'bg-blue-600' : 'bg-gray-300'
                      } ${saving === account.id ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          account.auto_get_prices_enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Interval Setting */}
                  <div className="py-3 border-b border-gray-100">
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Интервал получения цен (минуты)
                    </label>
                    <p className="text-xs text-gray-500 mb-3">
                      Как часто система будет получать цены конкурентов (5-60 минут)
                    </p>
                    <div className="flex items-center gap-4">
                      <input
                        type="number"
                        min="5"
                        max="60"
                        value={account.get_prices_interval_minutes}
                        onChange={(e) => handleIntervalChange(account.id, parseInt(e.target.value))}
                        disabled={saving === account.id || !account.auto_get_prices_enabled}
                        className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                      />
                      <span className="text-sm text-gray-500">
                        Текущий интервал: каждые {account.get_prices_interval_minutes} минут
                      </span>
                    </div>
                  </div>

                  {/* Batch Size Setting */}
                  <div className="py-3">
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Размер батча
                    </label>
                    <p className="text-xs text-gray-500 mb-3">
                      Количество товаров, обрабатываемых за один раз (10-200)
                    </p>
                    <div className="flex items-center gap-4">
                      <input
                        type="number"
                        min="10"
                        max="200"
                        value={account.get_prices_batch_size}
                        onChange={(e) => handleBatchSizeChange(account.id, parseInt(e.target.value))}
                        disabled={saving === account.id || !account.auto_get_prices_enabled}
                        className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                      />
                      <span className="text-sm text-gray-500">
                        Обрабатывается {account.get_prices_batch_size} товаров за раз
                      </span>
                    </div>
                  </div>
                </div>

                {/* Saving Indicator */}
                {saving === account.id && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-blue-600">
                    <ArrowPathIcon className="h-4 w-4 animate-spin" />
                    <span>Сохранение...</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Info Box */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Как это работает?</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>Система автоматически получает цены конкурентов каждые N минут</li>
            <li>Цены обновляются батчами для оптимизации производительности</li>
            <li>Автоматическое изменение цен происходит на основе полученных данных</li>
            <li>Все изменения цен логируются в истории изменений</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
};

export default AutoPricingSettings;

