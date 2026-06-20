import { create } from 'zustand';
import type { Inventory, StockAlert, ProductImportRow, ImportError } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockInventory, generateId } from '@/utils/mock';
import { useProductStore } from './useProductStore';
import { useSystemStore } from './useSystemStore';

interface InventoryState {
  inventory: Inventory[];
  initializeData: () => void;
  updateInventory: (storeId: string, productId: string, quantity: number) => void;
  increaseInventory: (storeId: string, productId: string, quantity: number) => void;
  decreaseInventory: (storeId: string, productId: string, quantity: number) => boolean;
  getInventory: (storeId: string, productId: string) => Inventory | undefined;
  getStoreInventory: (storeId: string) => Inventory[];
  getProductInventory: (productId: string) => Inventory[];
  checkStockAlerts: () => StockAlert[];
  getReplenishmentSuggestion: (
    productId: string,
    toStoreId: string,
    neededQuantity: number
  ) => {
    fromStoreId: string | null;
    fromStoreName: string | null;
    availableStock: number;
    suggestedQuantity: number;
  };
  batchImportProducts: (
    rows: ProductImportRow[],
    storeId: string
  ) => {
    success: boolean;
    message: string;
    errors: ImportError[];
    importedCount: number;
    updatedCount: number;
  };
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  inventory: storage.get<Inventory[]>(STORAGE_KEYS.INVENTORY, []),

  initializeData: () => {
    const inventory = storage.get<Inventory[]>(STORAGE_KEYS.INVENTORY, []);
    set({ inventory });
  },

  updateInventory: (storeId, productId, quantity) => {
    const inventory = [...get().inventory];
    const existingIndex = inventory.findIndex(
      inv => inv.storeId === storeId && inv.productId === productId
    );

    if (existingIndex >= 0) {
      inventory[existingIndex] = {
        ...inventory[existingIndex],
        quantity,
        updatedAt: new Date()
      };
    } else {
      inventory.push({
        id: generateId(),
        storeId,
        productId,
        quantity,
        updatedAt: new Date()
      });
    }

    storage.set(STORAGE_KEYS.INVENTORY, inventory);
    set({ inventory });
  },

  increaseInventory: (storeId, productId, quantity) => {
    const inventory = [...get().inventory];
    const existingIndex = inventory.findIndex(
      inv => inv.storeId === storeId && inv.productId === productId
    );

    if (existingIndex >= 0) {
      inventory[existingIndex] = {
        ...inventory[existingIndex],
        quantity: inventory[existingIndex].quantity + quantity,
        updatedAt: new Date()
      };
    } else {
      inventory.push({
        id: generateId(),
        storeId,
        productId,
        quantity,
        updatedAt: new Date()
      });
    }

    storage.set(STORAGE_KEYS.INVENTORY, inventory);
    set({ inventory });
  },

  decreaseInventory: (storeId, productId, quantity) => {
    const inventory = [...get().inventory];
    const existingIndex = inventory.findIndex(
      inv => inv.storeId === storeId && inv.productId === productId
    );

    if (existingIndex >= 0 && inventory[existingIndex].quantity >= quantity) {
      inventory[existingIndex] = {
        ...inventory[existingIndex],
        quantity: inventory[existingIndex].quantity - quantity,
        updatedAt: new Date()
      };
      storage.set(STORAGE_KEYS.INVENTORY, inventory);
      set({ inventory });
      return true;
    }

    return false;
  },

  getInventory: (storeId, productId) => {
    return get().inventory.find(
      inv => inv.storeId === storeId && inv.productId === productId
    );
  },

  getStoreInventory: (storeId) => {
    return get().inventory.filter(inv => inv.storeId === storeId);
  },

  getProductInventory: (productId) => {
    return get().inventory.filter(inv => inv.productId === productId);
  },

