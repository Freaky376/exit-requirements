const introScreen = document.getElementById("introScreen");
const questionScreen = document.getElementById("questionScreen");
const endingScreen = document.getElementById("endingScreen");
const startBtn = document.getElementById("startBtn");
const nextBtn = document.getElementById("nextBtn");
const stepCount = document.getElementById("stepCount");
const totalQuestions = document.getElementById("totalQuestions");
const questionTitle = document.getElementById("questionTitle");
const questionSubtitle = document.getElementById("questionSubtitle");
const questionBody = document.getElementById("questionBody");
const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const preludeBtn = document.getElementById("preludeBtn");
const landingPrelude = document.getElementById("landingPrelude");
const landingReveal = document.getElementById("landingReveal");
const yesResultBox = document.getElementById("yesResultBox");
const openChatLink = document.getElementById("openChatLink");
const downloadAnswersBtn = document.getElementById("downloadAnswersBtn");
const copyAnswersBtn = document.getElementById("copyAnswersBtn");
const saveStatusText = document.getElementById("saveStatusText");
const finalMessage = document.getElementById("finalMessage");
const finalButtons = document.getElementById("finalButtons");
const bgMusic = document.getElementById("bgMusic");
const dustLayer = document.getElementById("dustLayer");
const lightningLayer = document.getElementById("lightningLayer");
const FORMSPREE_ENDPOINT = "https://formspree.io/f/xaqakyyg";

const hoverMessages = [
  "pag sure uy 😏",
  "Ayaw nag atik-atik dira",
  "Botbot spotted.🚨",
  "Hala sya, di jud muangkon",
  "Tug an nalang dira 😊",
  "Ayaw nag kaulaw",
  "Sure jud?",
];

const questions = [
  {
    type: "text",
    title: "Unsa gyud diay gikasuk-an nimo sa ako gabei?",
    subtitle: ""
  },
  {
    type: "text_with_choices",
    title: "Gibuhat ko raman ta to gabei kay gusto lang tika taga-ag assurance nga seryoso jud kos imoha. Unsa man na klase sa assurance imong ginapangita?",
    subtitle: "Pick one option or type your own answer in Others.",
    options: [
      "Term insurance (10 years locked-in love policy)",
      "Whole life insurance (bahalag magkina-unsa, kita gihapon)",
      "Health insurance (apil na anti-overthink coverage)",
      "Travel insurance (para safe ta sa future adventures)"
    ]
  },
  {
    type: "text",
    title: "I delete ko raman unta to taod-taod, pero ngano imong kong gibulagan? *ay gitulogan?",
    subtitle: ""
  }
];

let index = 0;
const answers = {};
let lastNoMoveAt = 0;
let hasStartedMusic = false;
let hasPlayedIntroMusicEffects = false;
const MUSIC_START_OFFSET = 4;
let isFinalQuestionActive = false;
let latestSubmission = null;
let isSubmittingYes = false;

if (totalQuestions) {
  totalQuestions.textContent = String(questions.length);
}

function show(element) {
  element.classList.remove("hidden");
}

function hide(element) {
  element.classList.add("hidden");
}

function revealLandingContent() {
  if (!landingPrelude || !landingReveal || !landingReveal.classList.contains("hidden")) return;
  landingPrelude.classList.add("landing-prelude-exit");
  window.setTimeout(() => {
    hide(landingPrelude);
    show(landingReveal);
    landingReveal.classList.add("landing-reveal-enter");
    window.setTimeout(() => {
      landingReveal.classList.remove("landing-reveal-enter");
    }, 500);
  }, 140);
}

