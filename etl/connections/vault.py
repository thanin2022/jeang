"""Secret resolution.

Dev: secrets are read from environment variables (``ETL_SECRET_<NAME>``),
falling back to plain ``<NAME>``. Prod (Phase 5): swap the body of
:func:`get_secret` for an Azure Key Vault ``SecretClient`` lookup. The call
sites do not change — only this function does.
"""

from __future__ import annotations

import os


class SecretNotFoundError(KeyError):
    """Raised when a required secret is absent in the current backend."""


def get_secret(name: str, default: str | None = None) -> str:
    """Return the secret ``name``.

    Lookup order (dev/env backend):
      1. ``ETL_SECRET_<UPPER_NAME>``
      2. ``<UPPER_NAME>``
      3. ``default`` if provided

    Future (prod): resolve from Azure Key Vault via ``SecretClient`` using a
    ``DefaultAzureCredential``; key names map 1:1 to ``name``.
    """
    key = name.upper()
    value = os.environ.get(f"ETL_SECRET_{key}") or os.environ.get(key)
    if value is not None:
        return value
    if default is not None:
        return default
    raise SecretNotFoundError(name)
