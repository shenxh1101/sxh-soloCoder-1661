import { create } from 'zustand';
import type { Transfer, TransferItem } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockTransfers, generateId } from '@/utils/mock';
import { useInventoryStore } from './useInventoryStore';

interface TransferState {
  transfers: Transfer[];
  initializeData: () => void;
  createTransfer: (
    fromStoreId: string,
    toStoreId: string,
    applicantId: string,
    items: Omit<TransferItem, 'id' | 'transferId'>[],
    remark?: string
  ) => { success: boolean; message: string };
  approveTransfer: (transferId: string, approverId: string) => { success: boolean; message: string };
  rejectTransfer: (transferId: string, approverId: string) => { success: boolean; message: string };
  getPendingTransfers: () => Transfer[];
  getStoreTransfers: (storeId: string) => Transfer[];
}

export const useTransferStore = create<TransferState>((set, get) => ({
  transfers: storage.get<Transfer[]>(STORAGE_KEYS.TRANSFERS, []),

  initializeData: () => {
    const transfers = storage.get<Transfer[]>(STORAGE_KEYS.TRANSFERS, []);
    set({ transfers });
  },

  createTransfer: (fromStoreId, toStoreId, applicantId, items, remark = '') => {
    const { getInventory } = useInventoryStore.getState();

    for (const item of items) {
      const inventory = getInventory(fromStoreId, item.productId);
      if (!inventory || inventory.quantity < item.quantity) {
        return { success: false, message: '调出门店库存不足' };
      }
    }

    const transferId = generateId();
    const newTransfer: Transfer = {
      id: transferId,
      fromStoreId,
      toStoreId,
      status: 'pending',
      applicantId,
      approverId: null,
      applyTime: new Date(),
      approveTime: null,
      remark,
      items: items.map(item => ({
        ...item,
        id: generateId(),
        transferId
      }))
    };

    const transfers = [...get().transfers, newTransfer];
    storage.set(STORAGE_KEYS.TRANSFERS, transfers);
    set({ transfers });

    return { success: true, message: '调拨申请已提交' };
  },

  approveTransfer: (transferId, approverId) => {
    const { increaseInventory, decreaseInventory, getInventory } = useInventoryStore.getState();
    const transfer = get().transfers.find(t => t.id === transferId);

    if (!transfer || transfer.status !== 'pending') {
      return { success: false, message: '调拨单不存在或状态错误' };
    }

    for (const item of transfer.items) {
      const inventory = getInventory(transfer.fromStoreId, item.productId);
      if (!inventory || inventory.quantity < item.quantity) {
        return { success: false, message: '调出门店库存不足' };
      }
    }

    for (const item of transfer.items) {
      decreaseInventory(transfer.fromStoreId, item.productId, item.quantity);
      increaseInventory(transfer.toStoreId, item.productId, item.quantity);
    }

    const transfers = get().transfers.map(t =>
      t.id === transferId
        ? {
            ...t,
            status: 'approved' as const,
            approverId,
            approveTime: new Date()
          }
        : t
    );

    storage.set(STORAGE_KEYS.TRANSFERS, transfers);
    set({ transfers });

    return { success: true, message: '调拨已通过，库存已更新' };
  },

  rejectTransfer: (transferId, approverId) => {
    const transfers = get().transfers.map(t =>
      t.id === transferId
        ? {
            ...t,
            status: 'rejected' as const,
            approverId,
            approveTime: new Date()
          }
        : t
    );

    storage.set(STORAGE_KEYS.TRANSFERS, transfers);
    set({ transfers });

    return { success: true, message: '调拨已驳回' };
  },

  getPendingTransfers: () => {
    return get().transfers.filter(t => t.status === 'pending');
  },

  getStoreTransfers: (storeId) => {
    return get().transfers.filter(
      t => t.fromStoreId === storeId || t.toStoreId === storeId
    );
  }
}));

export default useTransferStore;
