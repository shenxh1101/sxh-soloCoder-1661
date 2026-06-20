import { useState, useEffect } from 'react';
import { Form, Input, Button, Card, message, Select, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Building2, Store } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useSystemStore } from '@/store/useSystemStore';
import { useProductStore } from '@/store/useProductStore';
import { useInventoryStore } from '@/store/useInventoryStore';
import { useTransferStore } from '@/store/useTransferStore';
import { useSaleStore } from '@/store/useSaleStore';

const { Title, Text } = Typography;
const { Option } = Select;

interface LoginForm {
  username: string;
  password: string;
  role: 'headquarters' | 'store';
}

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { login, currentUser, initializeData: initAuth } = useAuthStore();
  const { initializeData: initSystem } = useSystemStore();
  const { initializeData: initProduct } = useProductStore();
  const { initializeData: initInventory } = useInventoryStore();
  const { initializeData: initTransfer } = useTransferStore();
  const { initializeData: initSale } = useSaleStore();

  useEffect(() => {
    initAuth();
    initSystem();
    initProduct();
    initInventory();
    initTransfer();
    initSale();

    if (currentUser) {
      if (currentUser.role === 'headquarters') {
        navigate('/dashboard');
      } else {
        navigate('/store-dashboard');
      }
    }
  }, [currentUser, navigate, initAuth, initSystem, initProduct, initInventory, initTransfer, initSale]);

  const onFinish = (values: LoginForm) => {
    setLoading(true);
    setTimeout(() => {
      const result = login(values.username, values.password);
      setLoading(false);

      if (result.success) {
        message.success(result.message);
        const user = useAuthStore.getState().currentUser;
        if (user?.role === 'headquarters') {
          navigate('/dashboard');
        } else {
          navigate('/store-dashboard');
        }
      } else {
        message.error(result.message);
      }
    }, 500);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #2dd4bf 100%)'
      }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-teal-400 rounded-full opacity-20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-400 rounded-full opacity-20 blur-3xl" />
      </div>

      <Card
        className="w-full max-w-md relative z-10 shadow-2xl"
        styles={{ body: { padding: '40px' } }}
      >
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 mx-auto mb-4 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #2dd4bf 100%)' }}
          >
            <Building2 className="text-white" size={32} />
          </div>
          <Title level={3} className="!mb-2 !text-gray-800">
            商品调拨与库存同步系统
          </Title>
          <Text type="secondary">请登录以继续使用系统</Text>
        </div>

        <Form
          name="login"
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ role: 'headquarters' }}
        >
          <Form.Item
            name="role"
            label="登录角色"
            rules={[{ required: true, message: '请选择登录角色' }]}
          >
            <Select size="large" prefix={<Store size={18} className="text-gray-400" />}>
              <Option value="headquarters">总部管理员</Option>
              <Option value="store">门店用户</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              size="large"
              prefix={<User size={18} className="text-gray-400" />}
              placeholder="请输入用户名"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              size="large"
              prefix={<Lock size={18} className="text-gray-400" />}
              placeholder="请输入密码"
            />
          </Form.Item>

          <Form.Item className="!mb-0">
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              style={{
                background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 100%)',
                height: '48px',
                fontSize: '16px',
                fontWeight: 500
              }}
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <Text type="secondary" className="text-sm">
            <div className="font-medium mb-2">测试账号：</div>
            <div>总部：admin / admin123</div>
            <div>门店1：store1 / store123</div>
            <div>门店2：store2 / store123</div>
            <div>门店3：store3 / store123</div>
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default Login;
