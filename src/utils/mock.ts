import type { User, Store, Product, Inventory, Transfer, Sale } from '@/types';

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const mockStores: Store[] = [
  {
    id: 's1',
    name: '中心店',
    address: '市中心路123号',
    manager: '张经理',
    phone: '13800138001',
    createdAt: new Date('2024-01-01')
  },
  {
    id: 's2',
    name: '东区店',
    address: '东区大道456号',
    manager: '李店长',
    phone: '13800138002',
    createdAt: new Date('2024-01-01')
  },
  {
    id: 's3',
    name: '西区店',
    address: '西区街789号',
    manager: '王店长',
    phone: '13800138003',
    createdAt: new Date('2024-01-01')
  }
];

export const mockProducts: Product[] = [
  {
    id: 'p1',
    name: '矿泉水550ml',
    barcode: '6901234567890',
    spec: '550ml/瓶',
    price: 2.5,
    safetyStock: 20,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p2',
    name: '方便面经典款',
    barcode: '6901234567891',
    spec: '105g/袋',
    price: 4.5,
    safetyStock: 15,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p3',
    name: '纯牛奶250ml',
    barcode: '6901234567892',
    spec: '250ml/盒',
    price: 3.8,
    safetyStock: 25,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p4',
    name: '可口可乐330ml',
    barcode: '6901234567893',
    spec: '330ml/罐',
    price: 3.0,
    safetyStock: 30,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p5',
    name: '全麦面包',
    barcode: '6901234567894',
    spec: '450g/袋',
    price: 12.0,
    safetyStock: 10,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p6',
    name: '薯片原味',
    barcode: '6901234567895',
    spec: '70g/袋',
    price: 8.5,
    safetyStock: 15,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p7',
    name: '酸奶原味',
    barcode: '6901234567896',
    spec: '100g/杯',
    price: 5.0,
    safetyStock: 20,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p8',
    name: '巧克力',
    barcode: '6901234567897',
    spec: '100g/块',
    price: 18.0,
    safetyStock: 10,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p9',
    name: '卫生纸',
    barcode: '6901234567898',
    spec: '10卷/提',
    price: 25.0,
    safetyStock: 8,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'p10',
    name: '洗衣液',
    barcode: '6901234567899',
    spec: '2kg/瓶',
    price: 35.0,
    safetyStock: 5,
    distributedStores: ['s1', 's2', 's3'],
    createdAt: new Date('2024-01-01')
  }
];

export const mockInventory: Inventory[] = [
  { id: 'i1', storeId: 's1', productId: 'p1', quantity: 10, updatedAt: new Date() },
  { id: 'i2', storeId: 's2', productId: 'p1', quantity: 5, updatedAt: new Date() },
  { id: 'i3', storeId: 's3', productId: 'p1', quantity: 25, updatedAt: new Date() },
  { id: 'i4', storeId: 's1', productId: 'p2', quantity: 12, updatedAt: new Date() },
  { id: 'i5', storeId: 's2', productId: 'p2', quantity: 18, updatedAt: new Date() },
  { id: 'i6', storeId: 's3', productId: 'p2', quantity: 8, updatedAt: new Date() },
  { id: 'i7', storeId: 's1', productId: 'p3', quantity: 30, updatedAt: new Date() },
  { id: 'i8', storeId: 's2', productId: 'p3', quantity: 15, updatedAt: new Date() },
  { id: 'i9', storeId: 's3', productId: 'p3', quantity: 22, updatedAt: new Date() },
  { id: 'i10', storeId: 's1', productId: 'p4', quantity: 35, updatedAt: new Date() },
  { id: 'i11', storeId: 's2', productId: 'p4', quantity: 28, updatedAt: new Date() },
  { id: 'i12', storeId: 's3', productId: 'p4', quantity: 40, updatedAt: new Date() },
  { id: 'i13', storeId: 's1', productId: 'p5', quantity: 8, updatedAt: new Date() },
  { id: 'i14', storeId: 's2', productId: 'p5', quantity: 5, updatedAt: new Date() },
  { id: 'i15', storeId: 's3', productId: 'p5', quantity: 12, updatedAt: new Date() },
  { id: 'i16', storeId: 's1', productId: 'p6', quantity: 18, updatedAt: new Date() },
  { id: 'i17', storeId: 's2', productId: 'p6', quantity: 22, updatedAt: new Date() },
  { id: 'i18', storeId: 's3', productId: 'p6', quantity: 15, updatedAt: new Date() },
  { id: 'i19', storeId: 's1', productId: 'p7', quantity: 25, updatedAt: new Date() },
  { id: 'i20', storeId: 's2', productId: 'p7', quantity: 18, updatedAt: new Date() },
  { id: 'i21', storeId: 's3', productId: 'p7', quantity: 30, updatedAt: new Date() },
  { id: 'i22', storeId: 's1', productId: 'p8', quantity: 6, updatedAt: new Date() },
  { id: 'i23', storeId: 's2', productId: 'p8', quantity: 8, updatedAt: new Date() },
  { id: 'i24', storeId: 's3', productId: 'p8', quantity: 12, updatedAt: new Date() },
  { id: 'i25', storeId: 's1', productId: 'p9', quantity: 10, updatedAt: new Date() },
  { id: 'i26', storeId: 's2', productId: 'p9', quantity: 5, updatedAt: new Date() },
  { id: 'i27', storeId: 's3', productId: 'p9', quantity: 8, updatedAt: new Date() },
  { id: 'i28', storeId: 's1', productId: 'p10', quantity: 7, updatedAt: new Date() },
  { id: 'i29', storeId: 's2', productId: 'p10', quantity: 4, updatedAt: new Date() },
  { id: 'i30', storeId: 's3', productId: 'p10', quantity: 6, updatedAt: new Date() }
];