function triggerSadLightningEffects() {
  if (!introScreen || !lightningLayer) return;
  introScreen.classList.add("sad-lightning-active");

  const strikes = 3;
  for (let i = 0; i < strikes; i += 1) {
    window.setTimeout(() => {
      const bolt = document.createElement("span");
      bolt.className = "lightning-bolt";
      bolt.style.left = `${randomRange(16, 84)}%`;
      bolt.style.transform = `rotate(${randomRange(-20, 20)}deg)`;
      lightningLayer.appendChild(bolt);
      window.setTimeout(() => bolt.remove(), 560);
    }, i * 220);
  }

  window.setTimeout(() => {
    introScreen.classList.remove("sad-lightning-active");
  }, 1500);
}

function waitForAudioMetadata(audio) {
  if (!audio) return Promise.resolve();
  if (audio.readyState >= 1) return Promise.resolve();
  return new Promise((resolve) => {
    const onLoaded = () => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      resolve();
    };
    audio.addEventListener("loadedmetadata", onLoaded, { once: true });
    audio.load();
  });
}

function seekMusicToOffset(audio, offsetSeconds) {
  if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
  const target = Math.min(offsetSeconds, Math.max(0, audio.duration - 0.05));
  if (Math.abs(audio.currentTime - target) < 0.15) return;
  try {
    audio.currentTime = target;
  } catch (_err) {
    // Ignore seek errors; caller can retry.
  }
}

async function playBackgroundMusic(forceFromOffset = false) {
  if (!bgMusic) return false;
  if (hasStartedMusic && !bgMusic.paused) {
    if (forceFromOffset) seekMusicToOffset(bgMusic, MUSIC_START_OFFSET);
    return true;
  }
  bgMusic.volume = 0.55;
  bgMusic.muted = false;
  bgMusic.loop = true;
  await waitForAudioMetadata(bgMusic);
  if (forceFromOffset) seekMusicToOffset(bgMusic, MUSIC_START_OFFSET);

  if (forceFromOffset) {
    bgMusic.addEventListener(
      "playing",
      () => {
        seekMusicToOffset(bgMusic, MUSIC_START_OFFSET);
      },
      { once: true }
    );
  }

  try {
    await bgMusic.play();
    if (forceFromOffset) {
      // Double-seek after play for browsers that ignore pre-play seeks.
      seekMusicToOffset(bgMusic, MUSIC_START_OFFSET);
      window.setTimeout(() => seekMusicToOffset(bgMusic, MUSIC_START_OFFSET), 80);
    }
    hasStartedMusic = true;
    triggerIntroMusicEffects();
    return true;
  } catch (_err) {
    // Keep this false so next user interaction can retry.
    hasStartedMusic = false;
    return false;
  }
}

async function playBackgroundMusicFromFirstProceed() {
  if (!bgMusic) return false;
  hasStartedMusic = false;
  return playBackgroundMusic(true);
}

async function ensureMusicStarted() {
  if (!bgMusic) return false;
  return playBackgroundMusic();
}

function stopBackgroundMusic() {
  if (!bgMusic) return;
  bgMusic.pause();
  bgMusic.currentTime = 0;
}

function triggerIntroMusicEffects() {
  if (hasPlayedIntroMusicEffects) return;
  hasPlayedIntroMusicEffects = true;
  introScreen.classList.add("music-intro-active");
  spawnDustBurst(26, 0);
  spawnDustBurst(20, 900);
  spawnDustBurst(18, 1800);
  setTimeout(() => {
    introScreen.classList.remove("music-intro-active");
  }, 3400);
}

function spawnDustBurst(count, delayMs) {
  if (!dustLayer) return;
  window.setTimeout(() => {
    for (let i = 0; i < count; i += 1) {
      const dust = document.createElement("span");
      dust.className = "dust";
      dust.style.left = `${randomRange(2, 98)}%`;
      dust.style.top = `${randomRange(40, 96)}%`;
      dust.style.animationDelay = `${i * 35}ms`;
      dust.style.setProperty("--dx", `${randomRange(-45, 45)}px`);
      dust.style.setProperty("--rise", `${randomRange(80, 180)}px`);
      dustLayer.appendChild(dust);
      setTimeout(() => dust.remove(), 3200);
    }
  }, delayMs);
}

