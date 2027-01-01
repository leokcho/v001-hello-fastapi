# FastAPI + Jinja2 + SQLite 초간단 게시판 가이드

실무 구조에 가깝게 **HTML 파일(Jinja2)을 분리**하고, 서버를 껐다 켜도 데이터가 유지되도록 **SQLite 데이터베이스**를 연동한 완성형 게시판 코드입니다. 별도 DB 서버 설치 없이 파이썬 내장 `sqlite3` 모듈을 사용합니다.

---

## 1. 폴더 및 파일 구조
프로젝트 폴더(`my-fastapi`) 안에 `templates` 폴더를 새로 만들고, 아래와 같이 총 3개의 파일을 배치합니다.

```text
my-fastapi/
├── main.py                # FastAPI 서버 및 SQLite DB 로직
├── board.db               # 서버 실행 시 자동 생성되는 SQLite DB 파일
└── templates/
    ├── index.html         # 메인 화면 (글 작성 + 목록)
    └── post.html          # 상세 화면 (본문 + 댓글 작성/목록)
```

---

## 2. HTML 템플릿 파일 작성

### `templates/index.html`
```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <title>FastAPI + SQLite 게시판</title>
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
    <h1><a href="/">📋 FastAPI + SQLite 게시판</a></h1>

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
                <span class="meta">[{{ post.comment_count }}]</span>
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
    <h1><a href="/">📋 FastAPI + SQLite 게시판</a></h1>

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
        <h4>댓글 ({{ comments|length }}개)</h4>
        {% for c in comments %}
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

## 3. 파이썬 백엔드 코드 (`main.py`)
`fastapi[standard]`를 설치하셨다면 `jinja2`가 이미 함께 설치되어 있습니다. 아래 코드로 `main.py`를 작성하세요.

```python
import sqlite3
from fastapi import FastAPI, Request, Form, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates

app = FastAPI(title="FastAPI + SQLite 게시판")
templates = Jinja2Templates(directory="templates")
DB_FILE = "board.db"


# DB 연결 헬퍼 함수 (조회 결과를 딕셔너리처럼 다루기 위해 Row 팩토리 지정)
def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")  # 외래키(게시글 삭제 시 댓글 연쇄 삭제) 활성화
    return conn


# 앱 시작 시 테이블이 없으면 자동 생성
def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS posts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                author TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                post_id INTEGER NOT NULL,
                author TEXT NOT NULL,
                content TEXT NOT NULL,
                FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE
            )
        """)


init_db()


# 1. 메인 화면 (게시글 목록 조회)
@app.get("/", response_class=HTMLResponse)
def index(request: Request):
    with get_db() as conn:
        posts = conn.execute("""
            SELECT p.*, COUNT(c.id) AS comment_count
            FROM posts p
            LEFT JOIN comments c ON p.id = c.post_id
            GROUP BY p.id
            ORDER BY p.id DESC
        """).fetchall()
    return templates.TemplateResponse(request, "index.html", {"posts": posts})


# 2. 게시글 등록
@app.post("/posts")
def create_post(
    title: str = Form(...),
    content: str = Form(...),
    author: str = Form("익명")
):
    clean_author = author.strip() or "익명"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO posts (title, content, author) VALUES (?, ?, ?)",
            (title, content, clean_author)
        )
    return RedirectResponse(url="/", status_code=303)


# 3. 게시글 상세 화면 (본문 + 댓글 조회)
@app.get("/posts/{post_id}", response_class=HTMLResponse)
def view_post(request: Request, post_id: int):
    with get_db() as conn:
        post = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
        if not post:
            raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다.")
        comments = conn.execute(
            "SELECT * FROM comments WHERE post_id = ? ORDER BY id ASC",
            (post_id,)
        ).fetchall()
    return templates.TemplateResponse(
        request, "post.html", {"post": post, "comments": comments}
    )


# 4. 게시글 삭제 (연결된 댓글도 자동 삭제됨)
@app.post("/posts/{post_id}/delete")
def delete_post(post_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM posts WHERE id = ?", (post_id,))
    return RedirectResponse(url="/", status_code=303)


# 5. 댓글 등록
@app.post("/posts/{post_id}/comments")
def create_comment(
    post_id: int,
    content: str = Form(...),
    author: str = Form("익명")
):
    clean_author = author.strip() or "익명"
    with get_db() as conn:
        post = conn.execute("SELECT id FROM posts WHERE id = ?", (post_id,)).fetchone()
        if not post:
            raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다.")
        conn.execute(
            "INSERT INTO comments (post_id, author, content) VALUES (?, ?, ?)",
            (post_id, clean_author, content)
        )
    return RedirectResponse(url=f"/posts/{post_id}", status_code=303)


# 6. 댓글 삭제
@app.post("/posts/{post_id}/comments/{comment_id}/delete")
def delete_comment(post_id: int, comment_id: int):
    with get_db() as conn:
        conn.execute(
            "DELETE FROM comments WHERE id = ? AND post_id = ?",
            (comment_id, post_id)
        )
    return RedirectResponse(url=f"/posts/{post_id}", status_code=303)
```

---

## 4. 실행 및 확인 포인트
1. `fastapi dev main.py`를 실행하면 폴더 안에 **`board.db`** 파일이 자동으로 생성됩니다.
2. 글을 몇 개 작성한 뒤 터미널에서 `Ctrl + C`로 서버를 완전히 껐다가 다시 켜서 접속해 보세요. 데이터가 그대로 남아 있습니다.
3. **Jinja2 템플릿 기능:** HTML 파일 안에서 `{{ post.title }}`처럼 중괄호를 쓰면 Jinja2가 특수문자 이스케이프(XSS 방어)를 자동으로 처리해 주므로 파이썬에서 일일이 `html.escape()`를 호출할 필요가 없어집니다.
