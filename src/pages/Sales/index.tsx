import { useState, useMemo, useEffect, useRef } from 'react';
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
  DatePicker,
  Upload,
  Alert,
  message,
  Tooltip
} from 'antd';
import {
  Plus,
  ShoppingCart,
  TrendingUp,
  DollarSign,
  Package,
  X,
  Upload as UploadIcon,
  Download,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table/interface';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import { useAuthStore } from '@/store/useAuthStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useSaleStore } from '@/store/useSaleStore';
import type { Sale, SaleImportRow, ImportError } from '@/types';
import {
  formatCurrency,
  formatDateTime,
  calculateStoreInventoryValue
} from '@/utils/helpers';
import dayjs, { Dayjs } from 'dayjs';

const { Option } = Select;

interface SaleItemForm {
  productId: string;
  quantity: number;
}

const Sales = () => {
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState<SaleItemForm[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<{
    rows: SaleImportRow[];
    errors: ImportError[];
    validCount: number;
  } | null>(null);
  const [importDate, setImportDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { currentUser } = useAuthStore();
  const storeId = currentUser?.storeId || '';
  const { products } = useProductStore();
  const { inventory, getInventory, initializeData: initInventory } = useInventoryStore();
  const { sales, createSale, getTodaySales, getStoreSales, getSalesByDate, getSalesByDateRange, batchImportSales, recalculateAllAmounts, initializeData: initSales } = useSaleStore();

  useEffect(() => {
    recalculateAllAmounts();
  }, [products.length]);

  const todayStats = useMemo(() => getTodaySales(storeId), [getTodaySales, storeId, sales]);
  const storeSales = useMemo(() => getStoreSales(storeId), [getStoreSales, storeId, sales]);

  const displaySales = useMemo(() => {
    if (dateRange && dateRange[0] && dateRange[1]) {
      return getSalesByDateRange(
        storeId,
        dateRange[0].format('YYYY-MM-DD'),
        dateRange[1].format('YYYY-MM-DD')
      );
    }
    return selectedDate ? getSalesByDate(storeId, selectedDate) : storeSales;
  }, [storeId, selectedDate, dateRange, sales, getSalesByDate, getSalesByDateRange, getStoreSales]);

  const totalAmount = useMemo(() => {
    return calculateStoreInventoryValue(inventory, products, storeId);
  }, [inventory, products, storeId]);

  const totalSalesInRange = useMemo(() => {
    return displaySales.reduce((sum, s) => sum + s.totalAmount, 0);
  }, [displaySales]);

  const totalQuantityInRange = useMemo(() => {
    return displaySales.reduce((sum, s) => {
      return sum + s.items.reduce((s2, item) => s2 + item.quantity, 0);
    }, 0);
  }, [displaySales]);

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

    const result = createSale(storeId, selectedItems, selectedDate);
    if (result.success) {
      message.success(result.message);
      setIsModalOpen(false);
      initInventory();
      initSales();
    } else {
      Modal.error({ title: result.message });
    }
  };

  const handleDateChange = (date: Dayjs | null, dateString: string | string[]) => {
    if (Array.isArray(dateString)) {
      setSelectedDate('');
    } else {
      setSelectedDate(date ? (dateString as string) : '');
    }
    setDateRange(null);
  };

  const handleDateRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setDateRange(dates);
    if (dates && dates[0] && dates[1]) {
      setSelectedDate('');
    }
  };

  const parseCSV = (text: string): SaleImportRow[] => {
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const barcodeIdx = headers.indexOf('条码') > -1 ? headers.indexOf('条码') : headers.indexOf('barcode');
    const qtyIdx = headers.indexOf('数量') > -1 ? headers.indexOf('数量') : headers.indexOf('quantity');
    const priceIdx = headers.indexOf('单价') > -1 ? headers.indexOf('单价') : headers.indexOf('price');

    const rows: SaleImportRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      rows.push({
        productBarcode: values[barcodeIdx] || '',
        quantity: parseInt(values[qtyIdx] || '0', 10),
        unitPrice: priceIdx > -1 ? parseFloat(values[priceIdx] || '0') : undefined
      });
    }
    return rows;
  };

  const handleFileUpload: UploadProps['beforeUpload'] = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const rows = parseCSV(text);
        const errors: ImportError[] = [];
        let validCount = 0;

        rows.forEach((row, index) => {
          const rowNum = index + 2;
          if (!row.productBarcode) {
            errors.push({ row: rowNum, field: 'productBarcode', message: '商品条码不能为空' });
            return;
          }
          if (!row.quantity || row.quantity <= 0) {
            errors.push({ row: rowNum, field: 'quantity', message: '数量必须大于0' });
            return;
          }
          const product = products.find(p => p.barcode === row.productBarcode.trim());
          if (!product) {
            errors.push({ row: rowNum, field: 'productBarcode', message: `未找到条码为 ${row.productBarcode} 的商品` });
            return;
          }
          const inv = getInventory(storeId, product.id);
          if (!inv || inv.quantity < row.quantity) {
            errors.push({ row: rowNum, field: 'quantity', message: `${product.name}库存不足(当前: ${inv?.quantity ?? 0})` });
            return;
          }
          validCount++;
        });

        setImportPreview({ rows, errors, validCount });
      } catch (err) {
        message.error('文件解析失败，请检查CSV格式');
      }
    };
    reader.readAsText(file as File);
    return false;
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    const validRows = importPreview.rows.filter(row => {
      const product = products.find(p => p.barcode === row.productBarcode.trim());
      return product && row.quantity > 0;
    });

    const result = batchImportSales(storeId, validRows, importDate);
    if (result.success) {
      message.success(result.message);
      setIsImportModalOpen(false);
      setImportPreview(null);
      initInventory();
      initSales();
    } else {
      Modal.error({ title: result.message });
    }
  };

  const downloadTemplate = () => {
    const template = '条码,数量\n6901234567890,5\n6901234567891,3';
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '销售导入模板.csv';
    link.click();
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
      title: '销售日期',
      dataIndex: 'saleDate',
      key: 'saleDate',
      width: 120,
      render: text => <Tag color="blue">{text}</Tag>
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
                <span className="text-gray-400">@¥{item.unitPrice?.toFixed(2)}</span>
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
      title: '商品件数',
      key: 'quantity',
      width: 100,
      align: 'center',
      render: (_, record) => (
        <span className="font-bold text-sky-600">
          {record.items.reduce((sum, item) => sum + item.quantity, 0)} 件
        </span>
      )
    },
    {
      title: '销售金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 140,
      align: 'right',
      render: (text, record) => {
        const calcAmount = record.items.reduce((sum, item) => sum + item.subtotal, 0);
        return (
          <Tooltip title={Math.abs(text - calcAmount) > 0.01 ? `明细合计: ${formatCurrency(calcAmount)}` : ''}>
            <span className={`text-lg font-bold ${Math.abs(text - calcAmount) > 0.01 ? 'text-orange-600' : 'text-emerald-600'}`}>
              {formatCurrency(calcAmount)}
            </span>
          </Tooltip>
        );
      }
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
                  查询期销售额
                </div>
              }
              value={totalSalesInRange}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#6366f1' }}
            />
            <div className="text-xs text-gray-400 mt-1">共 {totalQuantityInRange} 件</div>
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
          <Space wrap>
            <Space.Compact>
              <DatePicker
                value={selectedDate ? dayjs(selectedDate) : null}
                onChange={handleDateChange}
                placeholder="选择日期"
                allowClear
                format="YYYY-MM-DD"
              />
              <DatePicker.RangePicker
                value={dateRange as any}
                onChange={handleDateRangeChange as any}
                format="YYYY-MM-DD"
                allowClear
              />
            </Space.Compact>
            <Button
              icon={<Download size={16} />}
              onClick={downloadTemplate}
            >
              下载模板
            </Button>
            <Button
              icon={<UploadIcon size={16} />}
              onClick={() => setIsImportModalOpen(true)}
            >
              批量导入
            </Button>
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
        {(selectedDate || (dateRange && dateRange[0])) && (
          <Alert
            className="mb-4"
            message={
              <span>
                当前筛选：
                <Tag color="blue" className="!ml-2">
                  {dateRange && dateRange[0] && dateRange[1]
                    ? `${dateRange[0].format('YYYY-MM-DD')} 至 ${dateRange[1].format('YYYY-MM-DD')}`
                    : selectedDate}
                </Tag>
                共 {displaySales.length} 单 · {totalQuantityInRange} 件 · {formatCurrency(totalSalesInRange)}
              </span>
            }
            type="info"
            showIcon
          />
        )}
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
        width={750}
        okText="保存销售记录"
        okButtonProps={{
          style: { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }
        }}
      >
        <div className="mt-4 space-y-4">
          <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg">
            <span className="text-gray-600 font-medium">销售日期：</span>
            <DatePicker
              value={dayjs(selectedDate)}
              onChange={(d, s) => setSelectedDate(s as string)}
              format="YYYY-MM-DD"
              style={{ width: 180 }}
            />
          </div>

          <div className="space-y-3">
            {selectedItems.map((item, index) => {
              const availableStock = getInventory(storeId, item.productId)?.quantity ?? 0;
              const product = products.find(p => p.id === item.productId);

              return (
                <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <Select
                      value={item.productId}
                      onChange={value => handleUpdateItem(index, 'productId', value)}
                      placeholder="选择商品"
                      className="w-full"
                      showSearch
                      optionFilterProp="children"
                    >
                      {products
                        .filter(p => (getInventory(storeId, p.id)?.quantity ?? 0) > 0)
                        .map(p => {
                          const stock = getInventory(storeId, p.id)?.quantity ?? 0;
                          return (
                            <Option key={p.id} value={p.id}>
                              {p.name} - {p.spec} ({formatCurrency(p.price)}) [库存{stock}]
                            </Option>
                          );
                        })}
                    </Select>
                  </div>
                  <div className="w-28">
                    <InputNumber
                      min={1}
                      max={availableStock || 1}
                      value={item.quantity}
                      onChange={value => handleUpdateItem(index, 'quantity', value || 1)}
                      placeholder="数量"
                      className="w-full"
                    />
                  </div>
                  <div className="w-20 text-sm">
                    <div className="text-gray-500">库存</div>
                    <div className={`font-bold ${availableStock < 5 ? 'text-red-500' : 'text-gray-700'}`}>
                      {availableStock}
                    </div>
                  </div>
                  {product && (
                    <div className="w-24 text-right">
                      <div className="text-xs text-gray-400">小计</div>
                      <div className="text-sm text-emerald-600 font-medium">
                        {formatCurrency(product.price * item.quantity)}
                      </div>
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
              className="!h-12"
            >
              添加商品
            </Button>
          </div>

          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-5 border border-emerald-100">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm mb-1">商品明细合计</div>
                <div className="text-xs text-gray-400">
                  共 {selectedItems.filter(i => i.productId).length} 种商品，
                  {selectedItems.reduce((sum, i) => sum + (i.productId ? i.quantity : 0), 0)} 件
                </div>
              </div>
              <div className="text-3xl font-bold text-emerald-600">
                {formatCurrency(calculateTotal())}
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        title={
          <span className="flex items-center gap-2">
            <FileSpreadsheet size={20} className="text-blue-600" />
            批量导入销售数据
          </span>
        }
        open={isImportModalOpen}
        onOk={importPreview && importPreview.validCount > 0 ? handleConfirmImport : undefined}
        okText={importPreview ? `确认导入 (${importPreview.validCount}条)` : '关闭'}
        okButtonProps={{
          disabled: !importPreview || importPreview.validCount === 0,
          style: importPreview && importPreview.validCount > 0 ? { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' } : {}
        }}
        onCancel={() => {
          setIsImportModalOpen(false);
          setImportPreview(null);
        }}
        width={700}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-gray-600 font-medium whitespace-nowrap">销售日期：</span>
            <DatePicker
              value={dayjs(importDate)}
              onChange={(d, s) => setImportDate(s as string)}
              format="YYYY-MM-DD"
              style={{ width: 180 }}
            />
          </div>

          <div
            className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file as any, null as any);
                e.target.value = '';
              }}
            />
            <UploadIcon size={40} className="mx-auto text-gray-400 mb-2" />
            <div className="text-gray-600 font-medium mb-1">点击选择CSV文件</div>
            <div className="text-xs text-gray-400">
              支持CSV格式，<Button type="link" size="small" className="!h-auto !p-0" onClick={downloadTemplate}>下载模板</Button>
            </div>
          </div>

          {importPreview && (
            <div className="space-y-3">
              {importPreview.errors.length > 0 && (
                <Alert
                  message={
                    <span className="flex items-center gap-2">
                      <AlertCircle size={16} />
                      发现 {importPreview.errors.length} 条错误，这些行将被跳过
                    </span>
                  }
                  description={
                    <div className="mt-2 max-h-32 overflow-y-auto space-y-1">
                      {importPreview.errors.slice(0, 10).map((err, i) => (
                        <div key={i} className="text-xs text-red-600">
                          第{err.row}行 [{err.field}]: {err.message}
                        </div>
                      ))}
                      {importPreview.errors.length > 10 && (
                        <div className="text-xs text-red-500">...还有 {importPreview.errors.length - 10} 条错误</div>
                      )}
                    </div>
                  }
                  type="error"
                  showIcon={false}
                />
              )}

              <Alert
                message={`有效数据 ${importPreview.validCount} 条，共 ${importPreview.rows.length} 行数据`}
                type={importPreview.validCount > 0 ? 'success' : 'warning'}
                showIcon
              />

              {importPreview.rows.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <Table
                    size="small"
                    dataSource={importPreview.rows.slice(0, 10)}
                    rowKey={(_, i) => i?.toString() || ''}
                    pagination={false}
                    columns={[
                      {
                        title: '行号',
                        key: 'row',
                        width: 60,
                        render: (_, __, i) => i! + 2
                      },
                      {
                        title: '商品条码',
                        dataIndex: 'productBarcode',
                        key: 'barcode',
                        render: (text, _, i) => {
                          const hasError = importPreview.errors.some(e => e.row === i! + 2);
                          return (
                            <span className={hasError ? 'text-red-600' : ''}>{text || '-'}</span>
                          );
                        }
                      },
                      {
                        title: '商品名称',
                        key: 'name',
                        render: (_, record) => {
                          const product = products.find(p => p.barcode === record.productBarcode?.trim());
                          return product?.name || <span className="text-red-500">未找到</span>;
                        }
                      },
                      {
                        title: '数量',
                        dataIndex: 'quantity',
                        key: 'qty',
                        width: 80,
                        render: (text) => text || <span className="text-red-500">无效</span>
                      },
                      {
                        title: '状态',
                        key: 'status',
                        width: 100,
                        render: (_, __, i) => {
                          const hasError = importPreview.errors.some(e => e.row === i! + 2);
                          return hasError
                            ? <Tag color="red">错误</Tag>
                            : <Tag color="green">可导入</Tag>;
                        }
                      }
                    ]}
                  />
                  {importPreview.rows.length > 10 && (
                    <div className="text-center text-xs text-gray-400 py-2 bg-gray-50">
                      仅显示前10行预览...
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Sales;
