# Bộ chấm điểm & phân tích ngôn ngữ nội bộ (chạy dự phòng khi MOCK_AI=true hoặc khi mất mạng / không có API key)
import re
import math
from typing import Dict, Any, List


# Tạo văn bản mẫu theo ngữ cảnh câu hỏi khi không nhận diện được giọng nói
def generate_mock_transcript(question_text: str, part: int = 1) -> str:
    """Generate a context-aware sample response based directly on the asked question."""
    q_lower = question_text.lower()

    if "work" in q_lower or "job" in q_lower or "career" in q_lower:
        return (
            "Well, to be honest, I am currently working as a specialist in my field. "
            "I find this profession quite rewarding because it allows me to solve practical problems "
            "and collaborate with great teammates every day. Although the schedule can be quite demanding, "
            "I truly enjoy what I do."
        )
    elif "study" in q_lower or "student" in q_lower or "major" in q_lower:
        return (
            "Currently, I am a university student concentrating on my academic major. "
            "I chose this path because I have always had a strong passion for exploring this subject. "
            "My lecturers are very supportive, and I hope to utilize these skills in my future career."
        )
    elif "hometown" in q_lower or "live" in q_lower or "city" in q_lower or "country" in q_lower:
        return (
            "I live in a vibrant city that is known for its friendly community and rich cultural heritage. "
            "What I appreciate most about my hometown is the welcoming atmosphere and delicious local cuisine, "
            "although rapid urbanization has caused some traffic congestion during rush hours."
        )
    elif "hobby" in q_lower or "free time" in q_lower or "relax" in q_lower or "music" in q_lower:
        return (
            "In my spare time, I often enjoy unwinding by listening to music or reading informative articles. "
            "It helps me decompress after intensive study sessions and broadens my personal perspective on various subjects."
        )
    elif part == 2:
        return (
            f"I would like to talk about this topic regarding {question_text.rstrip('?')}. "
            "This experience occurred a while ago and left a very lasting impression on me. "
            "The main reason this was so memorable is that it taught me valuable lessons about resilience and teamwork. "
            "Looking back, I feel genuinely grateful for having gone through it."
        )
    else:
        return (
            f"Regarding the topic of {question_text.rstrip('?')}, I believe this is a very interesting subject. "
            "From my perspective, modern lifestyles have significantly changed how people approach this issue. "
            "There are definitely both positive aspects and notable challenges to consider."
        )


# Comprehensive vocabulary upgrade dictionary
VOCAB_DATABASE = [
    {
        "patterns": [r"\bgood\b", r"\bnice\b"],
        "original": "good",
        "upgrade": "exceptional / exemplary",
        "example": "Delivering an exceptional performance in high-pressure situations is crucial."
    },
    {
        "patterns": [r"\bbad\b"],
        "original": "bad",
        "upgrade": "detrimental / adverse",
        "example": "Excessive screen time can exert an adverse influence on cognitive health."
    },
    {
        "patterns": [r"\bbig\b"],
        "original": "big",
        "upgrade": "substantial / considerable",
        "example": "This decision represents a substantial milestone in personal development."
    },
    {
        "patterns": [r"\bimportant\b"],
        "original": "important",
        "upgrade": "paramount / indispensable",
        "example": "Maintaining consistent focus is of paramount importance during IELTS preparation."
    },
    {
        "patterns": [r"\bvery\b"],
        "original": "very",
        "upgrade": "exceptionally / remarkably",
        "example": "The lecturer presented a remarkably comprehensive overview of the subject."
    },
    {
        "patterns": [r"\blike\b", r"\blove\b"],
        "original": "like",
        "upgrade": "be passionate about / have a penchant for",
        "example": "I have always had a penchant for exploring diverse cultural traditions."
    },
    {
        "patterns": [r"\bthink\b"],
        "original": "think",
        "upgrade": "contend / maintain the perspective that",
        "example": "Many sociologists maintain the perspective that urban green spaces bolster civic well-being."
    },
    {
        "patterns": [r"\bhappy\b"],
        "original": "happy",
        "upgrade": "exhilarated / immensely gratified",
        "example": "Reaching my milestone target made me feel immensely gratified."
    },
    {
        "patterns": [r"\bmany\b", r"\ba lot of\b"],
        "original": "many / a lot of",
        "upgrade": "a multitude of / a myriad of",
        "example": "This initiative offers a myriad of opportunities for ambitious young professionals."
    },
    {
        "patterns": [r"\bhard\b", r"\bdifficult\b"],
        "original": "hard / difficult",
        "upgrade": "formidable / arduous",
        "example": "Navigating complex academic research can be a formidable undertaking."
    },
    {
        "patterns": [r"\bhelp\b"],
        "original": "help",
        "upgrade": "facilitate / bolster",
        "example": "Constructive feedback from mentors bolsters candidates' self-confidence."
    },
    {
        "patterns": [r"\bpeople\b"],
        "original": "people",
        "upgrade": "citizens / contemporary individuals",
        "example": "Contemporary individuals frequently balance demanding professional and domestic schedules."
    },
    {
        "patterns": [r"\bbeautiful\b"],
        "original": "beautiful",
        "upgrade": "picturesque / visually stunning",
        "example": "The coastal retreat boasts picturesque vistas and immaculate shorelines."
    },
    {
        "patterns": [r"\bproblem\b"],
        "original": "problem",
        "upgrade": "predicament / pressing dilemma",
        "example": "Environmental degradation poses a pressing dilemma for municipal authorities."
    },
    {
        "patterns": [r"\beasy\b"],
        "original": "easy",
        "upgrade": "straightforward / effortless",
        "example": "With sufficient rehearsal, delivering fluent monologues becomes straightforward."
    },
    {
        "patterns": [r"\bnew\b"],
        "original": "new",
        "upgrade": "innovative / cutting-edge",
        "example": "Adopting cutting-edge instructional methodologies enhances learner engagement."
    },
    {
        "patterns": [r"\bchange\b"],
        "original": "change",
        "upgrade": "transform / revolutionize",
        "example": "Digital platforms continue to revolutionize traditional pedagogical practices."
    },
    {
        "patterns": [r"\bmake\b"],
        "original": "make",
        "upgrade": "generate / cultivate",
        "example": "Participating in extracurricular activities cultivates strong leadership attributes."
    },
]

