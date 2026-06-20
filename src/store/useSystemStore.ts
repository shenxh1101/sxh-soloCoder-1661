import { create } from 'zustand';
import type { Store } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockStores } from '@/utils/mock';

interface SystemState {
  stores: Store[];
  initializeData: () => void;
  addStore: (store: Omit<Store, 'id' | 'createdAt'>) => void;
  updateStore: (id: string, store: Partial<Store>) => void;
  deleteStore: (id: string) => void;
  getStoreName: (id: string) => string;
}

export const useSystemStore = create<SystemState>((set, get) => ({
  stores: storage.get<Store[]>(STORAGE_KEYS.STORES, []),

  initializeData: () => {
    const stores = storage.get<Store[]>(STORAGE_KEYS.STORES, []);
    set({ stores });
  },

  addStore: (storeData) => {
    const newStore: Store = {
      ...storeData,
      id: `s${Date.now()}`,
      createdAt: new Date()
    };
    const stores = [...get().stores, newStore];
    storage.set(STORAGE_KEYS.STORES, stores);
    set({ stores });
  },

  updateStore: (id, storeData) => {
    const stores = get().stores.map(s =>
      s.id === id ? { ...s, ...storeData } : s
    );
    storage.set(STORAGE_KEYS.STORES, stores);
    set({ stores });
  },

  deleteStore: (id) => {
    const stores = get().stores.filter(s => s.id !== id);
    storage.set(STORAGE_KEYS.STORES, stores);
    set({ stores });
  },

  getStoreName: (id) => {
    const store = get().stores.find(s => s.id === id);
    return store?.name || '未知门店';
  }
}));

export default useSystemStore;
