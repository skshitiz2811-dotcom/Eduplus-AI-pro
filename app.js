/**
 * EduPulse AI Pro - Core Automation Architecture v3.0
 * Features: State Persistence History Trackers, Integrated Multi-tab UI layouts, Dynamic API Fetch systems.
 */

// Element State Query Hooks Mapping
const themeToggle = document.getElementById('themeToggle');
const apiKeyInput = document.getElementById('apiKeyInput');
const langSelect = document.getElementById('langSelect');
const outputContent = document.getElementById('outputContent');
const placeholderState = document.getElementById('placeholderState');
const loadingState = document.getElementById('loadingState');
const loadingText = document.getElementById('loadingText');

const analyzeInput = document.getElementById('analyzeInput');
const studyInput = document.getElementById('studyInput');
const crashSyllabusInput = document.getElementById('crashSyllabusInput');
const crashDays = document.getElementById('crashDays');

// Action Controllers Array Selectors
const btnPredictTrends = document.getElementById('btnPredictTrends');
const btnImportantUnits = document.getElementById('btnImportantUnits');
const btnQuickExplain = document.getElementById('btnQuickExplain');
const btnExplain = document.getElementById('btnExplain');
const btnQuiz = document.getElementById('btnQuiz');
const btnFlashcard = document.getElementById('btnFlashcard');
const btnTimetable = document.getElementById('btnTimetable');
const btnGenerateCrashCourse = document.getElementById('btnGenerateCrashCourse');

const btnClear = document.getElementById('btnClear');
const btnCopy = document.getElementById('btnCopy');
const btnExport = document.getElementById('btnExport');
const historyLogList = document.getElementById('historyLogList');
const btnClearHistory = document.getElementById('btnClearHistory');

// Tab Switching Nodes Routing Map
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Load Data Sequences on Application Launch
document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('gemini_api_key')) apiKeyInput.value = localStorage.getItem('gemini_api_key');
    const systemTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', systemTheme);
    renderSavedHistoryUI();
});

apiKeyInput.addEventListener('input', (e) => localStorage.setItem('gemini_api_key', e.target.value.trim()));
themeToggle.addEventListener('click', () => {
    const active = document.documentElement.getAttribute('data-theme');
    const next = active === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
});

// Structural Tab System Core Toggles
tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.add('hidden'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.remove('hidden');
    });
});

// UI Workspace State Engine Managers
function toggleWorkspaceView(state, description = "Processing components structure...") {
    if (state === 'loading') {
        loadingText.innerText = description;
        loadingState.classList.remove('hidden');
        placeholderState.classList.add('hidden');
        outputContent.classList.add('hidden');
        btnExport.classList.add('hidden');
        btnCopy.classList.add('hidden');
    } else if (state === 'output') {
        loadingState.classList.add('hidden');
        placeholderState.classList.add('hidden');
        outputContent.classList.remove('hidden');
        btnExport.classList.remove('hidden');
        btnCopy.classList.remove('hidden');
    } else {
        loadingState.classList.add('hidden');
        placeholderState.classList.remove('hidden');
        outputContent.classList.add('hidden');
        btnExport.classList.add('hidden');
        btnCopy.classList.add('hidden');
    }
}

btnClear.addEventListener('click', () => { outputContent.innerHTML = ''; toggleWorkspaceView('reset'); });
btnCopy.addEventListener('click', () => { navigator.clipboard.writeText(outputContent.innerText); alert("Content buffered into clipboard!"); });
btnExport.addEventListener('click', () => {
    const target = document.getElementById('outputContent');
    const options = { margin: 12, filename: 'EduPulse_Exam_Notes.pdf', image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } };
    html2pdf().set(options).from(target).save();
});