if (bgMusic) {
  bgMusic.addEventListener("loadedmetadata", () => {
    if (!hasStartedMusic && Number.isFinite(bgMusic.duration) && bgMusic.duration > MUSIC_START_OFFSET) {
      bgMusic.currentTime = MUSIC_START_OFFSET;
    }
  });

  bgMusic.addEventListener("error", () => {
    hasStartedMusic = false;
    // Do not hard-lock audio; allow retries on next user interaction.
  });
}

function renderQuestion() {
  const q = questions[index];
  stepCount.textContent = String(index + 1);
  questionTitle.textContent = q.title;
  questionSubtitle.textContent = q.subtitle || "";
  questionBody.innerHTML = "";

  if (q.type === "text") {
    questionBody.innerHTML = `
      <textarea
        id="shortAnswerInput"
        rows="4"
        placeholder="Type your answer here..."
        style="width:100%;border:1px solid rgba(255,255,255,0.18);border-radius:10px;padding:12px;background:rgba(0,0,0,0.2);color:inherit;font-size:16px;resize:vertical;"
      ></textarea>
    `;
  } else if (q.type === "text_with_choices") {
    const optionsHtml = q.options
      .map(
        (option, i) => `
        <label class="choice">
          <input type="radio" name="q${index}_choice" value="${option}" />
          <span>${i + 1}. ${option}</span>
        </label>
      `
      )
      .join("");

    questionBody.innerHTML = `
      <div style="display:grid;gap:10px;">
        ${optionsHtml}
        <label style="font-weight:600;margin-top:4px;">Others (specify):</label>
        <textarea
          id="othersInput"
          rows="3"
          placeholder="Type your custom answer here..."
          style="width:100%;border:1px solid rgba(255,255,255,0.18);border-radius:10px;padding:12px;background:rgba(0,0,0,0.2);color:inherit;font-size:16px;resize:vertical;"
        ></textarea>
      </div>
    `;
  }
}

function saveCurrentAnswer() {
  const q = questions[index];
  if (q.type === "text") {
    const input = document.getElementById("shortAnswerInput");
    const value = input.value.trim();
    if (!value) {
      alert("This field cannot be blank.");
      return false;
    }
    answers[index] = value;
    return true;
  }

  if (q.type === "text_with_choices") {
    const selected = document.querySelector(`input[name="q${index}_choice"]:checked`);
    const othersInput = document.getElementById("othersInput");
    const othersValue = othersInput ? othersInput.value.trim() : "";

    if (!selected && !othersValue) {
      alert("Please select an option or fill in Others.");
      return false;
    }

    answers[index] = {
      selectedOption: selected ? selected.value : "",
      others: othersValue
    };
    return true;
  }

  return false;
}

function randomRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function moveNoButton() {
  const yesRect = yesBtn.getBoundingClientRect();
  const containerRect = finalButtons.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();
  const maxX = Math.max(0, containerRect.width - btnRect.width);
  const maxY = Math.max(0, containerRect.height - btnRect.height);
  const yesLeft = yesRect.left - containerRect.left;
  const yesRight = yesRect.right - containerRect.left;
  const yesTop = yesRect.top - containerRect.top;
  const yesBottom = yesRect.bottom - containerRect.top;

  let x = 0;
  let y = 0;
  let attempts = 0;
  do {
    x = randomRange(0, Math.floor(maxX));
    y = randomRange(0, Math.floor(maxY));
    attempts += 1;
    const noLeft = x;
    const noRight = x + btnRect.width;
    const noTop = y;
    const noBottom = y + btnRect.height;
    const overlap =
      noLeft < yesRight + 36 &&
      noRight > yesLeft - 36 &&
      noTop < yesBottom + 24 &&
      noBottom > yesTop - 24;
    if (!overlap) break;
  } while (attempts < 16);

  noBtn.style.left = `${x}px`;
  noBtn.style.top = `${y}px`;
  noBtn.style.transform = `scale(${Math.random() > 0.55 ? 1.02 : 0.98})`;
}

