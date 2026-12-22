import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional
import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import Body, Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordBearer
from fastapi.staticfiles import StaticFiles

from ai_service import evaluate_speaking, transcribe_audio
from database import BASE_DIR, get_db, init_db

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET_KEY", "ielts-speaking-secret-key")
JWT_ALGO = os.getenv("JWT_ALGORITHM", "HS256")
TOKEN_EXPIRE_MIN = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
STATIC_DIR = os.path.join(BASE_DIR, "static")

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(STATIC_DIR, exist_ok=True)
init_db()

app = FastAPI(title="IELTS Speaking AI (Simple Edition)", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


# --- HÀM HỖ TRỢ BẢO MẬT ---
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRE_MIN)
    return jwt.encode({"sub": user_id, "exp": expire}, JWT_SECRET, algorithm=JWT_ALGO)


def row_to_user(row) -> dict:
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "target_band": float(row["target_band"]),
        "is_admin": bool(row["is_admin"]),
        "created_at": row["created_at"],
    }


def get_current_user(token: Optional[str] = Depends(oauth2_scheme)) -> dict:
    if not token:
        raise HTTPException(status_code=401, detail="Chưa đăng nhập")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(status_code=401, detail="Token không hợp lệ hoặc đã hết hạn")

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài khoản")
    return row_to_user(user)


def get_admin_user(user: dict = Depends(get_current_user)) -> dict:
    if not user["is_admin"]:
        raise HTTPException(status_code=403, detail="Chỉ Quản trị viên (Admin) mới có quyền truy cập")
    return user


# --- TRANG CHỦ WEB ---
@app.get("/")
def serve_home():
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/health")
def health():
    return {"status": "healthy"}


# --- 1. ĐĂNG KÝ & ĐĂNG NHẬP ---
@app.post("/api/v1/auth/register")
def register(data: dict = Body(...)):
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    full_name = (data.get("full_name") or "").strip()
    if not email or len(password) < 6 or not full_name:
        raise HTTPException(status_code=400, detail="Vui lòng nhập đầy đủ email, họ tên và mật khẩu >= 6 ký tự")

    conn = get_db()
    if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Email này đã được đăng ký")

    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    conn.execute(
        "INSERT INTO users (id, email, hashed_password, full_name, target_band, is_admin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (user_id, email, hash_password(password), full_name, 6.5, 0, now),
    )
    conn.commit()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return {"access_token": create_token(user_id), "token_type": "bearer", "user": row_to_user(user)}


@app.post("/api/v1/auth/login")
def login(data: dict = Body(...)):
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    if not user or not verify_password(password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Sai email hoặc mật khẩu")
    return {"access_token": create_token(user["id"]), "token_type": "bearer", "user": row_to_user(user)}


@app.get("/api/v1/auth/me")
def get_me(user: dict = Depends(get_current_user)):
    return user


# --- 2. NGÂN HÀNG CHỦ ĐỀ & CÂU HỎI ---
@app.get("/api/v1/questions/topics")
def get_topics(part: Optional[int] = Query(None, ge=1, le=3)):
    conn = get_db()
    if part is not None:
        rows = conn.execute("SELECT * FROM topics WHERE part = ? ORDER BY id ASC", (part,)).fetchall()
    else:
        rows = conn.execute("SELECT * FROM topics ORDER BY id ASC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.get("/api/v1/questions")
def get_questions(part: Optional[int] = None, topic_id: Optional[int] = None, search: Optional[str] = None):
    sql = """
        SELECT q.*, t.title AS topic_title, t.part AS topic_part
        FROM questions q
        JOIN topics t ON q.topic_id = t.id
        WHERE 1=1
    """
    params = []
    if part is not None:
        sql += " AND t.part = ?"
        params.append(part)
    if topic_id is not None:
        sql += " AND q.topic_id = ?"
        params.append(topic_id)
    if search:
        sql += " AND q.question_text LIKE ?"
        params.append(f"%{search.strip()}%")
    sql += " ORDER BY q.id ASC"

    conn = get_db()
    rows = conn.execute(sql, params).fetchall()
    conn.close()

    result = []
    for r in rows:
        item = dict(r)
        item["cue_card_points"] = json.loads(r["cue_card_points"]) if r["cue_card_points"] else None
        item["topic"] = {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]}
        result.append(item)
    return result


@app.get("/api/v1/questions/{question_id}")
def get_question_detail(question_id: int):
    conn = get_db()
    r = conn.execute(
        "SELECT q.*, t.title AS topic_title, t.part AS topic_part FROM questions q JOIN topics t ON q.topic_id = t.id WHERE q.id = ?",
        (question_id,),
    ).fetchone()
    conn.close()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi")
    item = dict(r)
    item["cue_card_points"] = json.loads(r["cue_card_points"]) if r["cue_card_points"] else None
    item["topic"] = {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]}
    return item