// Central Network API Consumer Endpoint
async function queryGemini(promptTemplate, loadingMsg, overrideInput = null) {
    const token = apiKeyInput.value.trim();
    const currentLang = langSelect.value;
    
    let activeInputSource = overrideInput;
    if (!activeInputSource) {
        if (!document.getElementById('tabAnalyze').classList.contains('hidden')) activeInputSource = analyzeInput;
        else if (!document.getElementById('tabStudy').classList.contains('hidden')) activeInputSource = studyInput;
        else activeInputSource = crashSyllabusInput;
    }
    const payloadText = activeInputSource.value.trim();

    if (!token) { alert("Please input your Gemini API Key in the top navigation bar header."); return null; }
    if (!payloadText) { alert("Please enter text variables inside the active panel field."); return null; }

    // Log Query into State History Log Container
    saveSearchToHistoryLog(payloadText);

    toggleWorkspaceView('loading', loadingMsg);
    const directive = `\n\nCRITICAL LANGUAGE INSTRUCTION: You must respond entirely in language format: "${currentLang}". If Hinglish is active, explain all technical study matters using highly intuitive conversational Hindi written in standard English alphabets mixed with standard English tech terms so anyone can catch it immediately.`;

    try {
        const networkResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: promptTemplate(payloadText) + directive }] }] })
        });
        const parsedData = await networkResponse.json();
        if (!networkResponse.ok) throw new Error(parsedData.error?.message || "Fault Network Link.");
        return parsedData.candidates[0].content.parts[0].text;
    } catch (err) {
        alert(`System Intercept Exception: ${err.message}`);
        toggleWorkspaceView('reset');
        return null;
    }
}

