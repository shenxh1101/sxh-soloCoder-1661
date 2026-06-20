import { create } from 'zustand';
import type { Inventory, StockAlert } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockInventory, generateId } from '@/utils/mock';
import { useProductStore } from './useProductStore';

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

    for (const inv of inventory) {
      const product = products.find(p => p.id === inv.productId);
      if (product && inv.quantity < product.safetyStock) {
        alerts.push({
          id: generateId(),
          storeId: inv.storeId,
          productId: inv.productId,
          currentStock: inv.quantity,
          safetyStock: product.safetyStock,
          suggestedReplenish: Math.max(0, product.safetyStock * 2 - inv.quantity),
          createdAt: new Date()
        });
      }
    }

    return alerts;
  }
}));

export default useInventoryStore;
