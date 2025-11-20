import { useState, useEffect } from 'react';
import api from '../services/auth.service';
import InsufficientStockModal from './InsufficientStockModal';

interface OrderItem {
  sku: string;
  name: string;
  quantity: number;
  price: number;
  kaspi_product_id?: number;
  available?: number;
}

interface Warehouse {
  id: number;
  name: string;
  is_default: boolean;
}

interface OrderShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  orderCode: string;
  merchantId: string;
  accountId: number;
  onSuccess: () => void;
}

const OrderShipmentModal = ({
  isOpen,
  onClose,
  orderId,
  orderCode,
  merchantId,
  accountId,
  onSuccess,
}: OrderShipmentModalProps) => {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const [selectedItems, setSelectedItems] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [checkingStock, setCheckingStock] = useState(false);
  const [stockCheckResult, setStockCheckResult] = useState<{
    success: boolean;
    missingItems?: Array<{
      sku: string;
      name: string;
      required: number;
      available: number;
      needed: number;
      kaspi_product_id: number;
    }>;
  } | null>(null);
  const [showInsufficientStockModal, setShowInsufficientStockModal] = useState(false);
  const [preferredProducts, setPreferredProducts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (isOpen) {
      loadWarehouses();
      loadOrderItems();
    }
  }, [isOpen, orderId]);

  const loadOrderItems = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/orders/${orderId}/items`);
      const itemsData = response.data || [];

      if (itemsData.length === 0) {
        // Try to sync items
        try {
          await api.post(`/orders/${orderId}/sync-items`);
          const syncedResponse = await api.get(`/orders/${orderId}/items`);
          itemsData.push(...(syncedResponse.data || []));
        } catch (error) {
          console.error('Error syncing order items:', error);
        }
      }

      // Map items to products and get stock info
      const itemsWithStock = await Promise.all(
        itemsData.map(async (item: any) => {
          try {
            // Find product by SKU using search
            const productsResponse = await api.get(
              `/kaspi-products?accountId=${accountId}&search=${encodeURIComponent(item.sku)}&page=1&pageSize=10`
            );
            const products = productsResponse.data?.data || [];
            // Find exact SKU match (search might return partial matches)
            const product = products.find((p: any) => p.sku === item.sku);

            if (product) {
              const available = (product.quantity || 0) - (product.reserved_quantity || 0);
              return {
                ...item,
                kaspi_product_id: product.id,
                available,
              };
            }
            return { ...item, available: 0, kaspi_product_id: undefined };
          } catch (error) {
            console.error('Error finding product:', error);
            return { ...item, available: 0, kaspi_product_id: undefined };
          }
        })
      );

      setItems(itemsWithStock);

      // Load preferred products and auto-select
      const skus = itemsWithStock.map((item: OrderItem) => item.sku).filter(Boolean);
      if (skus.length > 0 && merchantId) {
        try {
          const preferredResponse = await api.get(
            `/preferred-products?merchantId=${merchantId}&skus=${skus.join(',')}`
          );
          const preferred = preferredResponse.data || {};
          setPreferredProducts(preferred);

          // Auto-select preferred products
          const autoSelected: Record<number, number> = {};
          itemsWithStock.forEach((item: OrderItem) => {
            if (item.kaspi_product_id && preferred[item.sku]) {
              autoSelected[item.kaspi_product_id] = item.quantity;
            }
          });
          setSelectedItems(autoSelected);
        } catch (error) {
          console.error('Error loading preferred products:', error);
        }
      }
    } catch (error: any) {
      console.error('Error loading order items:', error);
      alert('Ошибка при загрузке товаров заказа: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const loadWarehouses = async () => {
    try {
      const response = await api.get('/warehouses');
      setWarehouses(response.data || []);
      const defaultWarehouse = response.data?.find((w: Warehouse) => w.is_default);
      if (defaultWarehouse) {
        setSelectedWarehouseId(defaultWarehouse.id);
      }
    } catch (error) {
      console.error('Error loading warehouses:', error);
    }
  };


  const handleItemToggle = (productId: number, quantity: number) => {
    if (selectedItems[productId]) {
      const newSelected = { ...selectedItems };
      delete newSelected[productId];
      setSelectedItems(newSelected);
    } else {
      setSelectedItems({ ...selectedItems, [productId]: quantity });
    }
  };

  const handleQuantityChange = (productId: number, quantity: number) => {
    const item = items.find((i) => i.kaspi_product_id === productId);
    if (!item) return;

    const maxQuantity = Math.min(quantity, item.available || 0);
    setSelectedItems({ ...selectedItems, [productId]: maxQuantity });
  };

  const handleCheckStock = async () => {
    if (!selectedWarehouseId) {
      alert('Выберите склад');
      return;
    }

    setCheckingStock(true);
    try {
      const itemsToCheck = Object.entries(selectedItems).map(([productId, quantity]) => ({
        kaspi_product_id: parseInt(productId),
        quantity,
      }));

      const response = await api.post('/shipments/check-stock', {
        orderId,
        warehouseId: selectedWarehouseId,
        items: itemsToCheck,
      });

      setStockCheckResult(response.data);
    } catch (error: any) {
      setStockCheckResult({
        success: false,
        missingItems: error.response?.data?.missingItems || [],
      });
    } finally {
      setCheckingStock(false);
    }
  };

  const handleCreateShipment = async () => {
    if (!selectedWarehouseId) {
      alert('Выберите склад');
      return;
    }

    if (Object.keys(selectedItems).length === 0) {
      alert('Выберите товары для отгрузки');
      return;
    }

    setLoading(true);
    try {
      const itemsToShip = Object.entries(selectedItems).map(([productId, quantity]) => ({
        kaspi_product_id: parseInt(productId),
        quantity,
      }));

      await api.post('/shipments/create', {
        orderId,
        warehouseId: selectedWarehouseId,
        items: itemsToShip,
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      // Check if it's a stock validation error (BadRequestException)
      if (error.response?.data?.missingItems) {
        setStockCheckResult({
          success: false,
          missingItems: error.response.data.missingItems,
        });
        setShowInsufficientStockModal(true);
      } else {
        alert(error.response?.data?.message || 'Ошибка при создании отгрузки');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const getStockColor = (available: number) => {
    if (available === 0) return 'text-red-600';
    if (available < 10) return 'text-yellow-600';
    return 'text-green-600';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Создать отгрузку для заказа {orderCode}</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Выберите склад
            </label>
            <select
              value={selectedWarehouseId || ''}
              onChange={(e) => setSelectedWarehouseId(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Выберите склад</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.name} {warehouse.is_default && '(По умолчанию)'}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2">Товары в заказе</h3>
            <div className="space-y-2">
              {items.map((item, index) => {
                const productId = item.kaspi_product_id;
                const isSelected = productId && selectedItems[productId];
                const available = item.available || 0;
                const isPreferred = productId && preferredProducts[item.sku];

                return (
                  <div
                    key={index}
                    className={`p-3 border rounded-lg ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                      } ${!productId ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={!!isSelected}
                            onChange={() => {
                              if (productId) {
                                handleItemToggle(productId, item.quantity);
                              }
                            }}
                            disabled={!productId || available === 0}
                            className="w-4 h-4"
                          />
                          <span className="font-medium">{item.name || item.sku}</span>
                          {isPreferred && (
                            <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                              Предпочтительный
                            </span>
                          )}
                          {!productId && (
                            <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                              Товар не найден на складе
                            </span>
                          )}
                        </div>
                        <div className="ml-6 text-sm text-gray-600">
                          <div>SKU: {item.sku}</div>
                          <div>Количество в заказе: {item.quantity}</div>
                          {productId ? (
                            <div className={getStockColor(available)}>
                              Доступно: {available} из {item.quantity}
                            </div>
                          ) : (
                            <div className="text-red-600">
                              Товар с таким SKU не найден в ваших товарах
                            </div>
                          )}
                        </div>
                      </div>
                      {isSelected && productId && (
                        <div className="ml-4">
                          <input
                            type="number"
                            min="0"
                            max={available}
                            value={selectedItems[productId] || item.quantity}
                            onChange={(e) =>
                              handleQuantityChange(productId, parseInt(e.target.value) || 0)
                            }
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {stockCheckResult && !stockCheckResult.success && stockCheckResult.missingItems && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <h4 className="font-semibold text-red-800 mb-2">Недостаточно товаров:</h4>
              <ul className="list-disc list-inside space-y-1">
                {stockCheckResult.missingItems.map((item, index) => (
                  <li key={index} className="text-sm text-red-700">
                    {item.name}: требуется {item.required}, доступно {item.available}, нужно
                    докупить {item.needed}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
            >
              Отмена
            </button>
            <button
              onClick={handleCheckStock}
              disabled={checkingStock || !selectedWarehouseId}
              className="px-4 py-2 text-blue-700 bg-blue-100 rounded hover:bg-blue-200 disabled:opacity-50"
            >
              {checkingStock ? 'Проверка...' : 'Проверить наличие'}
            </button>
            <button
              onClick={handleCreateShipment}
              disabled={loading || !selectedWarehouseId || Object.keys(selectedItems).length === 0}
              className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Создание...' : 'Создать отгрузку'}
            </button>
          </div>
        </div>
      </div>

      {/* Insufficient Stock Modal */}
      <InsufficientStockModal
        isOpen={showInsufficientStockModal}
        onClose={() => setShowInsufficientStockModal(false)}
        missingItems={stockCheckResult?.missingItems || []}
      />
    </div>
  );
};

export default OrderShipmentModal;

