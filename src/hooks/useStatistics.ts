import { useMemo } from 'react';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useSaleStore } from '@/store/useSaleStore';
import { useTransferStore } from '@/store/useTransferStore';
import { calculateTotalInventoryValue } from '@/utils/helpers';

export const useStatistics = (storeId?: string) => {
  const { products } = useProductStore();
  const { inventory } = useInventoryStore();
  const { sales } = useSaleStore();
  const { transfers, getPendingTransfers } = useTransferStore();

  return useMemo(() => {
    const filteredInventory = storeId
      ? inventory.filter(inv => inv.storeId === storeId)
      : inventory;

    const filteredSales = storeId
      ? sales.filter(s => s.storeId === storeId)
      : sales;

    const today = new Date().toISOString().split('T')[0];
    const todaySales = filteredSales.filter(s => s.saleDate === today);

    const totalSKU = products.length;
    const totalInventoryValue = calculateTotalInventoryValue(filteredInventory, products);
    const pendingTransfers = getPendingTransfers().length;

    let todaySalesAmount = 0;
    let todaySalesQuantity = 0;
    for (const sale of todaySales) {
      todaySalesAmount += sale.totalAmount;
      for (const item of sale.items) {
        todaySalesQuantity += item.quantity;
      }
    }

    const productTurnover = products.map(product => {
      const productSales = filteredSales.flatMap(s =>
        s.items.filter(item => item.productId === product.id)
      );
      const totalSold = productSales.reduce((sum, item) => sum + item.quantity, 0);
      const totalInventoryQty = inventory
        .filter(inv => inv.productId === product.id)
        .reduce((sum, inv) => sum + inv.quantity, 0);
      const turnoverRate = totalInventoryQty > 0 ? (totalSold / totalInventoryQty) * 100 : 0;

      return {
        productId: product.id,
        productName: product.name,
        totalSold,
        totalInventoryQty,
        turnoverRate: turnoverRate.toFixed(1)
      };
    }).sort((a, b) => parseFloat(b.turnoverRate) - parseFloat(a.turnoverRate));

    const transferFrequency = products.map(product => {
      const productTransfers = transfers.flatMap(t =>
        t.items.filter(item => item.productId === product.id)
      );
      const totalTransferred = productTransfers.reduce((sum, item) => sum + item.quantity, 0);
      const transferCount = productTransfers.length;

      return {
        productId: product.id,
        productName: product.name,
        transferCount,
        totalTransferred
      };
    }).sort((a, b) => b.transferCount - a.transferCount);

    return {
      totalSKU,
      totalInventoryValue,
      pendingTransfers,
      todaySalesAmount,
      todaySalesQuantity,
      productTurnover,
      transferFrequency
    };
  }, [products, inventory, sales, transfers, storeId, getPendingTransfers]);
};
