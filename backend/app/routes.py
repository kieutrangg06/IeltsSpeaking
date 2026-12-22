import json # Dùng để chuyển đổi qua lại giữa chuỗi JSON (SQLite) và dict/list trong Python
import os
import uuid # tạo chuỗi ID ngẫu nhiên duy nhất
from datetime import datetime, timedelta, timezone # thời gian hiện tại theo chuẩn UTC và cộng thêm phút (timedelta) để tính thời điểm hết hạn của token JWT
from typing import Optional # Khai báo kiểu dữ liệu "có thể có hoặc None"
import bcrypt
import jwt # tạo (jwt.encode) và giải mã/kiểm tra (jwt.decode) thẻ phiên đăng nhập JWT.
from dotenv import load_dotenv 
# APIRouter: Gom nhóm các API lại để gắn vào main.py.
# Body: Đọc dữ liệu JSON từ thân request (khi Frontend gửi form đăng nhập, sửa hồ sơ, thêm câu hỏi...).
# Depends: Cơ chế chạy hàm kiểm tra tự động trước khi vào API (ví dụ tự kiểm tra đăng nhập get_current_user, kiểm tra Admin get_admin_user).
# File, UploadFile: Nhận file ghi âm người dùng upload lên.
# Form: Nhận dữ liệu dạng FormData đi kèm với file upload (như question_id, client_transcript).
# Query: Đọc tham số trên URL sau dấu ? (như ?part=1).
from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.security import OAuth2PasswordBearer # trích xuất chuỗi Token nằm sau chữ Bearer trong Header Authorization của request.

from app.ai_service import evaluate_speaking, transcribe_audio
from app.database import BACKEND_DIR, get_db

load_dotenv(os.path.join(BACKEND_DIR, ".env"))

JWT_SECRET = os.getenv("JWT_SECRET_KEY", "ielts-speaking-secret-key")
JWT_ALGO = os.getenv("JWT_ALGORITHM", "HS256")
TOKEN_EXPIRE_MIN = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
UPLOAD_DIR = os.path.join(BACKEND_DIR, "uploads")

# Tạo bộ đọc token từ Header; 
# auto_error=False để nếu thiếu token thì tự mình trả câu thông báo tiếng Việt "Chưa đăng nhập" 
# thay vì lỗi mặc định tiếng Anh của FastAPI.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


# --- BẢO MẬT & PHÂN QUYỀN ---
def hash_password(password: str) -> str:
    # Chuyển mật khẩu sang dạng bytes (encode("utf-8")), 
    # tạo muối ngẫu nhiên độ phức tạp 12 vòng (bcrypt.gensalt(rounds=12)), 
    # băm mật khẩu rồi đổi lại thành chuỗi chữ (decode("utf-8")) để lưu vào DB.
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


# Kiểm tra mật khẩu người dùng nhập vào có khớp với chuỗi hash trong DB không
def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


# Tạo thẻ phiên JWT (ký bằng HS256, thời hạn 24 giờ) chứa ID người dùng
def create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRE_MIN)
    return jwt.encode({"sub": user_id, "exp": expire}, JWT_SECRET, algorithm=JWT_ALGO)


# Chuyển 1 dòng dữ liệu sqlite3.Row thành dict User (ẩn cột hashed_password)
def row_to_user(row) -> dict:
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "target_band": float(row["target_band"]),
        "is_admin": bool(row["is_admin"]),
        "created_at": row["created_at"],
    }


# Dependency giải mã JWT từ Header Authorization để xác định user đang đăng nhập
def get_current_user(token: Optional[str] = Depends(oauth2_scheme)) -> dict:
    if not token:
        raise HTTPException(status_code=401, detail="Chưa đăng nhập")
    conn = get_db()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload.get("sub")
    except Exception:
        conn.close()
        raise HTTPException(status_code=401, detail="Token không hợp lệ hoặc đã hết hạn")

    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài khoản")
    return row_to_user(user)


# Dependency kiểm tra quyền Quản trị viên (nếu is_admin == False sẽ chặn lỗi 403)
def get_admin_user(user: dict = Depends(get_current_user)) -> dict:
    if not user["is_admin"]:
        raise HTTPException(status_code=403, detail="Chỉ Quản trị viên (Admin) mới có quyền truy cập")
    return user


router = APIRouter()


# --- 1. ĐĂNG KÝ & ĐĂNG NHẬP ---
@router.post("/auth/register", status_code=201)
# API Đăng ký: kiểm tra email trùng, băm mật khẩu, lưu vào bảng users và trả về JWT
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

    # ID ngẫu nhiên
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


