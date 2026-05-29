from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, departments, budget_subjects, budget_limits, budget_transactions, warnings, export
from app.database import engine, Base
from app.initial_data import init_db

# 创建表结构
Base.metadata.create_all(bind=engine)

# 初始化数据（密码、部门、科目）
init_db()

app = FastAPI(
    title="预算编制、占用与超支预警平台",
    description="一个轻量级的预算管理平台 MVP",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["认证"])
app.include_router(departments.router, prefix="/api/departments", tags=["部门管理"])
app.include_router(budget_subjects.router, prefix="/api/budget-subjects", tags=["预算科目"])
app.include_router(budget_limits.router, prefix="/api/budget-limits", tags=["预算设置"])
app.include_router(budget_transactions.router, prefix="/api/budget-transactions", tags=["预算交易"])
app.include_router(warnings.router, prefix="/api/warnings", tags=["预警管理"])
app.include_router(export.router, prefix="/api/export", tags=["数据导出"])

@app.get("/")
def root():
    return {"message": "预算编制、占用与超支预警平台 API", "version": "1.0.0"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}
