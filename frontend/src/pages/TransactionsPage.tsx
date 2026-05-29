import React, { useState } from 'react';
import { Table, Button, Form, Select, InputNumber, Input, Modal, message, Space, Tag, Popconfirm, Card, Statistic, Row, Col } from 'antd';
import { PlusOutlined, UndoOutlined, TransactionOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { 
  useDepartments, 
  useBudgetSubjects, 
  useTransactions, 
  useOccupyBudget,
  useCancelTransaction,
  useBudgetBalances
} from '@/hooks/useQueryHooks';
import { BudgetTransaction, TransactionType } from '@/types';

const TransactionsPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<number | undefined>(undefined);
  const [selectedSubject, setSelectedSubject] = useState<number | undefined>(undefined);
  const [form] = Form.useForm();

  const { data: departments } = useDepartments();
  const { data: subjects } = useBudgetSubjects();
  const { data: transactions, isLoading, refetch: refetchTransactions } = useTransactions(selectedDept, selectedSubject);
  const { data: balances, refetch: refetchBalances } = useBudgetBalances();
  const occupyBudget = useOccupyBudget();
  const cancelTransaction = useCancelTransaction();

  const handleOccupy = (values: any) => {
    const data = {
      department_id: values.department_id,
      subject_id: values.subject_id,
      amount: values.amount,
      description: values.description,
      reference_no: values.reference_no,
    };

    occupyBudget.mutate(data, {
      onSuccess: () => {
        message.success('预算占用成功');
        setIsModalOpen(false);
        form.resetFields();
        refetchTransactions();
        refetchBalances();
      },
      onError: (error: any) => {
        message.error(error.response?.data?.detail || '占用失败');
      },
    });
  };

  const handleCancel = (transactionId: number) => {
    cancelTransaction.mutate(transactionId, {
      onSuccess: () => {
        message.success('取消占用成功，预算已释放');
        refetchTransactions();
        refetchBalances();
      },
      onError: (error: any) => {
        message.error(error.response?.data?.detail || '取消失败');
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
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number, record: BudgetTransaction) => (
        <span style={{ color: record.transaction_type === TransactionType.OCCUPY ? '#ff4d4f' : '#52c41a' }}>
          {record.transaction_type === TransactionType.OCCUPY ? '-' : '+'}¥{amount.toLocaleString()}
        </span>
      ),
    },
    {
      title: '类型',
      dataIndex: 'transaction_type',
      key: 'transaction_type',
      render: (type: TransactionType) => {
        if (type === TransactionType.OCCUPY) {
          return <Tag icon={<ArrowDownOutlined />} color="error">占用</Tag>;
        }
        if (type === TransactionType.CANCEL) {
          return <Tag icon={<ArrowUpOutlined />} color="success">释放</Tag>;
        }
        return <Tag color="default">调整</Tag>;
      },
    },
    {
      title: '参考编号',
      dataIndex: 'reference_no',
      key: 'reference_no',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: '创建人',
      dataIndex: 'creator_name',
      key: 'creator_name',
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time: string) => dayjs(time).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: BudgetTransaction) => {
        if (record.transaction_type !== TransactionType.OCCUPY) return null;
        if (record.parent_id) return null;
        
        return (
          <Popconfirm
            title="确定要取消这笔占用吗？"
            description="取消后预算额度将被释放"
            onConfirm={() => handleCancel(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button 
              type="link" 
              size="small"
              icon={<UndoOutlined />}
              loading={cancelTransaction.isPending}
            >
              取消占用
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  const totalOccupy = transactions?.filter(t => t.transaction_type === TransactionType.OCCUPY)
    .reduce((sum, t) => sum + t.amount, 0) || 0;
  const totalCancel = transactions?.filter(t => t.transaction_type === TransactionType.CANCEL)
    .reduce((sum, t) => sum + t.amount, 0) || 0;
  const netOccupy = totalOccupy - totalCancel;

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总占用金额"
              value={totalOccupy}
              precision={2}
              prefix={<ArrowDownOutlined />}
              suffix="¥"
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总释放金额"
              value={totalCancel}
              precision={2}
              prefix={<ArrowUpOutlined />}
              suffix="¥"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="净占用金额"
              value={netOccupy}
              precision={2}
              prefix={<TransactionOutlined />}
              suffix="¥"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="交易笔数"
              value={transactions?.length || 0}
              suffix="笔"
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
            新增占用
          </Button>
        </Space>
        <Space>
          <Select
            placeholder="选择部门（全部）"
            style={{ width: 150 }}
            allowClear
            value={selectedDept}
            onChange={(value) => setSelectedDept(value)}
            options={departments?.map(d => ({
              label: d.name,
              value: d.id,
            }))}
          />
          <Select
            placeholder="选择科目（全部）"
            style={{ width: 150 }}
            allowClear
            value={selectedSubject}
            onChange={(value) => setSelectedSubject(value)}
            options={subjects?.map(s => ({
              label: s.name,
              value: s.id,
            }))}
          />
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={transactions}
        rowKey="id"
        loading={isLoading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="新增预算占用"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleOccupy}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="department_id"
                label="部门"
                rules={[{ required: true, message: '请选择部门' }]}
              >
                <Select
                  placeholder="请选择部门"
                  options={departments?.map(d => ({
                    label: d.name,
                    value: d.id,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="subject_id"
                label="预算科目"
                rules={[{ required: true, message: '请选择预算科目' }]}
              >
                <Select
                  placeholder="请选择预算科目"
                  options={subjects?.map(s => ({
                    label: s.name,
                    value: s.id,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="amount"
            label="占用金额"
            rules={[{ required: true, message: '请输入占用金额' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="请输入占用金额"
              min={0.01}
              precision={2}
              formatter={value => `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={value => value!.replace(/¥\s?|(,*)/g, '') as unknown as number}
            />
          </Form.Item>

          <Form.Item
            name="reference_no"
            label="参考编号（可选）"
          >
            <Input placeholder="请输入参考编号" />
          </Form.Item>

          <Form.Item
            name="description"
            label="描述（可选）"
          >
            <Input.TextArea 
              placeholder="请输入描述"
              rows={3}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
              <Button 
                type="primary" 
                htmlType="submit"
                loading={occupyBudget.isPending}
              >
                确认占用
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TransactionsPage;
