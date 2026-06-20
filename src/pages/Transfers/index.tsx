import { useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Select,
  InputNumber,
  Input,
  Tag,
  message,
  Tabs,
  Card,
  Descriptions
} from 'antd';
import {
  Plus,
  Check,
  X,
  ArrowRightLeft,
  Package,
  Search,
  Store
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import { useAuthStore } from '@/store/useAuthStore';
import { useSystemStore } from '@/store/useSystemStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useTransferStore } from '@/store/useTransferStore';
import type { Transfer } from '@/types';
import {
  formatCurrency,
  formatDateTime,
  getTransferStatusColor,
  getTransferStatusText
} from '@/utils/helpers';

const { Option } = Select;
const { TextArea } = Input;
const { TabPane } = Tabs;

interface TransferForm {
  fromStoreId: string;
  toStoreId: string;
  items: { productId: string; quantity: number }[];
  remark: string;
}

const Transfers = () => {
  const [form] = Form.useForm<TransferForm>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedItems, setSelectedItems] = useState<{ productId: string; quantity: number }[]>([]);
  const [searchText, setSearchText] = useState('');

  const { currentUser } = useAuthStore();
  const { stores, getStoreName } = useSystemStore();
  const { products } = useProductStore();
  const { getInventory } = useInventoryStore();
  const {
    transfers,
    createTransfer,
    approveTransfer,
    rejectTransfer,
    getPendingTransfers,
    getStoreTransfers
  } = useTransferStore();

  const isHeadquarters = currentUser?.role === 'headquarters';
  const userStoreId = currentUser?.storeId || '';

  const pendingTransfers = getPendingTransfers();
  const historyTransfers = isHeadquarters
    ? transfers
    : getStoreTransfers(userStoreId);

  const displayTransfers = activeTab === 'pending' ? pendingTransfers : historyTransfers;

  const filteredTransfers = displayTransfers.filter(t => {
    const fromStore = getStoreName(t.fromStoreId);
    const toStore = getStoreName(t.toStoreId);
    const productNames = t.items
      .map(item => products.find(p => p.id === item.productId)?.name || '')
      .join(' ');
    const search = searchText.toLowerCase();
    return (
      fromStore.toLowerCase().includes(search) ||
      toStore.toLowerCase().includes(search) ||
      productNames.toLowerCase().includes(search)
    );
  });

  const handleAdd = () => {
    form.resetFields();
    setSelectedItems([]);
    form.setFieldsValue({
      fromStoreId: isHeadquarters ? undefined : userStoreId,
      toStoreId: undefined,
      remark: ''
    });
    setIsModalOpen(true);
  };

  const handleAddItem = () => {
    setSelectedItems([...selectedItems, { productId: '', quantity: 1 }]);
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...selectedItems];
    newItems.splice(index, 1);
    setSelectedItems(newItems);
  };

  const handleUpdateItem = (index: number, field: string, value: string | number) => {
    const newItems = [...selectedItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setSelectedItems(newItems);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (selectedItems.length === 0) {
        message.error('请至少添加一个商品');
        return;
      }

      for (const item of selectedItems) {
        if (!item.productId || item.quantity <= 0) {
          message.error('请完善商品信息');
          return;
        }
      }

      const result = createTransfer(
        values.fromStoreId,
        values.toStoreId,
        currentUser?.id || '',
        selectedItems,
        values.remark
      );

      if (result.success) {
        message.success(result.message);
        setIsModalOpen(false);
      } else {
        message.error(result.message);
      }
    } catch {
      // Form validation error
    }
  };

  const handleApprove = (transfer: Transfer) => {
    Modal.confirm({
      title: '审批调拨',
      content: (
        <div>
          <p>确定通过该调拨申请吗？</p>
          <Descriptions column={1} size="small" className="mt-4">
            <Descriptions.Item label="调出门店">
              {getStoreName(transfer.fromStoreId)}
            </Descriptions.Item>
            <Descriptions.Item label="调入门店">
              {getStoreName(transfer.toStoreId)}
            </Descriptions.Item>
            {transfer.items.map((item, index) => {
              const product = products.find(p => p.id === item.productId);
              return (
                <Descriptions.Item key={index} label={`商品${index + 1}`}>
                  {product?.name} × {item.quantity}件
                </Descriptions.Item>
              );
            })}
          </Descriptions>
          <p className="mt-4 text-orange-500">
            审批通过后将自动更新双方库存
          </p>
        </div>
      ),
      onOk: () => {
        const result = approveTransfer(transfer.id, currentUser?.id || '');
        if (result.success) {
          message.success(result.message);
        } else {
          message.error(result.message);
        }
      }
    });
  };

  const handleReject = (transfer: Transfer) => {
    Modal.confirm({
      title: '驳回调拨',
      content: '确定驳回该调拨申请吗？',
      onOk: () => {
        const result = rejectTransfer(transfer.id, currentUser?.id || '');
        if (result.success) {
          message.success(result.message);
        } else {
          message.error(result.message);
        }
      }
    });
  };

  const columns: ColumnsType<Transfer> = [
    {
      title: '申请时间',
      dataIndex: 'applyTime',
      key: 'applyTime',
      width: 180,
      render: text => formatDateTime(text)
    },
    {
      title: '调出门店',
      dataIndex: 'fromStoreId',
      key: 'fromStoreId',
      width: 120,
      render: id => (
        <span className="text-gray-800 font-medium">{getStoreName(id)}</span>
      )
    },
    {
      title: '调入门店',
      dataIndex: 'toStoreId',
      key: 'toStoreId',
      width: 120,
      render: id => (
        <span className="text-gray-800 font-medium">{getStoreName(id)}</span>
      )
    },
    {
      title: '调拨商品',
      dataIndex: 'items',
      key: 'items',
      width: 280,
      render: items => (
        <div className="space-y-1">
          {items.map((item, index) => {
            const product = products.find(p => p.id === item.productId);
            return (
              <div key={index} className="flex items-center gap-2 text-sm">
                <Package size={14} className="text-gray-400" />
                <span className="text-gray-700">{product?.name || '未知商品'}</span>
                <span className="text-gray-500">× {item.quantity}件</span>
              </div>
            );
          })}
        </div>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center',
      render: status => (
        <Tag className={getTransferStatusColor(status)}>
          {getTransferStatusText(status)}
        </Tag>
      )
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      width: 200,
      ellipsis: true
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      fixed: 'right',
      render: (_, record) =>
        record.status === 'pending' && isHeadquarters ? (
          <Space size="small">
            <Button
              type="text"
              size="small"
              icon={<Check size={14} className="text-green-500" />}
              onClick={() => handleApprove(record)}
            >
              通过
            </Button>
            <Button
              type="text"
              size="small"
              danger
              icon={<X size={14} />}
              onClick={() => handleReject(record)}
            >
              驳回
            </Button>
          </Space>
        ) : null
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <Input
          placeholder="搜索门店或商品"
          prefix={<Search size={16} className="text-gray-400" />}
          className="w-64"
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
          allowClear
        />
        <Button
          type="primary"
          icon={<Plus size={16} />}
          onClick={handleAdd}
          style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }}
        >
          发起调拨
        </Button>
      </div>

      <Card styles={{ body: { padding: 0 } }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane
            tab={
              <span>
                待审批
                <Tag color="orange" className="!ml-2">
                  {pendingTransfers.length}
                </Tag>
              </span>
            }
            key="pending"
          />
          <TabPane tab="调拨历史" key="history" />
        </Tabs>

        <div className="px-6 pb-6">
          <Table
            columns={columns}
            dataSource={filteredTransfers}
            rowKey="id"
            scroll={{ x: 1200 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: total => `共 ${total} 条记录`
            }}
          />
        </div>
      </Card>

      <Modal
        title="发起调拨申请"
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={() => setIsModalOpen(false)}
        width={700}
        okText="提交申请"
      >
        <Form form={form} layout="vertical" className="mt-4">
          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              name="fromStoreId"
              label="调出门店"
              rules={[{ required: true, message: '请选择调出门店' }]}
            >
              <Select
                placeholder="选择调出门店"
                disabled={!isHeadquarters}
                prefix={<Store size={16} className="text-gray-400" />}
              >
                {stores.map(store => (
                  <Option key={store.id} value={store.id}>
                    {store.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item
              name="toStoreId"
              label="调入门店"
              rules={[{ required: true, message: '请选择调入门店' }]}
            >
              <Select
                placeholder="选择调入门店"
                prefix={<Store size={16} className="text-gray-400" />}
              >
                {stores
                  .filter(s => s.id !== (isHeadquarters ? form.getFieldValue('fromStoreId') : userStoreId))
                  .map(store => (
                    <Option key={store.id} value={store.id}>
                      {store.name}
                    </Option>
                  ))}
              </Select>
            </Form.Item>
          </div>

          <Form.Item label="调拨商品" required>
            <div className="space-y-3">
              {selectedItems.map((item, index) => {
                const fromStoreId = isHeadquarters
                  ? form.getFieldValue('fromStoreId')
                  : userStoreId;
                const availableStock = fromStoreId
                  ? getInventory(fromStoreId, item.productId)?.quantity ?? 0
                  : 0;
                const product = products.find(p => p.id === item.productId);

                return (
                  <div key={index} className="flex items-center gap-3">
                    <div className="flex-1">
                      <Select
                        value={item.productId}
                        onChange={value => handleUpdateItem(index, 'productId', value)}
                        placeholder="选择商品"
                        className="w-full"
                      >
                        {products.map(p => (
                          <Option key={p.id} value={p.id}>
                            {p.name} - {p.spec} ({formatCurrency(p.price)})
                          </Option>
                        ))}
                      </Select>
                    </div>
                    <div className="w-32">
                      <InputNumber
                        min={1}
                        max={availableStock}
                        value={item.quantity}
                        onChange={value => handleUpdateItem(index, 'quantity', value || 1)}
                        placeholder="数量"
                        className="w-full"
                      />
                    </div>
                    <div className="w-24 text-sm text-gray-500">
                      库存: {availableStock}
                    </div>
                    <Button
                      type="text"
                      danger
                      icon={<X size={16} />}
                      onClick={() => handleRemoveItem(index)}
                    />
                  </div>
                );
              })}

              <Button
                type="dashed"
                block
                icon={<Plus size={16} />}
                onClick={handleAddItem}
              >
                添加商品
              </Button>
            </div>
          </Form.Item>

          <Form.Item name="remark" label="备注">
            <TextArea rows={3} placeholder="请输入备注信息（可选）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Transfers;
