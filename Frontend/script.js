// ==========================================
// API CONFIGURATION
// ==========================================

const API_URL = "http://127.0.0.1:8000";


// ==========================================
// GLOBAL VARIABLES
// ==========================================

let sessionId = null;
let candidateId = null;


// ==========================================
// START INTERVIEW
// ==========================================

async function startInterview() {

    const candidateInput =
        document.getElementById("candidateId");

    const startBtn =
        document.getElementById("startBtn");

    const startStatus =
        document.getElementById("startStatus");


    // Get Candidate ID

    candidateId =
        candidateInput.value.trim();


    // Validation

    if (!candidateId) {

        alert("Please enter Candidate ID");

        candidateInput.focus();

        return;
    }


    // Create new session

    sessionId =
        "SESSION-" + Date.now();


    // Disable button

    startBtn.disabled = true;

    startBtn.innerText =
        "Starting Interview...";


    startStatus.innerText =
        "Connecting to backend...";


    try {

        const response = await fetch(
            `${API_URL}/api/interview`,
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    sessionId: sessionId,

                    candidate: {
                        id: candidateId
                    }

                })

            }
        );


        // Check response

        if (!response.ok) {

            throw new Error(
                `Server returned ${response.status}`
            );

        }


        const data =
            await response.json();


        console.log(
            "Start Interview Response:",
            data
        );


        // Backend error

        if (data.error) {

            alert(data.error);

            return;
        }


        // Display question

        showQuestion(data);


        startStatus.innerText =
            "Interview started successfully.";


    }

    catch (error) {

        console.error(
            "Start Interview Error:",
            error
        );


        alert(
            "Backend server is not running!\n\n" +
            "Please start your FastAPI server on port 8000."
        );


        sessionId = null;


    }

    finally {

        startBtn.disabled = false;

        startBtn.innerText =
            "Start Interview";

    }

}


// ==========================================
// SUBMIT ANSWER
// ==========================================

async function submitAnswer() {

    const answerBox =
        document.getElementById("answer");

    const submitBtn =
        document.getElementById("submitBtn");


    // Get answer

    const answer =
        answerBox.value.trim();


    // Check interview started

    if (!sessionId || !candidateId) {

        alert(
            "Please start the interview first."
        );

        return;
    }


    // Check answer

    if (!answer) {

        alert(
            "Please enter your answer."
        );

        answerBox.focus();

        return;
    }


    // Disable button

    submitBtn.disabled = true;

    submitBtn.innerText =
        "Evaluating Answer...";


    try {

        const response = await fetch(
            `${API_URL}/api/interview`,
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    sessionId: sessionId,

                    candidate: {
                        id: candidateId
                    },

                    message: answer

                })

            }
        );


        // Check server response

        if (!response.ok) {

            throw new Error(
                `Server returned ${response.status}`
            );

        }


        const data =
            await response.json();


        console.log(
            "Submit Answer Response:",
            data
        );


        // Clear answer

        answerBox.value = "";


        // Interview completed

        if (data.done === true) {

            showFinalResult(data);

            return;
        }


        // Show next question

        showQuestion(data);


    }

    catch (error) {

        console.error(
            "Submit Answer Error:",
            error
        );


        alert(
            "Something went wrong while submitting your answer."
        );

    }

    finally {

        submitBtn.disabled = false;

        submitBtn.innerText =
            "Submit Answer";

    }

}


// ==========================================
// SHOW QUESTION
// ==========================================

function showQuestion(data) {

    const questionBox =
        document.getElementById("question");

    const topicBox =
        document.getElementById("topic");

    const resultBox =
        document.getElementById("result");

    const answerBox =
        document.getElementById("answer");

    const submitBtn =
        document.getElementById("submitBtn");


    // Show question

    questionBox.innerText =
        data.reply || "Question not available.";


    // Show topic

    const topic =
        data.topic || "Technical Interview";


    const questionNumber =
        data.questionNumber || "";


    topicBox.innerText =
        `Topic: ${topic} | Question: ${questionNumber}`;


    // Clear previous result

    resultBox.innerHTML = "";


    // Make answer box visible

    answerBox.style.display =
        "block";


    // Make submit button visible

    submitBtn.style.display =
        "block";


    // Show feedback if available

    if (
        data.feedback !== undefined &&
        data.feedback !== null
    ) {

        resultBox.innerHTML = `

            <div class="feedback">

                <p>
                    ${escapeHTML(data.feedback)}
                </p>

                <br>

                <p>
                    <strong>
                        Score:
                    </strong>

                    ${data.score ?? 0}/10
                </p>

            </div>

        `;

    }

}


