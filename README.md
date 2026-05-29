# 预算编制、占用与超支预警平台 - MVP版本

## 项目简介
这是一个轻量级的预算管理平台 MVP，实现了核心的预算编制、占用监控和预警功能。

## 技术栈
- **前端**: React 18 + TypeScript + Ant Design + ECharts + React Query
- **后端**: Python + FastAPI + SQLAlchemy + PostgreSQL
- **容器化**: Docker (单文件)

## 核心功能
1. **预算设置**: 按部门和科目维护预算额度
2. **预算占用**: 创建和取消预算占用
3. **预算水位**: 柱状图展示已占用和可用余额
4. **预警中心**: 自动检测低余额预警（剩余额度低于20%）

## 快速启动

### 前置条件
- Docker

### 启动服务
```bash
docker build -t budget-platform .
docker run -d -p 18201:8000 --name docker-question-201 budget-platform
```

### 访问地址
- 前端页面: http://127.0.0.1:18201
- 后端 API: http://127.0.0.1:18201/api
- API 文档: http://127.0.0.1:18201/api/docs

## 默认测试账号

**重要说明**: 所有测试账号的密码与用户名相同，会在应用启动时通过 bcrypt 动态生成并验证。

| 用户名 | 密码  | 角色       | 权限说明                     |
|--------|-------|------------|--------------------------|
| admin  | admin | admin      | 系统管理员，所有权限（预算设置、占用、预警管理）     |
| finance | finance | finance   | 财务人员，预算设置权限（可创建/修改预算）   |
| business | business | business_user | 业务人员，预算占用权限（可创建/取消占用） |
| viewer | viewer | viewer     | 只读用户（仅可查看数据，不可修改）                 |

## API 接口列表

### 认证头说明
所有需要认证的接口，需在请求头中添加：
```
Authorization: Bearer <你的JWT Token>
```

---

### 1. 登录
- **POST** `/api/auth/login`
- **功能**: 用户登录获取 JWT Token
- **无需认证**
- **请求示例**:
```json
{
  "username": "finance",
  "password": "finance"
}
```
- **响应示例**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

---

### 2. 获取当前用户信息
- **GET** `/api/auth/me`
- **功能**: 获取当前登录用户的详细信息
- **需要认证**

---

### 3. 部门列表
- **GET** `/api/departments`
- **功能**: 获取所有部门列表
- **需要认证**
- **响应示例**:
```json
[
  {
    "id": 1,
    "name": "技术部",
    "code": "TECH",
    "description": "负责产品研发和技术支持",
    "is_active": true
  }
]
```

---

### 4. 科目列表
- **GET** `/api/budget-subjects`
- **功能**: 获取所有预算科目列表
- **需要认证**
- **响应示例**:
```json
[
  {
    "id": 1,
    "name": "差旅费",
    "code": "TRAVEL",
    "description": "员工出差相关费用",
    "is_active": true
  }
]
```

---

### 5. 设置预算
- **POST** `/api/budget-limits`
- **功能**: 为部门和科目设置预算额度
- **需要认证** (仅 admin 和 finance 角色)
- **请求示例**:
```json
{
  "department_id": 1,
  "subject_id": 1,
  "total_amount": 10000.00,
  "effective_date": "2026-01-01",
  "expiry_date": null
}
```

---

### 6. 预算余额查询
- **GET** `/api/budget-limits/balances`
- **功能**: 获取各部门科目的预算余额和占用情况
- **需要认证**
- **查询参数**: 
  - `department_id` (可选): 按部门筛选
  - `subject_id` (可选): 按科目筛选
- **响应示例**:
```json
[
  {
    "budget_limit_id": 1,
    "department_id": 1,
    "department_name": "技术部",
    "subject_id": 1,
    "subject_name": "差旅费",
    "total_amount": 10000.00,
    "used_amount": 3000.00,
    "available_amount": 7000.00,
    "usage_percentage": 30.00,
    "available_percentage": 70.00,
    "is_active": true
  }
]
```

