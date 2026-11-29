import React from 'react';
import { X, Sliders, Cpu, Database, Wrench, Shield, FileText } from 'lucide-react';
import { AgentNodeData } from './AgentNode';

interface PropertyDrawerProps {
  nodeData: AgentNodeData | null;
  onClose: () => void;
  onUpdate: (updated: AgentNodeData) => void;
}

export const PropertyDrawer: React.FC<PropertyDrawerProps> = ({
  nodeData,
  onClose,
  onUpdate,
}) => {
  if (!nodeData) return null;

  const handleChange = (field: keyof AgentNodeData, value: any) => {
    onUpdate({
      ...nodeData,
      [field]: value,
    });
  };

  return (
    <div className="absolute right-0 top-0 bottom-0 w-96 bg-slate-900 border-l border-slate-800 p-6 shadow-2xl flex flex-col z-50 overflow-y-auto text-slate-100">
      {/* 头部 */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-emerald-400" />
          <h2 className="font-semibold text-base">智能体节点属性</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-6 mt-6 flex-1 text-sm">
        {/* 基本标识 */}
        <div className="space-y-3">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            基础身份 (Identity)
          </label>
          <div>
            <span className="text-xs text-slate-400">唯一标识 (Name)</span>
            <input
              type="text"
              value={nodeData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <span className="text-xs text-slate-400">角色定位 (Role)</span>
            <input
              type="text"
              value={nodeData.role}
              onChange={(e) => handleChange('role', e.target.value)}
              className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* 模型与上下文配置 */}
        <div className="space-y-3 pt-3 border-t border-slate-800/80">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Cpu className="h-4 w-4 text-emerald-400" />
            模型与上下文 (Model & Context)
          </label>
          <div>
            <span className="text-xs text-slate-400">大模型底座</span>
            <select
              value={nodeData.modelRef}
              onChange={(e) => handleChange('modelRef', e.target.value)}
              className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="deepseek-v3">deepseek-v3 (主力思考/编排)</option>
              <option value="qwen-coder-plus">qwen-coder-plus (代码/SQL专精)</option>
              <option value="gpt-4o">gpt-4o (通用高智能)</option>
              <option value="claude-3-5-sonnet">claude-3-5-sonnet (长文本与深度分析)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">上下文窗口限制 (contextWindow)</span>
              <span className="text-xs font-mono text-emerald-400 font-semibold">
                {nodeData.contextWindow >= 1024
                  ? `${(nodeData.contextWindow / 1024).toFixed(0)}k Tokens`
                  : `${nodeData.contextWindow} Tokens`}
              </span>
            </div>
            <select
              value={nodeData.contextWindow}
              onChange={(e) => handleChange('contextWindow', Number(e.target.value))}
              className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
            >
              <option value={16384}>16,384 Tokens (16k - 短对话快速响应)</option>
              <option value={32768}>32,768 Tokens (32k - 标准业务处理)</option>
              <option value={65536}>65,536 Tokens (64k - 深度数据分析)</option>
              <option value={131072}>131,072 Tokens (128k - 超长文档与代码工程)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">单次最大生成 (maxTokens)</span>
              <span className="text-xs font-mono text-slate-300">{nodeData.maxTokens}</span>
            </div>
            <input
              type="range"
              min={512}
              max={8192}
              step={256}
              value={nodeData.maxTokens}
              onChange={(e) => handleChange('maxTokens', Number(e.target.value))}
              className="w-full mt-2 accent-emerald-500"
            />
          </div>

          <div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">采样温度 (Temperature)</span>
              <span className="text-xs font-mono text-slate-300">{nodeData.temperature}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={nodeData.temperature}
              onChange={(e) => handleChange('temperature', Number(e.target.value))}
              className="w-full mt-2 accent-emerald-500"
            />
          </div>
        </div>

        {/* 系统提示词 */}
        <div className="space-y-3 pt-3 border-t border-slate-800/80">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-emerald-400" />
            系统提示词 (System Prompt)
          </label>
          <textarea
            rows={5}
            value={nodeData.systemPrompt}
            onChange={(e) => handleChange('systemPrompt', e.target.value)}
            placeholder="为智能体定义详细的目标、能力边界与输出格式约束..."
            className="w-full bg-slate-950 border border-slate-800 rounded-md p-3 text-xs text-slate-100 font-mono leading-relaxed focus:outline-none focus:border-emerald-500 resize-none"
          />
        </div>
      </div>
    </div>
  );
};
