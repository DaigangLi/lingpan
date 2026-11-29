import logging
from typing import Dict, Any, Optional
from app.engine.memory.vector_base import BaseVectorStoreAdapter
from app.engine.memory.qdrant_adapter import QdrantAdapter
from app.engine.memory.milvus_adapter import MilvusAdapter
from app.core.config import settings

logger = logging.getLogger(__name__)

class VectorStoreFactory:
    """
    向量存储工厂与统一注册中心：
    默认实现注册为 Qdrant，支持通过蓝图配置或环境变量动态无缝热替换为 Milvus
    """

    _registry: Dict[str, BaseVectorStoreAdapter] = {}

    @classmethod
    def get_adapter(cls, engine_type: Optional[str] = None) -> BaseVectorStoreAdapter:
        """
        获取向量库实例：
        1. 优先使用传入的指定类型 (来自 Blueprint DSL: spec.memory.longTerm.vectorDb)
        2. 其次读取系统全局默认配置 (VECTOR_DB_TYPE 环境变量)
        3. 默认兜底为 "qdrant"
        """
        selected_engine = (engine_type or getattr(settings, "VECTOR_DB_TYPE", "qdrant")).lower()

        if selected_engine in cls._registry:
            return cls._registry[selected_engine]

        logger.info(f"Instantiating vector store adapter for engine: '{selected_engine}'")

        if selected_engine == "milvus":
            adapter = MilvusAdapter(
                host=getattr(settings, "MILvus_HOST", getattr(settings, "MILVUS_HOST", "milvus")),
                port=getattr(settings, "MILVUS_PORT", 19530)
            )
        elif selected_engine == "qdrant":
            adapter = QdrantAdapter(
                host=getattr(settings, "QDRANT_HOST", "qdrant"),
                port=getattr(settings, "QDRANT_PORT", 6333)
            )
        else:
            logger.warning(f"Unknown vector engine '{selected_engine}', falling back to default 'qdrant'")
            adapter = QdrantAdapter(
                host=getattr(settings, "QDRANT_HOST", "qdrant"),
                port=getattr(settings, "QDRANT_PORT", 6333)
            )

        cls._registry[selected_engine] = adapter
        return adapter
