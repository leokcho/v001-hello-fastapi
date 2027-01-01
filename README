# 최소 구성 React + Vite 프론트엔드 & FastAPI 연동 가이드

불필요한 예제 파일 없이 **필수 파일 4개만 직접 만들어서 React + Vite 프론트엔드를 세팅하고 FastAPI 게시판과 연결하는 전체 과정**입니다.
(`.venv`가 `backend` 폴더 아래에 있고, React 개발 서버를 **5180번 포트**로 실행하는 환경 기준입니다.)

---

## 1. 최종 폴더 구조
최상위 폴더(`my-board`) 아래에 `backend`와 최소 구성 `frontend`가 아래와 같이 배치됩니다.

```text
my-board/
├── backend/               # FastAPI + SQLAlchemy 백엔드
│   ├── .venv/             # 파이썬 가상환경 (backend 아래 위치)
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── main.py            # CORS에 5180 포트 허용 필요
│   └── board.db
└── frontend/              # 최소 구성 React 프론트엔드
    ├── package.json       # 자동 생성
    ├── index.html         # 직접 생성 (1)
    └── src/
        ├── main.jsx       # 직접 생성 (2)
        ├── App.jsx        # 직접 생성 (3)
        └── App.css        # 직접 생성 (4)
```

---

## 2. 백엔드 CORS 설정 확인 (`backend/main.py`)
React 포트를 `5180`으로 변경했으므로, `backend/main.py`의 `allow_origins` 목록에도 `5180`번 포트가 포함되어 있어야 브라우저에서 API 요청이 차단되지 않습니다.

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5180",
        "http://127.0.0.1:5180",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## 3. 프론트엔드 패키지 설치 (PowerShell)
최상위 폴더(`my-board`)에서 PowerShell을 열고 아래 명령어를 순서대로 입력합니다.

```powershell
# 1. frontend 및 src 폴더 생성 후 이동
mkdir frontend\src
cd frontend

# 2. 빈 package.json 생성 및 필수 패키지 4개 설치
npm init -y
npm install react react-dom
npm install -D vite @vitejs/plugin-react

# 3. ES 모듈 방식 활성화 및 dev 실행 스크립트 등록
npm pkg set type="module"
npm pkg set scripts.dev="vite"
```

---

## 4. 프론트엔드 필수 파일 4개 작성

### ① `frontend/index.html`
```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>FastAPI + React 게시판</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

### ② `frontend/src/main.jsx`
```jsx
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);
```

### ③ `frontend/src/App.jsx`
```jsx
import { useState, useEffect } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000/api";