@router.post("/auth/login")
# API Đăng nhập: xác thực email/mật khẩu, trả về access_token JWT và thông tin user
def login(data: dict = Body(...)):
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    if not user or not verify_password(password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Sai email hoặc mật khẩu")
    return {"access_token": create_token(user["id"]), "token_type": "bearer", "user": row_to_user(user)}


@router.get("/auth/me")
# API lấy thông tin tài khoản hiện đang đăng nhập dựa vào token
def get_me(user: dict = Depends(get_current_user)):
    return user


# --- 2. NGÂN HÀNG CHỦ ĐỀ & CÂU HỎI ---
@router.get("/questions/topics")
# API lấy danh sách chủ đề IELTS (có thể lọc theo Part 1, 2 hoặc 3)
def get_topics(part: Optional[int] = Query(None, ge=1, le=3)):
    conn = get_db()
    if part is not None:
        rows = conn.execute("SELECT * FROM topics WHERE part = ? ORDER BY id ASC", (part,)).fetchall()
    else:
        rows = conn.execute("SELECT * FROM topics ORDER BY id ASC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.get("/questions")
# API lấy danh sách câu hỏi (hỗ trợ lọc theo part, topic_id và từ khóa search)
def get_questions(part: Optional[int] = None, topic_id: Optional[int] = None, search: Optional[str] = None):
    sql = """
        SELECT q.*, t.title AS topic_title, t.part AS topic_part
        FROM questions q JOIN topics t ON q.topic_id = t.id WHERE 1=1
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
    # Trả về danh sách câu hỏi đã format đẹp
    return [
        {
            "id": r["id"],
            "topic_id": r["topic_id"],
            "question_text": r["question_text"],
            # Chuyển mảng JSON lưu trong SQLite thành list Python để trả về cho Frontend
            "cue_card_points": json.loads(r["cue_card_points"]) if r["cue_card_points"] else None,
            "sample_ideas": r["sample_ideas"],
            "topic": {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]},
        }
        for r in rows
    ]


@router.get("/questions/{question_id}")
# API lấy chi tiết 1 câu hỏi theo ID kèm dàn ý Cue-card và gợi ý
def get_question_detail(question_id: int):
    conn = get_db()
    r = conn.execute(
        "SELECT q.*, t.title AS topic_title, t.part AS topic_part FROM questions q JOIN topics t ON q.topic_id = t.id WHERE q.id = ?",
        (question_id,),
    ).fetchone()
    conn.close()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi")
    return {
        "id": r["id"],
        "topic_id": r["topic_id"],
        "question_text": r["question_text"],
        "cue_card_points": json.loads(r["cue_card_points"]) if r["cue_card_points"] else None,
        "sample_ideas": r["sample_ideas"],
        "topic": {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]},
    }


# --- 3. NỘP BÀI THU ÂM & CHẤM ĐIỂM AI ---
# Khai báo API POST tại đường dẫn /api/v1/practice/submit, trả mã 201 (Created) khi tạo bài nộp thành công
@router.post("/practice/submit", status_code=201)
# Định nghĩa hàm bất đồng bộ (async) để xử lý upload file và chờ Gemini AI trả kết quả mà không làm đơ server
async def submit_speaking(
    question_id: int = Form(...),                        # Lấy ID câu hỏi từ FormData (bắt buộc phải có)
    audio_file: UploadFile = File(...),                  # Lấy file ghi âm người dùng upload lên (bắt buộc)
    client_transcript: Optional[str] = Form(""),         # Lấy chữ do trình duyệt nhận diện sẵn (không bắt buộc, mặc định rỗng)
    user: dict = Depends(get_current_user),              # Tự động kiểm tra JWT token -> lấy thông tin thí sinh đang đăng nhập
):
    conn = get_db()                                    

    q = conn.execute(
        "SELECT q.*, t.title AS topic_title, t.part AS topic_part FROM questions q JOIN topics t ON q.topic_id = t.id WHERE q.id = ?",
        (question_id,),
    ).fetchone()                                       

    if not q:                                         
        conn.close()                                
        raise HTTPException(status_code=404, detail="Câu hỏi không tồn tại") 

    os.makedirs(UPLOAD_DIR, exist_ok=True)             
    ext = os.path.splitext(audio_file.filename or "")[1] or ".webm"  # Lấy đuôi file gốc (ví dụ .webm, .mp3), mặc định .webm
    filename = f"{uuid.uuid4()}{ext}"                 
    save_path = os.path.join(UPLOAD_DIR, filename)      

    content = await audio_file.read()                    # Đọc toàn bộ dữ liệu nhị phân (bytes) của file ghi âm
    if len(content) > 25 * 1024 * 1024:               
        conn.close()                                  
        raise HTTPException(status_code=413, detail="File ghi âm vượt quá 25MB") 

    with open(save_path, "wb") as f:                     # Mở file mới ở chế độ ghi nhị phân ("wb" = write binary)
        f.write(content)                                 # Ghi toàn bộ nội dung âm thanh vào thư mục uploads/

    # Bước 1 AI: Chuyển giọng nói thành văn bản (ưu tiên chữ từ trình duyệt, nếu không có thì gửi audio cho Gemini nghe)
    transcript = await transcribe_audio(save_path, q["question_text"], q["topic_part"], client_transcript or "")
    # Bước 2 AI: Gửi câu hỏi + bài nói dạng chữ cho Gemini chấm điểm và nhận xét (trả về dict)
    eval_res = await evaluate_speaking(q["question_text"], transcript)

    sub_id = str(uuid.uuid4())                           # Tạo ID ngẫu nhiên duy nhất cho bài nộp mới
    now = datetime.now(timezone.utc).isoformat()         # Lấy ngày giờ hiện tại chuẩn UTC (dạng chuỗi ISO để lưu SQLite)
    scores = eval_res["criteria_scores"]                 # Lấy nhóm 3 điểm thành phần (FC, LR, GRA) từ kết quả AI trả về

    conn.execute(
        """INSERT INTO submissions
        (id, user_id, question_id, audio_path, transcript, overall_band, fluency_score, lexical_score, grammar_score, feedback_json, model_answer, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            sub_id,                                    
            user["id"],                                
            question_id,                           
            f"/uploads/{filename}",                    
            transcript,                            
            eval_res["overall_band"],              
            scores["fluency_and_coherence"],           
            scores["lexical_resource"],                 
            scores["grammatical_accuracy"],             
            json.dumps(eval_res, ensure_ascii=False),    # Ép cả cục nhận xét dict thành chuỗi JSON (giữ nguyên tiếng Việt) lưu vào feedback_json
            eval_res["model_answer"],                    # Bài trả lời mẫu Band 8.0+ do AI viết lại
            now,                                         
        ),
    )
    conn.commit()                                      
    conn.close()                                         
    
    return {
        "id": sub_id,
        "user_id": user["id"],
        "question_id": question_id,
        "audio_path": f"/uploads/{filename}",
        "transcript": transcript,
        "overall_band": eval_res["overall_band"],
        "fluency_score": scores["fluency_and_coherence"],
        "lexical_score": scores["lexical_resource"],
        "grammar_score": scores["grammatical_accuracy"],
        "feedback_json": eval_res,                       # Trả thẳng dạng dict/JSON để Frontend hiển thị ngay không cần parse lại
        "model_answer": eval_res["model_answer"],
        "created_at": now,
        "question": {                                    # Kèm thông tin câu hỏi và chủ đề để trang kết quả hiển thị luôn
            "id": q["id"],
            "topic_id": q["topic_id"],
            "question_text": q["question_text"],
            "topic": {"id": q["topic_id"], "title": q["topic_title"], "part": q["topic_part"]},
        },
    }

# --- 4. LỊCH SỬ & THỐNG KÊ ---
def _format_submission(r) -> dict:
    return {
        "id": r["id"],
        "user_id": r["user_id"],
        "question_id": r["question_id"],
        "audio_path": r["audio_path"],
        "transcript": r["transcript"],
        "overall_band": float(r["overall_band"]),
        "fluency_score": float(r["fluency_score"]),
        "lexical_score": float(r["lexical_score"]),
        "grammar_score": float(r["grammar_score"]),
        "feedback_json": json.loads(r["feedback_json"]),
        "model_answer": r["model_answer"],
        "created_at": r["created_at"],
        "question": {
            "id": r["question_id"],
            "topic_id": r["topic_id"],
            "question_text": r["question_text"],
            "topic": {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]},
        },
    }


