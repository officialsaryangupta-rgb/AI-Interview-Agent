from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uvicorn
import uuid


# =========================================================
# APP
# =========================================================

app = FastAPI(title="AI Interview Agent")


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# DATA MODELS
# =========================================================

class Candidate(BaseModel):
    id: str


class InterviewRequest(BaseModel):
    sessionId: str
    candidate: Candidate
    message: Optional[str] = None


# =========================================================
# CANDIDATES
# =========================================================

# Demo ke liye candidate database
candidates = {
    "CAND-001": {
        "name": "Rohit Patel"
    },
    "CAND-002": {
        "name": "Rahul Kumar"
    },
    "CAND-003": {
        "name": "Aman Singh"
    }
}


# =========================================================
# INTERVIEW QUESTIONS
# =========================================================

questions = [
    {
        "topic": "Data Structures",
        "question": "What is an array?",
        "keywords": [
            "collection",
            "elements",
            "same type",
            "contiguous",
            "index",
            "memory"
        ]
    },

    {
        "topic": "Data Structures",
        "question": "What is a linked list?",
        "keywords": [
            "node",
            "data",
            "pointer",
            "next",
            "dynamic"
        ]
    },

    {
        "topic": "Data Structures",
        "question": "What is a stack?",
        "keywords": [
            "lifo",
            "last in first out",
            "push",
            "pop",
            "top"
        ]
    },

    {
        "topic": "Data Structures",
        "question": "What is a queue?",
        "keywords": [
            "fifo",
            "first in first out",
            "enqueue",
            "dequeue",
            "front",
            "rear"
        ]
    },

    {
        "topic": "Algorithms",
        "question": "What is binary search?",
        "keywords": [
            "sorted",
            "middle",
            "divide",
            "half",
            "log"
        ]
    },

    {
        "topic": "Algorithms",
        "question": "What is time complexity?",
        "keywords": [
            "time",
            "input",
            "growth",
            "complexity",
            "big o",
            "performance"
        ]
    },

    {
        "topic": "OOP",
        "question": "What is inheritance in OOP?",
        "keywords": [
            "class",
            "parent",
            "child",
            "properties",
            "methods",
            "reuse"
        ]
    },

    {
        "topic": "DBMS",
        "question": "What is a primary key?",
        "keywords": [
            "unique",
            "identify",
            "record",
            "row",
            "null"
        ]
    },

    {
        "topic": "Operating Systems",
        "question": "What is a process?",
        "keywords": [
            "program",
            "execution",
            "process",
            "memory",
            "cpu"
        ]
    },

    {
        "topic": "Computer Networks",
        "question": "What is an IP address?",
        "keywords": [
            "address",
            "device",
            "network",
            "identify",
            "internet"
        ]
    }
]


# =========================================================
# INTERVIEW SESSION STORAGE
# =========================================================

sessions = {}


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def calculate_score(answer: str, keywords: list) -> int:

    answer = answer.lower().strip()

    if not answer:
        return 0

    matched = 0

    for keyword in keywords:
        if keyword.lower() in answer:
            matched += 1

    percentage = matched / len(keywords)

    # Score logic
    if percentage >= 0.80:
        return 9

    elif percentage >= 0.60:
        return 8

    elif percentage >= 0.40:
        return 6

    elif percentage >= 0.20:
        return 4

    else:
        return 2


def get_feedback(score: int) -> str:

    if score >= 9:
        return "Excellent answer! Very clear and technically strong."

    elif score >= 7:
        return "Good answer! You explained the main concept correctly."

    elif score >= 5:
        return "Decent answer, but you can explain it in more detail."

    elif score >= 3:
        return "Your answer needs more explanation."

    else:
        return "Very short answer. Try to explain the concept with an example."


def get_question_data(session_id: str):

    session = sessions[session_id]

    index = session["question_index"]

    question = questions[index]

    return question


# =========================================================
# HOME ROUTE
# =========================================================

@app.get("/")
def home():

    return {
        "message": "AI Interview Agent is running!",
        "status": "success"
    }


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health")
def health():

    return {
        "status": "online"
    }


# =========================================================
# INTERVIEW API
# =========================================================

@app.post("/api/interview")
def interview(request: InterviewRequest):

    candidate_id = request.candidate.id.strip().upper()

    session_id = request.sessionId.strip()

    # -----------------------------------------------------
    # Candidate ID validation
    # -----------------------------------------------------

    if not candidate_id:

        return {
            "error": "Candidate ID is required."
        }

    # -----------------------------------------------------
    # IMPORTANT:
    # Agar candidate database me nahi hai,
    # tab bhi interview start hone denge.
    # Isse Candidate ID not found problem nahi hogi.
    # -----------------------------------------------------

    if candidate_id in candidates:

        candidate_name = candidates[candidate_id]["name"]

    else:

        candidate_name = "Candidate"


    # =====================================================
    # START INTERVIEW
    # =====================================================

    if request.message is None:

        # New session create karo

        sessions[session_id] = {
            "candidate_id": candidate_id,
            "candidate_name": candidate_name,
            "question_index": 0,
            "scores": [],
            "topic_scores": {}
        }

        question = questions[0]

        return {
            "reply": (
                f"Hello {candidate_name}! "
                f"Let's begin your interview. "
                f"{question['question']}"
            ),

            "topic": question["topic"],

            "questionNumber": 1,

            "sessionId": session_id,

            "done": False
        }


    # =====================================================
    # SESSION CHECK
    # =====================================================

    if session_id not in sessions:

        return {
            "error": "Interview session not found. Please start the interview again."
        }


    session = sessions[session_id]

    current_index = session["question_index"]

    current_question = questions[current_index]


    # =====================================================
    # SCORE ANSWER
    # =====================================================

    answer = request.message.strip()

    score = calculate_score(
        answer,
        current_question["keywords"]
    )

    feedback = get_feedback(score)


    # Save score

    session["scores"].append(score)


    # Save topic score

    topic = current_question["topic"]

    if topic not in session["topic_scores"]:

        session["topic_scores"][topic] = []

    session["topic_scores"][topic].append(score)


    # =====================================================
    # CHECK LAST QUESTION
    # =====================================================

    if current_index >= len(questions) - 1:

        total_questions = len(questions)

        overall_score = round(
            sum(session["scores"]) / len(session["scores"]),
            1
        )


        # Topic wise average

        topic_scores_final = {}

        for topic_name, score_list in session["topic_scores"].items():

            topic_scores_final[topic_name] = round(
                sum(score_list) / len(score_list),
                1
            )


        return {

            "done": True,

            "feedback": feedback,

            "score": score,

            "overallScore": overall_score,

            "topicScores": topic_scores_final,

            "totalQuestions": total_questions,

            "sessionId": session_id
        }


    # =====================================================
    # NEXT QUESTION
    # =====================================================

    session["question_index"] += 1

    next_index = session["question_index"]

    next_question = questions[next_index]


    return {

        "reply": next_question["question"],

        "topic": next_question["topic"],

        "questionNumber": next_index + 1,

        "feedback": feedback,

        "score": score,

        "done": False,

        "sessionId": session_id
    }


# =========================================================
# RUN SERVER
# =========================================================

if __name__ == "__main__":

    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )