import { useState } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  List,
  Tag,
  Button,
  Space,
  Modal,
  Descriptions,
  message,
  Badge,
  Tooltip
} from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  DollarSign,
  ArrowRightLeft,
  ShoppingCart,
  AlertTriangle,
  TrendingUp,
  ChevronRight,
  PackageOpen,
  Store,
  Zap,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useStatistics } from '@/hooks/useStatistics';
import { useAlert } from '@/hooks/useAlert';
import { useAuthStore } from '@/store/useAuthStore';
import { useTransferStore } from '@/store/useTransferStore';
import {
  formatCurrency,
  getInventoryStatus,
  getInventoryStatusBg,
  getInventoryStatusText
} from '@/utils/helpers';
import type { StockAlert } from '@/types';

type EnrichedAlert = StockAlert & {
  productName: string;
  storeName: string;
  productBarcode: string;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const stats = useStatistics();
  const { alerts } = useAlert();
  const { currentUser } = useAuthStore();
  const { createTransfer } = useTransferStore();
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<EnrichedAlert | null>(null);

  const isHeadquarters = currentUser?.role === 'headquarters';

  const statCards = [
    {
      title: '总SKU数',
      value: stats.totalSKU,
      icon: <Package size={28} />,
      color: 'from-blue-500 to-blue-600',
      action: () => navigate('/products')
    },
    {
      title: '总库存金额',
      value: formatCurrency(stats.totalInventoryValue),
      icon: <DollarSign size={28} />,
      color: 'from-emerald-500 to-emerald-600',
      action: () => navigate('/inventory')
    },
    {
      title: '今日销售额',
      value: formatCurrency(stats.todaySalesAmount),
      icon: <ShoppingCart size={28} />,
      color: 'from-teal-500 to-teal-600',
      action: () => navigate('/sales')
    },
    {
      title: '待审批调拨',
      value: stats.pendingTransfers,
      icon: <ArrowRightLeft size={28} />,
      color: 'from-amber-500 to-amber-600',
      action: () => navigate('/transfers')
    }
  ];

  const quickActions = [
    {
      title: '商品管理',
      description: '录入商品信息并下发至门店',
      icon: <Package size={24} />,
      color: 'bg-blue-50 text-blue-600',
      action: () => navigate('/products')
    },
    {
      title: '调拨审批',
      description: '处理门店间的调拨申请',
      icon: <ArrowRightLeft size={24} />,
      color: 'bg-amber-50 text-amber-600',
      action: () => navigate('/transfers')
    },
    {
      title: '报表分析',
      description: '查看库存分布与流通效率',
      icon: <TrendingUp size={24} />,
      color: 'bg-emerald-50 text-emerald-600',
      action: () => navigate('/reports')
    },
    {
      title: '库存预警',
      description: '查看低于安全库存的商品',
      icon: <AlertTriangle size={24} />,
      color: 'bg-red-50 text-red-600',
      action: () => navigate('/inventory')
    }
  ];

  const handleCreateTransfer = (alert: EnrichedAlert) => {
    if (!alert.suggestedFromStoreId) {
      message.warning('当前没有可调拨该商品的门店，建议采购补货');
      return;
    }
    setSelectedAlert(alert);
    setConfirmModalOpen(true);
  };

  const handleConfirmTransfer = () => {
    if (!selectedAlert || !selectedAlert.suggestedFromStoreId) return;

    const suggestedQty = Math.min(
      selectedAlert.suggestedReplenish,
      selectedAlert.availableStock ?? 0
    );

    if (suggestedQty <= 0) {
      message.error('建议调拨数量不足，无法生成申请');
      return;
    }

    const result = createTransfer(
      selectedAlert.suggestedFromStoreId,
      selectedAlert.storeId,
      currentUser?.id || '',
      [
        {
          productId: selectedAlert.productId,
          quantity: suggestedQty
        }
      ],
      `[库存预警自动生成] ${selectedAlert.productName} 补货，建议调拨 ${suggestedQty} 件`
    );

    if (result.success) {
      message.success(`${result.message}，可前往调拨审批页面查看`);
    } else {
      message.error(result.message);
    }

    setConfirmModalOpen(false);
    setSelectedAlert(null);
  };

  const renderAlertItem = (alert: EnrichedAlert) => {
    const status = getInventoryStatus(alert.currentStock, alert.safetyStock);
    const hasSuggestion = !!alert.suggestedFromStoreId;
    const suggestedQty = hasSuggestion
      ? Math.min(alert.suggestedReplenish, alert.availableStock ?? 0)
      : 0;

    return (
      <List.Item
        className="px-6 py-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center justify-between w-full flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <PackageOpen className="text-orange-500" size={20} />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-gray-800 truncate">
                {alert.productName}
                <Tag className="!ml-2" color="geekblue">
                  <Store size={12} className="inline mr-1 -mt-0.5" />
                  {alert.storeName}
                </Tag>
              </div>
              <div className="text-sm text-gray-500 truncate">
                条码: {alert.productBarcode} · 安全库存 {alert.safetyStock} 件
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 flex-wrap">
            <div className="text-right">
              <div className="font-mono text-lg font-bold text-gray-800">
                {alert.currentStock}
                <span className="text-sm text-gray-400 font-normal">
                  {' / '}{alert.safetyStock}
                </span>
              </div>
              <div className="text-xs text-gray-500">
                建议补货 <span className="font-bold text-orange-600">{alert.suggestedReplenish}</span> 件
              </div>
            </div>

            <Tag className={getInventoryStatusBg(status)}>
              {getInventoryStatusText(status)}
            </Tag>

            {isHeadquarters && (
              <div className="flex flex-col gap-1 items-end min-w-[200px]">
                {hasSuggestion ? (
                  <>
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <Badge color="green" />
                      建议从
                      <span className="font-medium text-blue-600">
                        {alert.suggestedFromStoreName}
                      </span>
                      调拨
                    </div>
                    <div className="text-xs text-gray-500">
                      可调拨: <span className="font-mono font-bold text-green-600">
                        {alert.availableStock}
                      </span> 件，
                      建议调 <span className="font-mono font-bold text-blue-600">
                        {suggestedQty}
                      </span> 件
                    </div>
                    <Tooltip title={`生成从 ${alert.suggestedFromStoreName} 到 ${alert.storeName} 的调拨申请（${suggestedQty}件）`}>
                      <Button
                        type="primary"
                        size="small"
                        icon={<Zap size={14} />}
                        onClick={() => handleCreateTransfer(alert)}
                        style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }}
                      >
                        一键生成调拨
                      </Button>
                    </Tooltip>
                  </>
                ) : (
                  <>
                    <div className="text-xs text-red-500 flex items-center gap-1">
                      <XCircle size={12} />
                      暂无可调拨门店
                    </div>
                    <div className="text-xs text-gray-500">
                      其他门店库存均不足安全线
                    </div>
                    <Button
                      size="small"
                      type="dashed"
                      disabled
                      icon={<CheckCircle size={14} />}
                    >
                      建议采购补货
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </List.Item>
    );
  };

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        {statCards.map((card, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
              onClick={card.action}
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
                  <span className="font-semibold">库存预警与补货建议</span>
                  <Tag color="orange" className="!ml-0">
                    {alerts.length} 项
                  </Tag>
                  {alerts.some(a => !a.suggestedFromStoreId) && (
                    <Tag color="red">
                      {alerts.filter(a => !a.suggestedFromStoreId).length} 项需采购
                    </Tag>
                  )}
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
              renderItem={item => renderAlertItem(item as EnrichedAlert)}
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
        </Col>
      </Row>

      <Modal
        title={
          <div className="flex items-center gap-2">
            <Zap className="text-blue-500" size={20} />
            确认生成调拨申请
          </div>
        }
        open={confirmModalOpen}
        onOk={handleConfirmTransfer}
        onCancel={() => {
          setConfirmModalOpen(false);
          setSelectedAlert(null);
        }}
        okText="确认生成调拨"
        okButtonProps={{
          style: { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }
        }}
        width={560}
      >
        {selectedAlert && (
          <div className="mt-2 space-y-4">
            <div className="bg-orange-50 border border-orange-100 rounded-lg p-4">
              <div className="text-sm text-orange-700 flex items-start gap-2">
                <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                <div>
                  系统根据库存情况智能推荐以下调拨方案，确认后将生成调拨申请进入审批流程。
                </div>
              </div>
            </div>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="商品名称">
                <span className="font-medium">{selectedAlert.productName}</span>
                <span className="text-gray-400 text-xs ml-2">{selectedAlert.productBarcode}</span>
              </Descriptions.Item>
              <Descriptions.Item label="调入门店（缺货）">
                <Tag color="red">{selectedAlert.storeName}</Tag>
                <span className="text-gray-500 text-xs ml-2">
                  当前库存 {selectedAlert.currentStock} / 安全 {selectedAlert.safetyStock}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="调出门店（有余货）">
                <Tag color="green">{selectedAlert.suggestedFromStoreName}</Tag>
                <span className="text-gray-500 text-xs ml-2">
                  可调拨 {selectedAlert.availableStock} 件
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="建议调拨数量">
                <span className="font-bold text-xl text-blue-600">
                  {Math.min(selectedAlert.suggestedReplenish, selectedAlert.availableStock ?? 0)}
                </span>
                <span className="text-gray-500 text-sm ml-2">件</span>
                <div className="text-xs text-gray-400 mt-1">
                  （取建议补货 {selectedAlert.suggestedReplenish} 件与可调拨数量的较小值）
                </div>
              </Descriptions.Item>
            </Descriptions>

            <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
              <div className="flex items-start gap-2">
                <ArrowRightLeft size={16} className="mt-0.5 flex-shrink-0" />
                <div>
                  调拨申请生成后，需在「调拨管理」中完成审批，审批通过后库存将自动完成转移。
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Dashboard;
