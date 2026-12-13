from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool

from app.database import Base, engine, settings
from app import models

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Make sure Alembic uses the database URL from our .env file.
config.set_main_option(
    "sqlalchemy.url",
    settings.database_url.replace("%", "%%")
)

# Import all models so Alembic can detect their tables.
target_metadata = Base.metadata


def run_migrations_offline():
    url = settings.database_url

    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online():
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