// ==========================================
// SHOW FINAL RESULT
// ==========================================

function showFinalResult(data) {

    const questionBox =
        document.getElementById("question");

    const topicBox =
        document.getElementById("topic");

    const answerBox =
        document.getElementById("answer");

    const submitBtn =
        document.getElementById("submitBtn");

    const resultBox =
        document.getElementById("result");


    // Question area

    questionBox.innerText =
        "🎉 Interview Completed!";


    // Topic area

    topicBox.innerText =
        "📊 Final Interview Result";


    // Hide answer box

    answerBox.style.display =
        "none";


    // Hide submit button

    submitBtn.style.display =
        "none";


    // Get overall score

    const overallScore =
        data.overallScore ?? 0;


    // Get total questions

    const totalQuestions =
        data.totalQuestions ?? 0;


    // Topic scores

    let topicHTML = "";


    if (
        data.topicScores &&
        typeof data.topicScores === "object"
    ) {

        for (
            const topic in data.topicScores
        ) {

            const score =
                data.topicScores[topic];


            topicHTML += `

                <div class="topic-score">

                    <strong>
                        ${escapeHTML(topic)}
                    </strong>

                    <span class="score-number">
                        ${score}/10
                    </span>

                </div>

            `;

        }

    }


    // If no topic scores

    if (!topicHTML) {

        topicHTML = `
            <p>
                Topic-wise score is not available.
            </p>
        `;

    }


    // Final result HTML

    resultBox.innerHTML = `

        <div class="final-result">

            <h2>
                🎉 Interview Completed!
            </h2>


            <div class="overall-score">

                Overall Score:
                <strong>
                    ${overallScore}/10
                </strong>

            </div>


            <hr>


            <div class="topic-performance">

                <h3>
                    📊 Topic Performance
                </h3>

                ${topicHTML}

            </div>


            <hr>


            <p>
                📝
                <strong>
                    Total Questions:
                </strong>

                ${totalQuestions}

            </p>


            <br>


            <p>
                Thank you for completing the interview!
            </p>


            <!-- NEW INTERVIEW -->

            <button
                class="new-interview"
                onclick="startNewInterview()"
            >
                🔄 Start New Interview
            </button>

        </div>

    `;

}


// ==========================================
// START NEW INTERVIEW
// ==========================================

function startNewInterview() {

    // Reset variables

    sessionId = null;

    candidateId = null;


    // Get elements

    const candidateInput =
        document.getElementById("candidateId");

    const questionBox =
        document.getElementById("question");

    const answerBox =
        document.getElementById("answer");

    const submitBtn =
        document.getElementById("submitBtn");

    const topicBox =
        document.getElementById("topic");

    const resultBox =
        document.getElementById("result");

    const startStatus =
        document.getElementById("startStatus");


    // Reset Candidate ID

    candidateInput.value = "";


    // Reset question

    questionBox.innerText =
        "Your question will appear here...";


    // Reset answer

    answerBox.value = "";

    answerBox.style.display =
        "block";


    // Show submit button

    submitBtn.style.display =
        "block";

    submitBtn.disabled = false;

    submitBtn.innerText =
        "Submit Answer";


    // Reset topic

    topicBox.innerText = "";


    // Clear result

    resultBox.innerHTML = "";


    // Clear status

    startStatus.innerText = "";


    // Focus candidate ID

    candidateInput.focus();


    // Scroll to top

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

    if (value === null || value === undefined) {

        return "";

    }


    return String(value)

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}