import { useState } from 'react';
import { Card, Row, Col, Tabs, Table, Select, Space } from 'antd';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Package,
  ArrowRightLeft,
  TrendingUp,
  BarChart3,
  Store
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import { useSystemStore } from '@/store/useSystemStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useTransferStore } from '@/store/useTransferStore';
import { useStatistics } from '@/hooks/useStatistics';
import {
  formatCurrency,
  formatDateTime,
  getTransferStatusColor,
  getTransferStatusText
} from '@/utils/helpers';

const { TabPane } = Tabs;
const { Option } = Select;

const Reports = () => {
  const [activeTab, setActiveTab] = useState('inventory');
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [selectedStore, setSelectedStore] = useState<string>('all');

  const { stores } = useSystemStore();
  const { products } = useProductStore();
  const { inventory } = useInventoryStore();
  const { transfers } = useTransferStore();
  const stats = useStatistics();

  const inventoryDistributionData = products.map(product => {
    const item: Record<string, string | number> = {
      name: product.name.length > 6 ? product.name.slice(0, 6) + '...' : product.name
    };
    stores.forEach(store => {
      const inv = inventory.find(
        i => i.productId === product.id && i.storeId === store.id
      );
      item[store.name] = inv?.quantity ?? 0;
    });
    return item;
  });

  const storeInventoryData = stores.map(store => {
    const storeInv = inventory.filter(i => i.storeId === store.id);
    const totalValue = storeInv.reduce((sum, inv) => {
      const product = products.find(p => p.id === inv.productId);
      return sum + (product?.price || 0) * inv.quantity;
    }, 0);
    return {
      name: store.name,
      库存金额: totalValue,
      商品种类: storeInv.length
    };
  });

  const COLORS = ['#1e3a5f', '#2dd4bf', '#f97316', '#10b981', '#6366f1'];

  const pieData = storeInventoryData.map((item, index) => ({
    name: item.name,
    value: item.库存金额,
    fill: COLORS[index % COLORS.length]
  }));

  const turnoverColumns: ColumnsType<typeof stats.productTurnover[0]> = [
    {
      title: '商品名称',
      dataIndex: 'productName',
      key: 'productName',
      width: 200
    },
    {
      title: '累计销售',
      dataIndex: 'totalSold',
      key: 'totalSold',
      width: 120,
      align: 'center',
      render: text => <span className="font-medium">{text} 件</span>
    },
    {
      title: '当前库存',
      dataIndex: 'totalInventoryQty',
      key: 'totalInventoryQty',
      width: 120,
      align: 'center',
      render: text => <span className="font-medium">{text} 件</span>
    },
    {
      title: '周转率',
      dataIndex: 'turnoverRate',
      key: 'turnoverRate',
      width: 120,
      align: 'center',
      render: text => {
        const rate = parseFloat(text);
        let bgColor = 'bg-green-100 text-green-800';
        if (rate < 20) bgColor = 'bg-red-100 text-red-800';
        else if (rate < 50) bgColor = 'bg-yellow-100 text-yellow-800';
        return (
          <span className={`px-2 py-1 rounded-full text-sm font-medium ${bgColor}`}>
            {text}%
          </span>
        );
      }
    }
  ];

  const transferColumns: ColumnsType<typeof transfers[0]> = [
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
      render: id => stores.find(s => s.id === id)?.name || '未知'
    },
    {
      title: '调入门店',
      dataIndex: 'toStoreId',
      key: 'toStoreId',
      width: 120,
      render: id => stores.find(s => s.id === id)?.name || '未知'
    },
    {
      title: '商品明细',
      dataIndex: 'items',
      key: 'items',
      render: items => (
        <div className="space-y-1">
          {items.map((item, index) => {
            const product = products.find(p => p.id === item.productId);
            return (
              <div key={index} className="text-sm">
                {product?.name || '未知'} × {item.quantity}件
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
      render: status => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTransferStatusColor(status)}`}>
          {getTransferStatusText(status)}
        </span>
      )
    }
  ];

  const filteredTransfers = transfers.filter(t => {
    if (selectedStore !== 'all' && t.fromStoreId !== selectedStore && t.toStoreId !== selectedStore) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Package className="text-blue-600" size={24} />
              </div>
              <div>
                <div className="text-gray-500 text-sm">总商品数</div>
                <div className="text-2xl font-bold text-gray-800">{products.length} 种</div>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <Store className="text-emerald-600" size={24} />
              </div>
              <div>
                <div className="text-gray-500 text-sm">总门店数</div>
                <div className="text-2xl font-bold text-gray-800">{stores.length} 家</div>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <ArrowRightLeft className="text-amber-600" size={24} />
              </div>
              <div>
                <div className="text-gray-500 text-sm">累计调拨</div>
                <div className="text-2xl font-bold text-gray-800">{transfers.length} 次</div>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="h-full">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="text-teal-600" size={24} />
              </div>
              <div>
                <div className="text-gray-500 text-sm">总库存金额</div>
                <div className="text-2xl font-bold text-emerald-600">
                  {formatCurrency(stats.totalInventoryValue)}
                </div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card styles={{ body: { padding: 0 } }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <BarChart3 size={16} />
                库存分布
              </span>
            }
            key="inventory"
          />
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <TrendingUp size={16} />
                流通效率
              </span>
            }
            key="efficiency"
          />
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <ArrowRightLeft size={16} />
                调拨历史
              </span>
            }
            key="transfers"
          />
        </Tabs>

        <div className="px-6 pb-6">
          {activeTab === 'inventory' && (
            <div className="space-y-6">
              <Card title="各商品库存分布">
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={inventoryDistributionData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    {stores.map((store, index) => (
                      <Bar key={store.id} dataKey={store.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card title="门店库存金额占比">
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {pieData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={value => formatCurrency(value as number)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card title="门店库存详情">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={storeInventoryData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" />
                        <Tooltip formatter={value => formatCurrency(value as number)} />
                        <Legend />
                        <Bar dataKey="库存金额" fill="#1e3a5f" />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
              </Row>
            </div>
          )}

          {activeTab === 'efficiency' && (
            <div className="space-y-6">
              <Card title="商品周转率排行">
                <Table
                  columns={turnoverColumns}
                  dataSource={stats.productTurnover}
                  rowKey="productId"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showTotal: total => `共 ${total} 条记录`
                  }}
                />
              </Card>

              <Card title="调拨频次分析">
                <Table
                  columns={[
                    {
                      title: '商品名称',
                      dataIndex: 'productName',
                      key: 'productName',
                      width: 200
                    },
                    {
                      title: '调拨次数',
                      dataIndex: 'transferCount',
                      key: 'transferCount',
                      width: 120,
                      align: 'center',
                      render: text => <span className="font-medium">{text} 次</span>
                    },
                    {
                      title: '累计调拨数量',
                      dataIndex: 'totalTransferred',
                      key: 'totalTransferred',
                      width: 150,
                      align: 'center',
                      render: text => <span className="font-medium">{text} 件</span>
                    }
                  ]}
                  dataSource={stats.transferFrequency}
                  rowKey="productId"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showTotal: total => `共 ${total} 条记录`
                  }}
                />
              </Card>
            </div>
          )}

          {activeTab === 'transfers' && (
            <div className="space-y-4">
              <Space>
                <Select
                  value={selectedStore}
                  onChange={setSelectedStore}
                  className="w-48"
                  allowClear
                  placeholder="选择门店"
                >
                  <Option value="all">全部门店</Option>
                  {stores.map(store => (
                    <Option key={store.id} value={store.id}>
                      {store.name}
                    </Option>
                  ))}
                </Select>
              </Space>

              <Table
                columns={transferColumns}
                dataSource={filteredTransfers}
                rowKey="id"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: total => `共 ${total} 条记录`
                }}
              />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default Reports;
