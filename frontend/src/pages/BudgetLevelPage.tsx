import React, { useMemo } from 'react';
import { Card, Row, Col, Select, Space, Statistic, Tag, Progress } from 'antd';
import { FundOutlined, CheckCircleOutlined, WarningOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { useDepartments, useBudgetSubjects, useBudgetBalances } from '@/hooks/useQueryHooks';
import { BudgetBalance } from '@/types';

const BudgetLevelPage: React.FC = () => {
  const [selectedDept, setSelectedDept] = React.useState<number | undefined>(undefined);
  const [selectedSubject, setSelectedSubject] = React.useState<number | undefined>(undefined);

  const { data: departments } = useDepartments();
  const { data: subjects } = useBudgetSubjects();
  const { data: balances, isLoading } = useBudgetBalances(selectedDept, selectedSubject);

  const chartOption = useMemo(() => {
    if (!balances || balances.length === 0) {
      return {
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center'
        }
      };
    }

    const xAxisData = balances.map(b => `${b.department_name}\n${b.subject_name}`);
    const usedData = balances.map(b => b.used_amount);
    const availableData = balances.map(b => b.available_amount);

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params: any) => {
          const item = balances[params[0].dataIndex];
          return `
            <div style="font-weight: bold; margin-bottom: 8px;">
              ${item.department_name} - ${item.subject_name}
            </div>
            <div>总预算: ¥${item.total_amount.toLocaleString()}</div>
            <div>已使用: ¥${item.used_amount.toLocaleString()} (${item.usage_percentage.toFixed(2)}%)</div>
            <div>可用额度: ¥${item.available_amount.toLocaleString()}</div>
          `;
        }
      },
      legend: {
        data: ['已使用', '可用额度'],
        top: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xAxisData,
        axisLabel: {
          interval: 0,
          rotate: 30
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: (value: number) => `¥${value.toLocaleString()}`
        }
      },
      series: [
        {
          name: '已使用',
          type: 'bar',
          stack: 'total',
          data: usedData,
          itemStyle: {
            color: '#52c41a'
          }
        },
        {
          name: '可用额度',
          type: 'bar',
          stack: 'total',
          data: availableData,
          itemStyle: {
            color: '#1890ff'
          }
        }
      ]
    };
  }, [balances]);

  const lowBalanceCount = balances?.filter(b => b.available_percentage < 20).length || 0;
  const normalCount = (balances?.length || 0) - lowBalanceCount;

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="预算项总数"
              value={balances?.length || 0}
              suffix="项"
              prefix={<FundOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="正常预算"
              value={normalCount}
              suffix="项"
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="低余额预警"
              value={lowBalanceCount}
              suffix="项"
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<WarningOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="预算水位图表" style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Select
              placeholder="选择部门（全部）"
              style={{ width: 200 }}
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
              style={{ width: 200 }}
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
        <ReactECharts 
          option={chartOption} 
          style={{ height: 400 }}
          loading={isLoading}
        />
      </Card>

      <Card title="明细列表">
        <Row gutter={[16, 16]}>
          {balances?.map((balance: BudgetBalance) => (
            <Col span={12} key={balance.budget_limit_id}>
              <Card 
                size="small"
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{balance.department_name} - {balance.subject_name}</span>
                    {balance.available_percentage < 20 ? (
                      <Tag color="error">低余额预警</Tag>
                    ) : (
                      <Tag color="success">正常</Tag>
                    )}
                  </div>
                }
              >
                <div style={{ marginBottom: 12 }}>
                  <Progress
                    percent={Number(balance.usage_percentage.toFixed(2))}
                    strokeColor={balance.usage_percentage >= 80 ? '#ff4d4f' : balance.usage_percentage >= 60 ? '#faad14' : '#52c41a'}
                    format={() => `使用率: ${balance.usage_percentage.toFixed(2)}%`}
                  />
                </div>
                <Row gutter={16}>
                  <Col span={8}>
                    <div style={{ fontSize: 12, color: '#8c8c8c' }}>总预算</div>
                    <div style={{ fontSize: 16, fontWeight: 'bold' }}>
                      ¥{balance.total_amount.toLocaleString()}
                    </div>
                  </Col>
                  <Col span={8}>
                    <div style={{ fontSize: 12, color: '#8c8c8c' }}>已使用</div>
                    <div style={{ fontSize: 16, fontWeight: 'bold', color: '#52c41a' }}>
                      ¥{balance.used_amount.toLocaleString()}
                    </div>
                  </Col>
                  <Col span={8}>
                    <div style={{ fontSize: 12, color: '#8c8c8c' }}>可用</div>
                    <div style={{ fontSize: 16, fontWeight: 'bold', color: '#1890ff' }}>
                      ¥{balance.available_amount.toLocaleString()}
                    </div>
                  </Col>
                </Row>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  );
};

export default BudgetLevelPage;
