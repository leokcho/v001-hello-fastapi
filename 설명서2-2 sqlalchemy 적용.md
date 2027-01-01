# FastAPI + Jinja2 + SQLAlchemy 초간단 게시판 가이드

`sqlite3` 생 SQL 쿼리 대신 **SQLAlchemy ORM**을 사용하도록 구성한 전체 프로젝트 가이드입니다. 파이썬 클래스로 테이블을 정의하고 `Depends(get_db)`로 세션을 주입받는 FastAPI 표준 패턴을 적용했습니다.

---

## 1. 패키지 추가 설치
가상환경(`(.venv)`)이 활성화된 터미널에서 `sqlalchemy`를 설치합니다.

```powershell
pip install sqlalchemy
```

---

## 2. 폴더 및 파일 구조
기존 구조에서 DB 설정과 모델 정의를 분리한 `database.py`와 `models.py`를 추가해 역할을 명확히 나눕니다.

```text
my-fastapi/
├── main.py                # FastAPI 라우팅 및 컨트롤러 로직
├── database.py            # SQLAlchemy 엔진 및 DB 세션 설정
├── models.py              # Post, Comment 테이블 모델 정의
├── board.db               # 서버 실행 시 자동 생성되는 SQLite DB 파일
└── templates/
    ├── index.html         # 메인 화면 (글 작성 + 목록)
    └── post.html          # 상세 화면 (본문 + 댓글 작성/목록)
```

---

## 3. 백엔드 파이썬 파일 작성

### `database.py`
```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

SQLALCHEMY_DATABASE_URL = "sqlite:///./board.db"

# SQLite는 단일 스레드 제한이 있으므로 FastAPI에서 사용 시 check_same_thread=False 설정 필요
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


# 요청마다 DB 세션을 열고, 응답이 끝나면 자동으로 닫아주는 의존성 함수
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

### `models.py`
```python
from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    author = Column(String(50), nullable=False, default="익명")

    # 게시글 삭제 시 연결된 댓글도 함께 삭제되도록 cascade 설정
    comments = relationship(
        "Comment", back_populates="post", cascade="all, delete-orphan"
    )


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("posts.id"), nullable=False)
    author = Column(String(50), nullable=False, default="익명")
    content = Column(Text, nullable=False)

    post = relationship("Post", back_populates="comments")
```

### `main.py`
```python
from fastapi import FastAPI, Request, Form, HTTPException, Depends
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

import models
from database import engine, get_db

# 앱 시작 시 models.py에 정의된 테이블이 없으면 자동 생성
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="FastAPI + SQLAlchemy 게시판")
templates = Jinja2Templates(directory="templates")


# 1. 메인 화면 (게시글 목록 조회)
@app.get("/", response_class=HTMLResponse)
def index(request: Request, db: Session = Depends(get_db)):
    posts = db.query(models.Post).order_by(models.Post.id.desc()).all()
    return templates.TemplateResponse(request, "index.html", {"posts": posts})


# 2. 게시글 등록
@app.post("/posts")
def create_post(
    title: str = Form(...),
    content: str = Form(...),
    author: str = Form("익명"),
    db: Session = Depends(get_db)
):
    clean_author = author.strip() or "익명"
    new_post = models.Post(title=title, content=content, author=clean_author)
    db.add(new_post)
    db.commit()
    return RedirectResponse(url="/", status_code=303)


# 3. 게시글 상세 화면 (본문 + 댓글 조회)
@app.get("/posts/{post_id}", response_class=HTMLResponse)
def view_post(request: Request, post_id: int, db: Session = Depends(get_db)):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다.")
    return templates.TemplateResponse(request, "post.html", {"post": post})


# 4. 게시글 삭제
@app.post("/posts/{post_id}/delete")
def delete_post(post_id: int, db: Session = Depends(get_db)):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if post:
        db.delete(post)
        db.commit()
    return RedirectResponse(url="/", status_code=303)


