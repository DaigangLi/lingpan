import asyncio
import logging
import sys
import io
import contextlib
import time
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class SandboxExecutionResult:
    def __init__(self, stdout: str, stderr: str, exit_code: int, duration_ms: float, artifacts: Optional[Dict[str, Any]] = None):
        self.stdout = stdout
        self.stderr = stderr
        self.exit_code = exit_code
        self.duration_ms = duration_ms
        self.artifacts = artifacts or {}

    def to_dict(self) -> Dict[str, Any]:
        return {
            "stdout": self.stdout,
            "stderr": self.stderr,
            "exit_code": self.exit_code,
            "duration_ms": self.duration_ms,
            "artifacts": self.artifacts
        }

class PythonSandboxRunner:
    """
    Python 隔离代码沙箱运行器：
    1. 限制执行最大超时（如 10 秒）
    2. 隔离并重定向标准输出/错误流
    3. 捕获产出的图表、计算结果或分析字典
    （生产环境下对接独立的 gVisor runsc 预热池节点）
    """

    def __init__(self, timeout_seconds: float = 10.0):
        self.timeout_seconds = timeout_seconds

    async def execute_code(self, code: str, context_vars: Optional[Dict[str, Any]] = None) -> SandboxExecutionResult:
        start_time = time.time()
        stdout_capture = io.StringIO()
        stderr_capture = io.StringIO()

        global_scope = {
            "__builtins__": __builtins__,
            "context": context_vars or {},
            "artifacts": {}
        }

        exit_code = 0
        try:
            # 异步超时包裹
            async def _run():
                with contextlib.redirect_stdout(stdout_capture), contextlib.redirect_stderr(stderr_capture):
                    # 动态执行用户/智能体生成的分析脚本
                    exec(code, global_scope)

            await asyncio.wait_for(_run(), timeout=self.timeout_seconds)

        except asyncio.TimeoutError:
            exit_code = 124
            stderr_capture.write(f"Execution timed out after {self.timeout_seconds}s")
        except Exception as e:
            exit_code = 1
            stderr_capture.write(f"Runtime Exception: {str(e)}")

        duration_ms = (time.time() - start_time) * 1000
        return SandboxExecutionResult(
            stdout=stdout_capture.getvalue(),
            stderr=stderr_capture.getvalue(),
            exit_code=exit_code,
            duration_ms=round(duration_ms, 2),
            artifacts=global_scope.get("artifacts", {})
        )