@router.get("/history/submissions")
# API lấy danh sách lịch sử các bài đã nộp của chính thí sinh đang đăng nhập
def get_submissions(limit: int = 50, offset: int = 0, user: dict = Depends(get_current_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT s.*, q.question_text, q.topic_id, t.title AS topic_title, t.part AS topic_part
           FROM submissions s
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT ? OFFSET ?""",
        (user["id"], limit, offset),
    ).fetchall()
    conn.close()
    return [_format_submission(r) for r in rows]


@router.get("/history/submissions/{sub_id}")
# API lấy chi tiết kết quả 1 bài thi cụ thể (chỉ chủ nhân bài thi mới xem được)
def get_submission_detail(sub_id: str, user: dict = Depends(get_current_user)):
    conn = get_db()
    r = conn.execute(
        """SELECT s.*, q.question_text, q.topic_id, t.title AS topic_title, t.part AS topic_part
           FROM submissions s
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           WHERE s.id = ? AND s.user_id = ?""",
        (sub_id, user["id"]),
    ).fetchone()
    conn.close()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài nộp")
    return _format_submission(r)


# Khai báo API GET tại đường dẫn /api/v1/history/stats dùng cho trang Dashboard
@router.get("/history/stats")
# API tính tổng bài, điểm trung bình/cao nhất và mảng tiến độ vẽ biểu đồ Dashboard
def get_stats(user: dict = Depends(get_current_user)): 
    conn = get_db()                                     

    # Lấy toàn bộ bài nộp của user hiện tại, JOIN bảng questions và topics để lấy nội dung câu hỏi & Part
    # Sắp xếp ORDER BY s.created_at ASC (từ bài cũ nhất đến mới nhất) để vẽ biểu đồ tiến độ theo đúng thứ tự thời gian
    rows = conn.execute(
        """SELECT s.*, q.question_text, t.part AS topic_part
           FROM submissions s
           JOIN questions q ON s.question_id = q.id
           JOIN topics t ON q.topic_id = t.id
           WHERE s.user_id = ? ORDER BY s.created_at ASC""",
        (user["id"],),                                   
    ).fetchall()                                         # Lấy tất cả các dòng kết quả dưới dạng danh sách (list)
    conn.close()                                       

    if not rows:                                        
        return {"total_practices": 0, "average_band": 0.0, "best_band": 0.0, "current_band": 0.0, "target_band": user["target_band"], "progress_chart": []}

    bands = [float(r["overall_band"]) for r in rows]     # Gom toàn bộ điểm Overall của từng bài thành 1 mảng số thực để tính toán

    # Tạo mảng dữ liệu từng điểm (mốc) cho biểu đồ tiến độ ở Frontend
    chart = [
        {
            "date": r["created_at"][:10],                # Cắt lấy 10 ký tự đầu của ngày tạo (ví dụ "2026-12-22")
            "submission_id": r["id"],                  
            # Nếu câu hỏi dài hơn 35 ký tự thì cắt còn 35 ký tự + "..." cho gọn trên biểu đồ, ngược lại giữ nguyên
            "question_text": r["question_text"][:35] + "..." if len(r["question_text"]) > 35 else r["question_text"],
            "part": r["topic_part"],                    
            "overall_band": float(r["overall_band"]),   
            "fluency_score": float(r["fluency_score"]), 
            "lexical_score": float(r["lexical_score"]), 
            "grammar_score": float(r["grammar_score"]), 
        }
        for r in rows                                   
    ]

    # Trả kết quả JSON thống kê tổng hợp về cho trang Dashboard hiển thị
    return {
        "total_practices": len(rows),                  
        "average_band": round(sum(bands) / len(bands), 1),  # Điểm trung bình cộng, làm tròn 1 chữ số thập phân
        "best_band": max(bands),                     
        "current_band": bands[-1],                       # Điểm bài gần nhất (phần tử cuối cùng [-1] vì đã sắp xếp ASC)
        "target_band": user["target_band"],             
        "progress_chart": chart,                         # Mảng dữ liệu để Frontend vẽ biểu đồ đường tiến độ
    }


# --- 5. HỒ SƠ CÁ NHÂN ---
@router.get("/profile")
# API xem thông tin hồ sơ cá nhân của user hiện tại
def get_profile(user: dict = Depends(get_current_user)):
    return user


@router.put("/profile")
# API cập nhật họ tên và mục tiêu Band điểm (target_band) vào bảng users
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
@router.get("/admin/stats")
# API Admin: đếm tổng user, topic, question, submission và điểm trung bình toàn hệ thống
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


@router.get("/admin/users")
# API Admin: lấy danh sách toàn bộ tài khoản kèm số lượng bài đã nộp
def admin_users(admin: dict = Depends(get_admin_user)):
    conn = get_db()
    rows = conn.execute(
        "SELECT u.*, COUNT(s.id) AS total_submissions FROM users u LEFT JOIN submissions s ON u.id = s.user_id GROUP BY u.id ORDER BY u.created_at DESC"
    ).fetchall()
    conn.close()
    return [{**row_to_user(r), "total_submissions": r["total_submissions"]} for r in rows]


@router.get("/admin/submissions")
# API Admin: lấy 100 bài nộp gần nhất toàn trường kèm audio để giám sát
def admin_submissions(admin: dict = Depends(get_admin_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT s.*, u.full_name AS user_name, u.email AS user_email, q.question_text, t.part
           FROM submissions s JOIN users u ON s.user_id = u.id JOIN questions q ON s.question_id = q.id JOIN topics t ON q.topic_id = t.id
           ORDER BY s.created_at DESC LIMIT 100"""
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.post("/admin/topics", status_code=201)
# API Admin: thêm mới một chủ đề (Topic) vào SQLite
def admin_create_topic(data: dict = Body(...), admin: dict = Depends(get_admin_user)):
    conn = get_db()
    cur = conn.execute("INSERT INTO topics (title, part) VALUES (?, ?)", (data["title"].strip(), int(data["part"])))
    conn.commit()
    topic = dict(conn.execute("SELECT * FROM topics WHERE id = ?", (cur.lastrowid,)).fetchone())
    conn.close()
    return topic


@router.put("/admin/topics/{topic_id}")
# API Admin: cập nhật tên hoặc Part của một chủ đề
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


@router.delete("/admin/topics/{topic_id}", status_code=204)
# API Admin: xóa chủ đề (các câu hỏi liên quan tự xóa theo nhờ CASCADE)
def admin_delete_topic(topic_id: int, admin: dict = Depends(get_admin_user)):
    conn = get_db()
    conn.execute("DELETE FROM topics WHERE id = ?", (topic_id,))
    conn.commit()
    conn.close()
    return None


@router.post("/admin/questions", status_code=201)
# API Admin: thêm câu hỏi mới vào ngân hàng đề thi
def admin_create_question(data: dict = Body(...), admin: dict = Depends(get_admin_user)):
    cue = json.dumps(data["cue_card_points"], ensure_ascii=False) if data.get("cue_card_points") else None
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO questions (topic_id, question_text, cue_card_points, sample_ideas) VALUES (?, ?, ?, ?)",
        (int(data["topic_id"]), data["question_text"].strip(), cue, data.get("sample_ideas")),
    )
    conn.commit()
    r = conn.execute(
        "SELECT q.*, t.title AS topic_title, t.part AS topic_part FROM questions q JOIN topics t ON q.topic_id = t.id WHERE q.id = ?",
        (cur.lastrowid,),
    ).fetchone()
    conn.close()
    return {
        "id": r["id"], "topic_id": r["topic_id"], "question_text": r["question_text"],
        "cue_card_points": json.loads(r["cue_card_points"]) if r["cue_card_points"] else None,
        "sample_ideas": r["sample_ideas"],
        "topic": {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]},
    }


