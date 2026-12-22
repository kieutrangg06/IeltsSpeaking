"""Tạo dữ liệu mẫu cho hệ thống IELTS Speaking AI (dùng sqlite3 thuần)."""
import json
import uuid
from datetime import datetime, timedelta, timezone
import bcrypt
from database import get_db, init_db


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def run_seed():
    init_db()
    conn = get_db()
    cur = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()

    # 1. Tạo tài khoản Thí sinh mẫu (demo@example.com / Demo123456!)
    demo = cur.execute("SELECT * FROM users WHERE email = ?", ("demo@example.com",)).fetchone()
    if not demo:
        demo_id = str(uuid.uuid4())
        cur.execute(
            "INSERT INTO users (id, email, hashed_password, full_name, target_band, is_admin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (demo_id, "demo@example.com", hash_password("Demo123456!"), "Demo Candidate", 7.5, 0, now),
        )
        print("[Seed] Created demo user: demo@example.com")
    else:
        demo_id = demo["id"]

    # 2. Tạo tài khoản Admin mẫu (admin@example.com / Admin123456!)
    admin = cur.execute("SELECT * FROM users WHERE email = ?", ("admin@example.com",)).fetchone()
    if not admin:
        cur.execute(
            "INSERT INTO users (id, email, hashed_password, full_name, target_band, is_admin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), "admin@example.com", hash_password("Admin123456!"), "Quản trị viên Hệ thống", 8.5, 1, now),
        )
        print("[Seed] Created admin user: admin@example.com")

    # 3. Kiểm tra nếu đã có Topics thì bỏ qua
    if cur.execute("SELECT COUNT(*) FROM topics").fetchone()[0] > 0:
        conn.commit()
        conn.close()
        print("[Seed] Topics already exist. Done.")
        return

    # Part 1
    part1_data = [
        ("Work", [
            ("What do you do? Do you work or are you a student?", "State your occupation, company/field, main responsibilities."),
            ("What do you enjoy most about your current job?", "Mention creative freedom, supportive colleagues, problem-solving."),
            ("What are your responsibilities at work?", "List 2-3 daily tasks like collaborating with teammates or analyzing data."),
            ("Do you plan to continue doing this work in the future?", "Discuss career advancement or long-term industry vision."),
        ]),
        ("Study", [
            ("What is your major and why did you choose it?", "Explain the academic discipline, career prospects, and personal passion."),
            ("What do you find most challenging about your studies?", "Discuss complex technical concepts or time management."),
            ("Do you prefer studying alone or in a group?", "Contrast focus when solo vs brainstorming in groups."),
        ]),
        ("Accommodation", [
            ("Do you live in a house or an apartment?", "Describe location, floor layout, comfort, and natural lighting."),
            ("What is your favorite room in your home?", "Mention bedroom or balcony, aesthetic vibes, peace and relaxation."),
            ("Is there anything you would like to change about your home?", "Mention extra space, larger windows, or modern kitchen."),
        ]),
        ("Hometown", [
            ("Where is your hometown located?", "Give geographical location, population, and scenery."),
            ("What do you like most about your hometown?", "Highlight cuisine, scenic spots, friendly community."),
            ("Has your hometown changed much since you were a child?", "Mention infrastructure expansion, high-rises, and transportation."),
        ]),
        ("Weather", [
            ("What kind of weather do you enjoy the most?", "Talk about cool autumn or breezy spring and outdoor activities."),
            ("Does the weather ever affect your mood or daily routine?", "Explain how sunny days boost energy while rain promotes indoor reading."),
            ("Do you prefer hot or cold weather?", "Compare layering warm clothes vs sunny beach outings."),
        ]),
        ("Hobbies & Free Time", [
            ("What do you usually like to do in your spare time?", "Talk about reading, playing an instrument, jogging, or gaming."),
            ("Did you have the same hobbies when you were younger?", "Recall childhood pastimes vs adult hobbies."),
            ("Is it important for people to have leisure activities?", "Emphasize work-life balance and stress reduction."),
        ]),
        ("Technology", [
            ("What electronic device do you use the most often?", "Discuss smartphone or laptop utility for learning and communication."),
            ("Do you find it easy to adapt to new technological devices?", "Describe intuition with modern interfaces and willingness to learn."),
            ("How has technology changed the way people stay in touch?", "Contrast traditional letters with instant messaging and video calls."),
        ]),
    ]

    first_q_id = None
    for title, questions in part1_data:
        cur.execute("INSERT INTO topics (title, part) VALUES (?, ?)", (title, 1))
        topic_id = cur.lastrowid
        for q_text, ideas in questions:
            cur.execute(
                "INSERT INTO questions (topic_id, question_text, cue_card_points, sample_ideas) VALUES (?, ?, ?, ?)",
                (topic_id, q_text, None, ideas),
            )
            if first_q_id is None:
                first_q_id = cur.lastrowid

    # Part 2 & Part 3
    part2_and_3 = [
        (
            "A Useful Piece of Technology",
            "Describe a useful piece of technology you own.",
            ["What it is and when you bought it", "How frequently you use it", "What features make it convenient", "And explain why it is essential to your life"],
            "Mention laptop or noise-cancelling headphones and how it boosts productivity.",
            [
                ("How do you think artificial intelligence will transform higher education in the next decade?", "Discuss personalized tutoring, automated grading, and academic integrity."),
                ("Do elderly people face significant barriers when adopting digital technologies?", "Discuss complex interfaces, small fonts, and accessibility design."),
                ("Are individuals becoming excessively dependent on smart devices?", "Examine reduced attention spans and digital amnesia."),
            ],
        ),
        (
            "An Energetic Person You Know",
            "Describe an energetic person you know.",
            ["Who this person is and how you know them", "What activities they regularly engage in", "Why they possess so much vitality", "And explain how being around them influences you"],
            "Choose a friend or mentor; highlight their morning routine and positive mindset.",
            [
                ("Why do some people naturally seem to have much higher energy levels than others?", "Consider genetics, regular exercise, diet, and quality sleep."),
                ("How important is enthusiasm in leadership and management?", "Explain how inspiring leaders boost team morale."),
                ("Can maintaining a relentless high-energy lifestyle lead to burnout?", "Highlight chronic exhaustion and need for recovery."),
            ],
        ),
        (
            "A Memorable Holiday Destination",
            "Describe a place you visited on holiday that you would like to recommend.",
            ["Where this place is located", "Who you travelled with and when", "What unique attractions or activities you experienced", "And explain why you would strongly recommend it"],
            "Describe Hoi An or Sapa, highlighting scenery and local cuisine.",
            [
                ("What environmental impacts does mass tourism generate on fragile natural destinations?", "Discuss waste accumulation and over-tourism."),
                ("How does domestic travel benefit the economic vitality of rural communities?", "Explain revenue for local homestays and craftsmen."),
                ("Do you believe virtual reality tours could ever replace physical travel?", "Argue VR cannot replicate sensory immersion and authentic food."),
            ],
        ),
        (
            "A Difficult Skill You Mastered",
            "Describe a difficult skill that you learned successfully.",
            ["What skill it was and when you started learning it", "How you learned it and who helped you", "What obstacles you encountered during the process", "And explain how you felt once you mastered it"],
            "Mention public speaking or programming; emphasize perseverance.",
            [
                ("Is it true that children acquire complex skills much more effortlessly than adults?", "Discuss neuroplasticity and fearlessness of making mistakes."),
                ("Which skill will be most crucial for the future workforce in an AI-driven economy?", "Emphasize adaptive learning and creative problem-solving."),
                ("Why do many individuals abandon new learning endeavors after a few weeks?", "Explain unrealistic expectations and lack of accountability."),
            ],
        ),
        (
            "An Environmental Project You Support",
            "Describe an environmental initiative or project you know about.",
            ["What the project aims to accomplish", "How you learned about this initiative", "What specific actions volunteers or organizations take", "And explain why this project is valuable for the community"],
            "Mention reforestation, plastic clean-up, or renewable energy campaigns.",
            [
                ("Should environmental protection be primarily the responsibility of governments or individuals?", "Advocate for both legislative policies and personal habits."),
                ("How can schools effectively instill environmental stewardship in young students?", "Suggest recycling competitions and nature expeditions."),
                ("Are consumer boycotts against polluting corporations effective in driving corporate sustainability?", "Analyze economic pressure on brand reputation."),
            ],
        ),
    ]

    for title, task, points, cue_ideas, p3_list in part2_and_3:
        cur.execute("INSERT INTO topics (title, part) VALUES (?, ?)", (title, 2))
        p2_topic_id = cur.lastrowid
        cue_text = f"{task}\n\nYou should say:\n" + "\n".join(f"- {pt}" for pt in points)
        cur.execute(
            "INSERT INTO questions (topic_id, question_text, cue_card_points, sample_ideas) VALUES (?, ?, ?, ?)",
            (p2_topic_id, cue_text, json.dumps(points, ensure_ascii=False), cue_ideas),
        )

        cur.execute("INSERT INTO topics (title, part) VALUES (?, ?)", (f"Discussion: {title}", 3))
        p3_topic_id = cur.lastrowid
        for q_text, ideas in p3_list:
            cur.execute(
                "INSERT INTO questions (topic_id, question_text, cue_card_points, sample_ideas) VALUES (?, ?, ?, ?)",
                (p3_topic_id, q_text, None, ideas),
            )

    # 4. Tạo 3 bài thi mẫu cho demo user
    if first_q_id:
        samples = [
            (6, 6.0, 6.0, 5.5, 6.5, "I am working as a programmer. It is quite interesting but sometimes difficult with deadline.",
             [{"original": "difficult with deadline", "corrected": "challenging to meet tight deadlines", "explanation": "Dùng tính từ 'challenging' và cụm collocation chuẩn xác hơn."}]),
            (4, 6.5, 6.5, 6.5, 6.5, "I really enjoy my daily job because it give me opportunities to learn advanced frameworks.",
             [{"original": "it give me", "corrected": "it gives me", "explanation": "Chia ngôi thứ ba số ít 'gives'."}]),
            (1, 7.0, 7.0, 7.0, 7.0, "Currently, I am serving as a junior software engineer at an emerging tech company in Hanoi.", []),
        ]
        model_ans = "As a junior software engineer, my day-to-day work centers around designing resilient web systems and collaborating with multidisciplinary product teams."
        for days_ago, ov, fc, lr, gra, trans, corr in samples:
            fb = {
                "overall_band": ov,
                "criteria_scores": {"fluency_and_coherence": fc, "lexical_resource": lr, "grammatical_accuracy": gra},
                "grammar_corrections": corr,
                "vocabulary_enhancements": [
                    {"original_word": "quite interesting", "recommended_upgrade": "deeply stimulating", "usage_example": "The role has proven to be deeply stimulating."}
                ],
                "model_answer": model_ans,
            }
            created_at = (datetime.now(timezone.utc) - timedelta(days=days_ago)).isoformat()
            cur.execute(
                """INSERT INTO submissions
                (id, user_id, question_id, audio_path, transcript, overall_band, fluency_score, lexical_score, grammar_score, feedback_json, model_answer, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (str(uuid.uuid4()), demo_id, first_q_id, "/uploads/demo_sample.webm", trans, ov, fc, lr, gra, json.dumps(fb, ensure_ascii=False), model_ans, created_at),
            )

    conn.commit()
    conn.close()
    print("[Seed] Database populated successfully!")


if __name__ == "__main__":
    run_seed()
