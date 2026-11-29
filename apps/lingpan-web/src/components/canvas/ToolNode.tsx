import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Wrench, Terminal, Server, CheckCircle2 } from 'lucide-react';

export interface ToolNodeData {
  id: string;
  name: string;
  type: 'mcp' | 'sandbox_python' | 'http_api';
  serverRef?: string;
  status?: 'ready' | 'running' | 'error';
  description?: string;
}

const ToolNode = ({ data, selected }: NodeProps<any>) => {
  const nodeData = data as ToolNodeData;
  const isMCP = nodeData.type === 'mcp';

  return (
    <div
      className={`w-64 rounded-xl bg-slate-900 border text-slate-100 shadow-xl transition-all ${
        selected ? 'border-amber-500 ring-2 ring-amber-500/30' : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !bg-amber-500 !border-2 !border-slate-900"
      />

      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2.5 bg-slate-950/60 rounded-t-xl">
        <div className="flex items-center gap-2">
          <div className={`rounded-lg p-1.5 ${isMCP ? 'bg-cyan-500/10 text-cyan-400' : 'bg-purple-500/10 text-purple-400'}`}>
            {isMCP ? <Server className="h-4 w-4" /> : <Terminal className="h-4 w-4" />}
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wide text-white">{nodeData.name}</div>
            <div className="text-[10px] text-slate-400">{isMCP ? 'MCP Server 工具' : '隔离代码沙箱'}</div>
          </div>
        </div>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-[9px] font-mono text-amber-400 border border-slate-700">
          {nodeData.type}
        </span>
      </div>

      <div className="p-3 space-y-1.5 text-xs text-slate-300">
        <div className="text-[11px] text-slate-400">
          服务端点: <span className="font-mono text-slate-200">{nodeData.serverRef || 'local_runner'}</span>
        </div>
        <div className="rounded bg-slate-950/40 p-2 text-[10px] text-slate-400 line-clamp-2 border border-slate-800/40">
          {nodeData.description || '支持动态外部接口调用与沙箱代码隔离'}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !bg-amber-500 !border-2 !border-slate-900"
      />
    </div>
  );
};

export default memo(ToolNode);
