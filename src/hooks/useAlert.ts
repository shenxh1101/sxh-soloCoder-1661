import { useMemo } from 'react';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useProductStore } from '@/store/useProductStore';
import { useSystemStore } from '@/store/useSystemStore';
import type { StockAlert } from '@/types';

export const useAlert = (storeId?: string) => {
  const { checkStockAlerts } = useInventoryStore();
  const { products } = useProductStore();
  const { stores } = useSystemStore();

  return useMemo(() => {
    let alerts = checkStockAlerts();

    if (storeId) {
      alerts = alerts.filter(alert => alert.storeId === storeId);
    }

    const enrichedAlerts: (StockAlert & {
      productName: string;
      storeName: string;
      productBarcode: string;
    })[] = alerts.map(alert => {
      const product = products.find(p => p.id === alert.productId);
      const store = stores.find(s => s.id === alert.storeId);
      return {
        ...alert,
        productName: product?.name || '未知商品',
        productBarcode: product?.barcode || '',
        storeName: store?.name || '未知门店'
      };
    });

    const warningCount = alerts.filter(a => a.currentStock > 0).length;
    const outOfStockCount = alerts.filter(a => a.currentStock <= 0).length;

    return {
      alerts: enrichedAlerts,
      totalAlerts: alerts.length,
      warningCount,
      outOfStockCount
    };
  }, [checkStockAlerts, products, stores, storeId]);
};
