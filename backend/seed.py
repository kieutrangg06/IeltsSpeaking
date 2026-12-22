"""Database seed script for IELTS Speaking AI.
Inserts demo account, topics, questions for Part 1, 2, 3, and demo submissions.
"""
import uuid
from datetime import datetime, timedelta, timezone
from app.core import security
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.models.user import User
from app.models.topic import Topic
from app.models.question import Question
from app.models.submission import Submission


def run_seed():
    print("Ensuring database tables exist...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # 1. Create Demo Candidate (Student) User
        demo_user = db.query(User).filter(User.email == "demo@example.com").first()
        if not demo_user:
            demo_user = User(
                id=uuid.uuid4(),
                email="demo@example.com",
                hashed_password=security.get_password_hash("Demo123456!"),
                full_name="Demo Candidate",
                target_band=7.5,
                is_admin=False
            )
            db.add(demo_user)
            db.commit()
            db.refresh(demo_user)
            print(f"[Seed] Created demo candidate user: {demo_user.email}")
        else:
            if demo_user.is_admin:
                demo_user.is_admin = False
                db.commit()
            print(f"[Seed] Demo candidate user already exists (is_admin=False): {demo_user.email}")

        # 2. Create System Admin User
        admin_user = db.query(User).filter(User.email == "admin@example.com").first()
        if not admin_user:
            admin_user = User(
                id=uuid.uuid4(),
                email="admin@example.com",
                hashed_password=security.get_password_hash("Admin123456!"),
                full_name="Quản trị viên Hệ thống",
                target_band=8.5,
                is_admin=True
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)
            print(f"[Seed] Created system admin user: {admin_user.email}")
        else:
            if not admin_user.is_admin:
                admin_user.is_admin = True
                db.commit()
            print(f"[Seed] System admin user already exists (is_admin=True): {admin_user.email}")

        # Check if topics already seeded
        existing_topics_count = db.query(Topic).count()
        if existing_topics_count > 0:
            print(f"[Seed] Topics already seeded ({existing_topics_count} found). Skipping questions insertion.")
            return

        print("[Seed] Populating IELTS Topics and Question Bank...")

        # PART 1 TOPICS & QUESTIONS
        part1_data = [
            {
                "topic": "Work",
                "part": 1,
                "questions": [
                    {
                        "text": "What do you do? Do you work or are you a student?",
                        "ideas": "State your occupation, company/field, main responsibilities, and how long you have been working there."
                    },
                    {
                        "text": "What do you enjoy most about your current job?",
                        "ideas": "Mention creative freedom, supportive colleagues, problem-solving, or impact of your work."
                    },
                    {
                        "text": "What are your responsibilities at work?",
                        "ideas": "List 2-3 daily tasks like collaborating with team members, analyzing data, or building software features."
                    },
                    {
                        "text": "Do you plan to continue doing this work in the future?",
                        "ideas": "Discuss career advancement, specializations, or long-term industry vision."
                    }
                ]
            },
            {
                "topic": "Study",
                "part": 1,
                "questions": [
                    {
                        "text": "What is your major and why did you choose it?",
                        "ideas": "Explain the academic discipline, career prospects, and personal passion."
                    },
                    {
                        "text": "What do you find most challenging about your studies?",
                        "ideas": "Discuss complex technical concepts, time management, or rigorous exam schedules."
                    },
                    {
                        "text": "Do you prefer studying alone or in a group?",
                        "ideas": "Contrast focus/concentration when solo vs brainstorming and mutual motivation in groups."
                    }
                ]
            },
            {
                "topic": "Accommodation",
                "part": 1,
                "questions": [
                    {
                        "text": "Do you live in a house or an apartment?",
                        "ideas": "Describe location, floor layout, comfort, and natural lighting."
                    },
                    {
                        "text": "What is your favorite room in your home?",
                        "ideas": "Mention bedroom or balcony, aesthetic vibes, peace and relaxation."
                    },
                    {
                        "text": "Is there anything you would like to change about your home?",
                        "ideas": "Mention extra space, larger windows, modern kitchen appliances, or closer proximity to parks."
                    }
                ]
            },
            {
                "topic": "Hometown",
                "part": 1,
                "questions": [
                    {
                        "text": "Where is your hometown located?",
                        "ideas": "Give geographical location, population, and whether it is coastal, mountainous, or metropolitan."
                    },
                    {
                        "text": "What do you like most about your hometown?",
                        "ideas": "Highlight cuisine, scenic spots, friendly community, or slower pace of life."
                    },
                    {
                        "text": "Has your hometown changed much since you were a child?",
                        "ideas": "Mention infrastructure expansion, high-rises, commercial centers, and transportation."
                    }
                ]
            },
            {
                "topic": "Weather",
                "part": 1,
                "questions": [
                    {
                        "text": "What kind of weather do you enjoy the most?",
                        "ideas": "Talk about cool autumn or breezy spring, outdoor activities, and pleasant mood."
                    },
                    {
                        "text": "Does the weather ever affect your mood or daily routine?",
                        "ideas": "Explain seasonal affective feelings: sunny days boost vitality while gloomy rain promotes cozy indoor reading."
                    },
                    {
                        "text": "Do you prefer hot or cold weather?",
                        "ideas": "Compare layering warm comfortable clothes vs outdoor swimming and sunny beach outings."
                    }
                ]
            },
            {
                "topic": "Hobbies & Free Time",
                "part": 1,
                "questions": [
                    {
                        "text": "What do you usually like to do in your spare time?",
                        "ideas": "Talk about reading non-fiction, playing an instrument, jogging, or gaming."
                    },
                    {
                        "text": "Did you have the same hobbies when you were younger?",
                        "ideas": "Recall childhood pastimes like football or painting vs adult hobbies."
                    },
                    {
                        "text": "Is it important for people to have leisure activities?",
                        "ideas": "Emphasize mental decompression, work-life balance, and stress reduction."
                    }
                ]
            },
            {
                "topic": "Technology",
                "part": 1,
                "questions": [
                    {
                        "text": "What electronic device do you use the most often?",
                        "ideas": "Discuss smartphone or laptop, utility for productivity, learning, and communication."
                    },
                    {
                        "text": "Do you find it easy to adapt to new technological devices?",
                        "ideas": "Describe intuition with modern user interfaces and willingness to explore digital tools."
                    },
                    {
                        "text": "How has technology changed the way people stay in touch?",
                        "ideas": "Contrast traditional letters/calls with instant messaging, video conferencing, and social feeds."
                    }
                ]
            }
        ]

        # Insert Part 1
        first_q_id = None
        for t_info in part1_data:
            topic = Topic(title=t_info["topic"], part=t_info["part"])
            db.add(topic)
            db.flush()
            for q_info in t_info["questions"]:
                q = Question(
                    topic_id=topic.id,
                    question_text=q_info["text"],
                    sample_ideas=q_info["ideas"]
                )
                db.add(q)
                db.flush()
                if first_q_id is None:
                    first_q_id = q.id

        # PART 2 CUE CARDS & PART 3 EXPANSIONS
        part2_and_3_data = [
            {
                "title": "A Useful Piece of Technology",
                "cue_card": {
                    "task": "Describe a useful piece of technology you own.",
                    "points": [
                        "What it is and when you bought it",
                        "How frequently you use it",
                        "What features make it convenient",
                        "And explain why it is essential to your life"
                    ]
                },
                "cue_ideas": "Mention laptop or noise-cancelling headphones. Describe how it streamlines research, multitasking, remote communication, and daily productivity.",
                "part3_questions": [
                    {
                        "text": "How do you think artificial intelligence will transform higher education in the next decade?",
                        "ideas": "Discuss hyper-personalized tutoring, automated grading, but also challenges regarding academic integrity and critical thinking."
                    },
                    {
                        "text": "Do elderly people face significant barriers when adopting digital technologies?",
                        "ideas": "Discuss complex interfaces, small fonts, cognitive overload, and the need for user-friendly accessibility design."
                    },
                    {
                        "text": "Are individuals becoming excessively dependent on smart devices?",
                        "ideas": "Examine diminished memory retention (digital amnesia), reduced attention spans, and social alienation."
                    }
                ]
            },
            {
                "title": "An Energetic Person You Know",
                "cue_card": {
                    "task": "Describe an energetic person you know.",
                    "points": [
                        "Who this person is and how you know them",
                        "What activities they regularly engage in",
                        "Why they possess so much vitality",
                        "And explain how being around them influences you"
                    ]
                },
                "cue_ideas": "Choose a friend, mentor, or family member. Highlight their morning routine, positive mindset, passion for fitness, and contagious enthusiasm.",
                "part3_questions": [
                    {
                        "text": "Why do some people naturally seem to have much higher energy levels than others?",
                        "ideas": "Consider genetics, consistent exercise, nutritious diets, quality sleep, and psychological purpose."
                    },
                    {
                        "text": "How important is enthusiasm in leadership and management?",
                        "ideas": "Explain how inspiring leaders boost morale, galvanize team spirit, and navigate setbacks with optimism."
                    },
                    {
                        "text": "Can maintaining a relentless high-energy lifestyle lead to burnout?",
                        "ideas": "Highlight chronic exhaustion, emotional fatigue, and the imperative of mindful rest and recovery."
                    }
                ]
            },
            {
                "title": "A Memorable Holiday Destination",
                "cue_card": {
                    "task": "Describe a place you visited on holiday that you would like to recommend.",
                    "points": [
                        "Where this place is located",
                        "Who you travelled with and when",
                        "What unique attractions or activities you experienced",
                        "And explain why you would strongly recommend it"
                    ]
                },
                "cue_ideas": "Describe an eco-tourism retreat or historic city like Hoi An or Sapa. Highlight architectural preservation, culinary delights, and tranquil scenery.",
                "part3_questions": [
                    {
                        "text": "What environmental impacts does mass tourism generate on fragile natural destinations?",
                        "ideas": "Discuss waste accumulation, coral reef degradation, commercialization of heritage sites, and over-tourism."
                    },
                    {
                        "text": "How does domestic travel benefit the economic vitality of rural communities?",
                        "ideas": "Explain revenue generation for local homestays, artisanal craftsmen, and preservation of indigenous traditions."
                    },
                    {
                        "text": "Do you believe virtual reality tours could ever replace physical travel?",
                        "ideas": "Argue that while VR provides visual glimpses, it cannot replicate sensory immersion, authentic tasting, or personal serendipity."
                    }
                ]
            },
            {
                "title": "A Difficult Skill You Mastered",
                "cue_card": {
                    "task": "Describe a difficult skill that you learned successfully.",
                    "points": [
                        "What skill it was and when you started learning it",
                        "How you learned it and who helped you",
                        "What obstacles you encountered during the process",
                        "And explain how you felt once you mastered it"
                    ]
                },
                "cue_ideas": "Mention public speaking, software programming, or playing a musical instrument. Emphasize deliberate practice, perseverance, and triumph over failure.",
                "part3_questions": [
                    {
                        "text": "Is it true that children acquire complex skills much more effortlessly than adults?",
                        "ideas": "Discuss neuroplasticity, fearlessness of making errors, and playful immersive learning environments."
                    },
                    {
                        "text": "Which skill will be most crucial for the future workforce in an AI-driven economy?",
                        "ideas": "Emphasize adaptive learning, emotional intelligence, ethical decision-making, and creative problem-solving."
                    },
                    {
                        "text": "Why do many individuals abandon new learning endeavors after a few weeks?",
                        "ideas": "Explain the frustration curve, unrealistic expectations of overnight success, and lack of structured accountability."
                    }
                ]
            },
            {
                "title": "An Environmental Project You Support",
                "cue_card": {
                    "task": "Describe an environmental initiative or project you know about.",
                    "points": [
                        "What the project aims to accomplish",
                        "How you learned about this initiative",
                        "What specific actions volunteers or organizations take",
                        "And explain why this project is valuable for the community"
                    ]
                },
                "cue_ideas": "Mention community mangrove reforestation, urban plastic clean-up, or renewable energy awareness campaigns.",
                "part3_questions": [
                    {
                        "text": "Should environmental protection be primarily the responsibility of governments or individuals?",
                        "ideas": "Advocate for dual synergy: legislative policies and carbon taxes combined with grassroots consumer habits."
                    },
                    {
                        "text": "How can schools effectively instill environmental stewardship in young students?",
                        "ideas": "Suggest experiential learning, recycling competitions, botanical gardens, and outdoor nature expeditions."
                    },
                    {
                        "text": "Are consumer boycotts against polluting corporations effective in driving corporate sustainability?",
                        "ideas": "Analyze economic pressure on brand reputation versus greenwashing tactics."
                    }
                ]
            }
        ]

        # Insert Part 2 & Part 3
        for item in part2_and_3_data:
            # Topic for Part 2
            p2_topic = Topic(title=item["title"], part=2)
            db.add(p2_topic)
            db.flush()

            cue_text = f"{item['cue_card']['task']}\n\nYou should say:\n" + "\n".join(f"- {pt}" for pt in item["cue_card"]["points"])
            db.add(Question(
                topic_id=p2_topic.id,
                question_text=cue_text,
                cue_card_points=item["cue_card"]["points"],
                sample_ideas=item["cue_ideas"]
            ))

            # Topic for Part 3
            p3_topic = Topic(title=f"Discussion: {item['title']}", part=3)
            db.add(p3_topic)
            db.flush()

            for p3_q in item["part3_questions"]:
                db.add(Question(
                    topic_id=p3_topic.id,
                    question_text=p3_q["text"],
                    sample_ideas=p3_q["ideas"]
                ))

        db.commit()
        print("[Seed] Part 1, Part 2, and Part 3 successfully populated!")

        # 3. Create initial demo submissions for demo user so charts look great out-of-the-box!
        if first_q_id and demo_user:
            past_submissions = [
                {
                    "days_ago": 6,
                    "overall": 6.0,
                    "fc": 6.0,
                    "lr": 5.5,
                    "gra": 6.5,
                    "transcript": "I am working as a programmer. It is quite interesting but sometimes difficult with deadline.",
                    "corrections": [
                        {"original": "difficult with deadline", "corrected": "challenging to meet tight deadlines", "explanation": "Dùng tính từ 'challenging' và cụm collocation chuẩn xác hơn."}
                    ]
                },
                {
                    "days_ago": 4,
                    "overall": 6.5,
                    "fc": 6.5,
                    "lr": 6.5,
                    "gra": 6.5,
                    "transcript": "I really enjoy my daily job because it give me opportunities to learn advanced frameworks.",
                    "corrections": [
                        {"original": "it give me", "corrected": "it gives me", "explanation": "Chia ngôi thứ ba số ít 'gives'."}
                    ]
                },
                {
                    "days_ago": 1,
                    "overall": 7.0,
                    "fc": 7.0,
                    "lr": 7.0,
                    "gra": 7.0,
                    "transcript": "Currently, I am serving as a junior software engineer at an emerging tech company in Hanoi.",
                    "corrections": []
                }
            ]

            for s_data in past_submissions:
                created_time = datetime.now(timezone.utc) - timedelta(days=s_data["days_ago"])
                sub = Submission(
                    user_id=demo_user.id,
                    question_id=first_q_id,
                    audio_path="/uploads/demo_sample.webm",
                    transcript=s_data["transcript"],
                    overall_band=s_data["overall"],
                    fluency_score=s_data["fc"],
                    lexical_score=s_data["lr"],
                    grammar_score=s_data["gra"],
                    feedback_json={
                        "overall_band": s_data["overall"],
                        "criteria_scores": {
                            "fluency_and_coherence": s_data["fc"],
                            "lexical_resource": s_data["lr"],
                            "grammatical_accuracy": s_data["gra"]
                        },
                        "grammar_corrections": s_data["corrections"],
                        "vocabulary_enhancements": [
                            {
                                "original_word": "quite interesting",
                                "recommended_upgrade": "deeply intellectually stimulating",
                                "usage_example": "The role has proven to be deeply intellectually stimulating."
                            }
                        ],
                        "model_answer": "As a junior software engineer, my day-to-day work centers around designing resilient web systems and collaborating with multidisciplinary product teams."
                    },
                    model_answer="As a junior software engineer, my day-to-day work centers around designing resilient web systems and collaborating with multidisciplinary product teams.",
                    created_at=created_time
                )
                db.add(sub)
            db.commit()
            print("[Seed] Demo submissions populated for demo user.")

    finally:
        db.close()


if __name__ == "__main__":
    run_seed()

