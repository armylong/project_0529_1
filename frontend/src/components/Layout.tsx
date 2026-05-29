import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout as AntLayout, Menu, Button, Avatar, Dropdown, Space, message } from 'antd';
import { 
  FundOutlined, 
  BarChartOutlined, 
  FileTextOutlined, 
  WarningOutlined,
  LogoutOutlined,
  UserOutlined
} from '@ant-design/icons';
import { RoleType } from '@/types';
import { authApi } from '@/services/api';

const { Header, Sider, Content } = AntLayout;

interface MenuItem {
  key: string;
  icon: React.ReactNode;
  label: string;
  path: string;
  roles?: RoleType[];
}

const menuItems: MenuItem[] = [
  {
    key: 'budget-setup',
    icon: <FundOutlined />,
    label: '预算设置',
    path: '/',
    roles: [RoleType.ADMIN, RoleType.FINANCE],
  },
  {
    key: 'budget-level',
    icon: <BarChartOutlined />,
    label: '预算水位',
    path: '/budget-level',
  },
  {
    key: 'transactions',
    icon: <FileTextOutlined />,
    label: '占用明细',
    path: '/transactions',
  },
  {
    key: 'warnings',
    icon: <WarningOutlined />,
    label: '预警中心',
    path: '/warnings',
  },
];

const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ username: string; role: string; full_name: string | null } | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await authApi.getCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        message.error('获取用户信息失败');
      }
    };
    fetchUser();
  }, []);

  const getVisibleMenuItems = () => {
    if (!currentUser) return menuItems;
    return menuItems.filter(item => {
      if (!item.roles) return true;
      return item.roles.includes(currentUser.role as RoleType);
    });
  };

  const getSelectedKey = () => {
    const pathToKey: Record<string, string> = {
      '/': 'budget-setup',
      '/budget-level': 'budget-level',
      '/transactions': 'transactions',
      '/warnings': 'warnings',
    };
    return pathToKey[location.pathname] || 'budget-setup';
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    const item = menuItems.find(m => m.key === key);
    if (item) {
      navigate(item.path);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    navigate('/login');
    message.success('已退出登录');
  };

  const userDropdownMenu = {
    items: [
      {
        key: '1',
        label: (
          <div>
            <div style={{ fontWeight: 'bold' }}>{currentUser?.full_name || currentUser?.username}</div>
            <div style={{ fontSize: 12, color: '#888' }}>
              {currentUser?.role === 'admin' ? '系统管理员' : 
               currentUser?.role === 'finance' ? '财务人员' :
               currentUser?.role === 'business_user' ? '业务用户' : '查看用户'}
            </div>
          </div>
        ),
        disabled: true,
      },
      {
        type: 'divider',
      },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout,
      },
    ],
  };

  const visibleMenuItems = getVisibleMenuItems();

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider 
        collapsible 
        collapsed={collapsed} 
        onCollapse={setCollapsed}
        theme="dark"
      >
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          color: 'white',
          fontSize: collapsed ? 14 : 18,
          fontWeight: 'bold',
          borderBottom: '1px solid #333'
        }}>
          {collapsed ? '预算' : '预算管理平台'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={visibleMenuItems.map(item => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
          }))}
          onClick={handleMenuClick}
        />
      </Sider>
      <AntLayout>
        <Header style={{ 
          padding: '0 24px', 
          background: '#fff', 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: 18, fontWeight: 500 }}>
            {menuItems.find(m => m.key === getSelectedKey())?.label}
          </div>
          <Space>
            <Dropdown menu={userDropdownMenu} placement="bottomRight">
              <Button type="text" style={{ height: 'auto', padding: '8px 12px' }}>
                <Space>
                  <Avatar icon={<UserOutlined />} />
                  <span>{currentUser?.full_name || currentUser?.username}</span>
                </Space>
              </Button>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: '24px', padding: 24, background: '#fff', borderRadius: 8 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
};

export default AppLayout;
