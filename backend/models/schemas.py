from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID


class ArticleBase(BaseModel):
    title: str
    url: str
    content: Optional[str] = None
    summary: Optional[str] = None
    source_type: str
    source_name: Optional[str] = None
    author: Optional[str] = None
    published_at: Optional[datetime] = None
    checksum: Optional[str] = None


class ArticleCreate(ArticleBase):
    metadata: dict = Field(default_factory=dict)


class Article(ArticleBase):
    id: UUID
    fetched_at: datetime
    status: str
    metadata: dict = Field(default_factory=dict)

    class Config:
        from_attributes = True


class ArticleEmbedding(BaseModel):
    id: UUID
    article_id: UUID
    content: str
    embedding: list[float]
    created_at: datetime
    metadata: dict = Field(default_factory=dict)

    class Config:
        from_attributes = True


class RssSource(BaseModel):
    id: UUID
    name: str
    url: str
    category: Optional[str] = None
    enabled: bool = True
    last_fetched_at: Optional[datetime] = None
    fetch_interval_hours: int = 4
    created_at: datetime

    class Config:
        from_attributes = True


class RssSourceCreate(BaseModel):
    name: str
    url: str
    category: Optional[str] = None
    fetch_interval_hours: int = 4


class StyleTemplate(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    style_prompt: str
    sample_article_ids: list[UUID] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TopicBase(BaseModel):
    title: str
    keywords: list[str] = Field(default_factory=list)
    target_audience: Optional[str] = None
    description: Optional[str] = None


class TopicCreate(TopicBase):
    pass


class Topic(TopicBase):
    id: UUID
    status: str
    style_template_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class Draft(BaseModel):
    id: UUID
    topic_id: UUID
    content: Optional[str] = None
    version: int = 1
    status: str
    referenced_article_ids: list[UUID] = Field(default_factory=list)
    generated_at: datetime
    edited_at: Optional[datetime] = None
    published_at: Optional[datetime] = None

    class Config:
        from_attributes = True