function alignNoButtonBesideYes() {
  const containerRect = finalButtons.getBoundingClientRect();
  const yesRect = yesBtn.getBoundingClientRect();
  const noRect = noBtn.getBoundingClientRect();
  const gap = 14;
  const x = yesRect.right - containerRect.left + gap;
  const y = yesRect.top - containerRect.top;
  const maxX = Math.max(0, containerRect.width - noRect.width);
  const maxY = Math.max(0, containerRect.height - noRect.height);
  noBtn.style.left = `${Math.min(Math.max(0, x), maxX)}px`;
  noBtn.style.top = `${Math.min(Math.max(0, y), maxY)}px`;
  noBtn.style.transform = "scale(1)";
}

function evadeNoButton() {
  const now = Date.now();
  // Make it challenging but still "almost clickable".
  if (now - lastNoMoveAt < 130) return;
  lastNoMoveAt = now;
  moveNoButton();
  randomHoverMessage();
}

function randomHoverMessage() {
  const msg = hoverMessages[randomRange(0, hoverMessages.length - 1)];
  finalMessage.textContent = msg;
}

function startFinalScene() {
  hide(questionScreen);
  show(endingScreen);
  isFinalQuestionActive = true;
  if (yesResultBox) hide(yesResultBox);
  document.body.classList.add("dramatic");
  endingScreen.classList.add("celebrate");
  setTimeout(() => endingScreen.classList.remove("celebrate"), 400);
  alignNoButtonBesideYes();
}

function buildSubmissionPayload(finalDecision) {
  const normalizedAnswers = questions.map((q, i) => ({
    questionNumber: i + 1,
    question: q.title,
    answer: answers[i] ?? ""
  }));

  return {
    submittedAt: new Date().toISOString(),
    finalDecision,
    answers: normalizedAnswers
  };
}

function saveSubmissionToLocal(payload) {
  try {
    const key = "exitInterviewSubmissions";
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    existing.push(payload);
    localStorage.setItem(key, JSON.stringify(existing, null, 2));
    localStorage.setItem("latestExitInterviewSubmission", JSON.stringify(payload, null, 2));
    if (saveStatusText) saveStatusText.textContent = "Answers saved locally on this browser.";
  } catch (_err) {
    if (saveStatusText) saveStatusText.textContent = "Could not save locally, but you can still copy/download.";
  }
}