export const mockUsers: User[] = [
  {
    id: 'u1',
    username: 'admin',
    password: 'admin123',
    role: 'headquarters',
    storeId: null,
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'u2',
    username: 'store1',
    password: 'store123',
    role: 'store',
    storeId: 's1',
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'u3',
    username: 'store2',
    password: 'store123',
    role: 'store',
    storeId: 's2',
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'u4',
    username: 'store3',
    password: 'store123',
    role: 'store',
    storeId: 's3',
    createdAt: new Date('2024-01-01')
  }
];

export const mockTransfers: Transfer[] = [
  {
    id: 't1',
    fromStoreId: 's1',
    toStoreId: 's2',
    status: 'approved',
    applicantId: 'u2',
    approverId: 'u1',
    applyTime: new Date('2024-06-15'),
    approveTime: new Date('2024-06-15'),
    remark: '东区店矿泉水缺货紧急调货',
    items: [
      { id: 'ti1', transferId: 't1', productId: 'p1', quantity: 5 }
    ]
  },
  {
    id: 't2',
    fromStoreId: 's3',
    toStoreId: 's1',
    status: 'pending',
    applicantId: 'u2',
    approverId: null,
    applyTime: new Date(),
    approveTime: null,
    remark: '中心店巧克力库存不足',
    items: [
      { id: 'ti2', transferId: 't2', productId: 'p8', quantity: 3 }
    ]
  }
];

export const mockSales: Sale[] = [
  {
    id: 'sale1',
    storeId: 's1',
    saleDate: new Date().toISOString().split('T')[0],
    totalAmount: 25.5,
    createdAt: new Date(),
    items: [
      { id: 'si1', saleId: 'sale1', productId: 'p1', quantity: 3, unitPrice: 2.5, subtotal: 7.5 },
      { id: 'si2', saleId: 'sale1', productId: 'p2', quantity: 2, unitPrice: 4.5, subtotal: 9.0 },
      { id: 'si3', saleId: 'sale1', productId: 'p4', quantity: 3, unitPrice: 3.0, subtotal: 9.0 }
    ]
  },
  {
    id: 'sale2',
    storeId: 's2',
    saleDate: new Date().toISOString().split('T')[0],
    totalAmount: 42.0,
    createdAt: new Date(),
    items: [
      { id: 'si4', saleId: 'sale2', productId: 'p3', quantity: 4, unitPrice: 3.8, subtotal: 15.2 },
      { id: 'si5', saleId: 'sale2', productId: 'p5', quantity: 2, unitPrice: 12.0, subtotal: 24.0 },
      { id: 'si6', saleId: 'sale2', productId: 'p7', quantity: 1, unitPrice: 5.0, subtotal: 5.0 }
    ]
  }
];