# Grammar error diagnostic patterns
GRAMMAR_RULES = [
    {
        "regex": r"\b(he|she|it)\s+(go|make|have|give|help|like|want|depend|seem|take|need|think)\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": f"{m.group(1)} {m.group(2)}s" if m.group(2) != "have" else f"{m.group(1)} has",
            "desc": f"Lỗi hòa hợp chủ ngữ - vị ngữ: Chủ ngữ ngôi thứ 3 số ít '{m.group(1)}' cần đi kèm động từ chia số ít (thêm -s/-es hoặc 'has')."
        }
    },
    {
        "regex": r"\binterested\s+on\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": "interested in",
            "desc": "Sai giới từ đi kèm tính từ: Cấu trúc chuẩn là 'be interested in' (quan tâm/thích thú điều gì), không dùng 'interested on'."
        }
    },
    {
        "regex": r"\bgood\s+in\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": "good at",
            "desc": "Sai giới từ diễn đạt năng lực: Dùng 'good at something' để chỉ việc giỏi về một kỹ năng/lĩnh vực nào đó."
        }
    },
    {
        "regex": r"\blisten\s+(music|to\s+music)\b",
        "handler": lambda m: {
            "match": m.group(0) if m.group(0) == "listen music" else None,
            "suggest": "listen to music",
            "desc": "Thiếu giới từ: Động từ 'listen' cần có giới từ 'to' trước tân ngữ (ví dụ: 'listen to music')."
        }
    },
    {
        "regex": r"\bdepend\s+of\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": "depend on / rely upon",
            "desc": "Sai giới từ: Cụm từ cố định là 'depend on' hoặc 'depend upon' (phụ thuộc vào), không dùng 'depend of'."
        }
    },
    {
        "regex": r"\beveryday\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": "every day (viết rời)",
            "desc": "'Everyday' (viết liền) là tính từ bổ nghĩa cho danh từ (vd: everyday life). Khi chỉ trạng từ tần suất 'mỗi ngày' ở cuối câu cần viết rời là 'every day'."
        }
    },
    {
        "regex": r"\b(many|much)\s+information\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": "a lot of information / a wealth of information",
            "desc": "'Information' là danh từ không đếm được nên không dùng với 'many'. Nên dùng 'a wealth of information' hoặc 'a substantial amount of information'."
        }
    },
    {
        "regex": r"\bmore\s+(better|easier|faster|bigger)\b",
        "handler": lambda m: {
            "match": m.group(0),
            "suggest": f"{m.group(2)}",
            "desc": f"Lỗi so sánh kép: Tính từ ngắn đã có đuôi '-er' ({m.group(2)}) thì không được thêm 'more' phía trước."
        }
    },
]


