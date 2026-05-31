"""ETL configuration — Pydantic settings with env validation.

All secrets are read through :mod:`etl.connections.vault` (env-backed stub in
dev, Azure Key Vault in prod), never hard-coded here. This module only carries
non-secret tuning knobs plus the resolved DSN parts.
"""

from __future__ import annotations

from functools import lru_cache

try:  # pydantic v2 settings live in a separate package
    from pydantic_settings import BaseSettings, SettingsConfigDict

    _V2 = True
except ImportError:  # pragma: no cover - fallback for pydantic v1
    from pydantic import BaseSettings  # type: ignore

    SettingsConfigDict = None  # type: ignore
    _V2 = False

from pydantic import Field


class EtlSettings(BaseSettings):
    """Runtime configuration for the ETL framework.

    Values come from environment variables prefixed ``ETL_`` (e.g.
    ``ETL_PG_HOST``). Defaults match the local dev stack documented in
    ``README.md`` (PostgreSQL on port 5433).
    """

    # --- PostgreSQL (dev) connection parts -------------------------------
    pg_host: str = Field(default="localhost")
    pg_port: int = Field(default=5433)
    pg_database: str = Field(default="cashflowdev")
    pg_user: str = Field(default="cashflow_admin")
    # Secret: in dev this default is overridden by vault.get_secret("pg_password").
    pg_password: str = Field(default="changeme_local_only")

    # --- Connection pool -------------------------------------------------
    pool_min: int = Field(default=1, ge=1)
    pool_max: int = Field(default=5, ge=1)

    # --- Loader ----------------------------------------------------------
    # D007: 500 rows/batch balances throughput against the PostgreSQL
    # 65,535 bind-parameter limit (widest raw_ table ~36 cols -> 18k params).
    batch_size: int = Field(default=500, ge=1)

    # --- Retry (exponential backoff) -------------------------------------
    retry_attempts: int = Field(default=3, ge=1)
    retry_base_seconds: float = Field(default=2.0, ge=0)

    # --- Provenance ------------------------------------------------------
    source_system: str = Field(default="SAP_ECC_PRD")
    # Used for the SET LOCAL "app.user_id" audit-attribution GUC.
    app_user_id: str = Field(default="etl_svc")

    if _V2:
        model_config = SettingsConfigDict(env_prefix="ETL_", extra="ignore")
    else:  # pragma: no cover - pydantic v1

        class Config:
            env_prefix = "ETL_"

    @property
    def dsn(self) -> str:
        """libpq DSN string for psycopg2."""
        return (
            f"host={self.pg_host} port={self.pg_port} dbname={self.pg_database} "
            f"user={self.pg_user} password={self.pg_password}"
        )

    def retry_delays(self) -> list[float]:
        """Backoff delays per attempt: base*2^0, base*2^1, ... (e.g. 2,4,8)."""
        return [self.retry_base_seconds * (2 ** i) for i in range(self.retry_attempts)]


@lru_cache(maxsize=1)
def get_settings() -> EtlSettings:
    """Return cached settings. Call ``get_settings.cache_clear()`` in tests."""
    return EtlSettings()