@router.put("/admin/questions/{question_id}")
# API Admin: chỉnh sửa nội dung câu hỏi, Cue-card hoặc gợi ý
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
    conn.execute("UPDATE questions SET topic_id = ?, question_text = ?, cue_card_points = ?, sample_ideas = ? WHERE id = ?", (topic_id, q_text, cue, ideas, question_id))
    conn.commit()
    r = conn.execute(
        "SELECT q.*, t.title AS topic_title, t.part AS topic_part FROM questions q JOIN topics t ON q.topic_id = t.id WHERE q.id = ?",
        (question_id,),
    ).fetchone()
    conn.close()
    return {
        "id": r["id"], "topic_id": r["topic_id"], "question_text": r["question_text"],
        "cue_card_points": json.loads(r["cue_card_points"]) if r["cue_card_points"] else None,
        "sample_ideas": r["sample_ideas"],
        "topic": {"id": r["topic_id"], "title": r["topic_title"], "part": r["topic_part"]},
    }


@router.delete("/admin/questions/{question_id}", status_code=204)
# API Admin: xóa câu hỏi khỏi ngân hàng đề thi
def admin_delete_question(question_id: int, admin: dict = Depends(get_admin_user)):
    conn = get_db()
    conn.execute("DELETE FROM questions WHERE id = ?", (question_id,))
    conn.commit()
    conn.close()
    return None
