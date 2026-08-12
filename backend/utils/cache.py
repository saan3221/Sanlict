"""A tiny thread-safe in-memory TTL cache.

Used to briefly cache identical /api/generate requests so a double-click or a
retry doesn't burn a second provider call. Intentionally minimal — no eviction
policy beyond TTL and a hard size cap.
"""
import threading
import time


class TTLCache:
    def __init__(self, ttl=60, maxsize=256):
        self.ttl = ttl
        self.maxsize = maxsize
        self._store = {}
        self._lock = threading.Lock()

    def get(self, key):
        with self._lock:
            item = self._store.get(key)
            if not item:
                return None
            expires, value = item
            if expires < time.time():
                self._store.pop(key, None)
                return None
            return value

    def set(self, key, value):
        with self._lock:
            if len(self._store) >= self.maxsize and key not in self._store:
                # Drop an arbitrary (oldest-inserted) entry to bound memory.
                self._store.pop(next(iter(self._store)), None)
            self._store[key] = (time.time() + self.ttl, value)
