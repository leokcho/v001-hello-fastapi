import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import "./App.css";

// FastAPI 서버 주소 (backend/main.py의 라우트는 모두 /api 접두사를 가짐)
const API_BASE = "http://localhost:8000/api";

// backend/schemas.py의 CommentResponse와 대응
interface Comment {
  id: number;
  post_id: number;
  author: string;
  content: string;
}

// backend/schemas.py의 PostResponse와 대응
interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  comments: Comment[];
}

function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const [author, setAuthor] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [content, setContent] = useState<string>("");

  const [commentAuthor, setCommentAuthor] = useState<string>("");
  const [commentContent, setCommentContent] = useState<string>("");

  const fetchPosts = async (): Promise<void> => {
    const res = await fetch(`${API_BASE}/posts`);
    const data: Post[] = await res.json();
    setPosts(data);
  };

  const fetchPostDetail = async (postId: number): Promise<void> => {
    const res = await fetch(`${API_BASE}/posts/${postId}`);
    if (res.ok) {
      const data: Post = await res.json();
      setSelectedPost(data);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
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

  const handleDeletePost = async (postId: number): Promise<void> => {
    await fetch(`${API_BASE}/posts/${postId}`, { method: "DELETE" });
    setSelectedPost(null);
    fetchPosts();
  };

  const handleCreateComment = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!selectedPost) return;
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

  const handleDeleteComment = async (commentId: number): Promise<void> => {
    if (!selectedPost) return;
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
            ← 목록으로 돌아가기 (back)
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
            <h3>새 글 작성(display test) </h3>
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
                rows={4}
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
