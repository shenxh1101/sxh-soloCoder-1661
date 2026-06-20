import { create } from 'zustand';
import type { User } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockUsers, mockStores, mockProducts, mockInventory, mockTransfers, mockSales } from '@/utils/mock';

interface AuthState {
  currentUser: User | null;
  users: User[];
  login: (username: string, password: string) => { success: boolean; message: string };
  logout: () => void;
  initializeData: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: storage.get<User | null>(STORAGE_KEYS.CURRENT_USER, null),
  users: storage.get<User[]>(STORAGE_KEYS.USERS, []),

  initializeData: () => {
    const isInitialized = storage.get<boolean>(STORAGE_KEYS.IS_INITIALIZED, false);
    if (!isInitialized) {
      storage.set(STORAGE_KEYS.USERS, mockUsers);
      storage.set(STORAGE_KEYS.STORES, mockStores);
      storage.set(STORAGE_KEYS.PRODUCTS, mockProducts);
      storage.set(STORAGE_KEYS.INVENTORY, mockInventory);
      storage.set(STORAGE_KEYS.TRANSFERS, mockTransfers);
      storage.set(STORAGE_KEYS.SALES, mockSales);
      storage.set(STORAGE_KEYS.IS_INITIALIZED, true);
      set({ users: mockUsers });
    } else {
      const users = storage.get<User[]>(STORAGE_KEYS.USERS, []);
      set({ users });
    }
  },

  login: (username: string, password: string) => {
    const users = get().users;
    const user = users.find(
      u => u.username === username && u.password === password
    );

    if (user) {
      storage.set(STORAGE_KEYS.CURRENT_USER, user);
      set({ currentUser: user });
      return { success: true, message: '登录成功' };
    }

    return { success: false, message: '用户名或密码错误' };
  },

  logout: () => {
    storage.remove(STORAGE_KEYS.CURRENT_USER);
    set({ currentUser: null });
  }
}));

export default useAuthStore;