# --- 3. NỘP BÀI THU ÂM & CHẤM ĐIỂM AI ---
@app.post("/api/v1/practice/submit")
async def submit_speaking(
    question_id: int = Form(...),
    audio_file: UploadFile = File(...),
    client_transcript: Optional[str] = Form(""),
    user: dict = Depends(get_current_user),
):
    conn = get_db()
    q = conn.execute(
        "SELECT q.*, t.part AS topic_part FROM questions q JOIN topics t ON q.topic_id = t.id WHERE q.id = ?",
        (question_id,),
    ).fetchone()
    if not q:
        conn.close()
        raise HTTPException(status_code=404, detail="Câu hỏi không tồn tại")

    # Lưu file ghi âm (giới hạn 25MB)
    ext = os.path.splitext(audio_file.filename or "")[1] or ".webm"
    filename = f"{uuid.uuid4()}{ext}"
    save_path = os.path.join(UPLOAD_DIR, filename)
    content = await audio_file.read()
    if len(content) > 25 * 1024 * 1024:
        conn.close()
        raise HTTPException(status_code=413, detail="File ghi âm vượt quá 25MB")
    with open(save_path, "wb") as f:
        f.write(content)

    # Bước 1: Speech-to-Text -> Bước 2: Chấm điểm AI
    transcript = await transcribe_audio(save_path, q["question_text"], q["topic_part"], client_transcript or "")
    eval_res = await evaluate_speaking(q["question_text"], transcript)

    sub_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    scores = eval_res["criteria_scores"]
    conn.execute(
        """INSERT INTO submissions
        (id, user_id, question_id, audio_path, transcript, overall_band, fluency_score, lexical_score, grammar_score, feedback_json, model_answer, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            sub_id, user["id"], question_id, f"/uploads/{filename}", transcript,
            eval_res["overall_band"], scores["fluency_and_coherence"], scores["lexical_resource"],
            scores["grammatical_accuracy"], json.dumps(eval_res, ensure_ascii=False),
            eval_res["model_answer"], now,
        ),
    )
    conn.commit()
    conn.close()
    return {"id": sub_id, "overall_band": eval_res["overall_band"], "transcript": transcript, "feedback_json": eval_res}


# --- 4. LỊCH SỬ & THỐNG KÊ ---
@app.get("/api/v1/history/submissions")
def get_submissions(user: dict = Depends(get_current_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT s.*, q.question_text, t.title AS topic_title, t.part AS topic_part
           FROM submissions s
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           WHERE s.user_id = ?
           ORDER BY s.created_at DESC""",
        (user["id"],),
    ).fetchall()
    conn.close()
    res = []
    for r in rows:
        item = dict(r)
        item["feedback_json"] = json.loads(r["feedback_json"])
        res.append(item)
    return res


@app.get("/api/v1/history/submissions/{sub_id}")
def get_submission_detail(sub_id: str, user: dict = Depends(get_current_user)):
    conn = get_db()
    r = conn.execute(
        """SELECT s.*, q.question_text, t.title AS topic_title, t.part AS topic_part
           FROM submissions s
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           WHERE s.id = ? AND s.user_id = ?""",
        (sub_id, user["id"]),
    ).fetchone()
    conn.close()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài nộp")
    item = dict(r)
    item["feedback_json"] = json.loads(r["feedback_json"])
    return item