# Phân tích độ dài, từ nối, lỗi ngữ pháp cơ bản và chấm điểm nội bộ khi chạy offline
def generate_mock_evaluation(question_text: str, transcript: str) -> Dict[str, Any]:
    """
    Intelligently analyzes the candidate's ACTUAL transcript.
    Evaluates:
      1. Word count & length -> Realistic Fluency score
      2. Lexical diversity & sophistication -> Lexical Resource score
      3. Sentence structure & error detection -> Grammatical Accuracy score
      4. Targeted grammar corrections for actual errors in user text
      5. Vocabulary upgrade suggestions for words present in user text
      6. Band 8.5+ model answer personalized around user's arguments
    """
    text = (transcript or "").strip()
    words = re.findall(r"\b[\w'-]+\b", text)
    word_count = len(words)
    unique_words = len(set(w.lower() for w in words)) if word_count > 0 else 0

    # 1. Fluency & Coherence Score Calculation
    connectives = ["because", "however", "furthermore", "moreover", "therefore", "although", "for instance", "for example", "in addition", "on the other hand", "well", "actually", "personally"]
    connective_count = sum(1 for c in connectives if c in text.lower())

    if word_count < 15:
        fc = 4.5
    elif word_count < 35:
        fc = 5.5
    elif word_count < 70:
        fc = 6.0 if connective_count < 2 else 6.5
    elif word_count < 120:
        fc = 6.5 if connective_count < 2 else 7.0
    else:
        fc = 7.5 if connective_count < 3 else 8.0

    # 2. Lexical Resource Score Calculation
    lexical_ratio = (unique_words / word_count) if word_count > 0 else 0.5
    b2_c1_words = ["significant", "crucial", "essential", "opportunity", "perspective", "challenge", "beneficial", "collaborate", "atmosphere", "heritage", "urban", "productivity", "prioritize", "experience", "rewarding"]
    academic_count = sum(1 for w in b2_c1_words if w in text.lower())

    if lexical_ratio > 0.65 and academic_count >= 2:
        lr = min(8.0, fc + 0.5)
    elif lexical_ratio > 0.5 or academic_count >= 1:
        lr = 6.5
    else:
        lr = 5.5

    # 3. Detect actual grammar mistakes in candidate's text
    corrections: List[Dict[str, str]] = []
    text_lower = text.lower()

    for rule in GRAMMAR_RULES:
        match = re.search(rule["regex"], text_lower)
        if match:
            res = rule["handler"](match)
            if res.get("match"):
                corrections.append({
                    "original": res["match"],
                    "corrected": res["suggest"],
                    "explanation": res["desc"]
                })
                if len(corrections) >= 3:
                    break

    # If no blatant errors found in short text, provide stylistic feedback on user's first sentence
    if not corrections and word_count >= 5:
        sentences = [s.strip() for s in re.split(r"[.!?]", text) if len(s.strip()) > 5]
        first_sent = sentences[0] if sentences else text
        corrections.append({
            "original": first_sent,
            "corrected": f"To begin with, {first_sent[0].lower() + first_sent[1:] if len(first_sent) > 1 else first_sent}, which holds notable significance in modern contexts.",
            "explanation": "Câu gốc đã đúng ngữ pháp cơ bản. Đề xuất bổ sung liên từ dẫn nhập ('To begin with') và mệnh đề quan hệ bổ nghĩa ('which holds notable significance...') để tăng độ phức tạp câu (Complex Sentences) theo chuẩn Band 7.0+."
        })

    # Grammatical Accuracy Score
    if len(corrections) > 2 or word_count < 20:
        gra = 5.5
    elif len(corrections) == 1 and word_count > 40:
        gra = 6.5
    else:
        gra = 7.0

    # Overall Band (Official IELTS rounding to nearest 0.5)
    overall_raw = (fc + lr + gra) / 3.0
    overall = round(overall_raw * 2) / 2
    overall = max(4.0, min(9.0, overall))

    # 4. Find vocabulary upgrade recommendations from user's actual words
    enhancements: List[Dict[str, str]] = []
    for item in VOCAB_DATABASE:
        for pat in item["patterns"]:
            if re.search(pat, text, re.IGNORECASE):
                enhancements.append({
                    "original_word": item["original"],
                    "recommended_upgrade": item["upgrade"],
                    "usage_example": item["example"]
                })
                break
        if len(enhancements) >= 4:
            break

    # Fallback vocabulary upgrades if user text is very simple
    if len(enhancements) < 2:
        enhancements.append({
            "original_word": "I think / I like",
            "recommended_upgrade": "From my perspective / I am particularly drawn to",
            "usage_example": "From my perspective, engaging with this topic is particularly rewarding."
        })
        enhancements.append({
            "original_word": "important thing",
            "recommended_upgrade": "a paramount factor / an integral element",
            "usage_example": "Time management constitutes an integral element of successful speaking delivery."
        })

    # 5. Generate high-scoring Model Answer based strictly on the user's transcript and question
    clean_user_ideas = text if len(text) > 10 else f"I find the topic of {question_text} very interesting and meaningful."
    model_answer = (
        f"Well, reflecting upon the inquiry regarding {question_text.rstrip('?')}, "
        f"I would definitely contend that {clean_user_ideas.rstrip('.')}. "
        f"Furthermore, looking at this phenomenon from a broader standpoint, "
        f"it not only cultivates significant personal resilience but also fosters meaningful interpersonal rapport. "
        f"Therefore, maintaining a proactive and balanced outlook toward this subject is immensely advantageous."
    )

    return {
        "overall_band": overall,
        "criteria_scores": {
            "fluency_and_coherence": fc,
            "lexical_resource": lr,
            "grammatical_accuracy": gra
        },
        "grammar_corrections": corrections,
        "vocabulary_enhancements": enhancements,
        "model_answer": model_answer
    }
