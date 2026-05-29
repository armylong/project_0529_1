import React, { useState } from 'react';
import { Table, Button, Form, Select, InputNumber, DatePicker, Modal, message, Space, Card, Statistic, Row, Col, Tag } from 'antd';
import { PlusOutlined, DownloadOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { 
  useDepartments, 
  useBudgetSubjects, 
  useBudgetBalances, 
  useCreateBudgetLimit,
  useExportCSV
} from '@/hooks/useQueryHooks';
import { BudgetBalance } from '@/types';

const BudgetSetupPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const { data: departments, isLoading: deptsLoading } = useDepartments();
  const { data: subjects, isLoading: subjectsLoading } = useBudgetSubjects();
  const { data: balances, isLoading: balancesLoading, refetch } = useBudgetBalances();
  const createBudgetLimit = useCreateBudgetLimit();
  const exportCSV = useExportCSV();

  const handleCreate = (values: any) => {
    const data = {
      department_id: values.department_id,
      subject_id: values.subject_id,
      total_amount: values.total_amount,
      effective_date: values.effective_date.format('YYYY-MM-DD'),
      expiry_date: values.expiry_date ? values.expiry_date.format('YYYY-MM-DD') : null,
    };

    createBudgetLimit.mutate(data, {
      onSuccess: () => {
        message.success('预算设置成功');
        setIsModalOpen(false);
        form.resetFields();
        refetch();
      },
      onError: (error: any) => {
        message.error(error.response?.data?.detail || '创建失败');
      },
    });
  };

  const columns = [
    {
      title: '部门',
      dataIndex: 'department_name',
      key: 'department_name',
    },
    {
      title: '科目',
      dataIndex: 'subject_name',
      key: 'subject_name',
    },
    {
      title: '总预算',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (amount: number) => `¥${amount.toLocaleString()}`,
    },
    {
      title: '已使用',
      dataIndex: 'used_amount',
      key: 'used_amount',
      render: (amount: number) => `¥${amount.toLocaleString()}`,
    },
    {
      title: '可用额度',
      dataIndex: 'available_amount',
      key: 'available_amount',
      render: (amount: number) => `¥${amount.toLocaleString()}`,
    },
    {
      title: '使用率',
      dataIndex: 'usage_percentage',
      key: 'usage_percentage',
      render: (percent: number, record: BudgetBalance) => {
        const color = percent >= 80 ? 'error' : percent >= 60 ? 'warning' : 'success';
        return (
          <Tag color={color}>
            {percent.toFixed(2)}%
          </Tag>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'available_percentage',
      key: 'status',
      render: (percent: number) => {
        if (percent < 20) {
          return <Tag icon={<CloseCircleOutlined />} color="error">低余额预警</Tag>;
        }
        return <Tag icon={<CheckCircleOutlined />} color="success">正常</Tag>;
      },
    },
  ];

  const totalBudget = balances?.reduce((sum, b) => sum + b.total_amount, 0) || 0;
  const totalUsed = balances?.reduce((sum, b) => sum + b.used_amount, 0) || 0;
  const totalAvailable = totalBudget - totalUsed;

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总预算金额"
              value={totalBudget}
              precision={2}
              prefix="¥"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已使用金额"
              value={totalUsed}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="可用额度"
              value={totalAvailable}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="预算项数量"
              value={balances?.length || 0}
              suffix="项"
            />
          </Card>
        </Col>
      </Row>

      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => setIsModalOpen(true)}
          >
            新建预算
          </Button>
        </Space>
        <Space>
          <Button 
            icon={<DownloadOutlined />}
            loading={exportCSV.isPending}
            onClick={() => exportCSV.mutate()}
          >
            导出CSV
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={balances}
        rowKey="budget_limit_id"
        loading={balancesLoading || deptsLoading || subjectsLoading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="新建预算设置"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
        >
          <Form.Item
            name="department_id"
            label="部门"
            rules={[{ required: true, message: '请选择部门' }]}
          >
            <Select
              placeholder="请选择部门"
              loading={deptsLoading}
              options={departments?.map(d => ({
                label: d.name,
                value: d.id,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="subject_id"
            label="预算科目"
            rules={[{ required: true, message: '请选择预算科目' }]}
          >
            <Select
              placeholder="请选择预算科目"
              loading={subjectsLoading}
              options={subjects?.map(s => ({
                label: s.name,
                value: s.id,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="total_amount"
            label="预算金额"
            rules={[{ required: true, message: '请输入预算金额' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="请输入预算金额"
              min={0}
              precision={2}
              formatter={value => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={value => value!.replace(/¥\s?|(,*)/g, '') as unknown as number}
            />
          </Form.Item>

          <Form.Item
            name="effective_date"
            label="生效日期"
            rules={[{ required: true, message: '请选择生效日期' }]}
          >
            <DatePicker 
              style={{ width: '100%' }} 
              placeholder="请选择生效日期"
              defaultValue={dayjs()}
            />
          </Form.Item>

          <Form.Item name="expiry_date" label="过期日期（可选）">
            <DatePicker 
              style={{ width: '100%' }} 
              placeholder="请选择过期日期（可选）"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
              <Button 
                type="primary" 
                htmlType="submit"
                loading={createBudgetLimit.isPending}
              >
                确认创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default BudgetSetupPage;
