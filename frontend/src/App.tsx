import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/Layout';
import LoginPage from './pages/LoginPage';
import BudgetSetupPage from './pages/BudgetSetupPage';
import BudgetLevelPage from './pages/BudgetLevelPage';
import TransactionsPage from './pages/TransactionsPage';
import WarningsPage from './pages/WarningsPage';

interface PrivateRouteProps {
  children: React.ReactNode;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children }) => {
  const token = localStorage.getItem('access_token');
  return token ? <>{children}</> : <Navigate to="/login" replace />;
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<BudgetSetupPage />} />
        <Route path="budget-level" element={<BudgetLevelPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="warnings" element={<WarningsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
