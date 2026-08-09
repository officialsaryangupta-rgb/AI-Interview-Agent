// ======================================================
// AI INTERVIEW AGENT - FRONTEND SCRIPT
// ======================================================

// IMPORTANT:
// Local + Vercel dono ke liye same-origin API.
// Local: http://127.0.0.1:5500 + backend proxy/config
// Deploy: same domain
const API_URL = "";

// ======================================================
// STATE
// ======================================================

let sessionId = null;
let candidateId = null;
let interviewStarted = false;
let interviewCompleted = false;

// ======================================================
// DOM ELEMENTS
// ======================================================

const candidateInput = document.getElementById("candidateId");
const startButton = document.getElementById("startBtn");

const questionBox = document.getElementById("question");
const answerInput = document.getElementById("answer");
const submitButton = document.getElementById("submitBtn");

const statusBox = document.getElementById("status");
const resultBox = document.getElementById("result");

// ======================================================
// INITIAL SETUP
// ======================================================

document.addEventListener("DOMContentLoaded", () => {
    console.log("AI Interview Agent loaded successfully.");

    if (candidateInput) {
        candidateInput.value = candidateInput.value || "CAND-001";
    }

    setInterviewState(false);
});

// ======================================================
// SESSION ID
// ======================================================

function createSessionId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return (
        "session-" +
        Date.now() +
        "-" +
        Math.random().toString(36).substring(2, 10)
    );
}

// ======================================================
// API REQUEST HELPER
// ======================================================

async function callInterviewAPI(payload) {

    const response = await fetch(`${API_URL}/api/interview`, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(payload)
    });

    let data;

    try {
        data = await response.json();
    } catch (error) {
        throw new Error("Server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(
            data?.detail ||
            data?.error ||
            `Server error: ${response.status}`
        );
    }

    if (data.error) {
        throw new Error(data.error);
    }

    return data;
}

// ======================================================
// START INTERVIEW
// ======================================================

async function startInterview() {

    candidateId = candidateInput?.value.trim();

    if (!candidateId) {
        showStatus("Please enter Candidate ID.", "error");
        return;
    }

    // Create fresh session
    sessionId = createSessionId();

    interviewStarted = false;
    interviewCompleted = false;

    setLoading(startButton, true, "Starting Interview...");

    clearResult();

    if (questionBox) {
        questionBox.textContent = "Connecting to interview agent...";
    }

    try {

        const data = await callInterviewAPI({

            sessionId: sessionId,

            candidate: {
                id: candidateId
            }

        });

        // Candidate validation
        if (data.error) {
            throw new Error(data.error);
        }

        interviewStarted = true;

        setInterviewState(true);

        displayQuestion(data);

        showStatus(
            "Interview started successfully.",
            "success"
        );

    } catch (error) {

        console.error("Start Interview Error:", error);

        interviewStarted = false;

        setInterviewState(false);

        showStatus(
            error.message || "Unable to start interview.",
            "error"
        );

        if (questionBox) {
            questionBox.textContent =
                "Unable to start interview.";
        }

    } finally {

        setLoading(
            startButton,
            false,
            "Start Interview"
        );
    }
}

// ======================================================
// SUBMIT ANSWER
// ======================================================

async function submitAnswer() {

    if (!interviewStarted) {
        showStatus(
            "Please start the interview first.",
            "error"
        );
        return;
    }

    if (interviewCompleted) {
        showStatus(
            "Interview already completed.",
            "error"
        );
        return;
    }

    const answer = answerInput?.value.trim();

    if (!answer) {
        showStatus(
            "Please enter your answer.",
            "error"
        );

        answerInput?.focus();

        return;
    }

    setLoading(
        submitButton,
        true,
        "Evaluating..."
    );

    try {

        const data = await callInterviewAPI({

            sessionId: sessionId,

            message: answer
        });

        // Clear answer after successful submission
        if (answerInput) {
            answerInput.value = "";
        }

        // Check if interview finished
        if (data.done === true) {

            interviewCompleted = true;

            displayCompletedResult(data);

            setInterviewState(false);

            showStatus(
                "Interview completed successfully!",
                "success"
            );

            return;
        }

        // Otherwise show next question
        displayQuestion(data);

        showStatus(
            "Answer submitted successfully.",
            "success"
        );

    } catch (error) {

        console.error("Submit Answer Error:", error);

        showStatus(
            error.message ||
            "Unable to submit answer.",
            "error"
        );

    } finally {

        setLoading(
            submitButton,
            false,
            "Submit Answer"
        );
    }
}

