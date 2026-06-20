import { useState, useMemo } from 'react';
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
  Descriptions,
  Checkbox,
  Alert,
  Divider,
  Row,
  Col,
  Statistic
} from 'antd';
import {
  Plus,
  Check,
  X,
  ArrowRightLeft,
  Package,
  Search,
  Store,
  AlertTriangle,
  Info
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import type { CheckboxChangeEvent } from 'antd/es/checkbox';
import { useAuthStore } from '@/store/useAuthStore';
import { useSystemStore } from '@/store/useSystemStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useTransferStore } from '@/store/useTransferStore';
import type { Transfer, TransferItemApproval } from '@/types';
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
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedItems, setSelectedItems] = useState<{ productId: string; quantity: number }[]>([]);
  const [searchText, setSearchText] = useState('');
  const [currentTransfer, setCurrentTransfer] = useState<Transfer | null>(null);
  const [approvedItemIds, setApprovedItemIds] = useState<string[]>([]);
  const [rejectReason, setRejectReason] = useState('');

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
    getStoreTransfers,
    checkTransferApproval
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

  const approvalCheck = useMemo(() => {
    if (!currentTransfer) return null;
    return checkTransferApproval(currentTransfer.id);
  }, [currentTransfer, checkTransferApproval]);

  const approvalStats = useMemo(() => {
    if (!approvalCheck) return { total: 0, pass: 0, fail: 0 };
    const itemResults = approvalCheck.itemResults;
    return {
      total: itemResults.length,
      pass: itemResults.filter(r => r.approved).length,
      fail: itemResults.filter(r => !r.approved).length
    };
  }, [approvalCheck]);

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

  const handleOpenApprove = (transfer: Transfer) => {
    setCurrentTransfer(transfer);
    const check = checkTransferApproval(transfer.id);
    const defaultApproved = check.itemResults
      .filter((r, idx) => r.approved)
      .map((_, idx) => transfer.items[idx].id);
    setApprovedItemIds(defaultApproved);
    setIsApproveModalOpen(true);
  };

  const handleApproveConfirm = () => {
    if (!currentTransfer) return;
    if (approvedItemIds.length === 0) {
      message.error('请至少选择一个要审批的商品');
      return;
    }
    const result = approveTransfer(
      currentTransfer.id,
      currentUser?.id || '',
      approvedItemIds
    );
    if (result.success) {
      message.success(result.message);
      setIsApproveModalOpen(false);
      setCurrentTransfer(null);
    } else {
      message.error(result.message);
    }
  };

  const handleItemCheckChange = (itemId: string, e: CheckboxChangeEvent) => {
    if (e.target.checked) {
      setApprovedItemIds([...approvedItemIds, itemId]);
    } else {
      setApprovedItemIds(approvedItemIds.filter(id => id !== itemId));
    }
  };

  const handleSelectAllPass = () => {
    if (!currentTransfer || !approvalCheck) return;
    const passIds = approvalCheck.itemResults
      .filter((r, idx) => r.approved)
      .map((_, idx) => currentTransfer.items[idx].id);
    setApprovedItemIds(passIds);
  };

  const handleOpenReject = (transfer: Transfer) => {
    setCurrentTransfer(transfer);
    setRejectReason('');
    setIsRejectModalOpen(true);
  };

  const handleRejectConfirm = () => {
    if (!currentTransfer) return;
    const result = rejectTransfer(
      currentTransfer.id,
      currentUser?.id || '',
      rejectReason.trim() || undefined
    );
    if (result.success) {
      message.success(result.message);
      setIsRejectModalOpen(false);
      setCurrentTransfer(null);
    } else {
      message.error(result.message);
    }
  };

  const getApprovalItemResult = (productId: string): TransferItemApproval | undefined => {
    return approvalCheck?.itemResults.find(r => r.productId === productId);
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
              onClick={() => handleOpenApprove(record)}
            >
              通过
            </Button>
            <Button
              type="text"
              size="small"
              danger
              icon={<X size={14} />}
              onClick={() => handleOpenReject(record)}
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

      <Modal
        title={
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="text-blue-500" size={20} />
            审批调拨申请
          </div>
        }
        open={isApproveModalOpen}
        onOk={handleApproveConfirm}
        onCancel={() => {
          setIsApproveModalOpen(false);
          setCurrentTransfer(null);
        }}
        width={800}
        okText="确认审批"
        okButtonProps={{ disabled: approvedItemIds.length === 0 }}
      >
        {currentTransfer && approvalCheck && (
          <div className="mt-2 space-y-4">
            <Descriptions column={2} size="small" bordered>
              <Descriptions.Item label="调出门店">
                {getStoreName(currentTransfer.fromStoreId)}
              </Descriptions.Item>
              <Descriptions.Item label="调入门店">
                {getStoreName(currentTransfer.toStoreId)}
              </Descriptions.Item>
              <Descriptions.Item label="申请时间">
                {formatDateTime(currentTransfer.applyTime)}
              </Descriptions.Item>
              <Descriptions.Item label="商品数量">
                {currentTransfer.items.length} 种
              </Descriptions.Item>
            </Descriptions>

            <Row gutter={16}>
              <Col span={8}>
                <Card size="small" className="text-center">
                  <Statistic title="商品总数" value={approvalStats.total} suffix="种" />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" className="text-center">
                  <Statistic
                    title="库存充足"
                    value={approvalStats.pass}
                    suffix="种"
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" className="text-center">
                  <Statistic
                    title="库存不足"
                    value={approvalStats.fail}
                    suffix="种"
                    valueStyle={{ color: '#ff4d4f' }}
                  />
                </Card>
              </Col>
            </Row>

            {approvalStats.fail > 0 && (
              <Alert
                type="warning"
                showIcon
                icon={<AlertTriangle size={16} />}
                message={`有 ${approvalStats.fail} 种商品库存不足，系统将自动跳过，仅审批库存充足的商品`}
              />
            )}

            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="font-medium text-gray-700 flex items-center gap-2">
                  <Info size={16} className="text-blue-500" />
                  商品明细审批
                </div>
                <Space>
                  <Button size="small" onClick={handleSelectAllPass}>
                    选中所有库存充足
                  </Button>
                  <Button size="small" onClick={() => setApprovedItemIds([])}>
                    全部取消
                  </Button>
                </Space>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left w-12"></th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">商品名称</th>
                      <th className="px-4 py-3 text-center font-medium text-gray-600 w-28">申请数量</th>
                      <th className="px-4 py-3 text-center font-medium text-gray-600 w-28">当前库存</th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600 w-40">状态/原因</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {currentTransfer.items.map((item, index) => {
                      const product = products.find(p => p.id === item.productId);
                      const result = getApprovalItemResult(item.productId);
                      const isChecked = approvedItemIds.includes(item.id);
                      const isDisabled = !result?.approved;
                      const rowBg = isDisabled ? 'bg-red-50' : isChecked ? 'bg-green-50' : '';

                      return (
                        <tr key={item.id} className={rowBg}>
                          <td className="px-4 py-3">
                            <Checkbox
                              checked={isChecked}
                              disabled={isDisabled}
                              onChange={e => handleItemCheckChange(item.id, e)}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-800">{product?.name || '未知商品'}</div>
                            <div className="text-xs text-gray-400">{product?.spec} · {product?.barcode}</div>
                          </td>
                          <td className="px-4 py-3 text-center font-mono font-medium text-gray-700">
                            {item.quantity} 件
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`font-mono font-bold ${
                              (result?.currentStock ?? 0) >= item.quantity
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}>
                              {result?.currentStock ?? 0} 件
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {result?.approved ? (
                              <Tag color="green" icon={<Check size={12} />}>
                                库存充足
                              </Tag>
                            ) : (
                              <Tag color="red" icon={<X size={12} />} className="whitespace-normal max-w-full">
                                {result?.reason || '库存不足'}
                              </Tag>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <Divider className="my-2" />

            <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
              <div className="flex items-start gap-2">
                <Info size={16} className="mt-0.5 flex-shrink-0" />
                <div>
                  已选择 <strong>{approvedItemIds.length}</strong> / {approvalStats.total} 个商品进行审批。
                  {approvedItemIds.length < currentTransfer.items.length && (
                    <span> 未选中或库存不足的商品将不会执行调拨。</span>
                  )}
                </div>
              </div>
            </div>

            {currentTransfer.remark && (
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">申请备注</div>
                <div className="text-sm text-gray-700">{currentTransfer.remark}</div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        title={
          <div className="flex items-center gap-2">
            <X className="text-red-500" size={20} />
            驳回调拨申请
          </div>
        }
        open={isRejectModalOpen}
        onOk={handleRejectConfirm}
        onCancel={() => {
          setIsRejectModalOpen(false);
          setCurrentTransfer(null);
        }}
        okText="确认驳回"
        okButtonProps={{ danger: true }}
      >
        {currentTransfer && (
          <div className="mt-2 space-y-4">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="调出门店">
                {getStoreName(currentTransfer.fromStoreId)}
              </Descriptions.Item>
              <Descriptions.Item label="调入门店">
                {getStoreName(currentTransfer.toStoreId)}
              </Descriptions.Item>
              <Descriptions.Item label="调拨商品">
                {currentTransfer.items.map((item, idx) => {
                  const product = products.find(p => p.id === item.productId);
                  return (
                    <div key={idx}>
                      {product?.name || '未知商品'} × {item.quantity}件
                    </div>
                  );
                })}
              </Descriptions.Item>
            </Descriptions>

            <div>
              <div className="text-sm font-medium text-gray-700 mb-2">驳回原因（可选）</div>
              <TextArea
                rows={4}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="请输入驳回原因，帮助申请人了解问题所在"
                showCount
                maxLength={200}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Transfers;
