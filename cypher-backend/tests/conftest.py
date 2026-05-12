import os
import sys
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import app.models  # noqa: F401
from app.database import Base, get_db
from app.dependencies import get_current_user
from app.main import create_app
from app.utils.uuid_helpers import UUIDType


def _sqlite_uuid_bind(self, value, dialect):
    if value is None:
        return None
    if dialect.name == "sqlite":
        import uuid

        return uuid.UUID(str(value))
    return str(value)


UUIDType.process_bind_param = _sqlite_uuid_bind


@pytest.fixture()
def engine():
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(
        f"sqlite+pysqlite:///{path}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)
    try:
        yield engine
    finally:
        engine.dispose()
        if os.path.exists(path):
            os.unlink(path)


@pytest.fixture()
def session_factory(engine):
    return sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def db(session_factory):
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(session_factory):
    app = create_app()
    current_user = {"value": None}

    def override_get_db():
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    def override_get_current_user():
        if current_user["value"] is None:
            raise RuntimeError("Test current user not set")
        return current_user["value"]

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as test_client:
        test_client.current_user = current_user
        yield test_client

    app.dependency_overrides.clear()
