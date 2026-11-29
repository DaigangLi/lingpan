from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class VectorSearchResult(BaseModel):
    """标准向量检索结果统一数据载荷"""
    id: str
    score: float
    text: str
    metadata: Dict[str, Any] = Field(default_factory=dict)

class VectorRecord(BaseModel):
    """标准向量存入数据载荷"""
    id: str
    vector: List[float]
    text: str
    metadata: Dict[str, Any] = Field(default_factory=dict)

class BaseVectorStoreAdapter(ABC):
    """
    通用向量存储抽象适配基类 (SPI 规范)：
    统一定义 Qdrant、Milvus、pgvector 等各引擎必须实现的标准化接口
    """

    @abstractmethod
    async def create_collection_if_not_exists(self, collection_name: str, dimension: int = 1536, distance_metric: str = "Cosine") -> bool:
        """确保 Collection 存在，若不存在则创建"""
        pass

    @abstractmethod
    async def upsert(self, collection_name: str, records: List[VectorRecord]) -> bool:
        """批量插入或更新向量记录"""
        pass

    @abstractmethod
    async def search(
        self,
        collection_name: str,
        query_vector: List[float],
        top_k: int = 5,
        score_threshold: Optional[float] = None,
        filter_metadata: Optional[Dict[str, Any]] = None
    ) -> List[VectorSearchResult]:
        """执行 Top-K 向量相似度检索与元数据标量过滤"""
        pass

    @abstractmethod
    async def health_check(self) -> Dict[str, Any]:
        """连接健康检查与状态探测"""
        pass
