import { useState } from 'react';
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
  Popconfirm
} from 'antd';
import { Plus, Edit, Trash2, Send, Search } from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import { useProductStore } from '@/store/useProductStore';
import { useSystemStore } from '@/store/useSystemStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import type { Product } from '@/types';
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

const Products = () => {
  const [form] = Form.useForm<ProductForm>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchText, setSearchText] = useState('');

  const { products, addProduct, updateProduct, deleteProduct, distributeProduct } = useProductStore();
  const { stores } = useSystemStore();
  const { updateInventory } = useInventoryStore();

  const filteredProducts = products.filter(
    p =>
      p.name.includes(searchText) ||
      p.barcode.includes(searchText)
  );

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
      <div className="flex justify-between items-center">
        <Input
          placeholder="搜索商品名称或条码"
          prefix={<Search size={16} className="text-gray-400" />}
          className="w-80"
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
          新增商品
        </Button>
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
    </div>
  );
};

export default Products;
