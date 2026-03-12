import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Role(Base):
    __tablename__ = "role"

    role_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(Text, nullable=True)

    permissions = relationship("RolePermission", back_populates="role")
    user_roles = relationship("UserRole", back_populates="role")


class Permission(Base):
    __tablename__ = "permission"

    permission_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)

    roles = relationship("RolePermission", back_populates="permission")


class RolePermission(Base):
    __tablename__ = "role_permission"

    role_id = Column(BINARY(16), ForeignKey("role.role_id", ondelete="CASCADE"), primary_key=True)
    permission_id = Column(BINARY(16), ForeignKey("permission.permission_id", ondelete="CASCADE"), primary_key=True)

    role = relationship("Role", back_populates="permissions")
    permission = relationship("Permission", back_populates="roles")


class UserRole(Base):
    __tablename__ = "user_role"

    user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="CASCADE"), primary_key=True)
    role_id = Column(BINARY(16), ForeignKey("role.role_id", ondelete="CASCADE"), primary_key=True)
    assigned_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="user_roles")
    role = relationship("Role", back_populates="user_roles")
