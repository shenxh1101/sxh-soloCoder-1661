import { create } from 'zustand';
import type { Sale, SaleItem, SaleImportRow, ImportError } from '@/types';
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
  recalculateAllAmounts: () => void;
  createSale: (
    storeId: string,
    items: SaleItemInput[],
    saleDate?: string
  ) => { success: boolean; message: string; sale?: Sale };
  getStoreSales: (storeId: string) => Sale[];
  getTodaySales: (storeId: string) => { totalAmount: number; totalQuantity: number };
  getSalesByDate: (storeId: string, date: string) => Sale[];
  getSalesByDateRange: (storeId: string, startDate: string, endDate: string) => Sale[];
  batchImportSales: (
    storeId: string,
    rows: SaleImportRow[],
    saleDate: string
  ) => {
    success: boolean;
    message: string;
    errors: ImportError[];
    importedCount: number;
  };
}

export const useSaleStore = create<SaleState>((set, get) => ({
  sales: storage.get<Sale[]>(STORAGE_KEYS.SALES, []),

  initializeData: () => {
    const sales = storage.get<Sale[]>(STORAGE_KEYS.SALES, []);
    const { products } = useProductStore.getState();
    const recalculatedSales = sales.map(sale => {
      let totalAmount = 0;
      const items = sale.items.map(item => {
        const product = products.find(p => p.id === item.productId);
        const unitPrice = product?.price ?? item.unitPrice;
        const subtotal = unitPrice * item.quantity;
        totalAmount += subtotal;
        return { ...item, unitPrice, subtotal };
      });
      return { ...sale, items, totalAmount };
    });
    storage.set(STORAGE_KEYS.SALES, recalculatedSales);
    set({ sales: recalculatedSales });
  },

  recalculateAllAmounts: () => {
    const { products } = useProductStore.getState();
    const sales = get().sales.map(sale => {
      let totalAmount = 0;
      const items = sale.items.map(item => {
        const product = products.find(p => p.id === item.productId);
        const unitPrice = product?.price ?? item.unitPrice;
        const subtotal = unitPrice * item.quantity;
        totalAmount += subtotal;
        return { ...item, unitPrice, subtotal };
      });
      return { ...sale, items, totalAmount };
    });
    storage.set(STORAGE_KEYS.SALES, sales);
    set({ sales });
  },

  createSale: (storeId, items, saleDate) => {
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
      saleDate: saleDate || new Date().toISOString().split('T')[0],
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
    return get().sales
      .filter(s => s.storeId === storeId && s.saleDate === date)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getSalesByDateRange: (storeId, startDate, endDate) => {
    return get().sales
      .filter(s => {
        if (s.storeId !== storeId) return false;
        const saleDate = new Date(s.saleDate).getTime();
        return saleDate >= new Date(startDate).getTime() && saleDate <= new Date(endDate).getTime();
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  batchImportSales: (storeId, rows, saleDate) => {
    const { decreaseInventory, getInventory } = useInventoryStore.getState();
    const { products } = useProductStore.getState();
    const errors: ImportError[] = [];
    const validItems: SaleItemInput[] = [];

    rows.forEach((row, index) => {
      const rowNum = index + 2;
      if (!row.productBarcode) {
        errors.push({ row: rowNum, field: 'productBarcode', message: '商品条码不能为空' });
        return;
      }
      if (!row.quantity || row.quantity <= 0) {
        errors.push({ row: rowNum, field: 'quantity', message: '数量必须大于0' });
        return;
      }

      const product = products.find(p => p.barcode === row.productBarcode.trim());
      if (!product) {
        errors.push({ row: rowNum, field: 'productBarcode', message: `未找到条码为 ${row.productBarcode} 的商品` });
        return;
      }

      const inventory = getInventory(storeId, product.id);
      if (!inventory || inventory.quantity < row.quantity) {
        errors.push({ row: rowNum, field: 'quantity', message: `${product.name}库存不足(当前库存: ${inventory?.quantity ?? 0})` });
        return;
      }

      validItems.push({ productId: product.id, quantity: row.quantity });
    });

    if (errors.length > 0 && validItems.length === 0) {
      return { success: false, message: '所有行均存在错误，未导入任何数据', errors, importedCount: 0 };
    }

    const result = get().createSale(storeId, validItems, saleDate);
    return {
      success: result.success,
      message: result.success ? `成功导入 ${validItems.length} 条销售记录${errors.length > 0 ? `，${errors.length} 条错误已跳过` : ''}` : result.message,
      errors,
      importedCount: result.success ? validItems.length : 0
    };
  }
}));

export default useSaleStore;
