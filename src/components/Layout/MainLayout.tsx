import { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge } from 'antd';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Warehouse,
  ArrowRightLeft,
  ShoppingCart,
  BarChart3,
  Settings,
  LogOut,
  User,
  Bell,
  Store
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useAlert } from '@/hooks/useAlert';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = Layout;

const MainLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuthStore();
  const { totalAlerts } = useAlert();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const headquartersMenuItems: MenuProps['items'] = [
    {
      key: '/dashboard',
      icon: <LayoutDashboard size={20} />,
      label: '仪表盘',
      onClick: () => navigate('/dashboard')
    },
    {
      key: '/products',
      icon: <Package size={20} />,
      label: '商品管理',
      onClick: () => navigate('/products')
    },
    {
      key: '/inventory',
      icon: <Warehouse size={20} />,
      label: '库存管理',
      onClick: () => navigate('/inventory')
    },
    {
      key: '/sales',
      icon: <ShoppingCart size={20} />,
      label: '销售管理',
      onClick: () => navigate('/sales')
    },
    {
      key: '/transfers',
      icon: <ArrowRightLeft size={20} />,
      label: '调拨管理',
      onClick: () => navigate('/transfers')
    },
    {
      key: '/reports',
      icon: <BarChart3 size={20} />,
      label: '报表分析',
      onClick: () => navigate('/reports')
    },
    {
      key: '/settings',
      icon: <Settings size={20} />,
      label: '系统设置',
      onClick: () => navigate('/settings')
    }
  ];

  const storeMenuItems: MenuProps['items'] = [
    {
      key: '/store-dashboard',
      icon: <LayoutDashboard size={20} />,
      label: '门店仪表盘',
      onClick: () => navigate('/store-dashboard')
    },
    {
      key: '/inventory',
      icon: <Warehouse size={20} />,
      label: '库存管理',
      onClick: () => navigate('/inventory')
    },
    {
      key: '/transfers',
      icon: <ArrowRightLeft size={20} />,
      label: '调拨管理',
      onClick: () => navigate('/transfers')
    },
    {
      key: '/sales',
      icon: <ShoppingCart size={20} />,
      label: '销售管理',
      onClick: () => navigate('/sales')
    }
  ];

  const menuItems = currentUser?.role === 'headquarters' ? headquartersMenuItems : storeMenuItems;

  const userMenuItems: MenuProps['items'] = [
    {
      key: '1',
      icon: <User size={16} />,
      label: currentUser?.username
    },
    {
      key: '2',
      icon: <Store size={16} />,
      label: currentUser?.role === 'headquarters' ? '总部管理员' : '门店用户'
    },
    { type: 'divider' },
    {
      key: '3',
      icon: <LogOut size={16} />,
      label: '退出登录',
      onClick: () => {
        logout();
        navigate('/login');
      }
    }
  ];

  if (!currentUser) return null;

  return (
    <Layout className="min-h-screen">
      <Sider
        theme="dark"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        style={{ background: 'linear-gradient(180deg, #1e3a5f 0%, #0f2744 100%)' }}
        width={240}
      >
        <div className="flex items-center justify-center h-16 border-b border-blue-800">
          {!collapsed && (
            <h1 className="text-white text-lg font-bold tracking-wider">
              库存调拨系统
            </h1>
          )}
          {collapsed && <Warehouse className="text-white" size={28} />}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          className="mt-4 border-0"
          style={{ background: 'transparent' }}
        />
      </Sider>
      <Layout>
        <Header className="bg-white border-b border-gray-200 px-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">
            {(menuItems.find(item => {
              if (!item || 'type' in item) return false;
              return 'key' in item && item.key === location.pathname;
            }) as { label?: string } | undefined)?.label as string || ''}
          </h2>
          <div className="flex items-center gap-4">
            <Badge count={totalAlerts} size="small" offset={[-2, 2]}>
              <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <Bell size={20} className="text-gray-600" />
              </button>
            </Badge>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors">
                <Avatar
                  style={{ backgroundColor: '#1e3a5f' }}
                  icon={<User size={18} />}
                />
                <span className="text-gray-700 font-medium">
                  {currentUser.username}
                </span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content className="p-6 bg-gray-50">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
