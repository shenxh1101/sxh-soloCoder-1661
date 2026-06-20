export interface User {
  id: string;
  username: string;
  password: string;
  role: 'headquarters' | 'store';
  storeId: string | null;
  createdAt: Date;
}

export interface Store {
  id: string;
  name: string;
  address: string;
  manager: string;
  phone: string;
  createdAt: Date;
}

export interface Product {
  id: string;
  name: string;
  barcode: string;
  spec: string;
  price: number;
  safetyStock: number;
  distributedStores: string[];
  createdAt: Date;
}

export interface Inventory {
  id: string;
  storeId: string;
  productId: string;
  quantity: number;
  updatedAt: Date;
}

export interface TransferItem {
  id: string;
  transferId: string;
  productId: string;
  quantity: number;
}

export interface Transfer {
  id: string;
  fromStoreId: string;
  toStoreId: string;
  status: 'pending' | 'approved' | 'rejected';
  applicantId: string;
  approverId: string | null;
  applyTime: Date;
  approveTime: Date | null;
  remark: string;
  items: TransferItem[];
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  storeId: string;
  saleDate: string;
  totalAmount: number;
  createdAt: Date;
  items: SaleItem[];
}

export interface StockAlert {
  id: string;
  storeId: string;
  productId: string;
  currentStock: number;
  safetyStock: number;
  suggestedReplenish: number;
  createdAt: Date;
  suggestedFromStoreId?: string;
  suggestedFromStoreName?: string;
  availableStock?: number;
}

export interface TransferItemApproval {
  productId: string;
  approved: boolean;
  reason?: string;
  currentStock?: number;
  requestedQuantity?: number;
}

export interface ImportError {
  row: number;
  field: string;
  message: string;
}

export interface ProductImportRow {
  name: string;
  barcode: string;
  spec: string;
  price: number;
  safetyStock: number;
}

export interface SaleImportRow {
  productBarcode: string;
  quantity: number;
  unitPrice?: number;
}

export type InventoryStatus = 'normal' | 'warning' | 'out_of_stock';
