import { useState } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Tabs,
  Tag
} from 'antd';
import {
  Plus,
  Edit,
  Trash2,
  Store,
  Package,
  Settings as SettingsIcon,
  RotateCcw
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import { useSystemStore } from '@/store/useSystemStore';
import { useProductStore } from '@/store/useProductStore';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { mockStores, mockProducts, mockInventory, mockUsers, mockTransfers, mockSales } from '@/utils/mock';
import type { Store as StoreType, Product } from '@/types';

const { TabPane } = Tabs;

interface StoreForm {
  name: string;
  address: string;
  manager: string;
  phone: string;
}

const Settings = () => {
  const [activeTab, setActiveTab] = useState('stores');
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreType | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [storeForm] = Form.useForm<StoreForm>();
  const [productForm] = Form.useForm<{ safetyStock: number }>();

  const { stores, addStore, updateStore, deleteStore } = useSystemStore();
  const { products, updateProduct } = useProductStore();

  const handleAddStore = () => {
    setEditingStore(null);
    storeForm.resetFields();
    setIsStoreModalOpen(true);
  };

  const handleEditStore = (store: StoreType) => {
    setEditingStore(store);
    storeForm.setFieldsValue({
      name: store.name,
      address: store.address,
      manager: store.manager,
      phone: store.phone
    });
    setIsStoreModalOpen(true);
  };

  const handleDeleteStore = (id: string) => {
    deleteStore(id);
    message.success('删除成功');
  };

  const handleStoreSubmit = async () => {
    try {
      const values = await storeForm.validateFields();
      if (editingStore) {
        updateStore(editingStore.id, values);
        message.success('更新成功');
      } else {
        addStore(values);
        message.success('添加成功');
      }
      setIsStoreModalOpen(false);
    } catch {
      // Form validation error
    }
  };

  const handleEditProductSafetyStock = (product: Product) => {
    setEditingProduct(product);
    productForm.setFieldsValue({ safetyStock: product.safetyStock });
    setIsProductModalOpen(true);
  };

  const handleProductSubmit = async () => {
    try {
      const values = await productForm.validateFields();
      if (editingProduct) {
        updateProduct(editingProduct.id, { safetyStock: values.safetyStock });
        message.success('安全库存已更新');
      }
      setIsProductModalOpen(false);
    } catch {
      // Form validation error
    }
  };

  const handleResetData = () => {
    Modal.confirm({
      title: '重置所有数据',
      content: '确定要重置所有数据吗？此操作不可恢复！',
      okText: '确定重置',
      okType: 'danger',
      onOk: () => {
        storage.set(STORAGE_KEYS.STORES, mockStores);
        storage.set(STORAGE_KEYS.PRODUCTS, mockProducts);
        storage.set(STORAGE_KEYS.INVENTORY, mockInventory);
        storage.set(STORAGE_KEYS.USERS, mockUsers);
        storage.set(STORAGE_KEYS.TRANSFERS, mockTransfers);
        storage.set(STORAGE_KEYS.SALES, mockSales);
        storage.set(STORAGE_KEYS.IS_INITIALIZED, true);
        message.success('数据已重置，请刷新页面');
        setTimeout(() => window.location.reload(), 1000);
      }
    });
  };

  const storeColumns: ColumnsType<StoreType> = [
    {
      title: '门店名称',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: text => <span className="font-medium text-gray-800">{text}</span>
    },
    {
      title: '地址',
      dataIndex: 'address',
      key: 'address'
    },
    {
      title: '负责人',
      dataIndex: 'manager',
      key: 'manager',
      width: 120
    },
    {
      title: '联系电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 140
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<Edit size={14} />}
            onClick={() => handleEditStore(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该门店吗？"
            onConfirm={() => handleDeleteStore(record.id)}
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<Trash2 size={14} />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  const productColumns: ColumnsType<Product> = [
    {
      title: '商品名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text, record) => (
        <div>
          <div className="font-medium text-gray-800">{text}</div>
          <div className="text-xs text-gray-400">{record.spec}</div>
        </div>
      )
    },
    {
      title: '条码',
      dataIndex: 'barcode',
      key: 'barcode',
      width: 160,
      render: text => <span className="font-mono text-sm">{text}</span>
    },
    {
      title: '零售价',
      dataIndex: 'price',
      key: 'price',
      width: 120,
      render: text => <span className="font-bold text-emerald-600">¥{text.toFixed(2)}</span>
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
      width: 120,
      align: 'center',
      render: text => (
        <Tag color="blue" className="!text-base !py-1">
          {text} 件
        </Tag>
      )
    },
    {
      title: '下发门店',
      dataIndex: 'distributedStores',
      key: 'distributedStores',
      render: storeIds => (
        <Space wrap>
          {storeIds.map(storeId => {
            const store = stores.find(s => s.id === storeId);
            return <Tag key={storeId} color="geekblue">{store?.name}</Tag>;
          })}
        </Space>
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<SettingsIcon size={14} />}
          onClick={() => handleEditProductSafetyStock(record)}
        >
          设置安全库存
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <Card styles={{ body: { padding: 0 } }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <Store size={16} />
                门店管理
              </span>
            }
            key="stores"
          />
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <Package size={16} />
                安全库存设置
              </span>
            }
            key="safety-stock"
          />
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <RotateCcw size={16} />
                数据管理
              </span>
            }
            key="data"
          />
        </Tabs>

        <div className="px-6 pb-6">
          {activeTab === 'stores' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  type="primary"
                  icon={<Plus size={16} />}
                  onClick={handleAddStore}
                  style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }}
                >
                  新增门店
                </Button>
              </div>

              <Table
                columns={storeColumns}
                dataSource={stores}
                rowKey="id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: total => `共 ${total} 条记录`
                }}
              />
            </div>
          )}

          {activeTab === 'safety-stock' && (
            <div className="space-y-4">
              <Table
                columns={productColumns}
                dataSource={products}
                rowKey="id"
                scroll={{ x: 1000 }}
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: total => `共 ${total} 条记录`
                }}
              />
            </div>
          )}

          {activeTab === 'data' && (
            <Card title="数据重置" className="!border-red-200">
              <p className="text-gray-600 mb-4">
                重置所有数据为初始状态，包括商品、库存、调拨、销售等所有数据。
              </p>
              <p className="text-red-500 text-sm mb-4">
                警告：此操作将清除所有自定义数据，不可恢复！
              </p>
              <Button
                danger
                icon={<RotateCcw size={16} />}
                onClick={handleResetData}
              >
                重置所有数据
              </Button>
            </Card>
          )}
        </div>
      </Card>

      <Modal
        title={editingStore ? '编辑门店' : '新增门店'}
        open={isStoreModalOpen}
        onOk={handleStoreSubmit}
        onCancel={() => setIsStoreModalOpen(false)}
        okText={editingStore ? '保存' : '创建'}
      >
        <Form form={storeForm} layout="vertical" className="mt-4">
          <Form.Item
            name="name"
            label="门店名称"
            rules={[{ required: true, message: '请输入门店名称' }]}
          >
            <Input placeholder="请输入门店名称" />
          </Form.Item>

          <Form.Item
            name="address"
            label="地址"
            rules={[{ required: true, message: '请输入地址' }]}
          >
            <Input placeholder="请输入地址" />
          </Form.Item>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              name="manager"
              label="负责人"
              rules={[{ required: true, message: '请输入负责人' }]}
            >
              <Input placeholder="请输入负责人姓名" />
            </Form.Item>

            <Form.Item
              name="phone"
              label="联系电话"
              rules={[{ required: true, message: '请输入联系电话' }]}
            >
              <Input placeholder="请输入联系电话" />
            </Form.Item>
          </div>
        </Form>
      </Modal>

      <Modal
        title="设置安全库存"
        open={isProductModalOpen}
        onOk={handleProductSubmit}
        onCancel={() => setIsProductModalOpen(false)}
        okText="保存"
      >
        {editingProduct && (
          <div className="mt-4 space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="font-medium text-gray-800">{editingProduct.name}</div>
              <div className="text-sm text-gray-500">{editingProduct.spec}</div>
              <div className="text-sm text-emerald-600 font-medium mt-1">
                零售价：¥{editingProduct.price.toFixed(2)}
              </div>
            </div>

            <Form form={productForm} layout="vertical">
              <Form.Item
                name="safetyStock"
                label="安全库存"
                rules={[{ required: true, message: '请输入安全库存' }]}
              >
                <InputNumber
                  className="w-full"
                  min={0}
                  precision={0}
                  placeholder="请输入安全库存数量"
                />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Settings;