// ======================================================
// DISPLAY QUESTION
// ======================================================

function displayQuestion(data) {

    if (!questionBox) return;

    let questionText = data.reply || "Your question will appear here...";

    questionBox.innerHTML = "";

    const questionElement = document.createElement("div");

    questionElement.textContent = questionText;

    questionBox.appendChild(questionElement);

    // Topic
    if (data.topic) {

        const topicElement =
            document.createElement("small");

        topicElement.textContent =
            `Topic: ${data.topic}`;

        topicElement.style.display = "block";
        topicElement.style.marginTop = "10px";
        topicElement.style.opacity = "0.75";

        questionBox.appendChild(topicElement);
    }

    // Question number
    if (data.questionNumber) {

        const numberElement =
            document.createElement("small");

        numberElement.textContent =
            `Question ${data.questionNumber}`;

        numberElement.style.display = "block";
        numberElement.style.marginTop = "5px";
        numberElement.style.opacity = "0.75";

        questionBox.appendChild(numberElement);
    }

    // Previous answer feedback
    if (data.feedback) {

        const feedbackElement =
            document.createElement("div");

        feedbackElement.textContent =
            `Feedback: ${data.feedback}`;

        feedbackElement.style.marginTop = "12px";
        feedbackElement.style.color = "#60a5fa";

        questionBox.appendChild(feedbackElement);
    }

    // Score
    if (typeof data.score === "number") {

        const scoreElement =
            document.createElement("div");

        scoreElement.textContent =
            `Score: ${data.score}/10`;

        scoreElement.style.marginTop = "5px";
        scoreElement.style.color = "#4ade80";

        questionBox.appendChild(scoreElement);
    }

    if (answerInput) {
        answerInput.disabled = false;
        answerInput.focus();
    }
}

// ======================================================
// FINAL RESULT
// ======================================================

function displayCompletedResult(data) {

    if (!questionBox) return;

    questionBox.innerHTML = "";

    const completedTitle =
        document.createElement("h3");

    completedTitle.textContent =
        "🎉 Interview Completed!";

    completedTitle.style.color = "#60a5fa";

    questionBox.appendChild(completedTitle);

    // Overall score
    if (typeof data.finalScore === "number") {

        const score =
            document.createElement("div");

        score.textContent =
            `Overall Score: ${data.finalScore}/10`;

        score.style.fontSize = "24px";
        score.style.fontWeight = "bold";
        score.style.color = "#4ade80";
        score.style.marginTop = "15px";

        questionBox.appendChild(score);
    }

    // Performance
    if (data.performance) {

        const performance =
            document.createElement("p");

        performance.textContent =
            `Performance: ${data.performance}`;

        performance.style.marginTop = "12px";

        questionBox.appendChild(performance);
    }

    // Recommendation
    if (data.recommendation) {

        const recommendation =
            document.createElement("p");

        recommendation.textContent =
            `Recommendation: ${data.recommendation}`;

        recommendation.style.marginTop = "8px";

        questionBox.appendChild(recommendation);
    }

    // Total questions
    if (data.totalQuestions) {

        const total =
            document.createElement("p");

        total.textContent =
            `Total Questions: ${data.totalQuestions}`;

        total.style.marginTop = "8px";

        questionBox.appendChild(total);
    }

    // Disable answer section
    if (answerInput) {

        answerInput.disabled = true;

        answerInput.placeholder =
            "Interview completed.";
    }

    if (submitButton) {
        submitButton.disabled = true;
    }

    // Also render separate result section if available
    renderResultCard(data);
}

// ======================================================
// RESULT CARD
// ======================================================

