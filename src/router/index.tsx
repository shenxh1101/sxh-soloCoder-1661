import { Navigate, useRoutes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import StoreDashboard from '@/pages/StoreDashboard';
import Products from '@/pages/Products';
import Inventory from '@/pages/Inventory';
import Transfers from '@/pages/Transfers';
import Sales from '@/pages/Sales';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import MainLayout from '@/components/Layout/MainLayout';
import useAuthStore from '@/store/useAuthStore';
import useSystemStore from '@/store/useSystemStore';
import useProductStore from '@/store/useProductStore';
import useInventoryStore from '@/store/useInventoryStore';
import useTransferStore from '@/store/useTransferStore';
import useSaleStore from '@/store/useSaleStore';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, initializeData: initializeAuth } = useAuthStore();
  const { initializeData: initializeSystem } = useSystemStore();
  const { initializeData: initializeProduct } = useProductStore();
  const { initializeData: initializeInventory } = useInventoryStore();
  const { initializeData: initializeTransfer } = useTransferStore();
  const { initializeData: initializeSale } = useSaleStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
    initializeSystem();
    initializeProduct();
    initializeInventory();
    initializeTransfer();
    initializeSale();
    setLoading(false);
  }, [initializeAuth, initializeSystem, initializeProduct, initializeInventory, initializeTransfer, initializeSale]);

  if (loading) {
    return <div className="flex items-center justify-center h-screen">加载中...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const RouteGuard = ({ children, requiredRole }: { children: React.ReactNode; requiredRole?: 'headquarters' | 'store' }) => {
  const { currentUser } = useAuthStore();

  if (requiredRole && currentUser?.role !== requiredRole) {
    return <Navigate to={currentUser?.role === 'headquarters' ? '/dashboard' : '/store-dashboard'} replace />;
  }

  return <>{children}</>;
};

const AppRoutes = () => {
  const routes = useRoutes([
    { path: '/login', element: <Login /> },
    {
      path: '/',
      element: (
        <PrivateRoute>
          <MainLayout />
        </PrivateRoute>
      ),
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        {
          path: 'dashboard',
          element: (
            <RouteGuard requiredRole="headquarters">
              <Dashboard />
            </RouteGuard>
          ),
        },
        {
          path: 'store-dashboard',
          element: (
            <RouteGuard requiredRole="store">
              <StoreDashboard />
            </RouteGuard>
          ),
        },
        {
          path: 'products',
          element: (
            <RouteGuard requiredRole="headquarters">
              <Products />
            </RouteGuard>
          ),
        },
        { path: 'inventory', element: <Inventory /> },
        { path: 'transfers', element: <Transfers /> },
        {
          path: 'sales',
          element: (
            <RouteGuard requiredRole="store">
              <Sales />
            </RouteGuard>
          ),
        },
        {
          path: 'reports',
          element: (
            <RouteGuard requiredRole="headquarters">
              <Reports />
            </RouteGuard>
          ),
        },
        {
          path: 'settings',
          element: (
            <RouteGuard requiredRole="headquarters">
              <Settings />
            </RouteGuard>
          ),
        },
      ],
    },
    { path: '*', element: <Navigate to="/" replace /> },
  ]);

  return routes;
};

export default AppRoutes;
