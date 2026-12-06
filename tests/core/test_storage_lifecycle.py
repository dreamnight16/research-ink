"""Storage lifecycle: every SQLite connection must be closed and WAL checkpointed."""
import shutil
import sqlite3
import tempfile
import threading
from pathlib import Path

import pytest
from backend.core.storage import Storage


@pytest.fixture
def data_dir():
    tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
    yield Path(tmp.name)
    tmp.cleanup()


def _insert_from_worker(storage: Storage, key: str):
    """Insert on a worker thread and keep its connection open until released."""
    ready = threading.Event()
    release = threading.Event()
    box: dict = {}

    def worker() -> None:
        box["conn"] = storage._get_conn()
        storage.sql_execute("INSERT INTO kv (key, value) VALUES (?, ?)", (key, "v"))
        ready.set()
        release.wait(timeout=10)
        try:
            box["conn"].execute("SELECT 1")
            box["state"] = "open"
        except sqlite3.ProgrammingError:
            box["state"] = "closed"

    thread = threading.Thread(target=worker)
    thread.start()
    assert ready.wait(timeout=10)
    return thread, release, box


def test_close_terminates_connections_owned_by_other_threads(data_dir):
    storage = Storage(str(data_dir))
    storage.sql_execute("CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT)")
    thread, release, box = _insert_from_worker(storage, "k1")

    storage.close()
    release.set()
    thread.join(timeout=10)

    assert box["state"] == "closed"


def test_close_checkpoints_wal_so_single_file_backup_is_complete(data_dir):
    storage = Storage(str(data_dir))
    storage.sql_execute("CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT)")
    thread, release, _ = _insert_from_worker(storage, "k1")

    storage.close()
    release.set()
    thread.join(timeout=10)

    # Closing the last connection checkpoints the WAL; a copy of research.db
    # alone (the documented "backup anytime" path) must then contain the row.
    assert not (data_dir / "research.db-wal").exists()
    backup = data_dir / "backup"
    backup.mkdir()
    shutil.copy2(data_dir / "research.db", backup / "research.db")
    conn = sqlite3.connect(str(backup / "research.db"))
    try:
        assert conn.execute("SELECT key, value FROM kv").fetchall() == [("k1", "v")]
    finally:
        conn.close()


def test_close_releases_database_file(data_dir):
    storage = Storage(str(data_dir))
    storage.sql_execute("CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT)")
    thread, release, _ = _insert_from_worker(storage, "k1")

    storage.close()
    release.set()
    thread.join(timeout=10)

    moved = data_dir / "moved.db"
    (data_dir / "research.db").rename(moved)  # PermissionError on Windows if locked
    assert moved.exists()


def test_use_after_close_raises_instead_of_reopening(data_dir):
    storage = Storage(str(data_dir))
    storage.close()

    with pytest.raises(RuntimeError, match="closed"):
        storage.sql_query("SELECT 1")