# 5. 댓글 등록
@app.post("/posts/{post_id}/comments")
def create_comment(
    post_id: int,
    content: str = Form(...),
    author: str = Form("익명"),
    db: Session = Depends(get_db)
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다.")

    clean_author = author.strip() or "익명"
    new_comment = models.Comment(
        post_id=post_id, author=clean_author, content=content
    )
    db.add(new_comment)
    db.commit()
    return RedirectResponse(url=f"/posts/{post_id}", status_code=303)


# 6. 댓글 삭제
@app.post("/posts/{post_id}/comments/{comment_id}/delete")
def delete_comment(post_id: int, comment_id: int, db: Session = Depends(get_db)):
    comment = (
        db.query(models.Comment)
        .filter(models.Comment.id == comment_id, models.Comment.post_id == post_id)
        .first()
    )
    if comment:
        db.delete(comment)
        db.commit()
    return RedirectResponse(url=f"/posts/{post_id}", status_code=303)
```

---

## 4. HTML 템플릿 파일 작성 (`templates/`)
SQLAlchemy의 `relationship` 덕분에 `post.comments`로 바로 댓글 목록과 개수(`post.comments|length`)에 접근할 수 있어 코드가 훨씬 간결해집니다.

### `templates/index.html`
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>FastAPI + SQLAlchemy 게시판</title>
    <style>
        body { font-family: 'Malgun Gothic', sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #333; }
        h1 a { text-decoration: none; color: #009688; }
        .card { border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 16px; background: #fafafa; }
        input[type="text"], textarea { width: 100%; padding: 8px; margin: 6px 0 12px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
        button { background: #009688; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
        button:hover { background: #00796b; }
        .post-item { border-bottom: 1px solid #eee; padding: 12px 0; display: flex; justify-content: space-between; align-items: center; }
        .post-title { font-size: 18px; font-weight: bold; text-decoration: none; color: #222; }
        .post-title:hover { color: #009688; }
        .meta { font-size: 13px; color: #777; }
    </style>
</head>
<body>
    <h1><a href="/">📋 FastAPI + SQLAlchemy 게시판</a></h1>

    <div class="card">
        <h3>새 글 작성</h3>
        <form action="/posts" method="post">
            <input type="text" name="author" placeholder="작성자 (기본값: 익명)">
            <input type="text" name="title" placeholder="제목을 입력하세요" required>
            <textarea name="content" rows="4" placeholder="내용을 입력하세요" required></textarea>
            <button type="submit">글 등록</button>
        </form>
    </div>

    <h3>게시글 목록 ({{ posts|length }}개)</h3>
    <div>
        {% for post in posts %}
        <div class="post-item">
            <div>
                <a class="post-title" href="/posts/{{ post.id }}">{{ post.title }}</a>
                <span class="meta">[{{ post.comments|length }}]</span>
            </div>
            <div class="meta">작성자: {{ post.author }}</div>
        </div>
        {% else %}
        <p>등록된 게시글이 없습니다. 첫 글을 작성해 보세요!</p>
        {% endfor %}
    </div>
</body>
</html>
```

### `templates/post.html`
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>{{ post.title }} - FastAPI 게시판</title>
    <style>
        body { font-family: 'Malgun Gothic', sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #333; }
        h1 a { text-decoration: none; color: #009688; }
        .card { border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 16px; background: #fafafa; }
        input[type="text"] { width: 100%; padding: 8px; margin: 6px 0 12px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
        button { background: #009688; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
        button:hover { background: #00796b; }
        .btn-danger { background: #e53935; padding: 4px 10px; font-size: 12px; }
        .btn-danger:hover { background: #c62828; }
        .meta { font-size: 13px; color: #777; }
        .content-box { white-space: pre-line; }
        .comment-box { border-bottom: 1px solid #eee; padding: 8px 0; display: flex; justify-content: space-between; align-items: center; }
    </style>
</head>
<body>
    <h1><a href="/">📋 FastAPI + SQLAlchemy 게시판</a></h1>

    <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <h2 style="margin:0;">{{ post.title }}</h2>
            <form action="/posts/{{ post.id }}/delete" method="post" style="margin:0;">
                <button type="submit" class="btn-danger">글 삭제</button>
            </form>
        </div>
        <p class="meta">작성자: {{ post.author }}</p>
        <hr>
        <p class="content-box">{{ post.content }}</p>
    </div>

    <p><a href="/">← 목록으로 돌아가기</a></p>

    <div class="card">
        <h4>댓글 ({{ post.comments|length }}개)</h4>
        {% for c in post.comments %}
        <div class="comment-box">
            <div><strong>{{ c.author }}</strong>: {{ c.content }}</div>
            <form action="/posts/{{ post.id }}/comments/{{ c.id }}/delete" method="post" style="margin:0;">
                <button type="submit" class="btn-danger">삭제</button>
            </form>
        </div>
        {% else %}
        <p class="meta">아직 댓글이 없습니다.</p>
        {% endfor %}

        <form action="/posts/{{ post.id }}/comments" method="post" style="margin-top:16px;">
            <input type="text" name="author" placeholder="작성자 (기본값: 익명)">
            <input type="text" name="content" placeholder="댓글 내용을 입력하세요" required>
            <button type="submit">댓글 등록</button>
        </form>
    </div>
</body>
</html>
```

---

## 5. 핵심 학습 포인트
* **`Depends(get_db)` (의존성 주입):** API 함수가 호출될 때마다 DB 세션을 자동으로 열고, 함수가 끝나면 예외가 발생하더라도 `finally: db.close()`를 실행해 연결 누수를 막아줍니다.
* **`relationship` & `cascade`:** `Post` 객체만 조회해도 `post.comments`로 달린 댓글 리스트를 바로 꺼내 쓸 수 있고, 게시글을 삭제(`db.delete(post)`)하면 딸린 댓글까지 자동으로 지워집니다.
