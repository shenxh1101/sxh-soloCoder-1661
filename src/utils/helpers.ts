import type { InventoryStatus, Product, Inventory } from '@/types';

export const formatCurrency = (amount: number): string => {
  return `¥${amount.toFixed(2)}`;
};

export const formatDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

export const formatDateTime = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const getInventoryStatus = (
  quantity: number,
  safetyStock: number
): InventoryStatus => {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity < safetyStock) return 'warning';
  return 'normal';
};

export const getInventoryStatusColor = (status: InventoryStatus): string => {
  switch (status) {
    case 'normal':
      return 'text-green-600';
    case 'warning':
      return 'text-orange-500';
    case 'out_of_stock':
      return 'text-red-500';
    default:
      return 'text-gray-600';
  }
};

export const getInventoryStatusBg = (status: InventoryStatus): string => {
  switch (status) {
    case 'normal':
      return 'bg-green-100 text-green-800';
    case 'warning':
      return 'bg-orange-100 text-orange-800';
    case 'out_of_stock':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const getInventoryStatusText = (status: InventoryStatus): string => {
  switch (status) {
    case 'normal':
      return '正常';
    case 'warning':
      return '预警';
    case 'out_of_stock':
      return '缺货';
    default:
      return '未知';
  }
};

export const getTransferStatusColor = (status: string): string => {
  switch (status) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'approved':
      return 'bg-green-100 text-green-800';
    case 'rejected':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const getTransferStatusText = (status: string): string => {
  switch (status) {
    case 'pending':
      return '待审批';
    case 'approved':
      return '已通过';
    case 'rejected':
      return '已驳回';
    default:
      return '未知';
  }
};

export const calculateTotalInventoryValue = (
  inventory: Inventory[],
  products: Product[]
): number => {
  return inventory.reduce((total, inv) => {
    const product = products.find(p => p.id === inv.productId);
    return total + (product ? product.price * inv.quantity : 0);
  }, 0);
};

export const calculateStoreInventoryValue = (
  inventory: Inventory[],
  products: Product[],
  storeId: string
): number => {
  return inventory
    .filter(inv => inv.storeId === storeId)
    .reduce((total, inv) => {
      const product = products.find(p => p.id === inv.productId);
      return total + (product ? product.price * inv.quantity : 0);
    }, 0);
};

export const generateBarcode = (): string => {
  return '69' + Math.random().toString().slice(2, 13);
};
