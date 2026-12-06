import contextlib
import sqlite3
import threading
from pathlib import Path
from typing import Any, cast

import chromadb


class Storage:
    """SQLite + Chroma storage for one data directory.

    SQLite connections are per-thread. Every connection is registered so that
    close() can terminate all of them: a connection left open by a scheduler or
    request thread keeps the WAL uncheckpointed and the database file locked
    (on Windows the file cannot be moved or deleted), so copying research.db
    alone would silently miss committed rows.
    """

    def __init__(self, data_dir: str):
        self._data_dir = Path(data_dir)
        self._data_dir.mkdir(parents=True, exist_ok=True)
        self._sqlite_path = str(self._data_dir / "research.db")
        self._local = threading.local()
        self._lock = threading.Lock()
        self._conns: list[sqlite3.Connection] = []
        self._closed = False
        self._chroma_client = chromadb.PersistentClient(
            path=str(self._data_dir / "chroma")
        )

    def _get_conn(self) -> sqlite3.Connection:
        if self._closed:
            raise RuntimeError("Storage is closed")
        conn = getattr(self._local, "conn", None)
        if conn is None:
            # check_same_thread=False lets close() terminate connections owned by
            # other threads; SQLite itself serialises access (threadsafety=3).
            conn = sqlite3.connect(self._sqlite_path, check_same_thread=False)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA busy_timeout=5000")
            conn.execute("PRAGMA foreign_keys=ON")
            with self._lock:
                if self._closed:
                    conn.close()
                    raise RuntimeError("Storage is closed")
                self._conns.append(conn)
            self._local.conn = conn
        return cast(sqlite3.Connection, conn)

    def sql_execute(self, sql: str, params: tuple = ()) -> None:
        conn = self._get_conn()
        conn.execute(sql, params)
        conn.commit()

    def sql_query(self, sql: str, params: tuple = ()) -> list[dict[str, Any]]:
        conn = self._get_conn()
        rows = conn.execute(sql, params).fetchall()
        return [dict(row) for row in rows]

    def chroma_collection(self, name: str) -> Any:
        return self._chroma_client.get_or_create_collection(name=name)

    def close(self) -> None:
        with self._lock:
            if self._closed:
                return
            self._closed = True
            conns = self._conns
            self._conns = []
        for conn in conns:
            # A connection owned by a thread that is still unwinding is
            # released by that thread's exit; never mask the others.
            with contextlib.suppress(sqlite3.Error):
                conn.close()
        self._local.conn = None
        self._chroma_client.clear_system_cache()
        self._chroma_client.close()  # type: ignore[attr-defined]
