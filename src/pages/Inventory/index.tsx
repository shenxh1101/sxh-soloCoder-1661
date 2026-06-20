import { useState } from 'react';
import {
  Table,
  Select,
  Tag,
  InputNumber,
  Button,
  Space,
  Row,
  Col,
  Card,
  Input,
  message,
  Popconfirm
} from 'antd';
import { Search, Edit2, Check, X } from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import { useAuthStore } from '@/store/useAuthStore';
import { useSystemStore } from '@/store/useSystemStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import type { Inventory } from '@/types';
import {
  formatCurrency,
  getInventoryStatus,
  getInventoryStatusBg,
  getInventoryStatusText,
  calculateStoreInventoryValue
} from '@/utils/helpers';

const { Option } = Select;

const Inventory = () => {
  const { currentUser } = useAuthStore();
  const { stores, getStoreName } = useSystemStore();
  const { products } = useProductStore();
  const { inventory, updateInventory } = useInventoryStore();

  const [selectedStore, setSelectedStore] = useState<string>(
    currentUser?.storeId || stores[0]?.id || ''
  );
  const [searchText, setSearchText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingQuantity, setEditingQuantity] = useState<number>(0);

  const isHeadquarters = currentUser?.role === 'headquarters';
  const canEdit = !isHeadquarters;

  const storeInventory = inventory.filter(inv => inv.storeId === selectedStore);
  const storeProducts = products.filter(p =>
    p.distributedStores.includes(selectedStore)
  );

  const displayData = storeProducts
    .map(product => {
      const inv = storeInventory.find(i => i.productId === product.id);
      const quantity = inv?.quantity ?? 0;
      const status = getInventoryStatus(quantity, product.safetyStock);

      return {
        id: inv?.id || `${selectedStore}-${product.id}`,
        storeId: selectedStore,
        productId: product.id,
        productName: product.name,
        productBarcode: product.barcode,
        productSpec: product.spec,
        productPrice: product.price,
        safetyStock: product.safetyStock,
        quantity,
        status,
        updatedAt: inv?.updatedAt
      };
    })
    .filter(
      item =>
        item.productName.includes(searchText) ||
        item.productBarcode.includes(searchText)
    )
    .sort((a, b) => {
      const statusOrder = { out_of_stock: 0, warning: 1, normal: 2 };
      return statusOrder[a.status] - statusOrder[b.status];
    });

  const storeValue = calculateStoreInventoryValue(inventory, products, selectedStore);

  const handleEdit = (record: typeof displayData[0]) => {
    setEditingId(record.id);
    setEditingQuantity(record.quantity);
  };

  const handleSave = (record: typeof displayData[0]) => {
    if (editingQuantity < 0) {
      message.error('库存数量不能为负数');
      return;
    }
    updateInventory(selectedStore, record.productId, editingQuantity);
    setEditingId(null);
    message.success('库存已更新');
  };

  const handleCancel = () => {
    setEditingId(null);
  };

  const columns: ColumnsType<typeof displayData[0]> = [
    {
      title: '商品名称',
      dataIndex: 'productName',
      key: 'productName',
      width: 200,
      render: (text, record) => (
        <div>
          <div className="font-medium text-gray-800">{text}</div>
          <div className="text-xs text-gray-400">{record.productSpec}</div>
        </div>
      )
    },
    {
      title: '条码',
      dataIndex: 'productBarcode',
      key: 'productBarcode',
      width: 160,
      render: text => <span className="font-mono text-sm">{text}</span>
    },
    {
      title: '零售价',
      dataIndex: 'productPrice',
      key: 'productPrice',
      width: 100,
      render: text => <span className="font-bold text-emerald-600">{formatCurrency(text)}</span>
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
      width: 100,
      align: 'center'
    },
    {
      title: '当前库存',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 180,
      align: 'center',
      render: (text, record) => {
        if (editingId === record.id) {
          return (
            <Space>
              <InputNumber
                min={0}
                precision={0}
                value={editingQuantity}
                onChange={value => setEditingQuantity(value || 0)}
                autoFocus
              />
              <Button
                type="text"
                size="small"
                icon={<Check size={16} className="text-green-500" />}
                onClick={() => handleSave(record)}
              />
              <Button
                type="text"
                size="small"
                icon={<X size={16} className="text-red-500" />}
                onClick={handleCancel}
              />
            </Space>
          );
        }
        return (
          <span className={`font-mono text-lg font-bold ${getInventoryStatusBg(record.status).split(' ')[0]} px-3 py-1 rounded-full`}>
            {text}
          </span>
        );
      }
    },
    {
      title: '库存状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center',
      render: status => (
        <Tag className={getInventoryStatusBg(status)}>
          {getInventoryStatusText(status)}
        </Tag>
      )
    },
    {
      title: '库存金额',
      key: 'amount',
      width: 120,
      align: 'right',
      render: (_, record) => (
        <span className="text-gray-700 font-medium">
          {formatCurrency(record.productPrice * record.quantity)}
        </span>
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) =>
        canEdit ? (
          <Space size="small">
            {editingId !== record.id && (
              <Button
                type="link"
                size="small"
                icon={<Edit2 size={14} />}
                onClick={() => handleEdit(record)}
              >
                编辑
              </Button>
            )}
          </Space>
        ) : null
    }
  ];

  return (
    <div className="space-y-4">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <div className="text-center">
              <div className="text-gray-500 text-sm mb-1">当前门店</div>
              <div className="text-xl font-bold text-gray-800">
                {getStoreName(selectedStore)}
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <div className="text-center">
              <div className="text-gray-500 text-sm mb-1">商品种类</div>
              <div className="text-xl font-bold text-blue-600">
                {displayData.length}
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <div className="text-center">
              <div className="text-gray-500 text-sm mb-1">库存总金额</div>
              <div className="text-xl font-bold text-emerald-600">
                {formatCurrency(storeValue)}
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <div className="text-center">
              <div className="text-gray-500 text-sm mb-1">预警商品</div>
              <div className="text-xl font-bold text-orange-500">
                {displayData.filter(d => d.status !== 'normal').length}
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <div className="flex justify-between items-center flex-wrap gap-4">
        <Space>
          {isHeadquarters && (
            <Select
              value={selectedStore}
              onChange={setSelectedStore}
              className="w-48"
            >
              {stores.map(store => (
                <Option key={store.id} value={store.id}>
                  {store.name}
                </Option>
              ))}
            </Select>
          )}
          <Input
            placeholder="搜索商品名称或条码"
            prefix={<Search size={16} className="text-gray-400" />}
            className="w-64"
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            allowClear
          />
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={displayData}
        rowKey="id"
        scroll={{ x: 1200 }}
        pagination={{
          pageSize: 15,
          showSizeChanger: true,
          showTotal: total => `共 ${total} 条记录`
        }}
      />
    </div>
  );
};

export default Inventory;