function downloadSubmission(payload) {
  const filename = `exit-interview-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function sendSubmissionToFormspree(payload) {
  try {
    const response = await fetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });
    return response.ok;
  } catch (_err) {
    return false;
  }
}

startBtn.addEventListener("click", async () => {
  await ensureMusicStarted();
  hide(introScreen);
  show(questionScreen);
  renderQuestion();
});

if (preludeBtn) {
  preludeBtn.addEventListener("click", () => {
    // Show the reveal immediately for a snappier first impression.
    triggerSadLightningEffects();
    revealLandingContent();

    // Start music in background (forced from 4s) without blocking UI reveal.
    playBackgroundMusicFromFirstProceed().catch(() => {});
  });
}

nextBtn.addEventListener("click", () => {
  if (!saveCurrentAnswer()) return;

  if (index < questions.length - 1) {
    index += 1;
    renderQuestion();
    return;
  }

  startFinalScene();
});

yesBtn.addEventListener("click", async () => {
  if (!isFinalQuestionActive || isSubmittingYes) return;
  isSubmittingYes = true;
  const originalYesLabel = yesBtn.textContent;
  yesBtn.disabled = true;
  yesBtn.classList.add("loading-state");
  yesBtn.textContent = "Submitting...";

  latestSubmission = buildSubmissionPayload("yes");
  saveSubmissionToLocal(latestSubmission);
  const sent = await sendSubmissionToFormspree(latestSubmission);
  if (saveStatusText) {
    saveStatusText.textContent = sent
      ? "Answers submitted successfully."
      : "Submission failed. You can still Download Answers.";
  }
  if (yesResultBox) show(yesResultBox);
  finalMessage.textContent = "";
  endingScreen.classList.add("celebrate");
  setTimeout(() => endingScreen.classList.remove("celebrate"), 450);
  launchConfetti();

  yesBtn.classList.remove("loading-state");
  yesBtn.disabled = false;
  yesBtn.textContent = originalYesLabel;
  isSubmittingYes = false;
});

noBtn.addEventListener("mouseenter", evadeNoButton);
noBtn.addEventListener("pointerenter", evadeNoButton);
noBtn.addEventListener("focus", evadeNoButton);
noBtn.addEventListener("touchstart", (event) => {
  event.preventDefault();
  evadeNoButton();
});

finalButtons.addEventListener("mousemove", (event) => {
  const btnRect = noBtn.getBoundingClientRect();
  const btnCenterX = btnRect.left + btnRect.width / 2;
  const btnCenterY = btnRect.top + btnRect.height / 2;
  const dx = event.clientX - btnCenterX;
  const dy = event.clientY - btnCenterY;
  const distance = Math.hypot(dx, dy);

  if (distance < 58) {
    evadeNoButton();
  }
});

noBtn.addEventListener("pointerdown", (event) => {
  if (!isFinalQuestionActive) return;
  event.preventDefault();
  evadeNoButton();
});

noBtn.addEventListener("click", (event) => {
  if (!isFinalQuestionActive) return;
  event.preventDefault();
  event.stopPropagation();
  finalMessage.textContent =
    "⚠️ System Error: This response is not accepted at this time. Please reconsider your answer.";
  evadeNoButton();
});

if (downloadAnswersBtn) {
  downloadAnswersBtn.addEventListener("click", () => {
    if (!latestSubmission) latestSubmission = buildSubmissionPayload("yes");
    downloadSubmission(latestSubmission);
    if (saveStatusText) saveStatusText.textContent = "Answers downloaded.";
  });
}

if (copyAnswersBtn) {
  copyAnswersBtn.addEventListener("click", async () => {
    if (!latestSubmission) latestSubmission = buildSubmissionPayload("yes");
    try {
      await navigator.clipboard.writeText(JSON.stringify(latestSubmission, null, 2));
      if (saveStatusText) saveStatusText.textContent = "Answers copied to clipboard.";
    } catch (_err) {
      if (saveStatusText) saveStatusText.textContent = "Clipboard blocked. Please use Download Answers.";
    }
  });
}

if (openChatLink) {
  openChatLink.addEventListener("click", () => {
    stopBackgroundMusic();
  });
}

function launchConfetti() {
  const burst = 22;
  for (let i = 0; i < burst; i += 1) {
    const dot = document.createElement("span");
    dot.style.position = "fixed";
    dot.style.left = `${randomRange(10, 90)}vw`;
    dot.style.top = `${randomRange(10, 35)}vh`;
    dot.style.width = "10px";
    dot.style.height = "10px";
    dot.style.borderRadius = "50%";
    dot.style.pointerEvents = "none";
    dot.style.zIndex = "1000";
    dot.style.background = ["#ffd166", "#6c8cff", "#ff5e7a", "#2fbf71"][randomRange(0, 3)];
    dot.style.transition = "transform 900ms ease, opacity 900ms ease";
    document.body.appendChild(dot);

    requestAnimationFrame(() => {
      dot.style.transform = `translate(${randomRange(-140, 140)}px, ${randomRange(180, 360)}px)`;
      dot.style.opacity = "0";
    });

    setTimeout(() => dot.remove(), 950);
  }
}
