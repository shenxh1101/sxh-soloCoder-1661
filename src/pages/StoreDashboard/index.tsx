import { Card, Row, Col, List, Tag, Button, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign,
  ArrowRightLeft,
  ShoppingCart,
  AlertTriangle,
  Package,
  ChevronRight,
  PackageOpen,
  TrendingUp
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useStatistics } from '@/hooks/useStatistics';
import { useAlert } from '@/hooks/useAlert';
import { useTransferStore } from '@/store/useTransferStore';
import {
  formatCurrency,
  getInventoryStatus,
  getInventoryStatusBg,
  getInventoryStatusText,
  getTransferStatusColor,
  getTransferStatusText
} from '@/utils/helpers';

const StoreDashboard = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuthStore();
  const storeId = currentUser?.storeId || '';
  const stats = useStatistics(storeId);
  const { alerts } = useAlert(storeId);
  const { getStoreTransfers } = useTransferStore();
  const storeTransfers = getStoreTransfers(storeId).slice(0, 5);

  const statCards = [
    {
      title: '今日销售额',
      value: formatCurrency(stats.todaySalesAmount),
      icon: <DollarSign size={28} />,
      color: 'from-emerald-500 to-emerald-600'
    },
    {
      title: '今日销售件数',
      value: stats.todaySalesQuantity,
      icon: <ShoppingCart size={28} />,
      color: 'from-teal-500 to-teal-600'
    },
    {
      title: '库存预警',
      value: alerts.length,
      icon: <AlertTriangle size={28} />,
      color: 'from-amber-500 to-amber-600'
    },
    {
      title: '调拨申请',
      value: storeTransfers.length,
      icon: <ArrowRightLeft size={28} />,
      color: 'from-blue-500 to-blue-600'
    }
  ];

  const quickActions = [
    {
      title: '库存管理',
      description: '查看和录入本店库存',
      icon: <Package size={24} />,
      color: 'bg-blue-50 text-blue-600',
      action: () => navigate('/inventory')
    },
    {
      title: '调拨申请',
      description: '向其他门店申请调货',
      icon: <ArrowRightLeft size={24} />,
      color: 'bg-amber-50 text-amber-600',
      action: () => navigate('/transfers')
    },
    {
      title: '销售录入',
      description: '录入今日销售数据',
      icon: <ShoppingCart size={24} />,
      color: 'bg-emerald-50 text-emerald-600',
      action: () => navigate('/sales')
    }
  ];

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        {statCards.map((card, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card
              className="hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
              styles={{ body: { padding: '24px' } }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-gray-500 text-sm mb-2">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-800">{card.value}</p>
                </div>
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white shadow-lg`}
                >
                  {card.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={
              <div className="flex items-center justify-between">
                <Space>
                  <AlertTriangle className="text-orange-500" size={20} />
                  <span className="font-semibold">本店库存预警</span>
                  <Tag color="orange" className="!ml-0">
                    {alerts.length} 项
                  </Tag>
                </Space>
                <Button
                  type="link"
                  size="small"
                  onClick={() => navigate('/inventory')}
                  className="!text-gray-500"
                >
                  查看全部 <ChevronRight size={16} className="inline" />
                </Button>
              </div>
            }
            styles={{ body: { padding: 0 } }}
          >
            <List
              dataSource={alerts.slice(0, 6)}
              locale={{ emptyText: '暂无库存预警' }}
              renderItem={alert => {
                const status = getInventoryStatus(alert.currentStock, alert.safetyStock);
                return (
                  <List.Item
                    className="px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                          <PackageOpen className="text-orange-500" size={20} />
                        </div>
                        <div>
                          <div className="font-medium text-gray-800">{alert.productName}</div>
                          <div className="text-sm text-gray-500">{alert.productBarcode}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="font-mono text-lg font-bold text-gray-800">
                            {alert.currentStock}
                            <span className="text-sm text-gray-400 font-normal">
                              {' / '}{alert.safetyStock}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500">
                            建议补货 {alert.suggestedReplenish} 件
                          </div>
                        </div>
                        <Tag className={getInventoryStatusBg(status)}>
                          {getInventoryStatusText(status)}
                        </Tag>
                      </div>
                    </div>
                  </List.Item>
                );
              }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={
              <div className="flex items-center gap-2">
                <TrendingUp className="text-emerald-500" size={20} />
                <span className="font-semibold">快捷操作</span>
              </div>
            }
            className="mb-6"
          >
            <div className="space-y-3">
              {quickActions.map((action, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 cursor-pointer transition-all duration-200 group"
                  onClick={action.action}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${action.color} transition-all group-hover:scale-110`}
                  >
                    {action.icon}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-800">{action.title}</div>
                    <div className="text-sm text-gray-500">{action.description}</div>
                  </div>
                  <ChevronRight className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                </div>
              ))}
            </div>
          </Card>

          <Card
            title={
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="text-blue-500" size={20} />
                <span className="font-semibold">最近调拨</span>
              </div>
            }
          >
            <List
              dataSource={storeTransfers}
              locale={{ emptyText: '暂无调拨记录' }}
              renderItem={transfer => (
                <List.Item
                  className="hover:bg-gray-50 transition-colors py-3"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3">
                      <ArrowRightLeft size={16} className="text-gray-400" />
                      <div className="text-sm">
                        <span className="text-gray-800">
                          {transfer.items.map(item => item.quantity + '件').join(', ')}
                        </span>
                        <span className="text-gray-500"> 商品调拨</span>
                      </div>
                    </div>
                    <Tag className={getTransferStatusColor(transfer.status)}>
                      {getTransferStatusText(transfer.status)}
                    </Tag>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default StoreDashboard;
