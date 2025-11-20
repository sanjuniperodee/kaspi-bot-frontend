import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import AlertModal from '../components/AlertModal';
import api from '../services/auth.service';
import { Button, Card, Badge } from '../components/UIComponents';
import {
  PlayIcon,
  ChevronDownIcon,
  ChevronUpIcon,

  BriefcaseIcon
} from '@heroicons/react/24/outline';

interface PriceChange {
  id: number;
  kaspi_product_id: number;
  old_price: number;
  new_price: number;
  price_difference?: number | null;
  percentage_change?: number | null;
  reason?: string;
  competitor_price?: number | null;
  competitor_place?: number | null;
  sku: string;
  product_title: string;
  created_at: string;
}

interface Job {
  id: number;
  job_type: 'get-prices' | 'change-prices';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processed_count: number;
  errors_count: number;
  started_at?: string;
  finished_at?: string;
  error_message?: string;
  created_at: string;
  kaspi_account_id?: number;
  price_changes?: PriceChange[];
}

const Jobs = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingJob, setLoadingJob] = useState<string | null>(null);
  const [expandedJobId, setExpandedJobId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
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
    loadJobs();
    const interval = setInterval(loadJobs, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, [currentPage]);

  const loadJobs = async () => {
    try {
      const response = await api.get('/kaspi-jobs/history', {
        params: { page: currentPage, pageSize },
      });
      const data = response.data || {};
      setJobs(data.data || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Error loading jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const startChangePrices = async (accountId?: number) => {
    setLoadingJob('change-prices');
    try {
      const response = await api.post('/kaspi-jobs/change-prices', { accountId });
      await loadJobs();
      const data = response.data;
      if (data?.getPricesJob) {
        showAlert(
          'Успешно',
          `Запущено получение цен (задача #${data.getPricesJob.id}). Изменение цен будет запущено автоматически после завершения получения цен.`,
          'success'
        );
      } else {
        showAlert('Успешно', 'Задача на изменение цен запущена!', 'success');
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при запуске задачи', 'error');
    } finally {
      setLoadingJob(null);
    }
  };

  const getStatusVariant = (status: string): 'success' | 'info' | 'error' | 'neutral' => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'processing':
        return 'info';
      case 'failed':
        return 'error';
      default:
        return 'neutral';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Завершена';
      case 'processing':
        return 'Выполняется';
      case 'failed':
        return 'Ошибка';
      default:
        return 'Ожидание';
    }
  };

  const getJobTypeText = (type: string) => {
    return type === 'get-prices' ? 'Получение цен' : 'Изменение цен';
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Задачи</h1>
            <p className="mt-1 text-sm text-gray-500">Управление фоновыми задачами</p>
          </div>
          <Button
            variant="primary"
            onClick={() => startChangePrices()}
            disabled={loadingJob !== null}
            isLoading={loadingJob === 'change-prices'}
            icon={<PlayIcon className="w-4 h-4" />}
          >
            {loadingJob === 'change-prices' ? 'Запуск...' : 'Изменить цены'}
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-system-blue"></div>
          </div>
        ) : jobs.length === 0 ? (
          <Card className="p-12 text-center">
            <BriefcaseIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-6 text-lg">У вас пока нет задач</p>
            <Button
              variant="primary"
              onClick={() => startChangePrices()}
              icon={<PlayIcon className="w-5 h-5" />}
            >
              Запустить изменение цен
            </Button>
          </Card>
        ) : (
          <>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Тип
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Статус
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Обработано
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ошибок
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Начало
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Завершение
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Действия
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {jobs.map((job) => (
                      <React.Fragment key={job.id}>
                        <tr className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {getJobTypeText(job.job_type)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge variant={getStatusVariant(job.status)}>
                              {getStatusText(job.status)}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {job.processed_count}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {job.errors_count > 0 ? (
                              <span className="text-system-red font-medium">{job.errors_count}</span>
                            ) : (
                              job.errors_count
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {job.started_at
                              ? new Date(job.started_at).toLocaleString('ru-RU')
                              : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {job.finished_at
                              ? new Date(job.finished_at).toLocaleString('ru-RU')
                              : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {job.job_type === 'change-prices' && (
                              <button
                                onClick={() => setExpandedJobId(expandedJobId === job.id ? null : job.id)}
                                className="flex items-center space-x-1 text-system-blue hover:text-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={!job.price_changes || job.price_changes.length === 0}
                              >
                                <span>{expandedJobId === job.id ? 'Скрыть' : 'Детали'}</span>
                                {expandedJobId === job.id ? (
                                  <ChevronUpIcon className="w-4 h-4" />
                                ) : (
                                  <ChevronDownIcon className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                        {expandedJobId === job.id && job.price_changes && job.price_changes.length > 0 && (
                          <tr>
                            <td colSpan={7} className="px-0 py-0">
                              <div className="bg-gray-50/50 border-y border-gray-100 p-4 sm:p-6">
                                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                                  <div className="px-4 py-3 border-b border-gray-200 bg-gray-50/50 flex items-center justify-between">
                                    <h4 className="font-semibold text-sm text-gray-900">
                                      История изменения цен ({job.price_changes.length})
                                    </h4>
                                  </div>
                                  <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                      <thead className="bg-gray-50">
                                        <tr>
                                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Товар (SKU)
                                          </th>
                                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Старая цена
                                          </th>
                                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Новая цена
                                          </th>
                                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Изменение
                                          </th>
                                          {job.price_changes.some((c: PriceChange) => c.competitor_price || c.competitor_place) && (
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                              Конкурент
                                            </th>
                                          )}
                                        </tr>
                                      </thead>
                                      <tbody className="bg-white divide-y divide-gray-200">
                                        {job.price_changes.map((change) => (
                                          <tr key={change.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-4 py-3 text-sm">
                                              <div className="font-medium text-gray-900">{change.product_title}</div>
                                              <div className="text-gray-500 text-xs font-mono mt-0.5">SKU: {change.sku}</div>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-500">
                                              {Math.round(change.old_price).toLocaleString('ru-RU')} ₸
                                            </td>
                                            <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                              {Math.round(change.new_price).toLocaleString('ru-RU')} ₸
                                            </td>
                                            <td className="px-4 py-3 text-sm">
                                              <div className="flex flex-col gap-1">
                                                <span className={`inline-flex items-center font-medium ${change.new_price < change.old_price ? 'text-system-red' : 'text-system-green'
                                                  }`}>
                                                  {change.new_price < change.old_price ? '↓' : '↑'}
                                                  <span className="ml-1">
                                                    {change.price_difference 
                                                      ? `${change.price_difference > 0 ? '+' : ''}${Math.round(change.price_difference).toLocaleString('ru-RU')} ₸`
                                                      : `${Math.abs(change.new_price - change.old_price).toFixed(0)} ₸`}
                                                  </span>
                                                </span>
                                                {change.percentage_change && (
                                                  <span className="text-xs text-gray-500">
                                                    ({change.percentage_change > 0 ? '+' : ''}{change.percentage_change.toFixed(1)}%)
                                                  </span>
                                                )}
                                              </div>
                                            </td>
                                            {(change.competitor_price || change.competitor_place) && (
                                              <td className="px-4 py-3 text-sm">
                                                <div className="flex flex-col gap-1">
                                                  {change.competitor_price && (
                                                    <span className="text-gray-700">
                                                      {Math.round(change.competitor_price).toLocaleString('ru-RU')} ₸
                                                    </span>
                                                  )}
                                                  {change.competitor_place && (
                                                    <span className="text-xs text-gray-500">
                                                      Место: {change.competitor_place}
                                                    </span>
                                                  )}
                                                </div>
                                              </td>
                                            )}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              total={total}
              pageSize={pageSize}
            />
          </>
        )}
      </div>

      {/* Alert Modal */}
      <AlertModal
        show={alertModal.show}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
        onClose={() => setAlertModal({ ...alertModal, show: false })}
      />
    </Layout>
  );
};

export default Jobs;
