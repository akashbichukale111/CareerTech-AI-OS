"""make pos_ats_reports resume_id nullable

Revision ID: 24a86b1b484e
Revises: 0f003b4edd50
Create Date: 2026-11-29 08:57:05.876302
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '24a86b1b484e'
down_revision: Union[str, None] = '0f003b4edd50'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('pos_ats_reports') as batch_op:
        batch_op.alter_column('resume_id', existing_type=sa.CHAR(length=32), nullable=True)


def downgrade() -> None:
    with op.batch_alter_table('pos_ats_reports') as batch_op:
        batch_op.alter_column('resume_id', existing_type=sa.CHAR(length=32), nullable=False)
