# 게시글 작성 과정의 Frontend ↔ Backend 매핑 가이드

게시글 작성을 누른 순간부터 화면에 새 글이 뜨기까지의 전체 흐름은 **사용자가 접속한 React(5180 포트)가 입력값을 JSON으로 포장해 던지면, FastAPI(8000 포트)가 URL과 데이터 형식을 대조해 받아 DB에 저장하는 5단계 과정**으로 이루어집니다.

---

## 1. 한눈에 보는 전체 흐름

```text
[0. 사용자 접속] http://localhost:5180 (React 화면)
       │
       ▼
[1. React 입력] ──▶ [2. React fetch 전송] ──▶ [3. FastAPI 수신/검증] ──▶ [4. SQLite 저장] ──▶ [5. React 목록 재조회]
  state에 저장        POST :8000/api/posts      @app.post("/api/posts")      db.commit()          GET :8000/api/posts
                      JSON 문자열 변환           schemas.PostCreate 매핑
```

---

## 2. 단계별 코드 대조 (Frontend ↔ Backend 매핑)

### ① 프론트엔드: 사용자 입력 수집 (`App.tsx` — `localhost:5180`)
사용자가 `http://localhost:5180` 화면의 입력창에 글자를 칠 때마다 `onChange` 이벤트가 실행되어 React의 상태(`state`) 변수에 실시간으로 값이 저장됩니다. 상태 변수에는 `<string>` 타입이 붙어 있어, 문자열이 아닌 값이 들어가면 TypeScript가 컴파일 단계에서 잡아냅니다.

```tsx
// App.tsx
const [author, setAuthor] = useState<string>("");
const [title, setTitle] = useState<string>("");
const [content, setContent] = useState<string>("");

// 입력창과 state 연결 (e는 ChangeEvent 타입으로 추론됨)
<input value={title} onChange={(e) => setTitle(e.target.value)} />
```

### ② 프론트엔드: 백엔드(8000번 포트)로 JSON 전송 (`App.tsx`)
**글 등록** 버튼을 누르면 `handleCreatePost` 함수가 실행되어 `fetch`로 FastAPI 서버(`localhost:8000`)에 요청을 보냅니다. 폼 이벤트(`e`)는 `FormEvent<HTMLFormElement>` 타입으로 선언되어 있습니다.

```tsx
// App.tsx
const API_BASE = "http://localhost:8000/api";

const handleCreatePost = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
  e.preventDefault(); // 브라우저 기본 새로고침 방지
  await fetch(`${API_BASE}/posts`, {                   // 최종 요청 URL: http://localhost:8000/api/posts
    method: "POST",                                    // [매핑 1] HTTP 메서드
    headers: { "Content-Type": "application/json" },   // [매핑 2] 데이터 타입 명시
    body: JSON.stringify({                             // [매핑 3] 실제 데이터(JSON)
      author: author || "익명",
      title,
      content,
    }),
  });
  // ...
```

### ③ 백엔드: 요청 수신 및 자동 매핑 (`main.py` & `schemas.py` — `localhost:8000`)
FastAPI는 프론트엔드가 보낸 요청의 **3가지 요소**를 보고 실행할 함수와 변수를 자동으로 짝지어 줍니다.

1. **주소 + 메서드 매핑 (`URL` + `POST`):**
   * 프론트엔드: `POST` 방식으로 `localhost:8000/api/posts` 호출
   * 백엔드(`main.py`): `@app.post("/api/posts")` 데코레이터가 붙은 `create_post` 함수를 찾아 실행합니다.
2. **JSON 데이터 매핑 (`body` ↔ `PostCreate`):**
   * 프론트엔드 `JSON.stringify`가 보낸 키 이름(`author`, `title`, `content`)과 백엔드 `schemas.py`의 변수 이름이 일치하면 Pydantic이 자동으로 파이썬 객체로 변환합니다.

```python
# schemas.py (데이터 검문소)
class PostCreate(BaseModel):
    title: str           # 프론트의 title과 매핑
    content: str         # 프론트의 content와 매핑
    author: str = "익명" # 프론트의 author와 매핑

# main.py (요청 처리기)
@app.post("/api/posts", response_model=schemas.PostResponse, status_code=201)
def create_post(post: schemas.PostCreate, db: Session = Depends(get_db)):
    # 위 post 변수 안에 프론트가 보낸 값이 이미 들어있음
```

### ④ 백엔드: DB 저장 및 응답 반환 (`main.py` & `models.py`)
검증을 통과한 데이터를 SQLAlchemy 모델(`models.Post`)에 담아 SQLite 파일(`board.db`)에 영구 저장합니다.

```python
    new_post = models.Post(
        title=post.title, content=post.content, author=clean_author
    )
    db.add(new_post)      # DB 저장 대기열에 추가
    db.commit()           # board.db 파일에 실제 INSERT SQL 실행 및 저장
    db.refresh(new_post)  # DB가 자동 부여한 새 id(예: 1번)를 다시 읽어옴
    return new_post       # 저장된 결과를 다시 JSON으로 변환해 프론트에 응답(201 Created)
```

### ⑤ 프론트엔드: 입력창 초기화 및 화면 갱신 (`App.tsx`)
`await fetch(...)`가 백엔드의 `201` 응답을 받고 끝나면 다음 줄이 실행됩니다.

```tsx
    setAuthor("");   // 입력창 비우기
    setTitle("");
    setContent("");
    fetchPosts();    // GET http://localhost:8000/api/posts 를 다시 호출해 새 목록 렌더링
```

---

## 3. 한눈에 보는 프론트-백엔드 매핑 표

| 구분 | 프론트엔드 (`App.tsx` — `5180` 포트) | 백엔드 (`main.py` / `schemas.py` — `8000` 포트) | 역할 |
| :--- | :--- | :--- | :--- |
| **요청 주소** | `fetch("http://localhost:8000/api/posts")` | `@app.post("/api/posts")` | 어느 API를 실행할지 결정 |
| **전송 방식** | `method: "POST"` | `@app.post(...)` | 조회(`GET`)가 아닌 새 데이터 생성임을 명시 |
| **보내는 데이터** | `body: JSON.stringify({ title, content, author })` | `post: schemas.PostCreate` | 필드명(`title` 등)과 자료형(`str`)이 1:1 매핑 |
| **돌려받는 데이터** | `Post` 인터페이스 타입으로 응답을 받은 뒤 `fetchPosts()` 실행 | `return new_post` (`response_model=PostResponse`) | DB에 저장된 최종 객체(생성된 `id` 포함) 반환 |

---

## 4. 직접 눈으로 확인하는 팁
1. 브라우저에서 **`http://localhost:5180`** 에 접속한 뒤 **`F12` 키(개발자 도구)**를 누르고 상단 **`Network(네트워크)`** 탭을 엽니다.
2. 글을 작성하고 **글 등록** 버튼을 누르면 목록에 **`posts`**라는 항목이 뜹니다.
3. 그 항목을 클릭해 **`Payload(페이로드)`** 탭을 보면 프론트엔드(`5180`)가 보낸 JSON을, **`Response(응답)`** 탭을 보면 백엔드(`8000`)가 `id`를 붙여서 돌려준 JSON을 실시간으로 직접 확인하실 수 있습니다.
