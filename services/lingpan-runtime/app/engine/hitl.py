from enum import Enum
from typing import Dict, Any, Optional
import datetime
from pydantic import BaseModel, Field

class ApprovalStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXPIRED = "expired"

class HITLApprovalRecord(BaseModel):
    approval_id: str
    session_id: str
    run_id: str
    agent_name: str
    tool_name: str
    tool_arguments: Dict[str, Any]
    required_roles: list[str] = Field(default_factory=lambda: ["admin"])
    status: ApprovalStatus = ApprovalStatus.PENDING
    approver: Optional[str] = None
    reason: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.datetime.utcnow().isoformat())
    resolved_at: Optional[str] = None
    snapshot: Optional[Dict[str, Any]] = None  # 执行上下文快照，用于恢复执行
