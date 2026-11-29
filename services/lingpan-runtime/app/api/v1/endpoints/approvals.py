from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from typing import Dict, Any, Optional
import datetime

from app.engine.hitl import APPROVAL_STORE, SUSPENDED_TASKS, ApprovalStatus

router = APIRouter()

class ApprovalDecisionRequest(BaseModel):
    decision: str  # "approve" | "reject"
    approver: str = "security_officer"
    reason: Optional[str] = None

@router.get("/pending")
async def list_pending_approvals():
    """获取所有处于待审批状态的 HITL 工单"""
    pending_list = [r.dict() for r in APPROVAL_STORE.values() if r.status == ApprovalStatus.PENDING]
    return {"total": len(pending_list), "items": pending_list}

@router.get("/{approval_id}")
async def get_approval_detail(approval_id: str):
    """获取指定审批单详情"""
    record = APPROVAL_STORE.get(approval_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval not found")
    return record.dict()

@router.post("/{approval_id}/decision")
async def make_approval_decision(approval_id: str, request: ApprovalDecisionRequest):
    """
    提交人工审批决议（同意 / 驳回）：
    更新审批单状态，并触发唤醒挂起的 Agent 运行时任务恢复流式输出
    """
    record = APPROVAL_STORE.get(approval_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval not found")
    if record.status != ApprovalStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Approval already resolved: {record.status}")

    # 更新决议状态
    record.status = ApprovalStatus.APPROVED if request.decision.lower() == "approve" else ApprovalStatus.REJECTED
    record.approver = request.approver
    record.reason = request.reason
    record.resolved_at = datetime.datetime.utcnow().isoformat()

    # 唤醒挂起的执行面任务
    resume_event = SUSPENDED_TASKS.get(approval_id)
    if resume_event and not resume_event.is_set():
        resume_event.set()

    return {
        "status": "success",
        "approval_id": approval_id,
        "decision": record.status,
        "message": f"Approval {approval_id} has been {record.status.value}, runtime resumed."
    }