---

### 7. 创建占用
- **POST** `/api/budget-transactions/occupy`
- **功能**: 占用预算额度（事务内检查余额，余额不足则拒绝）
- **需要认证** (admin, finance, business_user)
- **请求示例**:
```json
{
  "department_id": 1,
  "subject_id": 1,
  "amount": 5000.00,
  "description": "出差北京参加技术会议",
  "reference_no": "TRV-2026-001"
}
```
- **错误响应** (余额不足):
```json
{
  "detail": "余额不足。可用额度: 3000.00, 请求金额: 5000.00"
}
```

---

### 8. 取消占用释放
- **POST** `/api/budget-transactions/cancel/{transaction_id}`
- **功能**: 取消占用，释放预算额度
- **需要认证** (admin, finance, business_user)
- **路径参数**: `transaction_id` - 要取消的占用记录 ID

---

### 9. 占用流水列表
- **GET** `/api/budget-transactions`
- **功能**: 查询预算占用流水记录
- **需要认证**
- **查询参数**:
  - `department_id` (可选): 按部门筛选
  - `subject_id` (可选): 按科目筛选
  - `transaction_type` (可选): 按交易类型筛选 (occupy, cancel, adjust)

---

### 10. 手动触发预警扫描
- **POST** `/api/warnings/scan`
- **功能**: 手动触发预警扫描（检测低余额，剩余额度低于 20% 时生成预警）
- **需要认证** (仅 admin 和 finance 角色)
- **企业级特征**: 预警去重 - 同一部门科目未处理预警不得重复生成
- **响应示例**:
```json
{
  "scanned_count": 5,
  "generated_count": 2,
  "skipped_count": 1,
  "message": "扫描完成，生成 2 条预警，跳过 1 条重复预警"
}
```

---

### 11. 预警列表
- **GET** `/api/warnings`
- **功能**: 获取预警事件列表
- **需要认证**
- **查询参数**:
  - `status` (可选): 按状态筛选 (pending, acknowledged, resolved)
  - `department_id` (可选): 按部门筛选
  - `subject_id` (可选): 按科目筛选

---

### 12. 简单 CSV 导出
- **GET** `/api/export/csv`
- **功能**: 导出预算数据为 CSV 格式
- **需要认证** (仅 admin 和 finance 角色)

## 企业级特性
1. **金额事务校验**: 占用预算在事务内检查余额，余额不足拒绝
2. **预警去重**: 同一部门科目未处理预警不得重复生成

## 核心流程
1. 财务人员登录系统
2. 财务人员为各部门和科目设置预算额度
3. 业务人员提交预算占用申请
4. 系统在事务内检查余额，余额充足则扣减可用额度
5. 取消占用时生成反向流水，恢复余额
6. 系统定期或手动扫描，生成低余额预警

## 项目结构
```
.
├── backend/                # 后端代码
│   ├── app/
│   │   ├── models/        # 数据模型
│   │   ├── schemas/       # Pydantic 模型
│   │   ├── routers/       # API 路由
│   │   ├── services/      # 业务逻辑
│   │   └── main.py        # 应用入口
│   ├── init.sql           # 数据库初始化
│   └── requirements.txt
├── frontend/               # 前端代码
│   ├── src/
│   │   ├── components/    # 组件
│   │   ├── pages/          # 页面
│   │   ├── services/       # API 服务
│   │   └── App.tsx
│   └── package.json
└── Dockerfile              # Docker 容器入口
```

## 验收步骤
1. 使用 finance 账号登录
2. 在预算设置页创建预算（如：技术部 - 差旅费 10000元）
3. 在占用明细页提交占用（如：5000元，应成功）
4. 尝试超额占用（如：6000元，应失败）
5. 取消占用，确认余额恢复
6. 在预算水位页查看图表
7. 手动触发预警扫描，确认低余额预警生成
8. 在预警中心页查看预警事件

## 停止服务
```bash
docker rm -f docker-question-201
```

如需清除数据，重新运行即可。
