'use client';

import React, { useState, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Play, Shield, Terminal, MessageSquare, Layers, UploadCloud, RefreshCw } from 'lucide-react';

import AgentNode, { AgentNodeData } from '@/components/canvas/AgentNode';
import ToolNode, { ToolNodeData } from '@/components/canvas/ToolNode';
import { PropertyDrawer } from '@/components/canvas/PropertyDrawer';
import { HITLApprovalCard, HITLCardProps } from '@/components/chat/HITLApprovalCard';
import { TraceDrawer, TraceSpanData } from '@/components/chat/TraceDrawer';

const initialNodes: Node[] = [
  {
    id: 'supervisor',
    type: 'agentNode',
    position: { x: 280, y: 40 },
    data: {
      id: 'supervisor',
      name: 'supervisor',
      role: '任务规划与调度总监',
      type: 'ReActAgent',
      modelRef: 'deepseek-v3',
      contextWindow: 65536,
      maxTokens: 4096,
      temperature: 0.2,
      systemPrompt: '你是企业协同总监，负责精准拆解复杂任务并调度领域智能体协作。',
      toolsCount: 0,
    },
  },
  {
    id: 'data_analyst',
    type: 'agentNode',
    position: { x: 80, y: 260 },
    data: {
      id: 'data_analyst',
      name: 'data_analyst',
      role: 'SQL 与数据分析专家',
      type: 'ReActAgent',
      modelRef: 'qwen-coder-plus',
      contextWindow: 32768,
      maxTokens: 2048,
      temperature: 0.1,
      systemPrompt: '你负责编写合规的高性能只读 SQL 进行多维异常排查与归因分析。',
      toolsCount: 2,
    },
  },
  {
    id: 'python_sandbox',
    type: 'agentNode',
    position: { x: 480, y: 260 },
    data: {
      id: 'python_sandbox',
      name: 'python_sandbox',
      role: '安全沙箱代码执行专家',
      type: 'ReActAgent',
      modelRef: 'deepseek-v3',
      contextWindow: 65536,
      maxTokens: 4096,
      temperature: 0.2,
      systemPrompt: '你在隔离沙箱中执行 Python 脚本，进行数据清洗与可视化图表生成。',
      toolsCount: 1,
    },
  },
  {
    id: 'mcp_sales_db',
    type: 'toolNode',
    position: { x: 80, y: 480 },
    data: {
      id: 'mcp_sales_db',
      name: 'MCP: Sales PostgreSQL',
      type: 'mcp',
      serverRef: 'http://mcp-postgres:8080',
      description: '挂载只读订单数据库，提供全量退换货与交易事实表查询能力',
    },
  },
  {
    id: 'sandbox_python_runner',
    type: 'toolNode',
    position: { x: 480, y: 480 },
    data: {
      id: 'sandbox_python_runner',
      name: 'Sandbox: Python 3.11',
      type: 'sandbox_python',
      serverRef: 'gVisor: warm_pool_runner',
      description: '提供隔离环境下的代码运行沙箱，限制内存512MB与单次10秒执行超时',
    },
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: 'supervisor', target: 'data_analyst', animated: true, label: '派发查数' },
  { id: 'e1-3', source: 'supervisor', target: 'python_sandbox', animated: true, label: '派发分析与制图' },
  { id: 'e2-t1', source: 'data_analyst', target: 'mcp_sales_db', animated: true, label: '挂载 MCP' },
  { id: 'e3-t2', source: 'python_sandbox', target: 'sandbox_python_runner', animated: true, label: '沙箱调用' },
];

