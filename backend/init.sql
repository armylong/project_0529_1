-- 预算管理平台数据库初始化脚本
-- 注意：表结构会通过 SQLAlchemy ORM 自动创建
-- 测试数据会通过 Python 脚本 (initial_data.py) 自动插入
-- 此文件主要用于确保数据库存在和基础权限设置

-- 创建数据库（如果不存在）
-- 注意：这个脚本在 Docker 的 docker-entrypoint-initdb.d 目录下运行
-- 数据库 'budget_platform' 已经通过 POSTGRES_DB 环境变量创建

-- 确保 public schema 存在
CREATE SCHEMA IF NOT EXISTS public;

-- 授予权限
GRANT ALL PRIVILEGES ON SCHEMA public TO budget_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO budget_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO budget_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO budget_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO budget_user;
