import { create } from 'zustand';
import type { Transfer, TransferItem, TransferItemApproval } from '@/types';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockTransfers, generateId } from '@/utils/mock';
import { useInventoryStore } from './useInventoryStore';
import { useProductStore } from './useProductStore';

export interface ApprovalCheckResult {
  canApprove: boolean;
  itemResults: TransferItemApproval[];
  blockedReasons: string[];
}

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
  checkTransferApproval: (transferId: string) => ApprovalCheckResult;
  approveTransfer: (
    transferId: string,
    approverId: string,
    approvedItemIds?: string[]
  ) => { success: boolean; message: string; partiallyApproved?: boolean };
  rejectTransfer: (transferId: string, approverId: string, reason?: string) => { success: boolean; message: string };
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
    const { getProductById } = useProductStore.getState();

    for (const item of items) {
      const inventory = getInventory(fromStoreId, item.productId);
      if (!inventory || inventory.quantity < item.quantity) {
        const product = getProductById(item.productId);
        return { success: false, message: `${product?.name || '商品'}库存不足，当前库存${inventory?.quantity ?? 0}件，申请调拨${item.quantity}件` };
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

  checkTransferApproval: (transferId) => {
    const { getInventory } = useInventoryStore.getState();
    const { getProductById } = useProductStore.getState();
    const transfer = get().transfers.find(t => t.id === transferId);
    const itemResults: TransferItemApproval[] = [];
    const blockedReasons: string[] = [];
    let canApprove = true;

    if (!transfer) {
      return { canApprove: false, itemResults: [], blockedReasons: ['调拨单不存在'] };
    }

    for (const item of transfer.items) {
      const inventory = getInventory(transfer.fromStoreId, item.productId);
      const product = getProductById(item.productId);
      const currentStock = inventory?.quantity ?? 0;
      const hasEnoughStock = currentStock >= item.quantity;

      if (!hasEnoughStock) {
        canApprove = false;
        blockedReasons.push(`${product?.name || '商品'}库存不足：当前库存${currentStock}件，需调拨${item.quantity}件，差${item.quantity - currentStock}件`);
      }

      itemResults.push({
        productId: item.productId,
        approved: hasEnoughStock,
        reason: hasEnoughStock ? undefined : `${product?.name || '商品'}库存不足：当前库存${currentStock}件，需调拨${item.quantity}件`,
        currentStock,
        requestedQuantity: item.quantity
      });
    }

    return { canApprove, itemResults, blockedReasons };
  },

  approveTransfer: (transferId, approverId, approvedItemIds) => {
    const { increaseInventory, decreaseInventory, getInventory } = useInventoryStore.getState();
    const { getProductById } = useProductStore.getState();
    const transfer = get().transfers.find(t => t.id === transferId);

    if (!transfer || transfer.status !== 'pending') {
      return { success: false, message: '调拨单不存在或状态错误' };
    }

    const itemsToApprove = approvedItemIds
      ? transfer.items.filter(item => approvedItemIds.includes(item.id))
      : transfer.items;

    if (itemsToApprove.length === 0) {
      return { success: false, message: '没有可审批的商品' };
    }

    const failedItems: string[] = [];
    const successItems: TransferItem[] = [];

    for (const item of itemsToApprove) {
      const inventory = getInventory(transfer.fromStoreId, item.productId);
      const product = getProductById(item.productId);
      if (!inventory || inventory.quantity < item.quantity) {
        failedItems.push(`${product?.name || '商品'}(缺${item.quantity - (inventory?.quantity ?? 0)}件)`);
      } else {
        successItems.push(item);
      }
    }

    if (successItems.length === 0) {
      return { success: false, message: `所有商品库存不足：${failedItems.join('，')}` };
    }

    for (const item of successItems) {
      decreaseInventory(transfer.fromStoreId, item.productId, item.quantity);
      increaseInventory(transfer.toStoreId, item.productId, item.quantity);
    }

    const partiallyApproved = successItems.length < transfer.items.length;
    const remarkAppend = partiallyApproved
      ? `\n[部分审批] 通过${successItems.length}/${transfer.items.length}个商品，未通过：${failedItems.join('，')}`
      : '';

    const transfers = get().transfers.map(t =>
      t.id === transferId
        ? {
            ...t,
            items: partiallyApproved ? successItems : t.items,
            status: 'approved' as const,
            approverId,
            approveTime: new Date(),
            remark: t.remark + remarkAppend
          }
        : t
    );

    storage.set(STORAGE_KEYS.TRANSFERS, transfers);
    set({ transfers });

    return {
      success: true,
      message: partiallyApproved
        ? `部分审批通过：已处理${successItems.length}个商品，${failedItems.length}个因库存不足跳过`
        : '调拨已通过，库存已更新',
      partiallyApproved
    };
  },

  rejectTransfer: (transferId, approverId, reason) => {
    const transfer = get().transfers.find(t => t.id === transferId);
    const remarkAppend = reason ? `\n[驳回原因] ${reason}` : '';

    const transfers = get().transfers.map(t =>
      t.id === transferId
        ? {
            ...t,
            status: 'rejected' as const,
            approverId,
            approveTime: new Date(),
            remark: (transfer?.remark || '') + remarkAppend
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
