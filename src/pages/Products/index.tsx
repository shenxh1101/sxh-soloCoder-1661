import { useState, useRef } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Tag,
  message,
  Popconfirm,
  Upload,
  Alert,
  Row,
  Col,
  Statistic,
  Divider
} from 'antd';
import {
  Plus,
  Edit,
  Trash2,
  Send,
  Search,
  Upload as UploadIcon,
  FileText,
  Download,
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import type { UploadChangeParam, UploadFile } from 'antd/es/upload';
import { useProductStore } from '@/store/useProductStore';
import { useSystemStore } from '@/store/useSystemStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Product, ProductImportRow, ImportError } from '@/types';
import { formatCurrency, generateBarcode, formatDate } from '@/utils/helpers';

const { Option } = Select;

interface ProductForm {
  name: string;
  barcode: string;
  spec: string;
  price: number;
  safetyStock: number;
  distributedStores: string[];
}

interface ParsedProductRow {
  rowNum: number;
  row: ProductImportRow;
  valid: boolean;
  errors: string[];
}

const Products = () => {
  const [form] = Form.useForm<ProductForm>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchText, setSearchText] = useState('');

  const [parsedRows, setParsedRows] = useState<ParsedProductRow[]>([]);
  const [importErrors, setImportErrors] = useState<ImportError[]>([]);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importStoreId, setImportStoreId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { currentUser } = useAuthStore();
  const { products, addProduct, updateProduct, deleteProduct, distributeProduct } = useProductStore();
  const { stores } = useSystemStore();
  const { updateInventory, batchImportProducts } = useInventoryStore();

  const isHeadquarters = currentUser?.role === 'headquarters';
  const userStoreId = currentUser?.storeId || '';

  const filteredProducts = products.filter(
    p =>
      p.name.includes(searchText) ||
      p.barcode.includes(searchText)
  );

  const importStats = {
    total: parsedRows.length,
    valid: parsedRows.filter(r => r.valid).length,
    invalid: parsedRows.filter(r => !r.valid).length
  };

  const handleAdd = () => {
    setEditingProduct(null);
    form.resetFields();
    form.setFieldsValue({
      barcode: generateBarcode(),
      safetyStock: 10,
      distributedStores: stores.map(s => s.id)
    });
    setIsModalOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    form.setFieldsValue({
      name: product.name,
      barcode: product.barcode,
      spec: product.spec,
      price: product.price,
      safetyStock: product.safetyStock,
      distributedStores: product.distributedStores
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    deleteProduct(id);
    message.success('删除成功');
  };

  const handleDistribute = (product: Product) => {
    Modal.confirm({
      title: '下发商品',
      content: `确定将「${product.name}」下发至所有门店吗？`,
      onOk: () => {
        const allStoreIds = stores.map(s => s.id);
        distributeProduct(product.id, allStoreIds);

        allStoreIds.forEach(storeId => {
          updateInventory(storeId, product.id, 0);
        });

        message.success('商品已下发至所有门店');
      }
    });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (editingProduct) {
        updateProduct(editingProduct.id, values);
        message.success('更新成功');
      } else {
        addProduct(values);
        message.success('添加成功');
      }

      setIsModalOpen(false);
    } catch {
      // Form validation error
    }
  };

  const resetImportState = () => {
    setParsedRows([]);
    setImportErrors([]);
    setImportFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openImportModal = () => {
    resetImportState();
    setImportStoreId(
      isHeadquarters ? stores[0]?.id || '' : userStoreId
    );
    setIsImportModalOpen(true);
  };

  const validateRow = (row: ProductImportRow, rowNum: number): ParsedProductRow => {
    const errors: string[] = [];

    if (!row.name || row.name.trim() === '') {
      errors.push('商品名称不能为空');
    }
    if (!row.barcode || row.barcode.trim() === '') {
      errors.push('商品条码不能为空');
    }
    if (row.price === undefined || row.price === null || isNaN(row.price) || row.price <= 0) {
      errors.push('零售价必须大于0');
    }
    if (row.safetyStock === undefined || row.safetyStock === null || isNaN(row.safetyStock) || row.safetyStock < 0) {
      errors.push('安全库存不能为负数');
    }

    if (row.barcode && row.barcode.trim()) {
      const duplicate = products.find(p => p.barcode === row.barcode.trim());
      if (duplicate) {
        errors.push(`条码已存在（商品：${duplicate.name}），导入将更新此商品`);
      }
    }

    return {
      rowNum,
      row,
      valid: errors.length === 0 || (errors.length === 1 && errors[0].includes('条码已存在')),
      errors
    };
  };

  const handleFileChange = (info: UploadChangeParam<UploadFile>) => {
    const file = info.fileList[0]?.originFileObj;
    if (!file) return;

    setImportFile(file);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const lines = content.split(/\r?\n/).filter(line => line.trim());

        if (lines.length < 2) {
          message.error('文件内容为空或格式不正确');
          return;
        }

        const headerLine = lines[0];
        const headers = headerLine.split(',').map(h => h.trim().toLowerCase());

        const nameIdx = headers.findIndex(h => h.includes('商品名称') || h.includes('name') || h === '名称');
        const barcodeIdx = headers.findIndex(h => h.includes('条码') || h.includes('barcode') || h === '条形码');
        const specIdx = headers.findIndex(h => h.includes('规格') || h.includes('spec'));
        const priceIdx = headers.findIndex(h => h.includes('价格') || h.includes('price') || h.includes('售价') || h.includes('零售价'));
        const safetyStockIdx = headers.findIndex(h => h.includes('安全库存') || h.includes('safetystock') || h.includes('stock'));

        if (nameIdx === -1 || barcodeIdx === -1) {
          message.error('CSV文件必须包含"商品名称"和"条码"列');
          return;
        }

        const rows: ParsedProductRow[] = [];

        for (let i = 1; i < lines.length; i++) {
          const columns = lines[i].split(',');
          const rowNum = i + 1;

          const row: ProductImportRow = {
            name: columns[nameIdx]?.trim() || '',
            barcode: columns[barcodeIdx]?.trim() || '',
            spec: specIdx >= 0 ? columns[specIdx]?.trim() || '' : '',
            price: priceIdx >= 0 ? parseFloat(columns[priceIdx]?.trim() || '0') : 0,
            safetyStock: safetyStockIdx >= 0 ? parseInt(columns[safetyStockIdx]?.trim() || '0', 10) : 10
          };

          rows.push(validateRow(row, rowNum));
        }

        setParsedRows(rows);
        setImportErrors(
          rows.flatMap(r =>
            r.errors.map(msg => ({
              row: r.rowNum,
              field: '',
              message: msg
            }))
          )
        );

        message.success(`解析完成：共 ${rows.length} 行，有效 ${rows.filter(r => r.valid).length} 行`);
      } catch (err) {
        console.error('文件解析错误:', err);
        message.error('文件解析失败，请检查CSV格式');
      }
    };

    reader.readAsText(file, 'UTF-8');
  };

  const downloadTemplate = () => {
    const header = '商品名称,条码,规格,零售价,安全库存';
    const sample1 = '可口可乐,6901234567890,330ml/罐,3.50,20';
    const sample2 = '农夫山泉,6901234567891,550ml/瓶,2.00,30';
    const csv = `${header}\n${sample1}\n${sample2}`;

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '商品批量导入模板.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    message.success('模板下载成功');
  };

  const handleConfirmImport = () => {
    if (!importStoreId) {
      message.error('请选择商品所属门店');
      return;
    }

    const validRows = parsedRows.filter(r => r.valid).map(r => r.row);
    if (validRows.length === 0) {
      message.error('没有可导入的有效数据行');
      return;
    }

    const result = batchImportProducts(validRows, importStoreId);

    if (result.success) {
      message.success(result.message);
    } else {
      message.error(result.message);
    }

    setIsImportModalOpen(false);
    resetImportState();
  };

  const columns: ColumnsType<Product> = [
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
      title: '规格',
      dataIndex: 'spec',
      key: 'spec',
      width: 120
    },
    {
      title: '统一零售价',
      dataIndex: 'price',
      key: 'price',
      width: 120,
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
      title: '下发状态',
      dataIndex: 'distributedStores',
      key: 'distributedStores',
      render: storeIds => (
        <Space wrap>
          {storeIds.length > 0 ? (
            storeIds.map(storeId => {
              const store = stores.find(s => s.id === storeId);
              return <Tag key={storeId} color="geekblue">{store?.name || '未知'}</Tag>;
            })
          ) : (
            <Tag color="default">未下发</Tag>
          )}
        </Space>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: text => formatDate(text)
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<Send size={14} />}
            onClick={() => handleDistribute(record)}
          >
            下发
          </Button>
          <Button
            type="link"
            size="small"
            icon={<Edit size={14} />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该商品吗？"
            onConfirm={() => handleDelete(record.id)}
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

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <Input
          placeholder="搜索商品名称或条码"
          prefix={<Search size={16} className="text-gray-400" />}
          className="w-80"
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
          allowClear
        />
        <Space>
          {isHeadquarters && (
            <Button
              icon={<UploadIcon size={16} />}
              onClick={openImportModal}
            >
              批量导入
            </Button>
          )}
          <Button
            type="primary"
            icon={<Plus size={16} />}
            onClick={handleAdd}
            style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)' }}
          >
            新增商品
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={filteredProducts}
        rowKey="id"
        scroll={{ x: 1200 }}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: total => `共 ${total} 条记录`
        }}
      />

      <Modal
        title={editingProduct ? '编辑商品' : '新增商品'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={() => setIsModalOpen(false)}
        width={600}
        okText={editingProduct ? '保存' : '创建'}
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="name"
            label="商品名称"
            rules={[{ required: true, message: '请输入商品名称' }]}
          >
            <Input placeholder="请输入商品名称" />
          </Form.Item>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              name="barcode"
              label="商品条码"
              rules={[{ required: true, message: '请输入商品条码' }]}
            >
              <Input placeholder="请输入商品条码" />
            </Form.Item>

            <Form.Item
              name="spec"
              label="规格"
              rules={[{ required: true, message: '请输入规格' }]}
            >
              <Input placeholder="如：500ml/瓶" />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              name="price"
              label="统一零售价 (元)"
              rules={[{ required: true, message: '请输入零售价' }]}
            >
              <InputNumber
                className="w-full"
                placeholder="0.00"
                min={0}
                step={0.01}
                precision={2}
              />
            </Form.Item>

            <Form.Item
              name="safetyStock"
              label="安全库存"
              rules={[{ required: true, message: '请输入安全库存' }]}
            >
              <InputNumber
                className="w-full"
                placeholder="0"
                min={0}
                precision={0}
              />
            </Form.Item>
          </div>

          <Form.Item
            name="distributedStores"
            label="下发门店"
            rules={[{ required: true, message: '请选择下发门店' }]}
          >
            <Select mode="multiple" placeholder="选择下发门店">
              {stores.map(store => (
                <Option key={store.id} value={store.id}>
                  {store.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={
          <div className="flex items-center gap-2">
            <UploadIcon className="text-blue-500" size={20} />
            批量导入商品
          </div>
        }
        open={isImportModalOpen}
        onOk={handleConfirmImport}
        onCancel={() => {
          setIsImportModalOpen(false);
          resetImportState();
        }}
        width={900}
        okText="确认导入"
        okButtonProps={{ disabled: importStats.valid === 0 }}
      >
        <div className="mt-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              <FileText size={14} className="inline mr-1 -mt-0.5" />
              下载模板后按照格式填写商品信息，再上传CSV文件
            </div>
            <Button
              size="small"
              icon={<Download size={14} />}
              onClick={downloadTemplate}
            >
              下载CSV模板
            </Button>
          </div>

          <div>
            <div className="text-sm font-medium text-gray-700 mb-2">商品所属门店</div>
            <Select
              value={importStoreId}
              onChange={setImportStoreId}
              placeholder="选择门店"
              disabled={!isHeadquarters}
              className="w-full"
            >
              {stores.map(store => (
                <Option key={store.id} value={store.id}>
                  {store.name}
                </Option>
              ))}
            </Select>
            {!isHeadquarters && (
              <div className="text-xs text-gray-400 mt-1">门店账号默认导入到本店</div>
            )}
          </div>

          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".csv"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleFileChange({
                    fileList: [{ originFileObj: file } as UploadFile],
                    file: { originFileObj: file } as UploadFile
                  } as UploadChangeParam<UploadFile>);
                }
              }}
            />
            <UploadIcon size={40} className="text-gray-400 mx-auto mb-2" />
            {importFile ? (
              <div>
                <div className="font-medium text-blue-600">{importFile.name}</div>
                <div className="text-xs text-gray-400 mt-1">
                  {(importFile.size / 1024).toFixed(1)} KB · 点击重新选择
                </div>
              </div>
            ) : (
              <div>
                <div className="font-medium text-gray-700">点击此处或拖拽上传CSV文件</div>
                <div className="text-xs text-gray-400 mt-1">
                  支持 .csv 格式，建议大小不超过 10MB
                </div>
              </div>
            )}
          </div>

          {parsedRows.length > 0 && (
            <>
              <Row gutter={16}>
                <Col span={8}>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Statistic title="总行数" value={importStats.total} suffix="行" />
                  </div>
                </Col>
                <Col span={8}>
                  <div className="bg-green-50 rounded-lg p-3 text-center">
                    <Statistic
                      title="有效行"
                      value={importStats.valid}
                      suffix="行"
                      valueStyle={{ color: '#52c41a' }}
                    />
                  </div>
                </Col>
                <Col span={8}>
                  <div className="bg-red-50 rounded-lg p-3 text-center">
                    <Statistic
                      title="错误行"
                      value={importStats.invalid}
                      suffix="行"
                      valueStyle={{ color: '#ff4d4f' }}
                    />
                  </div>
                </Col>
              </Row>

              {importErrors.length > 0 && (
                <Alert
                  type={importStats.valid > 0 ? 'warning' : 'error'}
                  showIcon
                  icon={<AlertTriangle size={16} />}
                  message={`发现 ${importErrors.length} 条问题${importStats.valid > 0 ? '，错误行将被跳过' : '，请修正后重新上传'}`}
                  description={
                    <div className="mt-2 max-h-32 overflow-y-auto space-y-1">
                      {importErrors.slice(0, 10).map((err, idx) => (
                        <div key={idx} className="text-xs flex items-start gap-2">
                          <span className="text-red-500 font-medium whitespace-nowrap">
                            第{err.row}行:
                          </span>
                          <span className="text-gray-600">{err.message}</span>
                        </div>
                      ))}
                      {importErrors.length > 10 && (
                        <div className="text-xs text-gray-400">
                          ...还有 {importErrors.length - 10} 条问题
                        </div>
                      )}
                    </div>
                  }
                />
              )}

              <Divider className="my-2" orientation="left">
                数据预览（前10行）
              </Divider>

              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-gray-600 w-16">行号</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">商品名称</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">条码</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">规格</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600 w-24">零售价</th>
                      <th className="px-3 py-2 text-center font-medium text-gray-600 w-24">安全库存</th>
                      <th className="px-3 py-2 text-center font-medium text-gray-600 w-24">状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {parsedRows.slice(0, 10).map((parsed, idx) => (
                      <tr key={idx} className={parsed.valid ? '' : 'bg-red-50'}>
                        <td className="px-3 py-2 text-gray-500">{parsed.rowNum}</td>
                        <td className="px-3 py-2 font-medium text-gray-800">
                          {parsed.row.name || '-'}
                        </td>
                        <td className="px-3 py-2 font-mono text-gray-700">
                          {parsed.row.barcode || '-'}
                        </td>
                        <td className="px-3 py-2 text-gray-600">
                          {parsed.row.spec || '-'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-medium text-emerald-600">
                          {formatCurrency(parsed.row.price || 0)}
                        </td>
                        <td className="px-3 py-2 text-center font-mono">
                          {parsed.row.safetyStock ?? 0}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {parsed.valid ? (
                            <Tag color="green" icon={<CheckCircle size={12} />}>
                              有效
                            </Tag>
                          ) : (
                            <Tag color="red" icon={<XCircle size={12} />}>
                              无效
                            </Tag>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedRows.length > 10 && (
                  <div className="px-3 py-2 bg-gray-50 text-xs text-gray-400 text-center">
                    共 {parsedRows.length} 行数据，仅预览前 10 行
                  </div>
                )}
              </div>

              <Alert
                type="info"
                showIcon
                message={
                  <div>
                    将导入 <strong className="text-green-600">{importStats.valid}</strong> 条商品数据
                    {parsedRows.some(r => r.errors.some(e => e.includes('条码已存在'))) && (
                      <span>，其中条码已存在的商品将执行<strong className="text-blue-600">更新操作</strong></span>
                    )}
                    {importStats.invalid > 0 && (
                      <span>，跳过 <strong className="text-red-500">{importStats.invalid}</strong> 条错误数据</span>
                    )}
                  </div>
                }
              />
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Products;
