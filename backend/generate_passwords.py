#!/usr/bin/env python3
"""
密码哈希生成脚本
用于生成 bcrypt 密码哈希
"""

from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

if __name__ == "__main__":
    print("=" * 50)
    print("密码哈希生成器")
    print("=" * 50)
    
    # 测试用户密码（密码与用户名相同）
    test_passwords = {
        "admin": "admin",
        "finance": "finance", 
        "business": "business",
        "viewer": "viewer"
    }
    
    print("\n生成的密码哈希：")
    print("-" * 50)
    
    for username, password in test_passwords.items():
        hashed = get_password_hash(password)
        print(f"\n用户: {username}")
        print(f"密码: {password}")
        print(f"哈希: {hashed}")
        
        # 验证
        is_valid = verify_password(password, hashed)
        print(f"验证: {'✓ 正确' if is_valid else '✗ 错误'}")
    
    print("\n" + "=" * 50)
    print("SQL 插入语句：")
    print("=" * 50)
    
    print("""
INSERT INTO users (username, password_hash, role, full_name, is_active) VALUES
""")
    
    for username, password in test_passwords.items():
        hashed = get_password_hash(password)
        role = {
            "admin": "admin",
            "finance": "finance",
            "business": "business_user",
            "viewer": "viewer"
        }[username]
        full_name = {
            "admin": "系统管理员",
            "finance": "李财务",
            "business": "张业务",
            "viewer": "王查看"
        }[username]
        
        print(f"('{username}', '{hashed}', '{role}', '{full_name}', TRUE),")
    
    print(";")
