import React from 'react';
import { ShieldAlert, CheckCircle2, XCircle, Clock, UserCheck } from 'lucide-react';

export interface HITLCardProps {
  approvalId: string;
  agent: string;
  tool: string;
  arguments: Record<string, any>;
  requiredRoles: string[];
  status?: 'pending' | 'approved' | 'rejected';
  onApprove: (approvalId: string) => void;
  onReject: (approvalId: string) => void;
}

export const HITLApprovalCard: React.FC<HITLCardProps> = ({
  approvalId,
  agent,
  tool,
  arguments: args,
  requiredRoles,
  status = 'pending',
  onApprove,
  onReject,
}) => {
  return (
    <div className="my-3 overflow-hidden rounded-xl border border-amber-500/40 bg-slate-950 shadow-xl text-slate-200">
      {/* 头部告警 */}
      <div className="flex items-center justify-between border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          <span className="text-xs font-semibold text-amber-300 tracking-wide uppercase">
            HITL 人工审批网关 · 敏感操作拦截
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-amber-400/80 font-mono">
          <Clock className="h-3 w-3" />
          <span>待审批</span>
        </div>
      </div>

      {/* 详情内容 */}
      <div className="p-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-2 text-slate-300">
          <div>
            <span className="text-slate-500">发起智能体: </span>
            <span className="font-semibold text-slate-200">{agent}</span>
          </div>
          <div>
            <span className="text-slate-500">目标工具: </span>
            <span className="font-mono text-emerald-400 font-medium">{tool}</span>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500">要求审批角色: </span>
            <span className="font-mono text-slate-300">{requiredRoles.join(', ')}</span>
          </div>
        </div>

        <div>
          <span className="text-slate-500 block mb-1">执行调用参数快照:</span>
          <pre className="rounded bg-slate-900 border border-slate-800 p-2.5 font-mono text-[11px] text-slate-300 overflow-x-auto">
            {JSON.stringify(args, null, 2)}
          </pre>
        </div>

        {/* 操作按钮区 */}
        {status === 'pending' ? (
          <div className="flex gap-2.5 pt-2 border-t border-slate-900">
            <button
              onClick={() => onApprove(approvalId)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 px-3 transition text-xs shadow-md"
            >
              <CheckCircle2 className="h-4 w-4" />
              通过并恢复执行
            </button>
            <button
              onClick={() => onReject(approvalId)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-medium py-2 px-3 transition text-xs"
            >
              <XCircle className="h-4 w-4" />
              驳回操作
            </button>
          </div>
        ) : (
          <div className="pt-2 text-center text-xs font-medium">
            {status === 'approved' ? (
              <span className="text-emerald-400 flex items-center justify-center gap-1">
                <CheckCircle2 className="h-4 w-4" /> 审批已通过，智能体已恢复执行
              </span>
            ) : (
              <span className="text-rose-400 flex items-center justify-center gap-1">
                <XCircle className="h-4 w-4" /> 审批已驳回，高危动作已安全阻断
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