function formatMarkdownToHTML(text) {
    return text.replace(/\*\*(.*?)\*\"/g, '<strong>$1</strong>')
               .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
               .replace(/^### (.*?)$/gm, '<h3>$1</h3>')
               .replace(/^## (.*?)$/gm, '<h3>$1</h3>')
               .replace(/^- (.*?)$/gm, '<li>$1</li>')
               .replace(/\n/g, '<br>');
}

/* ==========================================================================
   STATE CONTEXT TRACKERS - LOCAL STORAGE SEARCH HISTORY STRATEGY
   ========================================================================== */

function saveSearchToHistoryLog(term) {
    if (term.length > 50) term = term.substring(0, 47) + "..."; // Trim heavy inputs
    let currentHistory = JSON.parse(localStorage.getItem('edupulse_history_cache')) || [];
    
    if (!currentHistory.includes(term)) {
        currentHistory.unshift(term);
        if (currentHistory.length > 8) currentHistory.pop(); // Keep top 8 capsules safe
        localStorage.setItem('edupulse_history_cache', JSON.stringify(currentHistory));
        renderSavedHistoryUI();
    }
}

function renderSavedHistoryUI() {
    let currentHistory = JSON.parse(localStorage.getItem('edupulse_history_cache')) || [];
    if (currentHistory.length === 0) {
        historyLogList.innerHTML = `<span class="no-history-text">No previous searches found.</span>`;
        return;
    }
    historyLogList.innerHTML = '';
    currentHistory.forEach(term => {
        const capsule = document.createElement('div');
        capsule.className = 'history-capsule';
        capsule.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> ${term}`;
        capsule.addEventListener('click', () => {
            // Target route input boxes based on active open view modules
            if (!document.getElementById('tabStudy').classList.contains('hidden')) {
                studyInput.value = term.replace("...", "");
                btnExplain.click();
            } else if (!document.getElementById('tabAnalyze').classList.contains('hidden')) {
                analyzeInput.value = term.replace("...", "");
                btnPredictTrends.click();
            } else {
                crashSyllabusInput.value = term.replace("...", "");
                btnGenerateCrashCourse.click();
            }
        });
        historyLogList.appendChild(capsule);
    });
}

btnClearHistory.addEventListener('click', () => {
    localStorage.removeItem('edupulse_history_cache');
    renderSavedHistoryUI();
});

/* ==========================================================================
   TAB 1 ENGINE ROUTINES - EXAM PAPER TRENDS WEIGHTAGE
   ========================================================================== */

btnPredictTrends.addEventListener('click', async () => {
    const prompt = (d) => ` Pinpoint patterns and construct a map detailing: 1. Predicted Exam Trends, 2. Question Weightage Patterns, 3. Highest Priority Repeating Topics. Syllabus Papers Matrix:\n\n"${d}"`;
    const res = await queryGemini(prompt, "Analyzing historical pattern arrays...", analyzeInput);
    if (res) { toggleWorkspaceView('output'); outputContent.innerHTML = `<h3><i class="fa-solid fa-chart-line"></i> Exam Projections & Weightage Map</h3><p>${formatMarkdownToHTML(res)}</p>`; }
});

btnImportantUnits.addEventListener('click', async () => {
    const prompt = (d) => `Extract the highest yield strategic chapters/units that a student MUST cover to score maximum passing weightage allocation thresholds:\n\n"${d}"`;
    const res = await queryGemini(prompt, "Sifting high scoring clusters...", analyzeInput);
    if (res) { toggleWorkspaceView('output'); outputContent.innerHTML = `<h3><i class="fa-solid fa-star"></i> High-Yield Strategic Units Architecture</h3><p>${formatMarkdownToHTML(res)}</p>`; }
});

/* ==========================================================================
   TAB 2 ENGINE ROUTINES - DYNAMIC MULTI-MEDIA REVIEWS
   ========================================================================== */

btnQuickExplain.addEventListener('click', async () => {
    const prompt = (t) => `Deliver the core foundational concept details of "${t}" in exactly 3 ultra high-impact short bullet points focusing on definition, utility, and concrete application examples.`;
    const res = await queryGemini(prompt, "Isolating lightning flash parameters...", studyInput);
    if (res) {
        toggleWorkspaceView('output');
        outputContent.innerHTML = `<div class="quick-insight-box"><div class="quick-insight-title"><i class="fa-solid fa-bolt"></i> Quick Core Explanation</div><p>${formatMarkdownToHTML(res)}</p></div>`;
    }
});

btnExplain.addEventListener('click', async () => {
    const searchVal = studyInput.value.trim();
    const prompt = (t) => `Deliver an optimized student guide note asset on "${t}". You MUST cleanly partition your response into sections, explicitly including a detailed "Real-World Practical Example" block and an "AI VISUAL DIAGRAM STRUCTURE" block rendered inside text code ticks using clean string text schematic designs.`;
    const res = await queryGemini(prompt, "Forging study notes and ASCII visuals...", studyInput);
    if (!res) return;

    toggleWorkspaceView('output');
    let convertedText = formatMarkdownToHTML(res);
    if (convertedText.includes('```')) {
        convertedText = convertedText.replace(/```/g, '<div class="ai-diagram-box">').replace(/<\/div><div class="ai-diagram-box">/g, '</div>');
    }

    const embeds = `
        <h3><i class="fa-solid fa-photo-film"></i> Interactive Multimedia System Feeds</h3>
        <div class="media-container">
            <div class="video-card">
                <iframe src="https://www.youtube.com/embed?listType=search&search=${encodeURIComponent(searchVal + ' lesson concept lecture')}" allowfullscreen></iframe>
                <div class="media-label">Auto Search Streaming Tube Player</div>
            </div>
            <div class="image-card">
                <img src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&auto=format&fit=crop" onerror="this.src='https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=600&auto=format&fit=crop'" alt="Context Vector Asset">
                <div class="media-label">Dynamic Visual Canvas Context Rendering</div>
            </div>
        </div>
    `;
    outputContent.innerHTML = `<h3><i class="fa-solid fa-lightbulb"></i> Integrated Subject Notes Studio</h3><div>${convertedText}</div>${embeds}`;
});

btnQuiz.addEventListener('click', async () => {
    const prompt = (t) => `Build a raw valid JSON array containing 3 high yield MCQs from topic "${t}". Avoid string ticks wrappers: [{"question":"Q text","options":["o0","o1","o2","o3"],"correctIndex":0,"explanation":"why"}]`;
    const res = await queryGemini(prompt, "Structuring evaluation assessment tokens...", studyInput);
    if (!res) return;
    try {
        let san = res.replace(/```json/g, "").replace(/```/g, "").trim();
        const data = JSON.parse(san);
        toggleWorkspaceView('output');
        outputContent.innerHTML = `<h3><i class="fa-solid fa-clipboard-question"></i> Real-time Evaluation Framework</h3>`;
        data.forEach((q, idx) => {
            const block = document.createElement('div'); block.className = 'quiz-card';
            block.innerHTML = `<p class="quiz-question"><strong>Q${idx+1}:</strong> ${q.question}</p>`;
            const optDiv = document.createElement('div'); optDiv.className = 'quiz-options';
            q.options.forEach((o, oIdx) => {
                const b = document.createElement('button'); b.className = 'option-btn'; b.innerText = o;
                b.onclick = () => {
                    optDiv.querySelectorAll('.option-btn').forEach(x => x.disabled = true);
                    if(oIdx === q.correctIndex) b.classList.add('correct');
                    else { b.classList.add('wrong'); optDiv.children[q.correctIndex].classList.add('correct'); }
                    const exp = document.createElement('p'); exp.style.cssText = "margin-top:0.5rem; font-size:0.8rem; color:var(--text-muted); font-style:italic;";
                    exp.innerHTML = `<strong>Feedback:</strong> ${q.explanation}`; block.appendChild(exp);
                };
                optDiv.appendChild(b);
            });
            block.appendChild(optDiv); outputContent.appendChild(block);
        });
    } catch(e) { toggleWorkspaceView('output'); outputContent.innerText = res; }
});

btnFlashcard.addEventListener('click', async () => {
    const prompt = (t) => `Build 3 core flashcards for "${t}". Output strictly JSON matrix structures: [{"front":"Term query","back":"Short definition"}]`;
    const res = await queryGemini(prompt, "Assembling flippable memory nodes...", studyInput);
    if (!res) return;
    try {
        let clean = res.replace(/```json/g, "").replace(/```/g, "").trim();
        const obj = JSON.parse(clean);
        toggleWorkspaceView('output'); outputContent.innerHTML = `<h3><i class="fa-solid fa-layer-group"></i> Revision Flashcard System</h3>`;
        const div = document.createElement('div'); div.className = 'flashcards-container';
        obj.forEach(x => {
            const card = document.createElement('div'); card.className = 'flashcard';
            card.innerHTML = `<div class="flashcard-inner"><div class="flashcard-front">${x.front}</div><div class="flashcard-back">${x.back}</div></div>`;
            card.onclick = () => card.classList.toggle('flipped'); div.appendChild(card);
        });
        outputContent.appendChild(div);
    } catch(e) { toggleWorkspaceView('output'); outputContent.innerText = res; }
});

btnTimetable.addEventListener('click', async () => {
    const prompt = (t) => `Generate a structured 5-day tracker preparation routine for "${t}". Respond strictly using a valid raw JSON array block: [{"day":"Day Name","task":"Action checkpoints details"}]`;
    const res = await queryGemini(prompt, "Plotting calendar metrics arrays...", studyInput);
    if (!res) return;
    try {
        let clean = res.replace(/```json/g, "").replace(/```/g, "").trim();
        const data = JSON.parse(clean);
        toggleWorkspaceView('output'); outputContent.innerHTML = `<h3><i class="fa-solid fa-calendar-days"></i> AI Study Tracker Timetable</h3>`;
        const grid = document.createElement('div'); grid.className = 'timetable-grid';
        data.forEach(x => {
            const d = document.createElement('div'); d.className = 'timetable-day';
            d.innerHTML = `<div class="day-title">${x.day}</div><div class="day-task">${x.task}</div>`; grid.appendChild(d);
        });
        outputContent.appendChild(grid);
    } catch(e) { toggleWorkspaceView('output'); outputContent.innerText = res; }
});

/* ==========================================================================
   TAB 3: NEW ENGINE ACTION - EMERGENCY CRASH COURSE GENERATOR
   ========================================================================== */

btnGenerateCrashCourse.addEventListener('click', async () => {
    const remainingDaysVal = crashDays.value;
    const crashPrompt = (syllabus) => `You are an elite academic lifesaver tutor. A student has only ${remainingDaysVal} days left before their major exam and needs to pass. Analyze this syllabus and generate an emergency "Pass Guarantee Strategy". 
    You MUST prioritize content into a high-impact daily routine.
    For each day, provide:
    1. The Absolute Most Important Topics to study (which carry maximum marks).
    2. A highly intuitive, simple explanation of those topics with short practical examples.
    3. Essential expected exam definitions or formulas.
    Keep the tone highly motivating, simple, and direct. Syllabus: \n\n"${syllabus}"`;

    const res = await queryGemini(crashPrompt, `Forging a ${remainingDaysVal}-day emergency escape route...`, crashSyllabusInput);
    if (res) {
        toggleWorkspaceView('output');
        outputContent.innerHTML = `
            <div class="crash-alert-header">
                <i class="fa-solid fa-triangle-exclamation"></i> 
                <strong>Emergency Mode Activated:</strong> Generated a customized high-yield <strong>${remainingDaysVal}-Day Strategy</strong> based on your syllabus weightage metrics.
            </div>
            <h3><i class="fa-solid fa-radiation"></i> Pass-Guarantee Crash Course Syllabus</h3>
            <p>${formatMarkdownToHTML(res)}</p>
        `;
    }
});

/* ==========================================================================
   SPEECH INPUT CAPTURE UTILITY LAYER CONFIGS
   ========================================================================== */

function initVoiceTracker(btn, field) {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
        const rec = new Speech(); rec.continuous = false; rec.lang = 'en-US';
        btn.onclick = () => { if (btn.classList.contains('recording')) rec.stop(); else { btn.classList.add('recording'); field.placeholder = "Listening live... speak details now..."; rec.start(); } };
        rec.onresult = (e) => { field.value += " " + e.results[0][0].transcript; };
        rec.onend = () => { btn.classList.remove('recording'); field.placeholder = "Parameters captured."; };
        rec.onerror = () => btn.classList.remove('recording');
    } else { btn.style.display = 'none'; }
}
initVoiceTracker(document.getElementById('btnVoiceAnalyze'), analyzeInput);
initVoiceTracker(document.getElementById('btnVoiceStudy'), studyInput);

/* ==========================================================================
   SMART DOUBT SOLVER INTERACTIVE REAL-TIME BOT LAYERS
   ========================================================================== */

const chatbotContainer = document.getElementById('chatbotContainer');
const toggleChat = document.getElementById('toggleChat');
const chatLogs = document.getElementById('chatLogs');
const chatInput = document.getElementById('chatInput');
const btnSendChat = document.getElementById('btnSendChat');

toggleChat.onclick = () => {
    const isMin = chatbotContainer.classList.toggle('minimized');
    toggleChat.innerHTML = isMin ? '<i class="fa-solid fa-chevron-up"></i>' : '<i class="fa-solid fa-chevron-down"></i>';
};

async function handleBotQuestionFlow() {
    const query = chatInput.value.trim(); const token = apiKeyInput.value.trim(); const currentLang = langSelect.value;
    if (!query) return; if (!token) { alert("Please provide API Key in the top header tracking zone."); return; }

    const uNode = document.createElement('div'); uNode.className = 'msg user'; uNode.innerText = query; chatLogs.appendChild(uNode);
    chatInput.value = ''; chatLogs.scrollTop = chatLogs.scrollHeight;

    const bNode = document.createElement('div'); bNode.className = 'msg bot'; bNode.innerText = "Analyzing variables..."; chatLogs.appendChild(bNode);
    chatLogs.scrollTop = chatLogs.scrollHeight;

    try {
        const req = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${token}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: `Resolve this student technical doubt immediately with clear definitions in simple friendly conversational words using language mode "${currentLang}":\n\n"${query}"` }] }] })
        });
        const resData = await req.json(); bNode.innerText = resData.candidates[0].content.parts[0].text;
    } catch(e) { bNode.innerText = "Sync failure. Check key properties."; }
    chatLogs.scrollTop = chatLogs.scrollHeight;
}
btnSendChat.onclick = handleBotQuestionFlow;
chatInput.onkeydown = (e) => { if (e.key === 'Enter') handleBotQuestionFlow(); };