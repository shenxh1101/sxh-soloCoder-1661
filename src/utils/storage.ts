export const storage = {
  get<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      if (item === null) return defaultValue;
      return JSON.parse(item) as T;
    } catch {
      return defaultValue;
    }
  },

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Storage set error:', error);
    }
  },

  remove(key: string): void {
    localStorage.removeItem(key);
  },

  clear(): void {
    localStorage.clear();
  }
};

export const STORAGE_KEYS = {
  USERS: 'inventory_users',
  STORES: 'inventory_stores',
  PRODUCTS: 'inventory_products',
  INVENTORY: 'inventory_inventory',
  TRANSFERS: 'inventory_transfers',
  SALES: 'inventory_sales',
  CURRENT_USER: 'inventory_current_user',
  IS_INITIALIZED: 'inventory_initialized'
};
