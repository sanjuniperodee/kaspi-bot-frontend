import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import CompetitorBadge from '../components/CompetitorBadge';
import CompetitorPricesModal from '../components/CompetitorPricesModal';
import { useCompetitorPrices } from '../hooks/useCompetitorPrices';
import api from '../services/auth.service';
import { Button, Card, Input, Badge } from '../components/UIComponents';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  ArrowsUpDownIcon,
  ArrowPathIcon,
  TrashIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  EyeIcon,
  EyeSlashIcon,
  ShoppingBagIcon,
  LinkIcon
} from '@heroicons/react/24/outline';

interface KaspiProduct {
  id: number;
  sku: string;
  title: string;
  brand?: string;
  price: number;
  min_price: number | null;
  shop_link: string;
  merchant_id: string;
  city_id?: number;
  price0?: number;
  price1?: number;
  price2?: number;
  merchant_name_1?: string;
  merchant_name_2?: string;
  merchant_name_3?: string;
  place?: number;
  prices_received_at?: string;
  queue_status: number;
  is_active?: boolean;
  quantity?: number;
  reserved_quantity?: number;
  warehouse_id?: number;
  created_at: string;
}

interface KaspiAccount {
  id: number;
  kaspi_email: string;
  merchant_id?: string;
}

const Products = () => {
  const [products, setProducts] = useState<KaspiProduct[]>([]);
  const [accounts, setAccounts] = useState<KaspiAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    kaspi_account_id: '',
    sku: '',
    title: '',
    brand: '',
    price: '',
    min_price: '',
    shop_link: '',
    merchant_id: '',
    city_id: '',
  });
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [editingMinPrice, setEditingMinPrice] = useState<number | null>(null);
  const [minPriceValue, setMinPriceValue] = useState<string>('');
  const [editingQuantity, setEditingQuantity] = useState<number | null>(null);
  const [quantityValue, setQuantityValue] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'price' | 'place' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(() => {
    const saved = localStorage.getItem('products_view_mode');
    return (saved === 'grid' || saved === 'table') ? saved : 'grid';
  });
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'queue'>('all');
  const [togglingStatus, setTogglingStatus] = useState<number | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    type: 'delete' | 'deactivate' | 'activate';
    productId: number | null;
    productTitle?: string;
  }>({
    show: false,
    type: 'delete',
    productId: null,
  });
  const [syncConfirmModal, setSyncConfirmModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inQueue: 0,
    withMinPrice: 0,
    topPlace: 0,
  });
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

  // Competitor prices hook
  const {
    competitorModal,
    loadingPrices,
    syncingPrices,
    fetchCompetitorPrices,
    syncCompetitorPrices,
    refreshCompetitorPrices,
    closeCompetitorModal,
  } = useCompetitorPrices();

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setAlertModal({ show: true, title, message, type });
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccountId) {
      loadProducts(selectedAccountId);
      loadStatistics(selectedAccountId);
    }
  }, [selectedAccountId, currentPage, searchQuery]);

  // Save viewMode to localStorage
  useEffect(() => {
    localStorage.setItem('products_view_mode', viewMode);
  }, [viewMode]);

  const loadAccounts = async () => {
    try {
      const response = await api.get('/kaspi-accounts');
      const data = response.data || {};
      const accountsList = Array.isArray(data) ? data : (data.data || []);
      setAccounts(accountsList);

      if (accountsList.length > 0 && !selectedAccountId) {
        setSelectedAccountId(accountsList[0].id);
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  const loadProducts = async (accountId: number) => {
    if (!accountId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params: any = {
        accountId,
        page: currentPage,
        pageSize,
      };
      if (searchQuery) {
        params.search = searchQuery;
      }
      const response = await api.get('/kaspi-products', { params });
      const data = response.data || {};

      if (Array.isArray(data)) {
        setProducts(data);
        setTotalPages(1);
        setTotal(data.length);
      } else {
        setProducts(data.data || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      }
    } catch (error: any) {
      console.error('Error loading products:', error);
      setProducts([]);
      setTotalPages(1);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/kaspi-products', {
        ...formData,
        kaspi_account_id: parseInt(formData.kaspi_account_id),
        price: parseFloat(formData.price),
        min_price: parseFloat(formData.min_price),
        city_id: formData.city_id ? parseInt(formData.city_id) : undefined,
      });
      setShowModal(false);
      setFormData({
        kaspi_account_id: selectedAccountId?.toString() || '',
        sku: '',
        title: '',
        brand: '',
        price: '',
        min_price: '',
        shop_link: '',
        merchant_id: '',
        city_id: '',
      });
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
      showAlert('Успешно', 'Товар успешно добавлен!', 'success');
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при добавлении товара', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    const product = products.find((p) => p.id === id);
    setConfirmModal({
      show: true,
      type: 'delete',
      productId: id,
      productTitle: product?.title,
    });
  };

  const confirmDelete = async () => {
    if (!confirmModal.productId) return;
    try {
      await api.delete(`/kaspi-products/${confirmModal.productId}`);
      setConfirmModal({ show: false, type: 'delete', productId: null });
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
    } catch (error) {
      showAlert('Ошибка', 'Ошибка при удалении товара', 'error');
    }
  };

  const handleEditMinPrice = (product: KaspiProduct) => {
    setEditingMinPrice(product.id);
    setMinPriceValue(product.min_price?.toString() || '');
  };

  const handleSaveMinPrice = async (productId: number) => {
    try {
      const value = parseFloat(minPriceValue);
      if (isNaN(value) || value < 0) {
        showAlert('Ошибка', 'Введите корректное значение минимальной цены', 'error');
        return;
      }

      await api.patch(`/kaspi-products/${productId}`, {
        min_price: value,
      });

      setEditingMinPrice(null);
      setMinPriceValue('');
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при обновлении минимальной цены', 'error');
    }
  };

  const handleCancelEditMinPrice = () => {
    setEditingMinPrice(null);
    setMinPriceValue('');
  };

  const handleEditQuantity = (product: KaspiProduct) => {
    setEditingQuantity(product.id);
    setQuantityValue(product.quantity?.toString() || '0');
  };

  const handleSaveQuantity = async (productId: number) => {
    try {
      const value = parseFloat(quantityValue);
      if (isNaN(value) || value < 0) {
        showAlert('Ошибка', 'Введите корректное значение остатка', 'error');
        return;
      }

      await api.patch(`/kaspi-products/${productId}`, {
        quantity: value,
      });

      setEditingQuantity(null);
      setQuantityValue('');
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при обновлении остатка', 'error');
    }
  };

  const handleCancelEditQuantity = () => {
    setEditingQuantity(null);
    setQuantityValue('');
  };

  const [editingReserved, setEditingReserved] = useState<number | null>(null);
  const [reservedValue, setReservedValue] = useState<string>('');

  const handleEditReserved = (product: KaspiProduct) => {
    setEditingReserved(product.id);
    setReservedValue(product.reserved_quantity?.toString() || '0');
  };

  const handleSaveReserved = async (productId: number) => {
    try {
      const value = parseFloat(reservedValue);
      if (isNaN(value) || value < 0) {
        showAlert('Ошибка', 'Введите корректное значение резерва', 'error');
        return;
      }

      await api.patch(`/kaspi-products/${productId}`, {
        reserved_quantity: value,
      });

      setEditingReserved(null);
      setReservedValue('');
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при обновлении резерва', 'error');
    }
  };

  const handleCancelEditReserved = () => {
    setEditingReserved(null);
    setReservedValue('');
  };

  const getAvailableQuantity = (product: KaspiProduct): number => {
    const qty = product.quantity || 0;
    const reserved = product.reserved_quantity || 0;
    return Math.max(0, qty - reserved);
  };

  const getStockStatusColor = (product: KaspiProduct): string => {
    const available = getAvailableQuantity(product);
    if (available === 0) return 'text-system-red';
    if (available < 10) return 'text-system-orange';
    return 'text-system-green';
  };

  const handleToggleProductStatus = async (productId: number, activate: boolean) => {
    const product = products.find((p) => p.id === productId);
    setConfirmModal({
      show: true,
      type: activate ? 'activate' : 'deactivate',
      productId,
      productTitle: product?.title,
    });
  };

  const confirmToggleStatus = async () => {
    if (!confirmModal.productId) return;
    const activate = confirmModal.type === 'activate';

    setTogglingStatus(confirmModal.productId);
    setConfirmModal({ show: false, type: 'delete', productId: null });

    try {
      const response = await api.post(`/kaspi-products/${confirmModal.productId}/toggle-status`, {
        activate,
      });
      showAlert('Успешно', response.data.message || `Товар успешно ${activate ? 'активирован' : 'деактивирован'}`, 'success');
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || `Ошибка при ${activate ? 'активации' : 'деактивации'} товара`, 'error');
    } finally {
      setTogglingStatus(null);
    }
  };

  const handleSyncProducts = () => {
    if (!selectedAccountId) {
      showAlert('Ошибка', 'Выберите аккаунт для синхронизации', 'error');
      return;
    }
    setSyncConfirmModal(true);
  };

  const confirmSyncProducts = async () => {
    setSyncConfirmModal(false);
    if (!selectedAccountId) return;

    setSyncing(true);
    try {
      const response = await api.post(`/kaspi-accounts/${selectedAccountId}/sync-products`);
      showAlert(
        'Синхронизация завершена',
        response.data.message ||
        `Синхронизация завершена! Добавлено: ${response.data.synced}, Обновлено: ${response.data.updated}`,
        'success'
      );
      if (selectedAccountId) {
        loadProducts(selectedAccountId);
      }
    } catch (error: any) {
      showAlert('Ошибка', error.response?.data?.message || 'Ошибка при синхронизации товаров', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...products];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query) ||
          p.brand?.toLowerCase().includes(query),
      );
    }

    if (filterStatus === 'active') {
      filtered = filtered.filter((p) => p.queue_status === 0);
    } else if (filterStatus === 'queue') {
      filtered = filtered.filter((p) => p.queue_status !== 0);
    }

    filtered.sort((a, b) => {
      let aVal: any = a[sortBy];
      let bVal: any = b[sortBy];

      if (sortBy === 'title') {
        aVal = aVal?.toLowerCase() || '';
        bVal = bVal?.toLowerCase() || '';
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [products, searchQuery, sortBy, sortOrder, filterStatus]);

  const loadStatistics = async (accountId: number) => {
    if (!accountId) return;

    try {
      const response = await api.get(`/kaspi-products/statistics/${accountId}`);
      setStats(response.data || {
        total: 0,
        active: 0,
        inQueue: 0,
        withMinPrice: 0,
        topPlace: 0,
      });
    } catch (error) {
      console.error('Error loading statistics:', error);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Товары</h1>
            <p className="mt-1 text-sm text-gray-500">Управление товарами Kaspi</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {accounts.length > 0 && (
              <div className="relative">
                <select
                  value={selectedAccountId || ''}
                  onChange={(e) => setSelectedAccountId(parseInt(e.target.value))}
                  className="appearance-none bg-white/50 backdrop-blur-sm border border-gray-200 text-gray-700 py-2 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all duration-200 cursor-pointer"
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.kaspi_email}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            )}
            {selectedAccountId && (
              <Button
                variant="secondary"
                onClick={handleSyncProducts}
                isLoading={syncing}
                icon={<ArrowPathIcon className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />}
              >
                {syncing ? 'Синхронизация...' : 'Синхронизировать'}
              </Button>
            )}
            <Button
              variant="primary"
              onClick={() => {
                if (accounts.length === 0) {
                  showAlert('Ошибка', 'Сначала добавьте Kaspi аккаунт', 'error');
                  return;
                }
                setFormData({
                  ...formData,
                  kaspi_account_id: selectedAccountId?.toString() || accounts[0].id.toString(),
                });
                setShowModal(true);
              }}
              icon={<PlusIcon className="w-4 h-4" />}
            >              Добавить товар
            </Button>
            <Button
              onClick={async () => {
                try {
                  const result = await syncCompetitorPrices(undefined, selectedAccountId || undefined);
                  showAlert('Успех', result.message, 'success');
                  loadProducts(selectedAccountId || 0); // Refresh products to show new competitor data
                } catch (error: any) {
                  showAlert('Ошибка', error.message || 'Не удалось синхронизировать цены', 'error');
                }
              }}
              disabled={syncingPrices || !selectedAccountId}
              icon={<ArrowPathIcon className={`w-4 h-4 ${syncingPrices ? 'animate-spin' : ''}`} />}
              variant="secondary"
            >
              {syncingPrices ? 'Синхронизация...' : 'Обновить цены'}
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        {products.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className="p-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-white to-gray-50">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Всего</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-white to-green-50/50">
              <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Активные</p>
              <p className="text-2xl font-bold text-green-700 mt-1">{stats.active}</p>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-white to-yellow-50/50">
              <p className="text-xs font-medium text-yellow-600 uppercase tracking-wider">В очереди</p>
              <p className="text-2xl font-bold text-yellow-700 mt-1">{stats.inQueue}</p>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-white to-blue-50/50">
              <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">С мин. ценой</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{stats.withMinPrice}</p>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-white to-purple-50/50">
              <p className="text-xs font-medium text-purple-600 uppercase tracking-wider">1-е место</p>
              <p className="text-2xl font-bold text-purple-700 mt-1">{stats.topPlace}</p>
            </Card>
          </div>
        )}

        {/* Filters and Search */}
        {products.length > 0 && (
          <Card className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <Input
                  placeholder="Поиск по названию, SKU, бренду..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  icon={<MagnifyingGlassIcon className="w-5 h-5" />}
                />
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-2 bg-gray-100/50 p-1 rounded-lg">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${filterStatus === 'all'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  Все
                </button>
                <button
                  onClick={() => setFilterStatus('active')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${filterStatus === 'active'
                    ? 'bg-white text-green-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  Активные
                </button>
                <button
                  onClick={() => setFilterStatus('queue')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${filterStatus === 'queue'
                    ? 'bg-white text-yellow-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  В очереди
                </button>
              </div>

              {/* Sort */}
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="appearance-none bg-gray-50 border border-gray-200 text-gray-700 py-2 pl-3 pr-8 rounded-lg focus:outline-none focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue text-sm cursor-pointer"
                  >
                    <option value="created_at">Дата добавления</option>
                    <option value="title">Название</option>
                    <option value="price">Цена</option>
                    <option value="place">Место</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                    <ArrowsUpDownIcon className="h-4 w-4" />
                  </div>
                </div>
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-gray-500"
                  title={sortOrder === 'asc' ? 'По возрастанию' : 'По убыванию'}
                >
                  {sortOrder === 'asc' ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </button>
              </div>

              {/* View Mode */}
              <div className="flex items-center space-x-1 bg-gray-100/50 p-1 rounded-lg">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-md transition-all duration-200 ${viewMode === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  title="Сетка"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-md transition-all duration-200 ${viewMode === 'table' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  title="Таблица"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
            </div>
          </Card>
        )}

        {/* Content */}
        {accounts.length === 0 ? (
          <Card className="p-12 text-center">
            <ShoppingBagIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-6 text-lg">Сначала добавьте Kaspi аккаунт</p>
            <Link to="/accounts">
              <Button variant="primary" icon={<PlusIcon className="w-5 h-5" />}>
                Добавить аккаунт
              </Button>
            </Link>
          </Card>
        ) : loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-system-blue"></div>
          </div>
        ) : filteredAndSortedProducts.length === 0 ? (
          <Card className="p-12 text-center">
            <MagnifyingGlassIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-6 text-lg">
              {searchQuery ? 'Товары не найдены по вашему запросу' : 'У вас пока нет товаров'}
            </p>
            {!searchQuery && (
              <Button variant="primary" onClick={() => setShowModal(true)} icon={<PlusIcon className="w-5 h-5" />}>
                Добавить первый товар
              </Button>
            )}
          </Card>
        ) : (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAndSortedProducts.map((product) => (
                  <Card key={product.id} className="hover:shadow-lg transition-shadow duration-200">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-gray-900 truncate mb-1" title={product.title}>{product.title}</h3>
                        {product.brand && (
                          <p className="text-sm text-gray-500 mb-2">{product.brand}</p>
                        )}
                        <p className="text-xs text-gray-400 font-mono">SKU: {product.sku}</p>
                      </div>
                      <Badge variant={product.queue_status === 0 ? 'success' : 'warning'}>
                        {product.queue_status === 0 ? 'Активен' : 'В очереди'}
                      </Badge>
                    </div>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">Текущая цена</span>
                        <span className="text-lg font-bold text-gray-900">{Math.round(product.price)} ₸</span>
                      </div>

                      {product.price0 && (
                        <div className="flex items-center justify-between text-sm px-1">
                          <span className="text-gray-500">Конкурент</span>
                          <span className="font-semibold text-system-blue">{Math.round(product.price0)} ₸</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                        <span className="text-sm font-medium text-gray-700">Мин. цена</span>
                        {editingMinPrice === product.id ? (
                          <div className="flex items-center space-x-2">
                            <input
                              type="number"
                              value={minPriceValue}
                              onChange={(e) => setMinPriceValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveMinPrice(product.id);
                                if (e.key === 'Escape') handleCancelEditMinPrice();
                              }}
                              className="w-24 px-2 py-1 border border-system-blue rounded text-sm focus:outline-none"
                              autoFocus
                            />
                            <button onClick={() => handleSaveMinPrice(product.id)} className="text-green-600 hover:text-green-700">
                              <CheckIcon className="w-5 h-5" />
                            </button>
                            <button onClick={handleCancelEditMinPrice} className="text-red-600 hover:text-red-700">
                              <XMarkIcon className="w-5 h-5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <span className="text-lg font-bold text-system-blue">
                              {product.min_price ? `${Math.round(product.min_price)} ₸` : '—'}
                            </span>
                            <button
                              onClick={() => handleEditMinPrice(product)}
                              className="text-gray-400 hover:text-system-blue transition-colors"
                            >
                              <PencilIcon className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4 pt-4 border-t border-gray-100">
                      <div className="text-center p-2 bg-gray-50 rounded-lg">
                        <span className="text-xs text-gray-500 block mb-1">Остаток</span>
                        {editingQuantity === product.id ? (
                          <div className="flex items-center justify-center space-x-1">
                            <input
                              type="number"
                              value={quantityValue}
                              onChange={(e) => setQuantityValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveQuantity(product.id);
                                if (e.key === 'Escape') handleCancelEditQuantity();
                              }}
                              className="w-12 px-1 py-0.5 text-xs border border-system-blue rounded focus:outline-none text-center"
                              autoFocus
                            />
                            <button onClick={() => handleSaveQuantity(product.id)} className="text-green-600">
                              <CheckIcon className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center space-x-1 group cursor-pointer" onClick={() => handleEditQuantity(product)}>
                            <span className={`font-bold ${getStockStatusColor(product)}`}>{Math.round(product.quantity || 0)}</span>
                            <PencilIcon className="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100" />
                          </div>
                        )}
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded-lg">
                        <span className="text-xs text-gray-500 block mb-1">Резерв</span>
                        {editingReserved === product.id ? (
                          <div className="flex items-center justify-center space-x-1">
                            <input
                              type="number"
                              value={reservedValue}
                              onChange={(e) => setReservedValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveReserved(product.id);
                                if (e.key === 'Escape') handleCancelEditReserved();
                              }}
                              className="w-12 px-1 py-0.5 text-xs border border-system-blue rounded focus:outline-none text-center"
                              autoFocus
                            />
                            <button onClick={() => handleSaveReserved(product.id)} className="text-green-600">
                              <CheckIcon className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center space-x-1 group cursor-pointer" onClick={() => handleEditReserved(product)}>
                            <span className="font-bold text-gray-700">{Math.round(product.reserved_quantity || 0)}</span>
                            <PencilIcon className="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100" />
                          </div>
                        )}
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded-lg">
                        <span className="text-xs text-gray-500 block mb-1">Доступно</span>
                        <span className={`font-bold ${getStockStatusColor(product)}`}>
                          {Math.round(getAvailableQuantity(product))}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-4 pt-4 border-t border-gray-100">
                      <div className="flex-1">
                        <p className="text-xs text-gray-500 mb-2">Позиция</p>
                        <CompetitorBadge
                          place={product.place || 0}
                          ourPrice={product.price}
                          price0={product.price0}
                          price1={product.price1}
                          price2={product.price2}
                        />
                      </div>
                      {product.price0 && (
                        <button
                          onClick={() => fetchCompetitorPrices(product.id, product.title)}
                          className="ml-2 px-3 py-1.5 text-xs font-medium text-system-blue hover:bg-blue-50 rounded-lg transition-colors"
                          disabled={loadingPrices}
                        >
                          {loadingPrices ? 'Загрузка...' : 'Детали'}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <a
                          href={product.shop_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-1 text-system-blue hover:text-blue-700 text-sm font-medium transition-colors"
                        >
                          <LinkIcon className="w-4 h-4" />
                          <span>Открыть на Kaspi</span>
                        </a>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="flex items-center space-x-1 text-system-red hover:text-red-700 text-sm font-medium transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                          <span>Удалить</span>
                        </button>
                      </div>
                      {product.is_active === false ? (
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full bg-system-green hover:bg-green-600"
                          onClick={() => handleToggleProductStatus(product.id, true)}
                          disabled={togglingStatus === product.id}
                          isLoading={togglingStatus === product.id}
                          icon={!togglingStatus ? <EyeIcon className="w-4 h-4" /> : undefined}
                        >
                          {togglingStatus === product.id ? 'Обработка...' : 'Активировать'}
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-gray-500 hover:text-system-red hover:bg-red-50"
                          onClick={() => handleToggleProductStatus(product.id, false)}
                          disabled={togglingStatus === product.id}
                          isLoading={togglingStatus === product.id}
                          icon={!togglingStatus ? <EyeSlashIcon className="w-4 h-4" /> : undefined}
                        >
                          {togglingStatus === product.id ? 'Обработка...' : 'Снять с продажи'}
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50/50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Название</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Цена</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Мин. цена</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Место</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Остаток</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Резерв</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Доступно</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статус</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredAndSortedProducts.map((product) => (
                        <tr key={product.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">{product.sku}</td>
                          <td className="px-6 py-4">
                            <div className="max-w-xs">
                              <div className="text-sm font-medium text-gray-900 truncate" title={product.title}>{product.title}</div>
                              {product.brand && <div className="text-xs text-gray-500">{product.brand}</div>}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-gray-900">{Math.round(product.price)} ₸</div>
                            {product.price0 && <div className="text-xs text-gray-500">Конкурент: {Math.round(product.price0)} ₸</div>}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {editingMinPrice === product.id ? (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="number"
                                  value={minPriceValue}
                                  onChange={(e) => setMinPriceValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveMinPrice(product.id);
                                    if (e.key === 'Escape') handleCancelEditMinPrice();
                                  }}
                                  className="w-20 px-2 py-1 border border-system-blue rounded text-sm focus:outline-none"
                                  autoFocus
                                />
                                <button onClick={() => handleSaveMinPrice(product.id)} className="text-green-600 hover:text-green-700">
                                  <CheckIcon className="w-4 h-4" />
                                </button>
                                <button onClick={handleCancelEditMinPrice} className="text-red-600 hover:text-red-700">
                                  <XMarkIcon className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2 group">
                                <span className="text-sm text-gray-900">
                                  {product.min_price ? `${Math.round(product.min_price)} ₸` : <span className="text-gray-400 italic">—</span>}
                                </span>
                                <button
                                  onClick={() => handleEditMinPrice(product)}
                                  className="text-gray-400 hover:text-system-blue opacity-0 group-hover:opacity-100 transition-all"
                                >
                                  <PencilIcon className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <CompetitorBadge
                              place={product.place || 0}
                              ourPrice={product.price}
                              price0={product.price0}
                              price1={product.price1}
                              price2={product.price2}
                            />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {editingQuantity === product.id ? (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="number"
                                  value={quantityValue}
                                  onChange={(e) => setQuantityValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveQuantity(product.id);
                                    if (e.key === 'Escape') handleCancelEditQuantity();
                                  }}
                                  className="w-20 px-2 py-1 border border-system-blue rounded text-sm focus:outline-none"
                                  autoFocus
                                />
                                <button onClick={() => handleSaveQuantity(product.id)} className="text-green-600 hover:text-green-700">
                                  <CheckIcon className="w-4 h-4" />
                                </button>
                                <button onClick={handleCancelEditQuantity} className="text-red-600 hover:text-red-700">
                                  <XMarkIcon className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2 group cursor-pointer" onClick={() => handleEditQuantity(product)}>
                                <span className={`text-sm font-medium ${getStockStatusColor(product)}`}>
                                  {Math.round(product.quantity || 0)}
                                </span>
                                <PencilIcon className="w-3.5 h-3.5 text-gray-300 opacity-0 group-hover:opacity-100" />
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {editingReserved === product.id ? (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="number"
                                  value={reservedValue}
                                  onChange={(e) => setReservedValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveReserved(product.id);
                                    if (e.key === 'Escape') handleCancelEditReserved();
                                  }}
                                  className="w-20 px-2 py-1 border border-system-blue rounded text-sm focus:outline-none"
                                  autoFocus
                                />
                                <button onClick={() => handleSaveReserved(product.id)} className="text-green-600 hover:text-green-700">
                                  <CheckIcon className="w-4 h-4" />
                                </button>
                                <button onClick={handleCancelEditReserved} className="text-red-600 hover:text-red-700">
                                  <XMarkIcon className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2 group cursor-pointer" onClick={() => handleEditReserved(product)}>
                                <span>{Math.round(product.reserved_quantity || 0)}</span>
                                <PencilIcon className="w-3.5 h-3.5 text-gray-300 opacity-0 group-hover:opacity-100" />
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`text-sm font-semibold ${getStockStatusColor(product)}`}>
                              {Math.round(getAvailableQuantity(product))}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge variant={product.queue_status === 0 ? 'success' : 'warning'}>
                              {product.queue_status === 0 ? 'Активен' : 'В очереди'}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex items-center space-x-3">
                              <a href={product.shop_link} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-system-blue transition-colors" title="Открыть">
                                <LinkIcon className="w-5 h-5" />
                              </a>
                              {product.is_active === false ? (
                                <button
                                  onClick={() => handleToggleProductStatus(product.id, true)}
                                  disabled={togglingStatus === product.id}
                                  className="text-green-600 hover:text-green-800 transition-colors"
                                  title="Активировать"
                                >
                                  {togglingStatus === product.id ? <div className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div> : <EyeIcon className="w-5 h-5" />}
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleToggleProductStatus(product.id, false)}
                                  disabled={togglingStatus === product.id}
                                  className="text-gray-400 hover:text-system-red transition-colors"
                                  title="Снять с продажи"
                                >
                                  {togglingStatus === product.id ? <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div> : <EyeSlashIcon className="w-5 h-5" />}
                                </button>
                              )}
                              <button onClick={() => handleDelete(product.id)} className="text-gray-400 hover:text-system-red transition-colors" title="Удалить">
                                <TrashIcon className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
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

      {/* Confirm Modal */}
      <ConfirmModal
        show={confirmModal.show}
        title={
          confirmModal.type === 'delete' ? 'Удалить товар?' :
            confirmModal.type === 'deactivate' ? 'Деактивировать товар?' :
              'Активировать товар?'
        }
        message={
          confirmModal.type === 'delete' ? `Товар "${confirmModal.productTitle}" будет удален из базы данных. Это действие нельзя отменить.` :
            confirmModal.type === 'deactivate' ? `Товар "${confirmModal.productTitle}" будет снят с продажи в Kaspi.` :
              `Товар "${confirmModal.productTitle}" будет выставлен на продажу в Kaspi.`
        }
        confirmText={
          confirmModal.type === 'delete' ? 'Удалить' :
            confirmModal.type === 'deactivate' ? 'Деактивировать' :
              'Активировать'
        }
        cancelText="Отмена"
        onConfirm={() => {
          if (confirmModal.type === 'delete') confirmDelete();
          else confirmToggleStatus();
        }}
        onCancel={() => setConfirmModal({ show: false, type: 'delete', productId: null })}
        type={confirmModal.type === 'delete' ? 'danger' : confirmModal.type === 'deactivate' ? 'warning' : 'info'}
      />

      {/* Add Product Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="sticky top-0 bg-white/50 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <h3 className="text-lg font-semibold text-gray-900">Добавить товар</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Kaspi Аккаунт *</label>
                  <div className="relative">
                    <select
                      required
                      value={formData.kaspi_account_id}
                      onChange={(e) => setFormData({ ...formData, kaspi_account_id: e.target.value })}
                      className="w-full appearance-none bg-gray-50/50 border border-gray-200 text-gray-900 py-2.5 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-system-blue/20 focus:border-system-blue transition-all duration-200"
                    >
                      <option value="">Выберите аккаунт</option>
                      {accounts.map((account) => (
                        <option key={account.id} value={account.id}>{account.kaspi_email}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
                <div>
                  <Input
                    label="SKU *"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="12345678"
                  />
                </div>
                <div>
                  <Input
                    label="Merchant ID *"
                    required
                    value={formData.merchant_id}
                    onChange={(e) => setFormData({ ...formData, merchant_id: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Название товара *"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div>
                  <Input
                    label="Бренд"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  />
                </div>
                <div>
                  <Input
                    label="Цена *"
                    type="number"
                    step="1"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="10000"
                  />
                </div>
                <div>
                  <Input
                    label="Мин. цена *"
                    type="number"
                    step="1"
                    required
                    value={formData.min_price}
                    onChange={(e) => setFormData({ ...formData, min_price: e.target.value })}
                    placeholder="5000"
                  />
                  <p className="mt-1 text-xs text-gray-500">Нижний порог цены</p>
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Ссылка на товар *"
                    type="url"
                    required
                    value={formData.shop_link}
                    onChange={(e) => setFormData({ ...formData, shop_link: e.target.value })}
                    placeholder="https://kaspi.kz/shop/..."
                  />
                </div>
                <div>
                  <Input
                    label="City ID"
                    type="number"
                    value={formData.city_id}
                    onChange={(e) => setFormData({ ...formData, city_id: e.target.value })}
                    placeholder="750000000"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100">
                <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
                  Отмена
                </Button>
                <Button variant="primary" type="submit">
                  Добавить товар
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

      {/* Sync Confirm Modal */}
      <ConfirmModal
        show={syncConfirmModal}
        title="Синхронизация товаров"
        message="Синхронизировать товары с Kaspi? Это может занять некоторое время."
        confirmText="Синхронизировать"
        cancelText="Отмена"
        onConfirm={confirmSyncProducts}
        onCancel={() => setSyncConfirmModal(false)}
        type="info"
      />

      {/* Competitor Prices Modal */}
      <CompetitorPricesModal
        isOpen={competitorModal.isOpen}
        onClose={closeCompetitorModal}
        productTitle={competitorModal.productTitle}
        ourPrice={competitorModal.data?.our_price || 0}
        price0={competitorModal.data?.price0}
        price1={competitorModal.data?.price1}
        price2={competitorModal.data?.price2}
        merchant_name_1={competitorModal.data?.merchant_name_1}
        merchant_name_2={competitorModal.data?.merchant_name_2}
        merchant_name_3={competitorModal.data?.merchant_name_3}
        place={competitorModal.data?.place || 0}
        offers={competitorModal.data?.offers}
        pricesReceivedAt={competitorModal.data?.prices_received_at}
        onRefresh={refreshCompetitorPrices}
        isLoading={loadingPrices}
      />
    </Layout>
  );
};

export default Products;