  checkStockAlerts: () => {
    const alerts: StockAlert[] = [];
    const { inventory } = get();
    const { products } = useProductStore.getState();
    const { stores } = useSystemStore.getState();

    for (const inv of inventory) {
      const product = products.find(p => p.id === inv.productId);
      if (product && inv.quantity < product.safetyStock) {
        const neededQty = Math.max(0, product.safetyStock * 2 - inv.quantity);
        const suggestion = get().getReplenishmentSuggestion(inv.productId, inv.storeId, neededQty);
        
        alerts.push({
          id: generateId(),
          storeId: inv.storeId,
          productId: inv.productId,
          currentStock: inv.quantity,
          safetyStock: product.safetyStock,
          suggestedReplenish: neededQty,
          createdAt: new Date(),
          suggestedFromStoreId: suggestion.fromStoreId,
          suggestedFromStoreName: suggestion.fromStoreName,
          availableStock: suggestion.availableStock
        });
      }
    }

    return alerts.sort((a, b) => a.suggestedReplenish - b.suggestedReplenish);
  },

  getReplenishmentSuggestion: (productId, toStoreId, neededQuantity) => {
    const { inventory } = get();
    const { stores } = useSystemStore.getState();
    const { products } = useProductStore.getState();
    const product = products.find(p => p.id === productId);
    const safetyStock = product?.safetyStock ?? 10;

    const availableStores = stores
      .filter(s => s.id !== toStoreId)
      .map(store => {
        const inv = inventory.find(i => i.storeId === store.id && i.productId === productId);
        const qty = inv?.quantity ?? 0;
        const availableForTransfer = Math.max(0, qty - safetyStock);
        return {
          storeId: store.id,
          storeName: store.name,
          totalStock: qty,
          availableForTransfer
        };
      })
      .filter(s => s.availableForTransfer > 0)
      .sort((a, b) => b.availableForTransfer - a.availableForTransfer);

    if (availableStores.length === 0) {
      return {
        fromStoreId: null,
        fromStoreName: null,
        availableStock: 0,
        suggestedQuantity: 0
      };
    }

    const bestStore = availableStores[0];
    return {
      fromStoreId: bestStore.storeId,
      fromStoreName: bestStore.storeName,
      availableStock: bestStore.availableForTransfer,
      suggestedQuantity: Math.min(neededQuantity, bestStore.availableForTransfer)
    };
  },

  batchImportProducts: (rows, storeId) => {
    const { products, addProduct, updateProduct } = useProductStore.getState();
    const errors: ImportError[] = [];
    let importedCount = 0;
    let updatedCount = 0;

    rows.forEach((row, index) => {
      const rowNum = index + 2;
      
      if (!row.name || row.name.trim() === '') {
        errors.push({ row: rowNum, field: 'name', message: '商品名称不能为空' });
        return;
      }
      if (!row.barcode || row.barcode.trim() === '') {
        errors.push({ row: rowNum, field: 'barcode', message: '商品条码不能为空' });
        return;
      }
      if (!row.price || row.price <= 0) {
        errors.push({ row: rowNum, field: 'price', message: '零售价必须大于0' });
        return;
      }
      if (row.safetyStock === undefined || row.safetyStock < 0) {
        errors.push({ row: rowNum, field: 'safetyStock', message: '安全库存不能为负数' });
        return;
      }

      const existingProduct = products.find(p => p.barcode === row.barcode.trim());
      
      if (existingProduct) {
        updateProduct(existingProduct.id, {
          name: row.name.trim(),
          spec: row.spec?.trim() || existingProduct.spec,
          price: row.price,
          safetyStock: row.safetyStock
        });
        updatedCount++;
      } else {
        addProduct({
          name: row.name.trim(),
          barcode: row.barcode.trim(),
          spec: row.spec?.trim() || '标准规格',
          price: row.price,
          safetyStock: row.safetyStock,
          distributedStores: [storeId]
        });
        importedCount++;
      }
    });

    if (errors.length > 0 && importedCount === 0 && updatedCount === 0) {
      return { success: false, message: '所有行均存在错误，未导入任何数据', errors, importedCount: 0, updatedCount: 0 };
    }

    return {
      success: true,
      message: `导入完成：新增 ${importedCount} 个商品，更新 ${updatedCount} 个商品${errors.length > 0 ? `，${errors.length} 条错误已跳过` : ''}`,
      errors,
      importedCount,
      updatedCount
    };
  }
}));

export default useInventoryStore;