function App() {
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);

  const [author, setAuthor] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [commentAuthor, setCommentAuthor] = useState("");
  const [commentContent, setCommentContent] = useState("");

  const fetchPosts = async () => {
    const res = await fetch(`${API_BASE}/posts`);
    const data = await res.json();
    setPosts(data);
  };

  const fetchPostDetail = async (postId) => {
    const res = await fetch(`${API_BASE}/posts/${postId}`);
    if (res.ok) {
      const data = await res.json();
      setSelectedPost(data);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    await fetch(`${API_BASE}/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: author || "익명",
        title,
        content,
      }),
    });
    setAuthor("");
    setTitle("");
    setContent("");
    fetchPosts();
  };

  const handleDeletePost = async (postId) => {
    await fetch(`${API_BASE}/posts/${postId}`, { method: "DELETE" });
    setSelectedPost(null);
    fetchPosts();
  };

  const handleCreateComment = async (e) => {
    e.preventDefault();
    await fetch(`${API_BASE}/posts/${selectedPost.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: commentAuthor || "익명",
        content: commentContent,
      }),
    });
    setCommentAuthor("");
    setCommentContent("");
    fetchPostDetail(selectedPost.id);
    fetchPosts();
  };

  const handleDeleteComment = async (commentId) => {
    await fetch(
      `${API_BASE}/posts/${selectedPost.id}/comments/${commentId}`,
      { method: "DELETE" }
    );
    fetchPostDetail(selectedPost.id);
    fetchPosts();
  };

  return (
    <div className="container">
      <h1
        className="header-title"
        onClick={() => {
          setSelectedPost(null);
          fetchPosts();
        }}
      >
        📋 FastAPI + React 게시판
      </h1>

      {selectedPost ? (
        <div>
          <div className="card">
            <div className="row-between">
              <h2 style={{ margin: 0 }}>{selectedPost.title}</h2>
              <button
                className="btn-danger"
                onClick={() => handleDeletePost(selectedPost.id)}
              >
                글 삭제
              </button>
            </div>
            <p className="meta">작성자: {selectedPost.author}</p>
            <hr />
            <p className="content-box">{selectedPost.content}</p>
          </div>

          <button
            className="btn-secondary"
            onClick={() => setSelectedPost(null)}
            style={{ marginBottom: "16px" }}
          >
            ← 목록으로 돌아가기
          </button>

          <div className="card">
            <h4>댓글 ({selectedPost.comments.length}개)</h4>
            {selectedPost.comments.length === 0 ? (
              <p className="meta">아직 댓글이 없습니다.</p>
            ) : (
              selectedPost.comments.map((c) => (
                <div key={c.id} className="comment-box">
                  <div>
                    <strong>{c.author}</strong>: {c.content}
                  </div>
                  <button
                    className="btn-danger"
                    onClick={() => handleDeleteComment(c.id)}
                  >
                    삭제
                  </button>
                </div>
              ))
            )}

            <form onSubmit={handleCreateComment} style={{ marginTop: "16px" }}>
              <input
                type="text"
                placeholder="작성자 (기본값: 익명)"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
              />
              <input
                type="text"
                placeholder="댓글 내용을 입력하세요"
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                required
              />
              <button type="submit">댓글 등록</button>
            </form>
          </div>
        </div>
      ) : (
        <div>
          <div className="card">
            <h3>새 글 작성</h3>
            <form onSubmit={handleCreatePost}>
              <input
                type="text"
                placeholder="작성자 (기본값: 익명)"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
              <input
                type="text"
                placeholder="제목을 입력하세요"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <textarea
                rows="4"
                placeholder="내용을 입력하세요"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
              <button type="submit">글 등록</button>
            </form>
          </div>

          <h3>게시글 목록 ({posts.length}개)</h3>
          {posts.length === 0 ? (
            <p>등록된 게시글이 없습니다. 첫 글을 작성해 보세요!</p>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="post-item">
                <div>
                  <span
                    className="post-title"
                    onClick={() => fetchPostDetail(post.id)}
                  >
                    {post.title}
                  </span>
                  <span className="meta"> [{post.comments.length}]</span>
                </div>
                <div className="meta">작성자: {post.author}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default App;
```

### ④ `frontend/src/App.css`
```css
.container {
  font-family: "Malgun Gothic", sans-serif;
  max-width: 720px;
  margin: 40px auto;
  padding: 0 20px;
  line-height: 1.6;
  color: #333;
}
.header-title {
  color: #009688;
  cursor: pointer;
}
.card {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  background: #fafafa;
}
input[type="text"],
textarea {
  width: 100%;
  padding: 8px;
  margin: 6px 0 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}
button {
  background: #009688;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
}
button:hover {
  background: #00796b;
}
.btn-secondary {
  background: #607d8b;
}
.btn-danger {
  background: #e53935;
  padding: 4px 10px;
  font-size: 12px;
}
.row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.post-item {
  border-bottom: 1px solid #eee;
  padding: 12px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.post-title {
  font-size: 18px;
  font-weight: bold;
  color: #222;
  cursor: pointer;
}
.post-title:hover {
  color: #009688;
}
.meta {
  font-size: 13px;
  color: #777;
}
.content-box {
  white-space: pre-line;
}
.comment-box {
  border-bottom: 1px solid #eee;
  padding: 8px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
```

---

## 5. 백엔드·프론트엔드 동시 실행 (PowerShell 2개 창)

1. **터미널 1 (FastAPI 백엔드 실행 — `my-board\backend` 위치에서 실행):**
   ```powershell
   cd backend
   .venv\Scripts\Activate.ps1
   fastapi dev main.py
   ```
2. **터미널 2 (React 프론트엔드 실행 — `my-board\frontend` 위치에서 5180 포트로 실행):**
   ```powershell
   cd frontend
   npm run dev -- --port 5180
   ```
   *(참고: `--port` 앞에 띄어쓰기 없이 붙여 써야 합니다.)*
3. 브라우저에서 **`http://localhost:5180`** 으로 접속해 글 작성, 상세 조회, 댓글 등록·삭제를 테스트합니다.
