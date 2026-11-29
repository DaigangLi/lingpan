import React from 'react';
import { X, Activity, Clock, Zap, Coins, CheckCircle, AlertCircle } from 'lucide-react';

export interface TraceSpanData {
  span_id: string;
  name: string;
  span_type: string;
  duration_ms: number;
  total_tokens: number;
  error?: string;
  input_data?: any;
  output_data?: any;
}

export interface TraceDrawerProps {
  traceData: {
    traceId: string;
    totalDurationMs: number;
    totalTokens: number;
    promptTokens: number;
    completionTokens: number;
    estimatedCostUsd: number;
    spans: TraceSpanData[];
  } | null;
  onClose: () => void;
}

export const TraceDrawer: React.FC<TraceDrawerProps> = ({ traceData, onClose }) => {
  if (!traceData) return null;

  return (
    <div className="absolute right-0 top-0 bottom-0 w-[480px] bg-slate-900 border-l border-slate-800 p-6 shadow-2xl flex flex-col z-50 overflow-y-auto text-slate-100">
      {/* 头部 */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-400" />
          <div>
            <h2 className="font-semibold text-base">调用链链路追踪 (Trace)</h2>
            <p className="text-[11px] font-mono text-slate-400">{traceData.traceId}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* 核心指标统计横幅 */}
      <div className="grid grid-cols-3 gap-2.5 my-5">
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>执行总耗时</span>
          </div>
          <div className="mt-1 text-base font-bold font-mono text-slate-100">
            {traceData.totalDurationMs} <span className="text-xs font-normal text-slate-400">ms</span>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>Token 总数</span>
          </div>
          <div className="mt-1 text-base font-bold font-mono text-slate-100">
            {traceData.totalTokens}
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs">
            <Coins className="h-3.5 w-3.5 text-cyan-400" />
            <span>预估成本</span>
          </div>
          <div className="mt-1 text-base font-bold font-mono text-emerald-400">
            ${traceData.estimatedCostUsd}
          </div>
        </div>
      </div>

      {/* 甘特图 / 调用链 Spans 树 */}
      <div className="space-y-3 flex-1 text-xs">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
          执行阶段与 Spans 调用链 (Gantt)
        </div>

        {traceData.spans.map((span) => {
          const percent = Math.min(
            100,
            Math.max(10, (span.duration_ms / (traceData.totalDurationMs || 1)) * 100)
          );

          return (
            <div
              key={span.span_id}
              className="rounded-lg bg-slate-950 border border-slate-800/80 p-3 space-y-2 hover:border-slate-700 transition"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {span.error ? (
                    <AlertCircle className="h-4 w-4 text-rose-400" />
                  ) : (
                    <CheckCircle className="h-4 w-4 text-emerald-400" />
                  )}
                  <span className="font-semibold text-slate-200">{span.name}</span>
                </div>
                <span className="font-mono text-slate-400">{span.duration_ms} ms</span>
              </div>

              {/* 耗时进度条 */}
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${span.error ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span className="rounded bg-slate-900 px-1.5 py-0.5 border border-slate-800 font-mono">
                  {span.span_type}
                </span>
                {span.total_tokens > 0 && (
                  <span className="font-mono text-slate-300">{span.total_tokens} tokens</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
