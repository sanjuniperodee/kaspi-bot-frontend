import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import OrderShipmentModal from '../components/OrderShipmentModal';
import api from '../services/auth.service';
import { Button, Card, Input, Badge } from '../components/UIComponents';
import {
  ArrowPathIcon,
  CalendarIcon,
  XMarkIcon,
  TruckIcon,
  CheckCircleIcon,
  ClockIcon,
  ShoppingBagIcon,
  ArchiveBoxIcon,
  XCircleIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';

interface Order {
  id: number;
  kaspi_order_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_address: string;
  delivery_city: string | null;
  total_amount: number;
  status: string;
  cancellation_reason: string | null;
  items: any[];
  kaspi_created_at: string | null;
  created_at: string;
  kaspi_account_id: number;
  waybill_url?: string | null;
}

interface Account {
  id: number;
  kaspi_email: string;
  merchant_id: string | null;
}

interface OrderCounts {
  all: number;
  'pre-order': number;
  packing: number;
  delivery: number;
  shipped: number;
  cancelled: number;
}

type TabStatus = 'all' | 'pre-order' | 'packing' | 'delivery' | 'shipped' | 'cancelled';

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<TabStatus>('all');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState<number | null>(null);
  const [showShipmentModal, setShowShipmentModal] = useState<{
    show: boolean;
    orderId: number;
    orderCode: string;
    merchantId: string;
    accountId: number;
  }>({
    show: false,
    orderId: 0,
    orderCode: '',
    merchantId: '',
    accountId: 0,
  });
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [orderCounts, setOrderCounts] = useState<OrderCounts>({
    all: 0,
    'pre-order': 0,
    packing: 0,
    delivery: 0,
    shipped: 0,
    cancelled: 0,
  });
  const pageSize = 20;
  const [lastUpdated, setLastUpdated] = useState<Date | null>(() => {
    const saved = localStorage.getItem('orders_last_sync');
    return saved ? new Date(saved) : null;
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

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    if (accounts.length > 0) {
      setCurrentPage(1);
      loadOrders();
    }
  }, [selectedAccount, accounts, activeTab, dateFrom, dateTo]);

  useEffect(() => {
    if (accounts.length > 0) {
      loadOrders();
    }
  }, [currentPage]);

  const loadAccounts = async () => {
    try {
      const response = await api.get('/kaspi-accounts', {
        params: { page: 1, pageSize: 999 },
      });
      const data = response.data || {};
      const accountsList = Array.isArray(data) ? data : (data.data || []);
      setAccounts(accountsList);
      if (accountsList.length > 0 && !selectedAccount) {
        setSelectedAccount(accountsList[0].id);
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (selectedAccount) {
        params.accountId = selectedAccount;
      }
      if (activeTab !== 'all') {
        params.status = activeTab;
      }
      if (dateFrom) {
        params.dateFrom = dateFrom;
      }
      if (dateTo) {
        params.dateTo = dateTo;
      }
      params.page = currentPage;
      params.pageSize = pageSize;
      const response = await api.get('/orders', { params });
      const data = response.data || {};
      setOrders(data.data || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);

      if (data.counts) {
        setOrderCounts(data.counts);
      }

      if (data.last_sync_at) {
        const syncTime = new Date(data.last_sync_at);
        setLastUpdated(syncTime);
        localStorage.setItem('orders_last_sync', syncTime.toISOString());
      }
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setAlertModal({ show: true, title, message, type });
  };

  const handleSync = async () => {
    if (!selectedAccount) {
      showAlert('Ошибка', 'Выберите аккаунт', 'error');
      return;
    }
    setSyncing(true);
    try {
      const body: any = { accountId: selectedAccount };
      if (dateFrom) body.dateFrom = dateFrom;
      if (dateTo) body.dateTo = dateTo;
      const response = await api.post('/orders/sync', body);
      showAlert(
        'Синхронизация завершена',
        `Синхронизировано: ${response.data.synced}, Ошибок: ${response.data.errors}`,
        'success'
      );

      const now = new Date();
      setLastUpdated(now);
      localStorage.setItem('orders_last_sync', now.toISOString());

      await loadOrders();
    } catch (error: any) {
      console.error('Error syncing orders:', error);
      showAlert('Ошибка синхронизации', error.response?.data?.message || error.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleCancel = async (orderId: number) => {
    if (!cancelReason || cancelReason.length < 5) {
      showAlert('Ошибка', 'Укажите причину отмены (минимум 5 символов)', 'error');
      return;
    }
    setCancellingOrder(orderId);
    try {
      await api.post(`/orders/${orderId}/cancel`, { reason: cancelReason });
      showAlert('Успешно', 'Заказ успешно отменен', 'success');
      setShowCancelModal(null);
      setCancelReason('');
      await loadOrders();
    } catch (error: any) {
      console.error('Error cancelling order:', error);
      showAlert('Ошибка', error.response?.data?.message || error.message, 'error');
    } finally {
      setCancellingOrder(null);
    }
  };

  const getStatusVariant = (status: string): 'success' | 'info' | 'warning' | 'error' | 'neutral' => {
    const variants: { [key: string]: 'success' | 'info' | 'warning' | 'error' | 'neutral' } = {
      new: 'info',
      confirmed: 'warning',
      processing: 'info',
      shipped: 'info',
      delivered: 'success',
      cancelled: 'error',
      cancelling: 'warning',
      returned: 'neutral',
    };
    return variants[status] || 'neutral';
  };

  const getStatusText = (status: string) => {
    const texts: { [key: string]: string } = {
      new: 'Новый',
      confirmed: 'Подтвержден',
      processing: 'В обработке',
      shipped: 'Отправлен',
      delivered: 'Доставлен',
      cancelled: 'Отменен',
      cancelling: 'Отменяется в Kaspi',
      returned: 'Возврат',
    };
    return texts[status] || status;
  };

  const tabs: { id: TabStatus; name: string; icon: JSX.Element }[] = [
    { id: 'all', name: 'Все', icon: <ShoppingBagIcon className="w-4 h-4" /> },
    { id: 'pre-order', name: 'Новые', icon: <ClockIcon className="w-4 h-4" /> },
    { id: 'packing', name: 'Упаковка', icon: <ArchiveBoxIcon className="w-4 h-4" /> },
    { id: 'delivery', name: 'Доставка', icon: <TruckIcon className="w-4 h-4" /> },
    { id: 'shipped', name: 'Отправлено', icon: <CheckCircleIcon className="w-4 h-4" /> },
    { id: 'cancelled', name: 'Отменено', icon: <XCircleIcon className="w-4 h-4" /> },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-1">Заказы</h1>
            <div className="flex items-center gap-4 flex-wrap">
              <p className="text-sm text-gray-500">Управление заказами с Kaspi</p>
              {lastUpdated && (
                <div className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-md border border-gray-100">
                  <ClockIcon className="w-3 h-3" />
                  <span>
                    Обновлено: {lastUpdated.toLocaleTimeString('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <select
                value={selectedAccount || ''}
                onChange={(e) => setSelectedAccount(parseInt(e.target.value))}
                className="appearance-none bg-white/50 backdrop-blur-sm border border-gray-200 text-gray-700 py-2 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all duration-200 cursor-pointer shadow-sm"
              >
                <option value="">Все аккаунты</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.kaspi_email}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={handleSync}
              disabled={syncing || !selectedAccount}
              isLoading={syncing}
              icon={<ArrowPathIcon className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />}
            >
              {syncing ? 'Синхронизация...' : 'Синхронизировать'}
            </Button>
          </div>
        </div>

        {/* Date Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <Input
                label="Дата от"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                icon={<CalendarIcon className="w-5 h-5" />}
              />
            </div>
            <div className="flex-1 w-full">
              <Input
                label="Дата до"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                icon={<CalendarIcon className="w-5 h-5" />}
              />
            </div>
            {(dateFrom || dateTo) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                icon={<XMarkIcon className="w-4 h-4" />}
              >
                Сбросить
              </Button>
            )}
          </div>
        </Card>

        {/* Tabs with Counts */}
        <div className="bg-white/80 backdrop-blur-md border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-gray-200">
            <nav className="flex overflow-x-auto scrollbar-hide" aria-label="Tabs">
              {tabs.map((tab) => {
                const count = orderCounts[tab.id];
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setCurrentPage(1);
                    }}
                    className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${isActive
                      ? 'border-gray-900 text-gray-900 bg-gray-50/50'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50/30'
                      }`}
                  >
                    <span className={isActive ? 'text-gray-900' : 'text-gray-400'}>
                      {tab.icon}
                    </span>
                    <span>{tab.name}</span>
                    {count !== undefined && (
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${isActive
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-100 text-gray-600'
                        }`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Orders Table */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-system-blue"></div>
          </div>
        ) : orders.length === 0 ? (
          <Card className="p-12 text-center">
            <ShoppingBagIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-6 text-lg">
              {activeTab === 'all' ? 'Заказов пока нет' : `Заказов со статусом "${tabs.find(t => t.id === activeTab)?.name}" нет`}
            </p>
            <Button
              variant="primary"
              onClick={handleSync}
              disabled={syncing || !selectedAccount}
              isLoading={syncing}
              icon={<ArrowPathIcon className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />}
            >
              Синхронизировать заказы
            </Button>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      ID заказа
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Клиент
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Адрес доставки
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Сумма
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Статус
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Дата
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Действия
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">#{order.kaspi_order_id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{order.customer_name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{order.customer_phone}</div>
                        {order.customer_email && (
                          <div className="text-xs text-gray-500">{order.customer_email}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs truncate" title={order.delivery_address}>
                          {order.delivery_address}
                        </div>
                        {order.delivery_city && (
                          <div className="text-xs text-gray-500 mt-0.5">{order.delivery_city}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">{Math.round(order.total_amount).toLocaleString('ru-RU')} ₸</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getStatusVariant(order.status)}>
                          {getStatusText(order.status)}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(order.created_at).toLocaleDateString('ru-RU', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })}
                        </div>
                        {order.kaspi_created_at && (
                          <div className="text-xs text-gray-500 mt-0.5">
                            {new Date(order.kaspi_created_at).toLocaleDateString('ru-RU')}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex flex-col space-y-2">
                          {/* Waybill Download Button */}
                          {order.waybill_url && (
                            <a
                              href={`http://localhost:3000${order.waybill_url}`}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 transition-colors font-medium text-sm"
                            >
                              <ArrowDownTrayIcon className="w-4 h-4" />
                              Накладная
                            </a>
                          )}

                          {order.status !== 'cancelled' && order.status !== 'cancelling' && order.status !== 'delivered' && (
                            <>
                              <button
                                onClick={() => {
                                  const account = accounts.find((a) => a.id === order.kaspi_account_id);
                                  setShowShipmentModal({
                                    show: true,
                                    orderId: order.id,
                                    orderCode: order.kaspi_order_id,
                                    merchantId: account?.merchant_id || '',
                                    accountId: order.kaspi_account_id,
                                  });
                                }}
                                className="text-system-blue hover:text-blue-700 font-medium transition-colors hover:underline text-left"
                              >
                                Отгрузить
                              </button>
                              <button
                                onClick={() => setShowCancelModal(order.id)}
                                className="text-system-red hover:text-red-700 font-medium transition-colors hover:underline text-left"
                              >
                                Отменить
                              </button>
                            </>
                          )}
                          {order.cancellation_reason && (
                            <div className="text-xs text-gray-500 mt-1 max-w-xs truncate" title={order.cancellation_reason}>
                              Причина: {order.cancellation_reason}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-gray-200 bg-gray-50/50 px-6 py-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                total={total}
                pageSize={pageSize}
              />
            </div>
          </Card>
        )}

        {/* Cancel Modal */}
        {showCancelModal && (
          <ConfirmModal
            show={showCancelModal !== null}
            title="Отмена заказа"
            message="Укажите причину отмены заказа (минимум 5 символов)"
            type="danger"
            onConfirm={() => handleCancel(showCancelModal!)}
            onCancel={() => {
              setShowCancelModal(null);
              setCancelReason('');
            }}
            confirmText={cancellingOrder === showCancelModal ? 'Отмена...' : 'Отменить заказ'}
            cancelText="Закрыть"
            customContent={
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Укажите причину отмены (минимум 5 символов)"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-system-red/20 focus:border-system-red mt-4 text-sm"
                rows={4}
                disabled={cancellingOrder === showCancelModal}
              />
            }
            disabled={cancellingOrder === showCancelModal || cancelReason.length < 5}
          />
        )}

        {/* Alert Modal */}
        <AlertModal
          show={alertModal.show}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type}
          onClose={() => setAlertModal({ ...alertModal, show: false })}
        />

        {/* Shipment Modal */}
        <OrderShipmentModal
          isOpen={showShipmentModal.show}
          onClose={() => setShowShipmentModal({ ...showShipmentModal, show: false })}
          orderId={showShipmentModal.orderId}
          orderCode={showShipmentModal.orderCode}
          merchantId={showShipmentModal.merchantId}
          accountId={showShipmentModal.accountId}
          onSuccess={() => {
            loadOrders();
          }}
        />
      </div>
    </Layout>
  );
};

export default Orders;
