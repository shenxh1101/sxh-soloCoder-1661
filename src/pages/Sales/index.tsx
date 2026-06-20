import { useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Select,
  InputNumber,
  Card,
  Row,
  Col,
  Statistic,
  Tag,
  List,
  DatePicker
} from 'antd';
import {
  Plus,
  ShoppingCart,
  TrendingUp,
  DollarSign,
  Package,
  X
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import { useAuthStore } from '@/store/useAuthStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useSaleStore } from '@/store/useSaleStore';
import type { Sale } from '@/types';
import {
  formatCurrency,
  formatDateTime,
  calculateStoreInventoryValue
} from '@/utils/helpers';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface SaleItemForm {
  productId: string;
  quantity: number;
}

const Sales = () => {
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState<SaleItemForm[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const { currentUser } = useAuthStore();
  const storeId = currentUser?.storeId || '';
  const { products } = useProductStore();
  const { getInventory } = useInventoryStore();
  const { sales, createSale, getTodaySales, getStoreSales, getSalesByDate } = useSaleStore();

  const todayStats = getTodaySales(storeId);
  const storeSales = getStoreSales(storeId);

  const displaySales = selectedDate
    ? getSalesByDate(storeId, selectedDate)
    : storeSales;

  const totalAmount = calculateStoreInventoryValue(
    useInventoryStore.getState().inventory,
    products,
    storeId
  );

  const handleAdd = () => {
    form.resetFields();
    setSelectedItems([]);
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

  const calculateTotal = () => {
    return selectedItems.reduce((total, item) => {
      if (!item.productId) return total;
      const product = products.find(p => p.id === item.productId);
      return total + (product?.price || 0) * item.quantity;
    }, 0);
  };

  const handleSubmit = () => {
    if (selectedItems.length === 0) {
      Modal.error({ title: '请至少添加一个商品' });
      return;
    }

    for (const item of selectedItems) {
      if (!item.productId || item.quantity <= 0) {
        Modal.error({ title: '请完善商品信息' });
        return;
      }
    }

    const result = createSale(storeId, selectedItems);
    if (result.success) {
      Modal.success({ title: result.message });
      setIsModalOpen(false);
    } else {
      Modal.error({ title: result.message });
    }
  };

  const columns: ColumnsType<Sale> = [
    {
      title: '销售时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: text => formatDateTime(text)
    },
    {
      title: '销售商品',
      dataIndex: 'items',
      key: 'items',
      render: items => (
        <div className="space-y-1">
          {items.map((item, index) => {
            const product = products.find(p => p.id === item.productId);
            return (
              <div key={index} className="flex items-center gap-2 text-sm">
                <Package size={14} className="text-gray-400" />
                <span className="text-gray-700">{product?.name || '未知商品'}</span>
                <span className="text-gray-500">× {item.quantity}件</span>
                <span className="text-emerald-600 font-medium">
                  {formatCurrency(item.subtotal)}
                </span>
              </div>
            );
          })}
        </div>
      )
    },
    {
      title: '销售金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 140,
      align: 'right',
      render: text => (
        <span className="text-lg font-bold text-emerald-600">{formatCurrency(text)}</span>
      )
    }
  ];

  return (
    <div className="space-y-4">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <Statistic
              title={
                <div className="flex items-center gap-2 text-gray-500">
                  <DollarSign size={18} />
                  今日销售额
                </div>
              }
              value={todayStats.totalAmount}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#10b981' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <Statistic
              title={
                <div className="flex items-center gap-2 text-gray-500">
                  <ShoppingCart size={18} />
                  今日销售件数
                </div>
              }
              value={todayStats.totalQuantity}
              suffix="件"
              valueStyle={{ color: '#0ea5e9' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <Statistic
              title={
                <div className="flex items-center gap-2 text-gray-500">
                  <TrendingUp size={18} />
                  累计销售
                </div>
              }
              value={storeSales.reduce((sum, s) => sum + s.totalAmount, 0)}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#6366f1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <Statistic
              title={
                <div className="flex items-center gap-2 text-gray-500">
                  <Package size={18} />
                  当前库存金额
                </div>
              }
              value={totalAmount}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#f97316' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="销售记录"
        extra={
          <Space>
            <DatePicker
              value={selectedDate ? new Date(selectedDate) : null}
              onChange={(date, dateString) => setSelectedDate(dateString as string)}
              placeholder="选择日期"
              allowClear
            />
            <Button
              type="primary"
              icon={<Plus size={16} />}
              onClick={handleAdd}
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }}
            >
              录入销售
            </Button>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={displaySales}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: total => `共 ${total} 条记录`
          }}
        />
      </Card>

      <Modal
        title="录入销售数据"
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={() => setIsModalOpen(false)}
        width={700}
        okText="保存销售记录"
      >
        <div className="mt-4 space-y-4">
          <div className="space-y-3">
            {selectedItems.map((item, index) => {
              const availableStock = getInventory(storeId, item.productId)?.quantity ?? 0;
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
                      {products
                        .filter(p => getInventory(storeId, p.id)?.quantity ?? 0 > 0)
                        .map(p => (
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
                  {product && (
                    <div className="w-20 text-sm text-emerald-600 font-medium">
                      {formatCurrency(product.price * item.quantity)}
                    </div>
                  )}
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

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">合计金额</span>
              <span className="text-2xl font-bold text-emerald-600">
                {formatCurrency(calculateTotal())}
              </span>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Sales;