@app.get("/api/v1/history/stats")
def get_stats(user: dict = Depends(get_current_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT s.*, q.question_text, t.part AS topic_part
           FROM submissions s
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           WHERE s.user_id = ?
           ORDER BY s.created_at ASC""",
        (user["id"],),
    ).fetchall()
    conn.close()

    if not rows:
        return {"total_practices": 0, "average_band": 0.0, "best_band": 0.0, "current_band": 0.0, "target_band": user["target_band"], "progress_chart": []}

    bands = [float(r["overall_band"]) for r in rows]
    chart = [
        {
            "date": r["created_at"][:10],
            "overall_band": float(r["overall_band"]),
            "fluency_score": float(r["fluency_score"]),
            "lexical_score": float(r["lexical_score"]),
            "grammar_score": float(r["grammar_score"]),
            "part": r["topic_part"],
        }
        for r in rows
    ]
    return {
        "total_practices": len(rows),
        "average_band": round(sum(bands) / len(bands), 1),
        "best_band": max(bands),
        "current_band": bands[-1],
        "target_band": user["target_band"],
        "progress_chart": chart,
    }


# --- 5. HỒ SƠ CÁ NHÂN ---
@app.get("/api/v1/profile")
def get_profile(user: dict = Depends(get_current_user)):
    return user


@app.put("/api/v1/profile")
def update_profile(data: dict = Body(...), user: dict = Depends(get_current_user)):
    full_name = (data.get("full_name") or user["full_name"]).strip()
    target_band = float(data.get("target_band", user["target_band"]))
    conn = get_db()
    conn.execute("UPDATE users SET full_name = ?, target_band = ? WHERE id = ?", (full_name, target_band, user["id"]))
    conn.commit()
    updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
    conn.close()
    return row_to_user(updated)


# --- 6. QUẢN TRỊ ADMIN ---
@app.get("/api/v1/admin/stats")
def admin_stats(admin: dict = Depends(get_admin_user)):
    conn = get_db()
    total_users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    total_topics = conn.execute("SELECT COUNT(*) FROM topics").fetchone()[0]
    total_questions = conn.execute("SELECT COUNT(*) FROM questions").fetchone()[0]
    total_submissions = conn.execute("SELECT COUNT(*) FROM submissions").fetchone()[0]
    avg = conn.execute("SELECT AVG(overall_band) FROM submissions").fetchone()[0] or 0.0
    conn.close()
    return {
        "total_users": total_users,
        "total_topics": total_topics,
        "total_questions": total_questions,
        "total_submissions": total_submissions,
        "average_system_band": round(float(avg), 1),
    }


@app.get("/api/v1/admin/users")
def admin_users(admin: dict = Depends(get_admin_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT u.*, COUNT(s.id) AS total_submissions
           FROM users u LEFT JOIN submissions s ON u.id = s.user_id
           GROUP BY u.id ORDER BY u.created_at DESC"""
    ).fetchall()
    conn.close()
    return [
        {**row_to_user(r), "total_submissions": r["total_submissions"]}
        for r in rows
    ]


@app.get("/api/v1/admin/submissions")
def admin_submissions(admin: dict = Depends(get_admin_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT s.*, u.full_name AS user_name, u.email AS user_email, q.question_text, t.part
           FROM submissions s
           JOIN users u ON s.user_id = u.id
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           ORDER BY s.created_at DESC LIMIT 100"""
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/v1/admin/topics")
def admin_create_topic(data: dict = Body(...), admin: dict = Depends(get_admin_user)):
    conn = get_db()
    cur = conn.execute("INSERT INTO topics (title, part) VALUES (?, ?)", (data["title"].strip(), int(data["part"])))
    conn.commit()
    topic = dict(conn.execute("SELECT * FROM topics WHERE id = ?", (cur.lastrowid,)).fetchone())
    conn.close()
    return topic


@app.put("/api/v1/admin/topics/{topic_id}")
def admin_update_topic(topic_id: int, data: dict = Body(...), admin: dict = Depends(get_admin_user)):
    conn = get_db()
    cur = conn.execute("SELECT * FROM topics WHERE id = ?", (topic_id,)).fetchone()
    if not cur:
        conn.close()
        raise HTTPException(status_code=404, detail="Không tìm thấy chủ đề")
    title = (data.get("title") or cur["title"]).strip()
    part = int(data.get("part", cur["part"]))
    conn.execute("UPDATE topics SET title = ?, part = ? WHERE id = ?", (title, part, topic_id))
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM topics WHERE id = ?", (topic_id,)).fetchone())
    conn.close()
    return updated


@app.delete("/api/v1/admin/topics/{topic_id}")
def admin_delete_topic(topic_id: int, admin: dict = Depends(get_admin_user)):
    conn = get_db()
    conn.execute("DELETE FROM topics WHERE id = ?", (topic_id,))
    conn.commit()
    conn.close()
    return {"deleted": True}


@app.post("/api/v1/admin/questions")
def admin_create_question(data: dict = Body(...), admin: dict = Depends(get_admin_user)):
    cue = json.dumps(data["cue_card_points"], ensure_ascii=False) if data.get("cue_card_points") else None
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO questions (topic_id, question_text, cue_card_points, sample_ideas) VALUES (?, ?, ?, ?)",
        (int(data["topic_id"]), data["question_text"].strip(), cue, data.get("sample_ideas")),
    )
    conn.commit()
    q = dict(conn.execute("SELECT * FROM questions WHERE id = ?", (cur.lastrowid,)).fetchone())
    conn.close()
    return q


@app.put("/api/v1/admin/questions/{question_id}")
def admin_update_question(question_id: int, data: dict = Body(...), admin: dict = Depends(get_admin_user)):
    conn = get_db()
    cur = conn.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone()
    if not cur:
        conn.close()
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi")
    topic_id = int(data.get("topic_id", cur["topic_id"]))
    q_text = (data.get("question_text") or cur["question_text"]).strip()
    cue = json.dumps(data["cue_card_points"], ensure_ascii=False) if "cue_card_points" in data and data["cue_card_points"] is not None else cur["cue_card_points"]
    ideas = data.get("sample_ideas", cur["sample_ideas"])
    conn.execute(
        "UPDATE questions SET topic_id = ?, question_text = ?, cue_card_points = ?, sample_ideas = ? WHERE id = ?",
        (topic_id, q_text, cue, ideas, question_id),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone())
    conn.close()
    return updated


@app.delete("/api/v1/admin/questions/{question_id}")
def admin_delete_question(question_id: int, admin: dict = Depends(get_admin_user)):
    conn = get_db()
    conn.execute("DELETE FROM questions WHERE id = ?", (question_id,))
    conn.commit()
    conn.close()
    return {"deleted": True}
