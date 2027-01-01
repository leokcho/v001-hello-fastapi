from pydantic import BaseModel


# 댓글 스키마
class CommentCreate(BaseModel):
    author: str = "익명"
    content: str


class CommentResponse(BaseModel):
    id: int
    post_id: int
    author: str
    content: str

    class Config:
        from_attributes = True  # SQLAlchemy 모델을 Pydantic으로 자동 변환


# 게시글 스키마
class PostCreate(BaseModel):
    title: str
    content: str
    author: str = "익명"


class PostResponse(BaseModel):
    id: int
    title: str
    content: str
    author: str
    comments: list[CommentResponse] = []

    class Config:
        from_attributes = True
