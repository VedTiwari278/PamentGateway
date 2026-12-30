import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
  Navigate,
  redirect,
  useNavigation,
} from 'react-router-dom';
import api from './api/client';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/common/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';
import Loader from './components/common/Loader';
import ThreeAmbientBackground from './components/common/ThreeAmbientBackground';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Credentials from './pages/Credentials';
import Transactions from './pages/Transactions';
import PaymentLinks from './pages/PaymentLinks';
import Integrations from './pages/Integrations';
import IntegrationGuide from './pages/IntegrationGuide';
import Profile from './pages/Profile';
import ErrorPage from './pages/ErrorPage';

function RootLayout() {
  const navigation = useNavigation();
  const isNavigating = navigation.state === 'loading';

  return (
    <>
      <ThreeAmbientBackground />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Navbar />
        {isNavigating ? <Loader fullScreen label="Loading..." /> : <Outlet />}
      </div>
    </>
  );
}

const handleLoaderError = (err) => {
  if (err?.response?.status === 401) {
    return redirect('/login');
  }
  if (err?.code === 'ECONNABORTED' || err?.code === 'ERR_CANCELED' || err?.message === 'Request aborted') {
    return null;
  }
  throw err;
};

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      {
        path: '/guide',
        element: <IntegrationGuide />,
        loader: async () => {
          try {
            const { data } = await api.get('/merchant/config');
            return {
              publicKey: data?.config?.publicKey || '',
              activeProvider: data?.config?.activeProvider || 'razorpay',
            };
          } catch {
            return { publicKey: '', activeProvider: 'razorpay' };
          }
        },
      },
      {
        path: '/dashboard',
        element: (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        ),
        loader: async () => {
          try {
            const { data } = await api.get('/merchant/stats');
            return {
              stats: data.stats,
              recentTransactions: data.recentTransactions || [],
            };
          } catch (err) {
            return handleLoaderError(err);
          }
        },
      },
      {
        path: '/credentials',
        element: (
          <ProtectedRoute>
            <Credentials />
          </ProtectedRoute>
        ),
        loader: async () => {
          try {
            const { data } = await api.get('/merchant/config');
            return data.config;
          } catch (err) {
            return handleLoaderError(err);
          }
        },
      },
      {
        path: '/payment-links',
        element: (
          <ProtectedRoute>
            <PaymentLinks />
          </ProtectedRoute>
        ),
        loader: async () => {
          try {
            const { data } = await api.get('/merchant/config');
            return data.config;
          } catch (err) {
            return handleLoaderError(err);
          }
        },
      },
      {
        path: '/integrations',
        element: (
          <ProtectedRoute>
            <Integrations />
          </ProtectedRoute>
        ),
        loader: async () => {
          try {
            const { data } = await api.get('/integrations');
            return data;
          } catch (err) {
            if (err?.response?.status === 404) {
              return {
                success: false,
                googleSheets: { isConnected: false, email: '', spreadsheetId: '', spreadsheetName: '' },
              };
            }
            return handleLoaderError(err);
          }
        },
      },
      {
        path: '/transactions',
        element: (
          <ProtectedRoute>
            <Transactions />
          </ProtectedRoute>
        ),
        loader: async ({ request }) => {
          try {
            const url = new URL(request.url);
            const status = url.searchParams.get('status') || 'ALL';
            const search = url.searchParams.get('search') || '';
            const page = Number(url.searchParams.get('page') || 1);
            const { data } = await api.get('/merchant/transactions', {
              params: { status, search, page, limit: 10 },
            });
            return {
              transactions: data.transactions || [],
              pagination: data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 },
            };
          } catch (err) {
            return handleLoaderError(err);
          }
        },
      },
      {
        path: '/profile',
        element: (
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
