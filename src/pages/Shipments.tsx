import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import api from '../services/auth.service';
import { Card, Badge } from '../components/UIComponents';
import {
  TruckIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  XCircleIcon,
  ArchiveBoxIcon
} from '@heroicons/react/24/outline';

interface Shipment {
  id: number;
  kaspi_order_id: number;
  warehouse_id: number;
  status: 'pending' | 'completed' | 'cancelled';
  waybill_file_path: string | null;
  items: Array<{
    kaspi_product_id: number;
    quantity: number;
    sku: string;
    name: string;
  }> | null;
  created_at: string;
  updated_at: string;
  order?: {
    id: number;
    kaspi_order_id: string;
    customer_name: string;
  };
  warehouse?: {
    name: string;
  };
}

const Shipments = () => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    type: 'complete' | 'cancel';
    shipmentId: number | null;
  }>({ show: false, type: 'complete', shipmentId: null });
  const [alertMessage, setAlertMessage] = useState<{ show: boolean; message: string }>({
    show: false,
    message: '',
  });
  const [expandedShipmentId, setExpandedShipmentId] = useState<number | null>(null);

  useEffect(() => {
    loadShipments();
  }, [currentPage]);

  const loadShipments = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/shipments?page=${currentPage}&pageSize=${pageSize}`);
      setShipments(response.data.data || []);
      setTotalPages(response.data.totalPages || 1);
      setTotal(response.data.total || 0);
    } catch (error) {
      console.error('Error loading shipments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = (shipmentId: number) => {
    setConfirmModal({ show: true, type: 'complete', shipmentId });
  };

  const handleCancel = (shipmentId: number) => {
    setConfirmModal({ show: true, type: 'cancel', shipmentId });
  };

  const confirmAction = async () => {
    if (!confirmModal.shipmentId) return;

    try {
      if (confirmModal.type === 'complete') {
        await api.post(`/shipments/${confirmModal.shipmentId}/complete`);
        setAlertMessage({ show: true, message: 'Отгрузка успешно завершена' });
      } else {
        await api.post(`/shipments/${confirmModal.shipmentId}/cancel`);
        setAlertMessage({ show: true, message: 'Отгрузка успешно отменена' });
      }
      setConfirmModal({ show: false, type: 'complete', shipmentId: null });
      loadShipments();
    } catch (error: any) {
      setAlertMessage({
        show: true,
        message: error.response?.data?.message || 'Ошибка при выполнении действия',
      });
    }
  };

  const getStatusVariant = (status: string): 'success' | 'warning' | 'error' | 'neutral' => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'pending':
        return 'warning';
      case 'cancelled':
        return 'error';
      default:
        return 'neutral';
    }
  };

  const getStatusText = (status: string) => {
    const labels = {
      pending: 'В ожидании',
      completed: 'Завершена',
      cancelled: 'Отменена',
    };
    return labels[status as keyof typeof labels] || status;
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Отгрузки</h1>
            <p className="mt-1 text-sm text-gray-500">Управление отгрузками товаров</p>
          </div>
          {total > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-500 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
              <ArchiveBoxIcon className="w-4 h-4" />
              <span>Всего: <span className="font-semibold text-gray-900">{total}</span></span>
            </div>
          )}
        </div>

        {/* Alert Message */}
        {alertMessage.show && (
          <div className="bg-blue-50/50 backdrop-blur-sm border border-blue-200 text-blue-800 px-4 py-3 rounded-xl relative flex items-center shadow-sm">
            <span className="block sm:inline flex-1">{alertMessage.message}</span>
            <button
              className="ml-4 text-blue-500 hover:text-blue-700 transition-colors"
              onClick={() => setAlertMessage({ show: false, message: '' })}
            >
              <XCircleIcon className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-system-blue"></div>
          </div>
        ) : shipments.length === 0 ? (
          <Card className="p-12 text-center">
            <TruckIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Нет отгрузок</p>
          </Card>
        ) : (
          <>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        ID
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Заказ
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Склад
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Товары
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Статус
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Накладная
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
                    {shipments.map((shipment) => (
                      <tr key={shipment.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          #{shipment.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {shipment.order?.kaspi_order_id || `Заказ #${shipment.kaspi_order_id}`}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {shipment.warehouse?.name || 'Не указан'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {shipment.items && shipment.items.length > 0 ? (
                            <div className="flex items-center space-x-2">
                              <span>{shipment.items.length} товар(ов)</span>
                              <button
                                onClick={() => setExpandedShipmentId(expandedShipmentId === shipment.id ? null : shipment.id)}
                                className="text-system-blue hover:text-blue-700 transition-colors"
                              >
                                {expandedShipmentId === shipment.id ? (
                                  <ChevronUpIcon className="w-4 h-4" />
                                ) : (
                                  <ChevronDownIcon className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          ) : (
                            'Нет товаров'
                          )}
                          {expandedShipmentId === shipment.id && shipment.items && (
                            <div className="mt-2 pl-2 border-l-2 border-gray-200">
                              <ul className="space-y-1 text-xs text-gray-500">
                                {shipment.items.map((item, idx) => (
                                  <li key={idx}>
                                    {item.name} <span className="text-gray-400">(SKU: {item.sku})</span> — <span className="font-medium text-gray-700">{item.quantity} шт.</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant={getStatusVariant(shipment.status)}>
                            {getStatusText(shipment.status)}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {shipment.waybill_file_path ? (
                            <a
                              href={`http://localhost:3000${shipment.waybill_file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1 text-system-blue hover:text-blue-700 transition-colors"
                            >
                              <DocumentTextIcon className="w-4 h-4" />
                              <span>Скачать</span>
                            </a>
                          ) : (
                            <span className="text-gray-400 text-xs">Нет</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(shipment.created_at).toLocaleString('ru-RU')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex space-x-3">
                            {shipment.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleComplete(shipment.id)}
                                  className="text-system-green hover:text-green-700 font-medium transition-colors"
                                  title="Завершить"
                                >
                                  <CheckCircleIcon className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={() => handleCancel(shipment.id)}
                                  className="text-system-red hover:text-red-700 font-medium transition-colors"
                                  title="Отменить"
                                >
                                  <XCircleIcon className="w-5 h-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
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

        <ConfirmModal
          show={confirmModal.show}
          title={
            confirmModal.type === 'complete'
              ? 'Завершить отгрузку?'
              : 'Отменить отгрузку?'
          }
          message={
            confirmModal.type === 'complete'
              ? 'Это действие спишет товары со склада. Продолжить?'
              : 'Это действие освободит зарезервированные товары. Продолжить?'
          }
          confirmText={confirmModal.type === 'complete' ? 'Завершить' : 'Отменить'}
          cancelText="Отмена"
          type={confirmModal.type === 'complete' ? 'warning' : 'danger'}
          onConfirm={confirmAction}
          onCancel={() => setConfirmModal({ show: false, type: 'complete', shipmentId: null })}
        />
      </div>
    </Layout>
  );
};

export default Shipments;