function renderResultCard(data) {

    if (!resultBox) return;

    resultBox.innerHTML = "";

    const title =
        document.createElement("h3");

    title.textContent =
        "📊 Final Interview Result";

    resultBox.appendChild(title);

    if (typeof data.finalScore === "number") {

        const score =
            document.createElement("div");

        score.textContent =
            `Overall Score: ${data.finalScore}/10`;

        score.style.fontSize = "28px";
        score.style.fontWeight = "bold";
        score.style.color = "#4ade80";
        score.style.margin = "15px 0";

        resultBox.appendChild(score);
    }

    if (data.performance) {

        const performance =
            document.createElement("p");

        performance.innerHTML =
            `<strong>Performance:</strong> ${escapeHTML(
                data.performance
            )}`;

        resultBox.appendChild(performance);
    }

    if (data.recommendation) {

        const recommendation =
            document.createElement("p");

        recommendation.innerHTML =
            `<strong>Recommendation:</strong> ${escapeHTML(
                data.recommendation
            )}`;

        resultBox.appendChild(recommendation);
    }

    if (data.totalQuestions) {

        const total =
            document.createElement("p");

        total.innerHTML =
            `<strong>Total Questions:</strong> ${data.totalQuestions}`;

        resultBox.appendChild(total);
    }

    resultBox.style.display = "block";
}

// ======================================================
// START NEW INTERVIEW
// ======================================================

function startNewInterview() {

    sessionId = null;
    candidateId = null;

    interviewStarted = false;
    interviewCompleted = false;

    if (candidateInput) {
        candidateInput.value = "CAND-001";
    }

    if (questionBox) {
        questionBox.textContent =
            "Your question will appear here...";
    }

    if (answerInput) {

        answerInput.value = "";

        answerInput.disabled = true;

        answerInput.placeholder =
            "Type your answer here...";
    }

    clearResult();

    setInterviewState(false);

    showStatus(
        "Ready for a new interview.",
        "success"
    );
}

// ======================================================
// INTERVIEW UI STATE
// ======================================================

function setInterviewState(started) {

    if (answerInput) {
        answerInput.disabled = !started;
    }

    if (submitButton) {
        submitButton.disabled =
            !started || interviewCompleted;
    }

    if (candidateInput) {
        candidateInput.disabled = started;
    }

    if (startButton) {
        startButton.disabled = started;
    }
}

// ======================================================
// LOADING BUTTON
// ======================================================

function setLoading(button, loading, text) {

    if (!button) return;

    button.disabled = loading;

    button.textContent = loading
        ? text
        : text === "Evaluating..."
            ? "Submit Answer"
            : "Start Interview";
}

// ======================================================
// STATUS MESSAGE
// ======================================================

function showStatus(message, type = "info") {

    if (!statusBox) {

        // Fallback
        console.log(`[${type}] ${message}`);

        return;
    }

    statusBox.textContent = message;

    statusBox.style.display = "block";

    if (type === "error") {

        statusBox.style.color = "#f87171";

    } else if (type === "success") {

        statusBox.style.color = "#4ade80";

    } else {

        statusBox.style.color = "#60a5fa";
    }
}

// ======================================================
// CLEAR RESULT
// ======================================================

function clearResult() {

    if (!resultBox) return;

    resultBox.innerHTML = "";

    resultBox.style.display = "none";
}

// ======================================================
// HTML ESCAPE
// ======================================================

function escapeHTML(value) {

    if (value === null || value === undefined) {
        return "";
    }

    const div = document.createElement("div");

    div.textContent = String(value);

    return div.innerHTML;
}

// ======================================================
// ENTER KEY SUPPORT
// ======================================================

if (answerInput) {

    answerInput.addEventListener(
        "keydown",
        function (event) {

            // Ctrl + Enter = Submit
            if (
                event.key === "Enter" &&
                event.ctrlKey
            ) {
                event.preventDefault();

                submitAnswer();
            }
        }
    );
}

// ======================================================
// BUTTON EVENT LISTENERS
// ======================================================

if (startButton) {

    startButton.addEventListener(
        "click",
        startInterview
    );
}

if (submitButton) {

    submitButton.addEventListener(
        "click",
        submitAnswer
    );
}

// ======================================================
// GLOBAL FUNCTIONS
// ======================================================

// These allow HTML onclick="" to work too.

window.startInterview = startInterview;

window.submitAnswer = submitAnswer;

window.startNewInterview = startNewInterview;