import { create } from 'zustand';
import type { Product } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockProducts } from '@/utils/mock';

interface ProductState {
  products: Product[];
  initializeData: () => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  distributeProduct: (productId: string, storeIds: string[]) => void;
  getProductById: (id: string) => Product | undefined;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: storage.get<Product[]>(STORAGE_KEYS.PRODUCTS, []),

  initializeData: () => {
    const products = storage.get<Product[]>(STORAGE_KEYS.PRODUCTS, []);
    set({ products });
  },

  addProduct: (productData) => {
    const newProduct: Product = {
      ...productData,
      id: `p${Date.now()}`,
      createdAt: new Date()
    };
    const products = [...get().products, newProduct];
    storage.set(STORAGE_KEYS.PRODUCTS, products);
    set({ products });
  },

  updateProduct: (id, productData) => {
    const products = get().products.map(p =>
      p.id === id ? { ...p, ...productData } : p
    );
    storage.set(STORAGE_KEYS.PRODUCTS, products);
    set({ products });
  },

  deleteProduct: (id) => {
    const products = get().products.filter(p => p.id !== id);
    storage.set(STORAGE_KEYS.PRODUCTS, products);
    set({ products });
  },

  distributeProduct: (productId, storeIds) => {
    const products = get().products.map(p =>
      p.id === productId ? { ...p, distributedStores: storeIds } : p
    );
    storage.set(STORAGE_KEYS.PRODUCTS, products);
    set({ products });
  },

  getProductById: (id) => {
    return get().products.find(p => p.id === id);
  }
}));

export default useProductStore;
