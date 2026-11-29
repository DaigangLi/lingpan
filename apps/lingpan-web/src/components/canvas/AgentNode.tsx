import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Bot, Wrench, Shield, Database, Cpu } from 'lucide-react';

export interface AgentNodeData {
  id: string;
  name: string;
  role: string;
  type: 'ReActAgent' | 'UserAgent' | 'CustomAgent';
  modelRef: string;
  contextWindow: number;
  maxTokens: number;
  temperature: number;
  systemPrompt: string;
  toolsCount?: number;
}

const AgentCard = ({ data, selected }: NodeProps<any>) => {
  const nodeData = data as AgentNodeData;

  return (
    <div
      className={`w-72 rounded-xl bg-slate-900 border text-slate-100 shadow-xl transition-all ${
        selected ? 'border-emerald-500 ring-2 ring-emerald-500/30' : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      {/* 顶部目标连接桩 */}
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !bg-emerald-500 !border-2 !border-slate-900"
      />

      {/* 节点头部 */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3 bg-slate-950/60 rounded-t-xl">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-400">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wide text-white">{nodeData.name}</div>
            <div className="text-[11px] text-slate-400">{nodeData.role}</div>
          </div>
        </div>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-emerald-400 border border-slate-700">
          {nodeData.type}
        </span>
      </div>

      {/* 节点核心属性展示 */}
      <div className="p-3.5 space-y-2.5 text-xs text-slate-300">
        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-slate-500" />
            模型基座:
          </span>
          <span className="font-mono text-slate-200">{nodeData.modelRef}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-slate-500" />
            上下文上限:
          </span>
          <span className="font-mono text-emerald-400 font-medium">
            {nodeData.contextWindow >= 1000
              ? `${(nodeData.contextWindow / 1024).toFixed(0)}k Tokens`
              : `${nodeData.contextWindow} Tokens`}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5 text-slate-500" />
            挂载工具:
          </span>
          <span className="font-mono text-slate-200">{nodeData.toolsCount || 0} 个</span>
        </div>

        <div className="rounded bg-slate-950/40 p-2 text-[11px] text-slate-400 line-clamp-2 italic border border-slate-800/40">
          "{nodeData.systemPrompt || '未配置系统提示词'}"
        </div>
      </div>

      {/* 底部源连接桩 */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !bg-emerald-500 !border-2 !border-slate-900"
      />
    </div>
  );
};

export default memo(AgentCard);