export default function StudioPage() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [activeTab, setActiveTab] = useState<'canvas' | 'chat'>('canvas');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeTrace, setActiveTrace] = useState<any | null>(null);

  // 对话流状态
  const [chatMessages, setChatMessages] = useState<{ role: string; text: string; hitl?: any; trace?: any }[]>([
    { role: 'assistant', text: '你好！我是灵磐协同智能体平台，已就绪可执行多智能体深度任务。' },
  ]);
  const [inputVal, setInputVal] = useState('');
  const [running, setRunning] = useState(false);
  const [published, setPublished] = useState(false);

  // 审批决议回调 (同意 / 驳回)
  const handleApprovalDecision = async (approvalId: string, decision: 'approve' | 'reject') => {
    try {
      await fetch(`/api/runtime/approvals/${approvalId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, approver: 'security_manager' }),
      });
      setChatMessages((prev) =>
        prev.map((msg) => {
          if (msg.hitl && msg.hitl.approvalId === approvalId) {
            return {
              ...msg,
              hitl: { ...msg.hitl, status: decision === 'approve' ? 'approved' : 'rejected' },
            };
          }
          return msg;
        })
      );
    } catch (err) {
      console.error('Failed to submit approval:', err);
    }
  };

  // 注册自定义节点类型
  const nodeTypes = useMemo(() => ({ agentNode: AgentNode, toolNode: ToolNode }), []);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  // 选中节点打开属性面板
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const selectedNodeData = useMemo(() => {
    const node = nodes.find((n) => n.id === selectedNodeId);
    return node ? (node.data as unknown as AgentNodeData) : null;
  }, [nodes, selectedNodeId]);

  // 更新节点属性
  const handleUpdateNode = (updated: AgentNodeData) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === updated.id) {
          return {
            ...node,
            data: { ...updated },
          };
        }
        return node;
      })
    );
  };

  // 生成实时 Blueprint DSL
  const currentBlueprint = useMemo(() => {
    const agentConfigs = nodes.map((node) => {
      const d = node.data as unknown as AgentNodeData;
      return {
        name: d.name,
        role: d.role,
        type: d.type,
        model: {
          ref: d.modelRef,
          contextWindow: d.contextWindow,
          maxTokens: d.maxTokens,
          temperature: d.temperature,
        },
        systemPrompt: d.systemPrompt,
        tools: d.toolsCount ? [{ type: 'mcp', serverRef: 'mcp_sales_db' }] : [],
      };
    });

    return {
      apiVersion: 'lingpan/v1alpha1',
      kind: 'AgentBlueprint',
      metadata: {
        id: 'bp_sales_analyst',
        version: '1.2.0',
        workspaceId: 'ws_finance_01',
      },
      spec: {
        topology: 'multi_agent_hub',
        memory: {
          shortTerm: { provider: 'redis', maxTurns: 20 },
        },
        agents: agentConfigs,
        orchestration: {
          entryAgent: 'supervisor',
          maxRounds: 10,
        },
      },
    };
  }, [nodes]);

  // 发布蓝图到控制面 (lingpan-control)
  const handlePublish = async () => {
    try {
      const res = await fetch('/api/control/blueprints/bp_sales_analyst/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentBlueprint),
      });
      if (res.ok) {
        setPublished(true);
        setTimeout(() => setPublished(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 发送指令调试对话流
  const handleSend = async () => {
    if (!inputVal.trim() || running) return;
    const userMsg = inputVal;
    setInputVal('');
    setChatMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setRunning(true);

    try {
      const response = await fetch('/api/runtime/runtime/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: 'bp_sales_analyst',
          session_id: `sess_${Date.now()}`,
          user_input: userMsg,
          blueprint_override: currentBlueprint, // 支持以画布当前的实时配置直接调试
        }),
      });

      if (!response.body) return;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      setChatMessages((prev) => [...prev, { role: 'assistant', text: '' }]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.replace('data: ', ''));
              if (data.thought) {
                setChatMessages((prev) => {
                  const last = prev[prev.length - 1];
                  return [
                    ...prev.slice(0, -1),
                    { ...last, text: last.text + `\n💡 [${data.agent} 思考] ${data.thought}\n` },
                  ];
                });
              } else if (data.tool) {
                setChatMessages((prev) => {
                  const last = prev[prev.length - 1];
                  return [
                    ...prev.slice(0, -1),
                    { ...last, text: last.text + `\n🛠️ [调用工具] ${data.tool} (${data.type || 'mcp'})\n` },
                  ];
                });
              } else if (data.content) {
                setChatMessages((prev) => {
                  const last = prev[prev.length - 1];
                  return [...prev.slice(0, -1), { ...last, text: last.text + data.content }];
                });
              } else if (data.status === 'completed' && data.traceId) {
                // 收到 run_end 事件，关联 Trace 审计数据
                setChatMessages((prev) => {
                  const last = prev[prev.length - 1];
                  return [
                    ...prev.slice(0, -1),
                    {
                      ...last,
                      trace: {
                        traceId: data.traceId,
                        totalDurationMs: data.totalDurationMs,
                        totalTokens: data.totalTokens,
                        promptTokens: data.promptTokens,
                        completionTokens: data.completionTokens,
                        estimatedCostUsd: data.estimatedCostUsd,
                        spans: data.spans || [],
                      },
                    },
                  ];
                });
              }
            } catch (e) {
              // Ignore non-json
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-slate-900 text-slate-100">
      {/* 顶栏 Header */}
      <header className="flex h-14 items-center justify-between border-b border-slate-800 px-6 bg-slate-950">
        <div className="flex items-center gap-3">
          <Layers className="h-6 w-6 text-emerald-400" />
          <span className="font-bold tracking-wide text-lg">灵磐 (LingPan) Studio</span>
          <span className="rounded bg-emerald-950 border border-emerald-600/30 px-2 py-0.5 text-xs text-emerald-400">
            v1alpha1
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('canvas')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition ${
              activeTab === 'canvas' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            画布编排 (Studio Canvas)
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition ${
              activeTab === 'chat' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            流式调试台 (Live Chat)
          </button>
          <button
            onClick={handlePublish}
            className="flex items-center gap-1.5 ml-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-md text-sm font-medium transition"
          >
            <UploadCloud className="h-4 w-4" />
            {published ? '已发布至控制面!' : '发布蓝图'}
          </button>
        </div>
      </header>

      {/* 主体视图 */}
      <main className="flex-1 relative overflow-hidden">
        {activeTab === 'canvas' ? (
          <div className="h-full w-full relative">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              fitView
            >
              <Controls />
              <MiniMap />
              <Background color="#334155" gap={16} />
            </ReactFlow>

            {/* 节点配置抽屉 */}
            <PropertyDrawer
              nodeData={selectedNodeData}
              onClose={() => setSelectedNodeId(null)}
              onUpdate={handleUpdateNode}
            />
          </div>
        ) : (
          <div className="flex h-full flex-col max-w-4xl mx-auto p-6">
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
              {chatMessages.map((msg, i) => (
                <div key={i} className="space-y-2">
                  {msg.text && (
                    <div
                      className={`p-4 rounded-lg text-sm max-w-[85%] whitespace-pre-wrap leading-relaxed ${
                        msg.role === 'user'
                          ? 'ml-auto bg-emerald-600 text-white shadow-md'
                          : 'bg-slate-800 text-slate-200 border border-slate-700 shadow-sm'
                      }`}
                    >
                      {msg.text}
                      {msg.trace && (
                        <div className="mt-3 pt-2.5 border-t border-slate-700/80 flex items-center justify-between text-xs text-slate-400">
                          <span className="font-mono">
                            耗时: {msg.trace.totalDurationMs}ms · Tokens: {msg.trace.totalTokens}
                          </span>
                          <button
                            onClick={() => setActiveTrace(msg.trace)}
                            className="text-emerald-400 hover:text-emerald-300 font-medium underline underline-offset-4"
                          >
                            查看 Trace 链路详情 →
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  {msg.hitl && (
                    <div className="max-w-[85%]">
                      <HITLApprovalCard
                        approvalId={msg.hitl.approvalId}
                        agent={msg.hitl.agent}
                        tool={msg.hitl.tool}
                        arguments={msg.hitl.arguments}
                        requiredRoles={msg.hitl.requiredRoles}
                        status={msg.hitl.status}
                        onApprove={(id) => handleApprovalDecision(id, 'approve')}
                        onReject={(id) => handleApprovalDecision(id, 'reject')}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="向多智能体输入指令（例如：分析华东退换货异常原因）..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-md px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 shadow-inner"
              />
              <button
                onClick={handleSend}
                disabled={running}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-md text-sm font-medium transition disabled:opacity-50"
              >
                {running ? '协同中...' : '发送'}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* 全链路 Trace 审计抽屉 */}
      <TraceDrawer traceData={activeTrace} onClose={() => setActiveTrace(null)} />
    </div>
  );
}
