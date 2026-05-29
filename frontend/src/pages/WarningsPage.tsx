import React, { useState } from 'react';
import { Table, Button, message, Space, Tag, Select, Card, Statistic, Row, Col, Popconfirm, Timeline, Empty, Descriptions } from 'antd';
import { WarningOutlined, CheckCircleOutlined, CheckSquareOutlined, ScanOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { 
  useWarnings, 
  useScanWarnings, 
  useAcknowledgeWarning,
  useResolveWarning
} from '@/hooks/useQueryHooks';
import { WarningEvent, WarningStatus } from '@/types';

const WarningsPage: React.FC = () => {
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(undefined);
  
  const { data: warnings, isLoading, refetch } = useWarnings(selectedStatus);
  const scanWarnings = useScanWarnings();
  const acknowledgeWarning = useAcknowledgeWarning();
  const resolveWarning = useResolveWarning();

  const handleScan = () => {
    scanWarnings.mutate(undefined, {
      onSuccess: (result) => {
        message.success(result.message);
        refetch();
      },
      onError: (error: any) => {
        message.error(error.response?.data?.detail || '扫描失败');
      },
    });
  };

  const handleAcknowledge = (warningId: number) => {
    acknowledgeWarning.mutate(warningId, {
      onSuccess: () => {
        message.success('预警已确认');
        refetch();
      },
      onError: (error: any) => {
        message.error(error.response?.data?.detail || '操作失败');
      },
    });
  };

  const handleResolve = (warningId: number) => {
    resolveWarning.mutate(warningId, {
      onSuccess: () => {
        message.success('预警已处理');
        refetch();
      },
      onError: (error: any) => {
        message.error(error.response?.data?.detail || '操作失败');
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
      dataIndex: 'total_budget',
      key: 'total_budget',
      render: (amount: number | null) => amount ? `¥${amount.toLocaleString()}` : '-',
    },
    {
      title: '已使用',
      dataIndex: 'current_used',
      key: 'current_used',
      render: (amount: number | null) => amount ? `¥${amount.toLocaleString()}` : '-',
    },
    {
      title: '使用率',
      dataIndex: 'usage_percentage',
      key: 'usage_percentage',
      render: (percent: number | null, record: WarningEvent) => {
        if (percent === null) return '-';
        const color = percent >= 90 ? 'error' : percent >= 80 ? 'warning' : 'processing';
        return (
          <Tag color={color}>
            {percent.toFixed(2)}%
          </Tag>
        );
      },
    },
    {
      title: '预警阈值',
      dataIndex: 'threshold_percentage',
      key: 'threshold_percentage',
      render: (percent: number) => (
        <Tag color="default">
          剩余 {percent.toFixed(0)}%
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: WarningStatus) => {
        switch (status) {
          case WarningStatus.PENDING:
            return <Tag icon={<ClockCircleOutlined />} color="warning">待处理</Tag>;
          case WarningStatus.ACKNOWLEDGED:
            return <Tag icon={<CheckSquareOutlined />} color="processing">已确认</Tag>;
          case WarningStatus.RESOLVED:
            return <Tag icon={<CheckCircleOutlined />} color="success">已处理</Tag>;
          default:
            return <Tag>{status}</Tag>;
        }
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time: string) => dayjs(time).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: WarningEvent) => {
        const actions = [];
        
        if (record.status === WarningStatus.PENDING) {
          actions.push(
            <Button 
              key="acknowledge"
              type="link" 
              size="small"
              onClick={() => handleAcknowledge(record.id)}
              loading={acknowledgeWarning.isPending}
            >
              确认
            </Button>
          );
        }
        
        if (record.status !== WarningStatus.RESOLVED) {
          actions.push(
            <Popconfirm
              key="resolve"
              title="确定要标记为已处理吗？"
              onConfirm={() => handleResolve(record.id)}
              okText="确认"
              cancelText="取消"
            >
              <Button 
                type="link" 
                size="small"
                loading={resolveWarning.isPending}
              >
                处理完成
              </Button>
            </Popconfirm>
          );
        }
        
        return <Space>{actions}</Space>;
      },
    },
  ];

  const pendingCount = warnings?.filter(w => w.status === WarningStatus.PENDING).length || 0;
  const acknowledgedCount = warnings?.filter(w => w.status === WarningStatus.ACKNOWLEDGED).length || 0;
  const resolvedCount = warnings?.filter(w => w.status === WarningStatus.RESOLVED).length || 0;

  const pendingWarnings = warnings?.filter(w => w.status === WarningStatus.PENDING) || [];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="待处理预警"
              value={pendingCount}
              valueStyle={{ color: '#faad14' }}
              prefix={<WarningOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已确认预警"
              value={acknowledgedCount}
              valueStyle={{ color: '#1890ff' }}
              prefix={<CheckSquareOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已处理预警"
              value={resolvedCount}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="预警总数"
              value={warnings?.length || 0}
            />
          </Card>
        </Col>
      </Row>

      {pendingWarnings.length > 0 && (
        <Card 
          title={<span><WarningOutlined style={{ color: '#faad14', marginRight: 8 }} />待处理预警时间线</span>}
          style={{ marginBottom: 24 }}
        >
          <Timeline mode="left">
            {pendingWarnings.map((warning) => (
              <Timeline.Item
                key={warning.id}
                color="red"
                dot={<WarningOutlined />}
              >
                <Card size="small" style={{ width: 400 }}>
                  <Descriptions size="small" column={1}>
                    <Descriptions.Item label="部门/科目">
                      {warning.department_name} - {warning.subject_name}
                    </Descriptions.Item>
                    <Descriptions.Item label="使用率">
                      <Tag color="error">{warning.usage_percentage?.toFixed(2)}%</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="预算详情">
                      总预算: ¥{warning.total_budget?.toLocaleString()} | 
                      已使用: ¥{warning.current_used?.toLocaleString()}
                    </Descriptions.Item>
                    <Descriptions.Item label="预警时间">
                      {dayjs(warning.created_at).format('YYYY-MM-DD HH:mm:ss')}
                    </Descriptions.Item>
                  </Descriptions>
                  <div style={{ marginTop: 12, textAlign: 'right' }}>
                    <Button 
                      type="primary" 
                      size="small"
                      onClick={() => handleAcknowledge(warning.id)}
                      loading={acknowledgeWarning.isPending}
                    >
                      确认预警
                    </Button>
                  </div>
                </Card>
              </Timeline.Item>
            ))}
          </Timeline>
        </Card>
      )}

      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Button 
            type="primary" 
            danger
            icon={<ScanOutlined />}
            onClick={handleScan}
            loading={scanWarnings.isPending}
          >
            手动触发预警扫描
          </Button>
        </Space>
        <Space>
          <Select
            placeholder="选择状态（全部）"
            style={{ width: 150 }}
            allowClear
            value={selectedStatus}
            onChange={(value) => setSelectedStatus(value)}
            options={[
              { label: '待处理', value: 'pending' },
              { label: '已确认', value: 'acknowledged' },
              { label: '已处理', value: 'resolved' },
            ]}
          />
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={warnings}
        rowKey="id"
        loading={isLoading}
        pagination={{ pageSize: 10 }}
        locale={{
          emptyText: <Empty description="暂无预警数据" />
        }}
      />
    </div>
  );
};

export default WarningsPage;
