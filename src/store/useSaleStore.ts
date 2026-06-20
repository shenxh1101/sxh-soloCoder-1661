import { create } from 'zustand';
import type { Sale, SaleItem } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockSales, generateId } from '@/utils/mock';
import { useInventoryStore } from './useInventoryStore';
import { useProductStore } from './useProductStore';

interface SaleItemInput {
  productId: string;
  quantity: number;
}

interface SaleState {
  sales: Sale[];
  initializeData: () => void;
  createSale: (
    storeId: string,
    items: SaleItemInput[]
  ) => { success: boolean; message: string; sale?: Sale };
  getStoreSales: (storeId: string) => Sale[];
  getTodaySales: (storeId: string) => { totalAmount: number; totalQuantity: number };
  getSalesByDate: (storeId: string, date: string) => Sale[];
}

export const useSaleStore = create<SaleState>((set, get) => ({
  sales: storage.get<Sale[]>(STORAGE_KEYS.SALES, []),

  initializeData: () => {
    const sales = storage.get<Sale[]>(STORAGE_KEYS.SALES, []);
    set({ sales });
  },

  createSale: (storeId, items) => {
    const { decreaseInventory, getInventory } = useInventoryStore.getState();
    const { getProductById } = useProductStore.getState();

    for (const item of items) {
      const inventory = getInventory(storeId, item.productId);
      if (!inventory || inventory.quantity < item.quantity) {
        const product = getProductById(item.productId);
        return { success: false, message: `${product?.name || '商品'}库存不足` };
      }
    }

    const saleId = generateId();
    const saleItems: SaleItem[] = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = getProductById(item.productId);
      if (!product) continue;

      const subtotal = product.price * item.quantity;
      totalAmount += subtotal;

      saleItems.push({
        id: generateId(),
        saleId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal
      });

      decreaseInventory(storeId, item.productId, item.quantity);
    }

    const newSale: Sale = {
      id: saleId,
      storeId,
      saleDate: new Date().toISOString().split('T')[0],
      totalAmount,
      createdAt: new Date(),
      items: saleItems
    };

    const sales = [...get().sales, newSale];
    storage.set(STORAGE_KEYS.SALES, sales);
    set({ sales });

    return { success: true, message: '销售记录已保存', sale: newSale };
  },

  getStoreSales: (storeId) => {
    return get().sales
      .filter(s => s.storeId === storeId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getTodaySales: (storeId) => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = get().sales.filter(
      s => s.storeId === storeId && s.saleDate === today
    );

    let totalAmount = 0;
    let totalQuantity = 0;

    for (const sale of todaySales) {
      totalAmount += sale.totalAmount;
      for (const item of sale.items) {
        totalQuantity += item.quantity;
      }
    }

    return { totalAmount, totalQuantity };
  },

  getSalesByDate: (storeId, date) => {
    return get().sales.filter(
      s => s.storeId === storeId && s.saleDate === date
    );
  }
}));

export default useSaleStore;
