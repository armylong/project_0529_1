#!/usr/bin/env python3
"""
数据库初始化脚本
用于在 Docker 启动时初始化数据库数据和密码
"""

import os
import sys

# 添加父目录到路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from passlib.context import CryptContext
from datetime import date

from app.database import SessionLocal, engine, Base
from app.models.user import User, RoleType
from app.models.department import Department
from app.models.budget_subject import BudgetSubject

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def init_db():
    """初始化数据库"""
    # 创建表
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    
    try:
        # 检查是否已经初始化
        existing_user = db.query(User).filter(User.username == "admin").first()
        if existing_user:
            print("数据库已初始化，跳过...")
            return
        
        print("开始初始化数据库...")
        
        # 1. 创建测试用户
        print("创建测试用户...")
        
        users_data = [
            {
                "username": "admin",
                "password": "admin",
                "role": RoleType.ADMIN,
                "full_name": "系统管理员"
            },
            {
                "username": "finance",
                "password": "finance",
                "role": RoleType.FINANCE,
                "full_name": "李财务"
            },
            {
                "username": "business",
                "password": "business",
                "role": RoleType.BUSINESS_USER,
                "full_name": "张业务"
            },
            {
                "username": "viewer",
                "password": "viewer",
                "role": RoleType.VIEWER,
                "full_name": "王查看"
            }
        ]
        
        for user_data in users_data:
            user = User(
                username=user_data["username"],
                password_hash=get_password_hash(user_data["password"]),
                role=user_data["role"],
                full_name=user_data["full_name"],
                is_active=True
            )
            db.add(user)
            print(f"  - 创建用户: {user_data['username']} / {user_data['password']}")
        
        db.commit()
        
        # 2. 创建测试部门
        print("创建测试部门...")
        
        departments_data = [
            {"name": "技术部", "code": "TECH", "description": "负责产品研发和技术支持"},
            {"name": "市场部", "code": "MARKET", "description": "负责市场营销和品牌推广"},
            {"name": "人事部", "code": "HR", "description": "负责人力资源管理"},
            {"name": "财务部", "code": "FINANCE", "description": "负责财务管理和预算控制"},
            {"name": "行政部", "code": "ADMIN", "description": "负责行政管理和后勤保障"}
        ]
        
        for dept_data in departments_data:
            dept = Department(
                name=dept_data["name"],
                code=dept_data["code"],
                description=dept_data["description"],
                is_active=True
            )
            db.add(dept)
            print(f"  - 创建部门: {dept_data['name']}")
        
        db.commit()
        
        # 3. 创建测试预算科目
        print("创建测试预算科目...")
        
        subjects_data = [
            {"name": "差旅费", "code": "TRAVEL", "description": "员工出差相关费用"},
            {"name": "办公费", "code": "OFFICE", "description": "日常办公用品采购"},
            {"name": "会议费", "code": "MEETING", "description": "各类会议举办费用"},
            {"name": "培训费", "code": "TRAINING", "description": "员工培训相关费用"},
            {"name": "招待费", "code": "ENTERTAINMENT", "description": "业务招待相关费用"},
            {"name": "设备购置费", "code": "EQUIPMENT", "description": "设备采购相关费用"}
        ]
        
        for subject_data in subjects_data:
            subject = BudgetSubject(
                name=subject_data["name"],
                code=subject_data["code"],
                description=subject_data["description"],
                is_active=True
            )
            db.add(subject)
            print(f"  - 创建预算科目: {subject_data['name']}")
        
        db.commit()
        
        # 4. 验证密码
        print("\n验证密码...")
        for user_data in users_data:
            user = db.query(User).filter(User.username == user_data["username"]).first()
            if user and verify_password(user_data["password"], user.password_hash):
                print(f"  - {user_data['username']}: 密码验证成功 ✓")
            else:
                print(f"  - {user_data['username']}: 密码验证失败 ✗")
        
        print("\n数据库初始化完成！")
        print("\n测试账号：")
        print("=" * 50)
        for user_data in users_data:
            print(f"  用户名: {user_data['username']}")
            print(f"  密码: {user_data['password']}")
            print(f"  角色: {user_data['role'].value}")
            print(f"  姓名: {user_data['full_name']}")
            print("-" * 30)
        
    except Exception as e:
        print(f"初始化失败: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
