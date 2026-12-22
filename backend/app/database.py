# Quản lý kết nối SQLite thuần và khởi tạo 4 bảng dữ liệu chính
import os
import sqlite3

# Đường dẫn tới thư mục backend/ và file cơ sở dữ liệu ielts_ai.db
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BACKEND_DIR, "ielts_ai.db")


def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)  # Cho phép nhiều request dùng chung kết nối
    conn.row_factory = sqlite3.Row               # Đọc dữ liệu theo tên cột (giống dict)
    conn.execute("PRAGMA journal_mode = WAL;")   # Bật chế độ WAL giúp đọc/ghi song song mượt hơn
    conn.execute("PRAGMA foreign_keys = ON;")    # Bật ràng buộc khóa ngoại (CASCADE DELETE)
    return conn


def init_db():
    conn = get_db()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            target_band REAL NOT NULL DEFAULT 6.5,
            is_admin INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS topics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            part INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic_id INTEGER NOT NULL,
            question_text TEXT NOT NULL,
            cue_card_points TEXT,
            sample_ideas TEXT,
            FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS submissions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            question_id INTEGER NOT NULL,
            audio_path TEXT NOT NULL,
            transcript TEXT NOT NULL,
            overall_band REAL NOT NULL,
            fluency_score REAL NOT NULL,
            lexical_score REAL NOT NULL,
            grammar_score REAL NOT NULL,
            feedback_json TEXT NOT NULL,
            model_answer TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        );
        """
    )
    conn.commit() # Lưu 4 bảng xuống file ielts_ai.db
    conn.close()
