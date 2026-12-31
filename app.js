(() => {
  "use strict";

  const WORDS = window.SPELLQUEST_WORDS || [];
  const STORAGE_KEY = "spellquest-progress-v1";

  const TRACKS = [
    {
      id: "starter",
      title: "Starter",
      grades: "Grades 1 to 5",
      blurb: "Short, friendly words to build confidence.",
    },
    {
      id: "builder",
      title: "Builder",
      grades: "Grades 6 to 9",
      blurb: "School vocabulary and spelling patterns.",
    },
    {
      id: "challenger",
      title: "Challenger",
      grades: "Grades 10 to 11",
      blurb: "Competition words and tricky patterns.",
    },
    {
      id: "elite",
      title: "Elite",
      grades: "Grades 12 to 13",
      blurb: "Rare spellings and advanced vocabulary.",
    },
    {
      id: "open",
      title: "Open",
      grades: "Students & adults",
      blurb: "Speaking, study, and real-world words.",
    },
  ];

  const TIERS = [
    { id: 1, name: "Spark", words: 8, lives: 5, hints: 3 },
    { id: 2, name: "Flame", words: 10, lives: 4, hints: 2 },
    { id: 3, name: "Blaze", words: 12, lives: 3, hints: 2 },
    { id: 4, name: "Inferno", words: 12, lives: 3, hints: 1 },
    { id: 5, name: "Thunder", words: 15, lives: 3, hints: 1 },
    { id: 6, name: "Storm", words: 15, lives: 3, hints: 1 },
    { id: 7, name: "Comet", words: 15, lives: 3, hints: 1 },
    { id: 8, name: "Meteor", words: 15, lives: 3, hints: 1 },
    { id: 9, name: "Galaxy", words: 15, lives: 3, hints: 1 },
    { id: 10, name: "Nova", words: 15, lives: 3, hints: 1 },
    { id: 11, name: "Titan", words: 16, lives: 3, hints: 1 },
    { id: 12, name: "Phoenix", words: 16, lives: 3, hints: 1 },
    { id: 13, name: "Dragon", words: 16, lives: 3, hints: 1 },
    { id: 14, name: "Voyager", words: 16, lives: 3, hints: 1 },
    { id: 15, name: "Guardian", words: 18, lives: 3, hints: 1 },
    { id: 16, name: "Champion", words: 18, lives: 3, hints: 1 },
    { id: 17, name: "Master", words: 18, lives: 3, hints: 1 },
    { id: 18, name: "Grandmaster", words: 18, lives: 2, hints: 1 },
    { id: 19, name: "Legend", words: 18, lives: 2, hints: 1 },
    { id: 20, name: "Crown", words: 20, lives: 2, hints: 0 },
  ];

  // Games with stages: true use the map of levels and stages.
  const MODES = [
    { id: "bee", title: "Classic Bee", kicker: "Listen and spell", art: "assets/spellquest-bee-mode.png", stages: true, blurb: "Hear the word, then type it." },
    { id: "hive", title: "Letter Hive", kicker: "Seven letters", art: "assets/spellquest-hive-mode.png", blurb: "Make words from the letters in the hive." },
    { id: "scramble", title: "Word Scramble", kicker: "Mixed letters", art: "assets/spellquest-scramble-mode.jpg", stages: true, blurb: "Put the letters back in the right order." },
    { id: "missing", title: "Missing Letters", kicker: "Fill the gaps", art: "assets/spellquest-missing-mode.jpg", stages: true, blurb: "Some letters are gone. Type the whole word." },
    { id: "pick", title: "Spot the Spelling", kicker: "Four choices", art: "assets/spellquest-spot-mode.jpg", stages: true, blurb: "Choose the only correct spelling." },
    { id: "speed", title: "Speed Round", kicker: "Sixty seconds", art: "assets/spellquest-speed-mode.jpg", blurb: "Spell as many words as you can before time runs out." },
    { id: "daily", title: "Daily Challenge", kicker: "New every day", art: "assets/spellquest-daily-mode.jpg", blurb: "The same ten words for every player. One scored try a day." },
    { id: "mistakes", title: "My Mistakes", kicker: "Practice", art: "assets/spellquest-mistakes-mode.jpg", blurb: "Practise the words you missed until you get them right." },
  ];

  const STAGES_PER_TIER = 5;
  const SPEED_SECONDS = 60;
  const DAILY_WORDS = 10;
  const MAX_MISTAKES = 200;
  const SPELLINGS = new Set(WORDS.flatMap((w) => (w.alt ? [w.word, w.alt] : [w.word])));

  const state = {
    track: null,
    mode: "bee",
    progress: loadProgress(),
    bee: null,
    hive: null,
  };

  const $ = (id) => document.getElementById(id);
  const screens = {
    home: $("screen-home"),
    how: $("screen-how"),
    track: $("screen-track"),
    mode: $("screen-mode"),
    map: $("screen-map"),
    bee: $("screen-bee"),
    hive: $("screen-hive"),
    result: $("screen-result"),
    leaderboard: $("screen-leaderboard"),
  };

  function loadProgress() {
    const base = defaultProgress();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      const cleared = { ...base.cleared };
      if (saved.cleared && typeof saved.cleared === "object") {
        TRACKS.forEach((t) => {
          cleared[t.id] = { ...(saved.cleared[t.id] || {}) };
        });
      }
      return {
        cleared,
        highScore: Number(saved.highScore) || 0,
        hiveBest: Number(saved.hiveBest) || 0,
        best: { ...(saved.best || {}) },
        missed: { ...(saved.missed || {}) },
        daily: { ...(saved.daily || {}) },
      };
    } catch {
      return base;
    }
  }

  function defaultProgress() {
    const cleared = {};
    TRACKS.forEach((t) => {
      cleared[t.id] = {};
    });
    return { cleared, highScore: 0, hiveBest: 0, best: {}, missed: {}, daily: {} };
  }

  function storeProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      /* storage is full or blocked: the game still works */
    }
  }

  function saveProgress() {
    storeProgress();
    // Cloud sync when signed in (Asgardeo + Netlify API)
    const auth = window.SpellQuestAuth && window.SpellQuestAuth.getAuth();
    if (auth && auth.signedIn && window.SpellQuestAPI) {
      window.SpellQuestAPI.saveCloudProgress({
        cleared: state.progress.cleared,
        highScore: state.progress.highScore,
        hiveBest: state.progress.hiveBest,
        best: state.progress.best,
        missed: state.progress.missed,
        daily: state.progress.daily,
        track: state.track,
        displayName: auth.user && auth.user.name,
      }).catch(() => {});
    }
  }

  async function mergeCloudProgress() {
    const auth = window.SpellQuestAuth && window.SpellQuestAuth.getAuth();
    if (!auth || !auth.signedIn || !window.SpellQuestAPI) return;
    const res = await window.SpellQuestAPI.loadCloudProgress();
    if (!res.ok || !res.data || !res.data.progress) return;
    const cloud = res.data.progress;
    const local = state.progress;
    const mergedCleared = { ...defaultProgress().cleared };
    TRACKS.forEach((t) => {
      mergedCleared[t.id] = {
        ...(cloud.cleared && cloud.cleared[t.id] ? cloud.cleared[t.id] : {}),
        ...(local.cleared[t.id] || {}),
      };
    });
    const best = { ...(cloud.best || {}) };
    Object.entries(local.best).forEach(([k, v]) => {
      best[k] = Math.max(Number(best[k]) || 0, Number(v) || 0);
    });
    const missed = {};
    const daily = {};
    TRACKS.forEach(({ id }) => {
      const a = (cloud.missed && cloud.missed[id]) || [];
      missed[id] = [...new Set([...a, ...(local.missed[id] || [])])].slice(-MAX_MISTAKES);
      const days = [cloud.daily && cloud.daily[id], local.daily[id]].filter(Boolean);
      days.sort((x, y) => (x.date === y.date ? x.streak - y.streak : x.date < y.date ? -1 : 1));
      if (days.length) daily[id] = days[days.length - 1];
    });
    state.progress = {
      cleared: mergedCleared,
      highScore: Math.max(Number(cloud.highScore) || 0, Number(local.highScore) || 0),
      hiveBest: Math.max(Number(cloud.hiveBest) || 0, Number(local.hiveBest) || 0),
      best,
      missed,
      daily,
    };
    storeProgress();
  }

  function fillSelect(id, options, value) {
    $(id).innerHTML = options
      .map((o) => `<option value="${o.id}">${escapeText(o.title)}</option>`)
      .join("");
    $(id).value = value;
  }

  function openScores() {
    const games = MODES.filter((m) => m.id !== "mistakes");
    fillSelect("score-mode", games, games.some((m) => m.id === state.mode) ? state.mode : "bee");
    fillSelect("score-track", TRACKS, state.track || "starter");
    $("score-name").value = localStorage.getItem("spellquest-display-name") || "";
    showScreen("leaderboard");
    refreshLeaderboard();
  }

  function renderMyBest(track) {
    const rows = MODES.filter((m) => m.id !== "mistakes").map((m) => {
      const best = Number(state.progress.best[`${track}|${m.id}`]) || 0;
      const done = m.stages
        ? Object.keys(state.progress.cleared[track] || {}).filter((k) =>
            m.id === "bee" ? !k.includes(":") : k.startsWith(`${m.id}:`)
          ).length
        : 0;
      const stages = m.stages ? `${done} of ${TIERS.length * STAGES_PER_TIER} stages` : "";
      return `<li><span>${m.title}</span> <strong>${best}</strong> <span class="lb-meta">${stages}</span></li>`;
    });
    $("my-best-list").innerHTML = rows.join("");
  }

  async function refreshLeaderboard() {
    const list = $("leaderboard-list");
    if (!list || !window.SpellQuestAPI) return;
    const track = $("score-track").value || "starter";
    const mode = $("score-mode").value || "bee";
    renderMyBest(track);
    list.innerHTML = "<li>Loading…</li>";
    const res = await window.SpellQuestAPI.getLeaderboard(track, mode);
    if (track !== $("score-track").value || mode !== $("score-mode").value) return;
    if (!res.ok) {
      list.innerHTML =
        "<li>The scoreboard is not available right now. You can still play.</li>";
      return;
    }
    const scores = (res.data && res.data.scores) || [];
    if (!scores.length) {
      list.innerHTML = "<li>No scores here yet. Be the first!</li>";
      return;
    }
    list.innerHTML = scores
      .slice(0, 20)
      .map(
        (row, i) =>
          `<li><strong>${i + 1}.</strong> ${escapeText(row.name)}: ${row.score} pts <span class="lb-meta">${new Date(row.at).toLocaleDateString("en-GB")}</span></li>`
      )
      .join("");
  }

  function escapeText(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function showScreen(name) {
    if (name !== "bee" && state.bee) {
      // Leaving a round: stop the clock, the voice and any waiting word
      stopClock();
      state.bee = null;
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    }
    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle("hidden", key !== name);
    });
    if ($("btn-home")) $("btn-home").hidden = name === "home";
    if ($("btn-progress")) {
      $("btn-progress").hidden = name === "home" || name === "how" || !state.track;
    }
    if ($("btn-leaderboard")) {
      $("btn-leaderboard").hidden = name === "bee" || name === "hive";
    }
  }

  function trackLabel(id) {
    const t = TRACKS.find((x) => x.id === id);
    return t ? `${t.title} · ${t.grades}` : id;
  }

  function wordsForTrack(trackId) {
    return WORDS.filter((w) => w.track === trackId);
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Browser TTS: slow contest pace, best English voice we can find */
  let cachedVoices = [];
  let speakTimer = null;
  let selectedVoiceURI = localStorage.getItem("spellquest-voice") || "";
  let speechWarm = false;

  function refreshVoices() {
    if (!window.speechSynthesis) return;
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }

  function scoreVoice(v) {
    let score = 0;
    const name = v.name || "";
    const lang = v.lang || "";
    if (!/^en/i.test(lang) && !/english/i.test(name)) return -100;
    if (/en-GB|en-US|en-AU|en-IN/i.test(lang)) score += 20;
    if (/natural|neural|online \(natural\)/i.test(name)) score += 50;
    if (/google/i.test(name)) score += 35;
    if (/microsoft/i.test(name)) score += 30;
    if (/samantha|karen|moira|daniel|zira|aria|jenny|guy|sonia|ryan|libby/i.test(name)) score += 25;
    if (/female|woman/i.test(name)) score += 5;
    if (/compact|mobile|eloquence/i.test(name)) score -= 15;
    if (/en-GB/i.test(lang)) score += 4;
    return score;
  }

  function englishVoices() {
    if (!cachedVoices.length) refreshVoices();
    return cachedVoices
      .filter((v) => scoreVoice(v) > 0)
      .sort((a, b) => scoreVoice(b) - scoreVoice(a));
  }

  function pickEnglishVoice() {
    const list = englishVoices();
    if (!list.length) return null;
    if (selectedVoiceURI) {
      const chosen = list.find((v) => v.voiceURI === selectedVoiceURI);
      if (chosen) return chosen;
    }
    return list[0];
  }

  function fillVoiceSelect() {
    const sel = $("voice-select");
    if (!sel) return;
    refreshVoices();
    const list = englishVoices();
    const current = selectedVoiceURI || sel.value;
    sel.innerHTML = "";
    if (!list.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Default system voice";
      sel.appendChild(opt);
      return;
    }
    list.slice(0, 12).forEach((v, i) => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${i === 0 ? "★ " : ""}${v.name} (${v.lang})`;
      sel.appendChild(opt);
    });
    if (current && [...sel.options].some((o) => o.value === current)) {
      sel.value = current;
      selectedVoiceURI = current;
    } else {
      sel.value = list[0].voiceURI;
      selectedVoiceURI = list[0].voiceURI;
    }
  }

  function setSpeechStatus(message, kind) {
    const el = $("bee-feedback");
    if (!el || screens.bee.classList.contains("hidden")) return;
    if (!message) {
      if (el.dataset.speech === "1") {
        el.textContent = "";
        el.className = "bee-feedback";
        delete el.dataset.speech;
      }
      return;
    }
    el.dataset.speech = "1";
    el.textContent = message;
    el.className = "bee-feedback" + (kind ? ` ${kind}` : "");
  }

  function setHearButtonsBusy(busy) {
    ["btn-hear", "btn-hear-slow"].forEach((id) => {
      const btn = $(id);
      if (!btn) return;
      btn.disabled = busy;
      if (id === "btn-hear") btn.textContent = busy ? "Speaking…" : "Hear word";
      if (id === "btn-hear-slow") btn.textContent = busy ? "Speaking…" : "Hear slowly";
    });
  }

  function speakWord(word, opts) {
    const options = opts || {};
    const fromUserClick = Boolean(options.fromUserClick);
    const slow = Boolean(options.slow);
    const quick = Boolean(options.quick);
    const clean = String(word || "").trim();
    if (!clean) return;

    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") {
      setSpeechStatus("The voice is not available in this browser. Please use Chrome or Edge.", "bad");
      return;
    }

    const synth = window.speechSynthesis;
    refreshVoices();

    if (speakTimer) {
      clearTimeout(speakTimer);
      speakTimer = null;
    }
    try {
      synth.cancel();
    } catch {
      /* ignore */
    }

    setHearButtonsBusy(true);
    if (fromUserClick) setSpeechStatus(slow ? "Speaking slowly…" : "Speaking…", "ok");

    // Chromium needs a gap after cancel()
    speakTimer = setTimeout(() => {
      speakTimer = null;
      try {
        if (synth.paused) synth.resume();
        const voice = pickEnglishVoice();
        // Slow contest pace, never rush the word
        const rate = slow ? 0.48 : quick ? 0.8 : 0.58;
        const say = slow
          ? `Listen carefully. The word is. ${clean}. Again. ${clean}.`
          : quick
            ? clean
            : `The word is. ${clean}.`;

        const utter = new SpeechSynthesisUtterance(say);
        if (voice) {
          utter.voice = voice;
          utter.lang = voice.lang || "en-GB";
        } else {
          utter.lang = "en-GB";
        }
        utter.rate = rate;
        utter.pitch = 0.95;
        utter.volume = 1;

        let finished = false;
        const finishUi = () => {
          if (finished) return;
          finished = true;
          setHearButtonsBusy(false);
          if (fromUserClick) setSpeechStatus("", "");
        };

        utter.onstart = () => {
          speechWarm = true;
          const label = voice ? `Voice: ${voice.name}` : "Speaking…";
          if (fromUserClick) setSpeechStatus(label, "ok");
        };
        utter.onend = finishUi;
        utter.onerror = () => {
          finishUi();
          setSpeechStatus("The voice did not play. Check your volume, then press Hear word again.", "bad");
        };

        synth.speak(utter);
        setTimeout(() => {
          try {
            if (synth.paused) synth.resume();
          } catch {
            /* ignore */
          }
        }, 60);
        setTimeout(finishUi, slow ? 16000 : 10000);
      } catch {
        setHearButtonsBusy(false);
        setSpeechStatus("The voice did not play. Press Hear word again.", "bad");
      }
    }, fromUserClick || speechWarm ? 150 : 280);
  }

  function initSpeech() {
    if (!window.speechSynthesis) return;
    const sync = () => {
      refreshVoices();
      fillVoiceSelect();
    };
    sync();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", sync);
    } else {
      window.speechSynthesis.onvoiceschanged = sync;
    }
    setTimeout(sync, 200);
    setTimeout(sync, 800);
    setTimeout(sync, 2000);
  }

  function stageKey(tier, stage) {
    return `${tier}-${stage}`;
  }

  // Classic Bee keeps its old keys, so earlier progress still counts
  function clearedKey(mode, tier, stage) {
    return mode === "bee" ? stageKey(tier, stage) : `${mode}:${stageKey(tier, stage)}`;
  }

  function isCleared(track, tier, stage) {
    return Boolean(state.progress.cleared[track]?.[clearedKey(state.mode, tier, stage)]);
  }

  function highestUnlocked(track) {
    let maxTier = 1;
    let maxStage = 1;
    for (let t = 1; t <= TIERS.length; t += 1) {
      for (let s = 1; s <= STAGES_PER_TIER; s += 1) {
        if (isCleared(track, t, s)) {
          maxTier = t;
          maxStage = s;
        }
      }
    }
    // next unlock
    if (isCleared(track, maxTier, maxStage)) {
      if (maxStage < STAGES_PER_TIER) return { tier: maxTier, stage: maxStage + 1 };
      if (maxTier < TIERS.length) return { tier: maxTier + 1, stage: 1 };
      return { tier: maxTier, stage: maxStage };
    }
    return { tier: 1, stage: 1 };
  }

  function canPlay(track, tier, stage) {
    if (tier === 1 && stage === 1) return true;
    if (stage === 1) return isCleared(track, tier - 1, STAGES_PER_TIER);
    return isCleared(track, tier, stage - 1);
  }

  /* ---------- HOME / NAV ---------- */
  function renderTracks() {
    const grid = $("track-grid");
    grid.innerHTML = "";
    TRACKS.forEach((track) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-card";
      btn.innerHTML = `<span>${track.grades}</span><strong>${track.title}</strong><p>${track.blurb}</p>`;
      btn.addEventListener("click", () => {
        state.track = track.id;
        openModes();
      });
      grid.appendChild(btn);
    });
  }

  function renderModes() {
    $("mode-track-label").textContent = `Track: ${trackLabel(state.track)}`;
    $("mode-note").textContent = "";
    const grid = $("mode-grid");
    grid.innerHTML = "";
    MODES.forEach((mode) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mode-card";
      btn.id = `mode-${mode.id}`;
      const art = `<img src="${mode.art}" alt="" class="mode-art" width="512" height="512" />`;
      const best = Number(state.progress.best[`${state.track}|${mode.id}`]) || 0;
      const saved = (state.progress.missed[state.track] || []).length;
      const daily = state.progress.daily[state.track];
      let note = best ? `Best score: ${best}` : "";
      if (mode.id === "mistakes") note = saved === 1 ? "1 word to practise" : `${saved} words to practise`;
      if (mode.id === "daily" && daily && daily.date === dayKey()) note = `Played today. Best score: ${best}`;
      btn.innerHTML = `${art}<span class="mode-kicker">${mode.kicker}</span><strong>${mode.title}</strong><p>${mode.blurb}</p><p class="mode-best">${note}</p>`;
      btn.addEventListener("click", () => playMode(mode));
      grid.appendChild(btn);
    });
  }

  function playMode(mode) {
    state.mode = mode.id;
    if (mode.stages) openMap();
    else ({ hive: startHive, speed: startSpeed, daily: startDaily, mistakes: startMistakes })[mode.id]();
  }

  function renderMap() {
    if (!modeInfo(state.mode).stages) state.mode = "bee";
    $("map-title").textContent = `${modeInfo(state.mode).title} map`;
    $("map-sub").textContent = `${trackLabel(state.track)}. Clear each stage to open the next one.`;
    const list = $("tier-list");
    list.innerHTML = "";
    const unlocked = highestUnlocked(state.track);

    TIERS.forEach((tier) => {
      const block = document.createElement("div");
      block.className = "tier-block";
      block.innerHTML = `
        <h3>Level ${tier.id} · ${tier.name}</h3>
        <p class="tier-meta">${tier.words} words · ${tier.lives} lives · ${tier.hints === 1 ? "1 hint" : tier.hints ? `${tier.hints} hints` : "no hints"}</p>
        <div class="stage-row"></div>
      `;
      const row = block.querySelector(".stage-row");
      for (let s = 1; s <= STAGES_PER_TIER; s += 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "stage-btn";
        btn.textContent = String(s);
        btn.setAttribute("aria-label", `Level ${tier.id}, stage ${s}`);
        const cleared = isCleared(state.track, tier.id, s);
        const playable = canPlay(state.track, tier.id, s);
        const best = Number(state.progress.best[bestKey(state.mode, tier.id, s)]) || 0;
        if (best) {
          const small = document.createElement("small");
          small.textContent = `Best ${best}`;
          btn.appendChild(small);
        }
        if (cleared) btn.classList.add("cleared");
        if (unlocked.tier === tier.id && unlocked.stage === s) btn.classList.add("current");
        btn.disabled = !playable;
        btn.addEventListener("click", () => startBee(tier.id, s));
        row.appendChild(btn);
      }
      list.appendChild(block);
    });
  }

  /* ---------- SPELLING GAMES ---------- */
  const usedWords = new Set();
  let beeClock = null;

  function modeInfo(id) {
    return MODES.find((m) => m.id === id) || MODES[0];
  }

  // Words in each track are stored from easy to hard. Every stage looks at its
  // own part of that list, so later stages are harder and repeat fewer words.
  function wordsForStage(trackId, tier, stage) {
    const all = wordsForTrack(trackId);
    const size = Math.min(all.length, Math.max(80, Math.round(all.length * 0.12)));
    const last = TIERS.length * STAGES_PER_TIER - 1;
    const position = (tier.id - 1) * STAGES_PER_TIER + (stage - 1);
    const start = Math.round(((all.length - size) * position) / last);
    const pool = shuffle(all.slice(start, start + size));
    const fresh = pool.filter((w) => !usedWords.has(w.word));
    const seen = pool.filter((w) => usedWords.has(w.word));
    return [...fresh, ...seen].slice(0, tier.words);
  }

  function beginRound(round) {
    stopClock();
    state.bee = {
      index: 0,
      score: 0,
      correct: 0,
      lives: 0,
      hints: 0,
      usedHint: false,
      locked: false,
      missed: [],
      noLives: false,
      endsAt: 0,
      ...round,
    };
    showScreen("bee");
    presentBeeWord();
  }

  function startBee(tierId, stage) {
    const tier = TIERS.find((t) => t.id === tierId);
    if (!tier || !state.track) return;
    const queue = wordsForStage(state.track, tier, stage);
    if (queue.length < tier.words) {
      alert("This track does not have enough words. Please try another track.");
      return;
    }
    queue.forEach((w) => usedWords.add(w.word));
    beginRound({
      kind: state.mode,
      style: state.mode,
      tier: tier.id,
      stage,
      label: `${tier.id} ${tier.name}`,
      queue,
      lives: tier.lives,
      hints: tier.hints,
    });
  }

  function startSpeed() {
    beginRound({
      kind: "speed",
      style: "speed",
      label: "Speed",
      queue: shuffle(wordsForTrack(state.track)).slice(0, 80),
      noLives: true,
      endsAt: Date.now() + SPEED_SECONDS * 1000,
    });
    beeClock = setInterval(() => {
      const b = state.bee;
      if (!b || b.kind !== "speed") {
        stopClock();
        return;
      }
      updateBeeHud();
      if (Date.now() >= b.endsAt) endBee(true);
    }, 250);
  }

  function stopClock() {
    if (beeClock) clearInterval(beeClock);
    beeClock = null;
  }

  function dayKey(date) {
    const d = date || new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  // The date and track choose the words, so everyone gets the same ten.
  function dailyWords(trackId, day) {
    let seed = 2166136261;
    for (const ch of `${day}|${trackId}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    const random = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const all = wordsForTrack(trackId);
    const part = all.length / DAILY_WORDS;
    const list = [];
    for (let i = 0; i < DAILY_WORDS; i += 1) {
      list.push(all[Math.floor(i * part + random() * part)]);
    }
    return list;
  }

  function startDaily() {
    const day = dayKey();
    const record = state.progress.daily[state.track];
    beginRound({
      kind: "daily",
      style: "bee",
      label: "Daily",
      day,
      counted: !record || record.date !== day,
      queue: dailyWords(state.track, day),
      noLives: true,
    });
  }

  function startMistakes() {
    const saved = state.progress.missed[state.track] || [];
    const byWord = new Map(wordsForTrack(state.track).map((w) => [w.word, w]));
    const words = saved.map((w) => byWord.get(w)).filter(Boolean);
    if (!words.length) {
      $("mode-note").textContent =
        "You have no saved mistakes in this track. Play another game first.";
      return;
    }
    startPractice(shuffle(words).slice(0, 15), startMistakes);
  }

  function startPractice(words, again) {
    beginRound({
      kind: "mistakes",
      style: "bee",
      label: "Practice",
      queue: shuffle(words),
      noLives: true,
      again,
    });
  }

  function currentBeeWord() {
    return state.bee?.queue[state.bee.index] || null;
  }

  function updateBeeHud() {
    const b = state.bee;
    if (!b) return;
    $("hud-tier").textContent = b.label;
    $("hud-stage").textContent = b.stage ? String(b.stage) : "-";
    $("hud-word").textContent =
      b.kind === "speed" ? String(b.index + 1) : `${Math.min(b.index + 1, b.queue.length)}/${b.queue.length}`;
    $("hud-score").textContent = String(b.score);
    $("hud-hints").textContent = String(b.hints);
    if (b.kind === "speed") {
      $("hud-lives-label").textContent = "Time";
      $("hud-lives").textContent = `${Math.max(0, Math.ceil((b.endsAt - Date.now()) / 1000))}s`;
    } else {
      $("hud-lives-label").textContent = "Lives";
      $("hud-lives").textContent = b.noLives ? "No limit" : "♥".repeat(Math.max(0, b.lives)) || "0";
    }
  }

  function jumble(word) {
    for (let i = 0; i < 20; i += 1) {
      const mixed = shuffle(word.split("")).join("");
      if (mixed !== word) return mixed;
    }
    return word;
  }

  function hideLetters(word) {
    const places = shuffle([...word].map((_, i) => i).slice(1));
    const hidden = new Set(places.slice(0, Math.max(1, Math.round(word.length * 0.45))));
    return [...word].map((ch, i) => (hidden.has(i) ? "_" : ch)).join(" ");
  }

  // Believable wrong spellings, never a spelling that is in the word list.
  function wrongSpellings(entry, count) {
    const w = entry.word;
    const out = new Set();
    const add = (s) => {
      if (s !== w && s !== entry.alt && !SPELLINGS.has(s) && !`${w}l`.includes(s)) out.add(s);
    };
    const swaps = [
      ["ie", "ei"], ["ei", "ie"], ["ph", "f"], ["able", "ible"], ["ible", "able"],
      ["ance", "ence"], ["ence", "ance"], ["ant", "ent"], ["ent", "ant"], ["tion", "sion"],
      ["cious", "tious"], ["ough", "uff"], ["ck", "k"], ["wh", "w"], ["kn", "n"], ["wr", "r"],
      ["ous", "us"], ["ful", "full"], ["ea", "ee"], ["ee", "ea"], ["ai", "ay"], ["ou", "ow"],
      ["sc", "s"], ["ch", "tch"], ["qu", "kw"], ["y", "i"], ["le", "el"], ["er", "ar"], ["or", "er"],
    ];
    swaps.forEach(([a, b]) => {
      const at = w.lastIndexOf(a);
      const endingOnly = ["le", "er", "or", "ful"].includes(a);
      if (at >= 0 && (!endingOnly || at + a.length === w.length)) add(w.slice(0, at) + b + w.slice(at + a.length));
    });
    for (let i = 1; i < w.length; i += 1) {
      if (w[i] === w[i - 1]) add(w.slice(0, i) + w.slice(i + 1));
    }
    const good = shuffle([...out]).slice(0, count);
    const spare = new Set(good);
    const vowels = "aeiou";
    for (let tries = 0; spare.size < count && tries < 200; tries += 1) {
      const i = 1 + Math.floor(Math.random() * (w.length - 1));
      const ch = w[i];
      out.clear();
      if (vowels.includes(ch)) {
        add(w.slice(0, i) + vowels[Math.floor(Math.random() * 5)] + w.slice(i + 1));
      } else if ("bcdfgmnprst".includes(ch) && ch !== w[i - 1] && ch !== w[i + 1]) {
        add(w.slice(0, i) + ch + w.slice(i));
      }
      out.forEach((s) => spare.add(s));
    }
    return [...spare].slice(0, count);
  }

  function presentBeeWord() {
    const b = state.bee;
    const word = currentBeeWord();
    if (!word) return;
    b.usedHint = false;
    b.locked = false;
    const listening = b.style === "bee" || b.style === "speed" || b.style === "pick";
    $("bee-prompt").textContent = {
      bee: "Listen, then spell the word.",
      speed: "Spell as many words as you can.",
      scramble: "Put the letters in the right order.",
      missing: "Type the whole word with its missing letters.",
      pick: "Choose the correct spelling.",
    }[b.style];
    $("bee-def").textContent = `Meaning: ${word.definition}`;
    $("bee-clue").hidden = b.style !== "scramble" && b.style !== "missing";
    $("bee-clue").textContent =
      b.style === "scramble"
        ? jumble(word.word).toUpperCase().split("").join(" ")
        : b.style === "missing"
          ? hideLetters(word.word)
          : "";
    $("bee-voice").hidden = !listening;
    $("btn-hint").hidden = b.hints <= 0;
    $("bee-hint").hidden = true;
    $("bee-hint").textContent = "";
    $("bee-feedback").textContent = "";
    $("bee-feedback").className = "bee-feedback";
    $("bee-form").hidden = b.style === "pick";
    $("bee-choices").hidden = b.style !== "pick";
    $("bee-choices").innerHTML = "";
    $("bee-input").disabled = false;
    $("bee-input").value = "";
    if (b.style === "pick") {
      shuffle([word.word, ...wrongSpellings(word, 3)]).forEach((text) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "secondary-btn choice-btn";
        btn.textContent = text;
        btn.addEventListener("click", () => checkAnswer(text));
        $("bee-choices").appendChild(btn);
      });
    } else {
      $("bee-input").focus();
    }
    updateBeeHud();
    if (listening) {
      const at = b.index;
      // Auto-speak may be blocked until the user presses Hear word once
      setTimeout(() => {
        if (state.bee === b && b.index === at && !b.locked) {
          speakWord(word.word, { quick: b.style === "speed" });
        }
      }, b.style === "speed" ? 50 : 300);
    }
  }

  function useHint() {
    const b = state.bee;
    const word = currentBeeWord();
    if (!b || !word || b.locked || b.hints <= 0 || b.usedHint) return;
    b.hints -= 1;
    b.usedHint = true;
    $("bee-hint").hidden = false;
    $("bee-hint").textContent = `Hint: it starts with “${word.word[0].toUpperCase()}” and has ${word.word.length} letters.`;
    updateBeeHud();
  }

  function submitBee(event) {
    event.preventDefault();
    const guess = $("bee-input").value.trim().toLowerCase();
    if (guess) checkAnswer(guess);
  }

  function rememberMistake(word, wrong) {
    const list = (state.progress.missed[state.track] || []).filter((w) => w !== word.word);
    if (wrong) list.push(word.word);
    state.progress.missed[state.track] = list.slice(-MAX_MISTAKES);
  }

  function checkAnswer(guess) {
    const b = state.bee;
    const word = currentBeeWord();
    if (!b || !word || b.locked) return;
    b.locked = true;
    $("bee-input").disabled = true;
    const right = guess === word.word || Boolean(word.alt && guess === word.alt);
    const feedback = $("bee-feedback");
    delete feedback.dataset.speech;
    const fast = b.kind === "speed";

    if (right) {
      const base = b.style === "pick" ? 5 : b.usedHint ? 8 : 15;
      const points = base + word.word.length;
      b.score += points;
      b.correct += 1;
      if (b.kind === "mistakes") rememberMistake(word, false);
      feedback.textContent = `Correct! +${points}`;
      feedback.className = "bee-feedback ok";
    } else {
      b.missed.push(word);
      rememberMistake(word, true);
      if (!b.noLives) b.lives -= 1;
      feedback.textContent = `Not quite. The correct spelling is ${word.word}.`;
      feedback.className = "bee-feedback bad";
    }
    storeProgress();
    updateBeeHud();

    const out = !b.noLives && b.lives <= 0;
    const delay = right ? (fast ? 350 : 900) : fast ? 1300 : 2200;
    setTimeout(() => {
      if (state.bee !== b) return;
      if (out) {
        endBee(false);
        return;
      }
      b.index += 1;
      if (b.index >= b.queue.length) endBee(true);
      else presentBeeWord();
    }, delay);
  }

  function renderMissed(b) {
    const missed = b ? b.missed : [];
    $("result-missed").hidden = !missed.length;
    $("result-missed-list").innerHTML = missed
      .map((w) => `<li><strong>${escapeText(w.word)}</strong> ${escapeText(w.definition)}</li>`)
      .join("");
    $("btn-practise").onclick = () => startPractice(missed, startMistakes);
  }

  function bestKey(mode, tier, stage) {
    return tier ? `${state.track}|${mode}|${tier}-${stage}` : `${state.track}|${mode}`;
  }

  // Returns true when this score beats the saved one.
  function recordBest(key, score) {
    if (score <= (Number(state.progress.best[key]) || 0)) return false;
    state.progress.best[key] = score;
    return true;
  }

  function scoreName() {
    const nickname = (localStorage.getItem("spellquest-display-name") || "").trim();
    if (nickname) return nickname;
    const auth = window.SpellQuestAuth && window.SpellQuestAuth.getAuth();
    const full = (auth && auth.signedIn && auth.user && auth.user.name) || "";
    // First name only, and never an email address, on the public scoreboard
    return full.split("@")[0].split(" ")[0] || "Guest";
  }

  function playerId() {
    let id = localStorage.getItem("spellquest-player-id");
    if (!id) {
      id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem("spellquest-player-id", id);
    }
    return id;
  }

  function sendScore(mode, score) {
    if (!window.SpellQuestAPI || score < 1) return;
    window.SpellQuestAPI.submitScore({
      name: scoreName(),
      score,
      track: state.track,
      mode,
      player: playerId(),
    }).catch(() => {});
  }

  function showResult(r) {
    $("result-eyebrow").textContent = r.eyebrow;
    $("result-title").textContent = r.title;
    $("result-body").textContent = r.body;
    $("result-best").textContent = r.best || "";
    $("result-primary").textContent = r.primary[0];
    $("result-primary").onclick = r.primary[1];
    $("result-secondary").textContent = r.secondary[0];
    $("result-secondary").onclick = r.secondary[1];
    showScreen("result");
  }

  function openModes() {
    renderModes();
    showScreen("mode");
  }

  function openMap() {
    renderMap();
    showScreen("map");
  }

  function endBee(won) {
    const b = state.bee;
    if (!b) return;
    stopClock();
    b.locked = true;
    renderMissed(b);
    const toModes = ["All games", openModes];

    if (b.kind === "mistakes") {
      const left = (state.progress.missed[state.track] || []).length;
      saveProgress();
      showResult({
        eyebrow: "Practice finished",
        title: b.missed.length ? "Good effort!" : "All correct!",
        body: `You spelled ${b.correct} of ${b.queue.length} words correctly. ${left ? `Words left to practise: ${left}.` : "You have no mistakes left in this track."}`,
        primary: left ? ["Practise again", b.again] : ["All games", openModes],
        secondary: ["Home", () => showScreen("home")],
      });
      return;
    }

    if (b.kind === "daily") {
      let note = "You have already played today, so this try was for practice only.";
      if (b.counted) {
        const old = state.progress.daily[state.track] || {};
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const streak = old.date === dayKey(yesterday) ? (Number(old.streak) || 0) + 1 : 1;
        state.progress.daily[state.track] = { date: b.day, streak };
        recordBest(bestKey("daily"), b.score);
        sendScore("daily", b.score);
        note = `Daily streak: ${streak} ${streak === 1 ? "day" : "days"}. Come back tomorrow for ten new words.`;
      }
      saveProgress();
      showResult({
        eyebrow: "Daily Challenge",
        title: `${b.correct} out of ${b.queue.length}`,
        body: `You scored ${b.score} points. ${note}`,
        best: `Your best daily score: ${state.progress.best[bestKey("daily")] || 0}`,
        primary: toModes,
        secondary: ["Scores", openScores],
      });
      return;
    }

    if (b.kind === "speed") {
      const record = recordBest(bestKey("speed"), b.score);
      sendScore("speed", b.score);
      saveProgress();
      showResult({
        eyebrow: "Time is up",
        title: `${b.correct} ${b.correct === 1 ? "word" : "words"} in ${SPEED_SECONDS} seconds`,
        body: `You scored ${b.score} points.`,
        best: record ? "New best score!" : `Your best score: ${state.progress.best[bestKey("speed")] || 0}`,
        primary: ["Play again", startSpeed],
        secondary: toModes,
      });
      return;
    }

    const key = bestKey(b.kind, b.tier, b.stage);
    if (won) {
      const wasLast = b.tier === TIERS.length && b.stage === STAGES_PER_TIER;
      state.progress.cleared[state.track][clearedKey(b.kind, b.tier, b.stage)] = true;
      state.progress.highScore = Math.max(state.progress.highScore || 0, b.score);
      const record = recordBest(key, b.score);
      recordBest(bestKey(b.kind), b.score);
      saveProgress();
      sendScore(b.kind, b.score);
      const next =
        b.stage < STAGES_PER_TIER ? [b.tier, b.stage + 1] : [b.tier + 1, 1];
      showResult({
        eyebrow: wasLast ? "Final stage cleared" : "Stage cleared",
        title: wasLast ? "You wear the crown!" : "Well spelled!",
        body: `You finished Level ${b.tier}, Stage ${b.stage} with ${b.score} points and ${b.lives} ${b.lives === 1 ? "life" : "lives"} left.`,
        best: record ? "New best score for this stage!" : `Your best score for this stage: ${state.progress.best[key]}`,
        primary: wasLast ? ["All games", openModes] : ["Next stage", () => startBee(...next)],
        secondary: ["Map", openMap],
      });
    } else {
      saveProgress();
      showResult({
        eyebrow: "Round over",
        title: "Out of lives",
        body: `You scored ${b.score} points. Look at the words you missed, then try the stage again.`,
        best: state.progress.best[key] ? `Your best score for this stage: ${state.progress.best[key]}` : "",
        primary: ["Try again", () => startBee(b.tier, b.stage)],
        secondary: ["Map", openMap],
      });
    }
  }

  /* ---------- LETTER HIVE ---------- */
  function lettersOf(word) {
    return word.toLowerCase().replace(/[^a-z]/g, "").split("");
  }

  function uniqueLetters(word) {
    return [...new Set(lettersOf(word))];
  }

  function canMakeFrom(word, letters, center) {
    const chars = lettersOf(word);
    if (!chars.includes(center)) return false;
    // hive allows reuse of the 7 letters freely (classic spelling-bee style)
    return chars.every((ch) => letters.includes(ch));
  }

  function buildHivePuzzle(trackId) {
    // Any word in the full list counts, so real words are rarely refused.
    const pool = [...new Set(WORDS.map((w) => w.word))].filter((w) => w.length >= 4);
    const seeds = shuffle(wordsForTrack(trackId).filter((w) => w.word.length >= 5));
    const friendly = "aeinorstl".split("");
    const goal = trackId === "starter" ? 8 : 12;

    const makeHive = (letters) => {
      let center = letters[0];
      let valid = [];
      letters.forEach((candidate) => {
        const matches = pool.filter((w) => canMakeFrom(w, letters, candidate));
        if (matches.length > valid.length) {
          valid = matches;
          center = candidate;
        }
      });
      return {
        letters,
        center,
        valid: valid.sort(),
        target: Math.min(goal, valid.length),
        found: [],
        score: 0,
        guess: "",
      };
    };

    for (const seed of seeds.slice(0, 60)) {
      const uniq = uniqueLetters(seed.word);
      if (uniq.length < 5 || uniq.length > 7) continue;
      const extra = shuffle(friendly.filter((l) => !uniq.includes(l)));
      const hive = makeHive(shuffle([...uniq, ...extra].slice(0, 7)));
      if (hive.valid.length >= goal + 6) return hive;
    }
    return makeHive(["a", "e", "r", "s", "t", "l", "n"]);
  }

  function startHive() {
    state.hive = buildHivePuzzle(state.track);
    $("hive-track").textContent = TRACKS.find((t) => t.id === state.track)?.title || state.track;
    showScreen("hive");
    renderHive();
  }

  function renderHive() {
    const h = state.hive;
    const grid = $("hex-grid");
    grid.innerHTML = "";
    const outer = h.letters.filter((l) => l !== h.center);
    while (outer.length < 6) outer.push(outer[0] || "e");

    // Layout: 3 outer, center, 3 outer (CSS places center on column 2)
    const order = [
      outer[0],
      outer[1],
      outer[2],
      h.center,
      outer[3],
      outer[4],
      outer[5],
    ];

    order.forEach((ch, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      // Index 3 is always the visual center tile
      btn.className = "hex" + (index === 3 ? " center" : "");
      btn.textContent = ch.toUpperCase();
      btn.addEventListener("click", () => addHiveLetter(ch));
      grid.appendChild(btn);
    });

    $("hive-guess").textContent = h.guess.toUpperCase();
    $("hive-found").textContent = String(h.found.length);
    $("hive-target").textContent = String(h.target);
    $("hive-score").textContent = String(h.score);
    const list = $("hive-word-list");
    list.innerHTML = "";
    h.found
      .slice()
      .sort()
      .forEach((w) => {
        const li = document.createElement("li");
        li.textContent = w;
        list.appendChild(li);
      });
    $("hive-feedback").textContent = "";
    $("hive-feedback").className = "bee-feedback";
  }

  function addHiveLetter(ch) {
    state.hive.guess += ch;
    $("hive-guess").textContent = state.hive.guess.toUpperCase();
  }

  function hiveDelete() {
    state.hive.guess = state.hive.guess.slice(0, -1);
    $("hive-guess").textContent = state.hive.guess.toUpperCase();
  }

  function hiveShuffle() {
    const h = state.hive;
    const outer = shuffle(h.letters.filter((l) => l !== h.center));
    h.letters = [h.center, ...outer];
    renderHive();
  }

  function hiveEnter() {
    const h = state.hive;
    const guess = h.guess.toLowerCase();
    h.guess = "";
    $("hive-guess").textContent = "";
    const fb = $("hive-feedback");

    if (guess.length < 4) {
      fb.textContent = "Words need at least 4 letters.";
      fb.className = "bee-feedback bad";
      return;
    }
    if (!guess.includes(h.center)) {
      fb.textContent = `Your word must use the centre letter “${h.center.toUpperCase()}”.`;
      fb.className = "bee-feedback bad";
      return;
    }
    if (!canMakeFrom(guess, h.letters, h.center)) {
      fb.textContent = "That word uses letters outside the hive.";
      fb.className = "bee-feedback bad";
      return;
    }
    if (!h.valid.includes(guess)) {
      fb.textContent = "That word is not in the SpellQuest list.";
      fb.className = "bee-feedback bad";
      return;
    }
    if (h.found.includes(guess)) {
      fb.textContent = "You have already found that word.";
      fb.className = "bee-feedback bad";
      return;
    }

    h.found.push(guess);
    const points = guess.length >= 7 ? 14 : guess.length;
    h.score += points;
    state.progress.hiveBest = Math.max(state.progress.hiveBest || 0, h.score);
    saveProgress();
    fb.textContent = `Nice! +${points}`;
    fb.className = "bee-feedback ok";
    $("hive-found").textContent = String(h.found.length);
    $("hive-score").textContent = String(h.score);
    const list = $("hive-word-list");
    const li = document.createElement("li");
    li.textContent = guess;
    list.appendChild(li);

    if (h.found.length >= h.target) {
      const record = recordBest(bestKey("hive"), h.score);
      saveProgress();
      sendScore("hive", h.score);
      renderMissed(null);
      showResult({
        eyebrow: "Hive complete",
        title: "You cleared the hive!",
        body: `You found ${h.target} words and scored ${h.score} points.`,
        best: record ? "New best score!" : `Your best score: ${state.progress.best[bestKey("hive")]}`,
        primary: ["New hive", startHive],
        secondary: ["All games", openModes],
      });
    }
  }

  /* ---------- WIRE EVENTS ---------- */
  function wire() {
    renderTracks();

    $("btn-start").addEventListener("click", () => showScreen("track"));
    $("btn-how").addEventListener("click", () => showScreen("how"));
    $("btn-how-back").addEventListener("click", () => showScreen("track"));
    $("btn-home").addEventListener("click", () => showScreen("home"));
    $("brand-home").addEventListener("click", (e) => {
      e.preventDefault();
      showScreen("home");
    });
    $("btn-progress").addEventListener("click", () => {
      if (!state.track) {
        showScreen("track");
        return;
      }
      renderMap();
      showScreen("map");
    });

    $("btn-map-back").addEventListener("click", openModes);
    $("btn-mode-back").addEventListener("click", () => showScreen("track"));

    $("btn-hear").addEventListener("click", () => {
      const word = currentBeeWord();
      if (!word) {
        setSpeechStatus("Please choose a stage first.", "bad");
        return;
      }
      speakWord(word.word, { fromUserClick: true, slow: false });
    });
    $("btn-hear-slow").addEventListener("click", () => {
      const word = currentBeeWord();
      if (!word) {
        setSpeechStatus("Please choose a stage first.", "bad");
        return;
      }
      speakWord(word.word, { fromUserClick: true, slow: true });
    });
    $("voice-select").addEventListener("change", (e) => {
      selectedVoiceURI = e.target.value || "";
      localStorage.setItem("spellquest-voice", selectedVoiceURI);
      const word = currentBeeWord();
      if (word) speakWord(word.word, { fromUserClick: true, slow: false });
    });
    $("btn-hint").addEventListener("click", useHint);
    $("bee-form").addEventListener("submit", submitBee);

    $("hive-delete").addEventListener("click", hiveDelete);
    $("hive-shuffle").addEventListener("click", hiveShuffle);
    $("hive-enter").addEventListener("click", hiveEnter);
    $("hive-new").addEventListener("click", startHive);

    document.addEventListener("keydown", (e) => {
      if (!screens.hive || screens.hive.classList.contains("hidden")) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const h = state.hive;
      if (!h) return;
      if (e.key === "Enter") {
        e.preventDefault();
        hiveEnter();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        hiveDelete();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toLowerCase();
        if (h.letters.includes(ch)) addHiveLetter(ch);
      }
    });
  }

  if (!WORDS.length) {
    console.error("SpellQuest word pool failed to load.");
    const lede = document.querySelector(".lede");
    if (lede) {
      lede.textContent = "The word list did not load. Please refresh the page.";
    }
  }
  initSpeech();
  wire();

  const lbBtn = $("btn-leaderboard");
  if (lbBtn) {
    lbBtn.addEventListener("click", openScores);
  }
  const lbBack = $("btn-leaderboard-back");
  if (lbBack) lbBack.addEventListener("click", () => showScreen("home"));
  const lbRefresh = $("btn-leaderboard-refresh");
  if (lbRefresh) lbRefresh.addEventListener("click", () => refreshLeaderboard());
  $("score-mode").addEventListener("change", refreshLeaderboard);
  $("score-track").addEventListener("change", refreshLeaderboard);
  $("score-name").addEventListener("change", (e) => {
    const name = e.target.value.replace(/[^\p{L}\p{M}\p{N} .'-]/gu, "").trim().slice(0, 20);
    e.target.value = name;
    localStorage.setItem("spellquest-display-name", name);
    $("score-name-note").textContent = name
      ? "Saved. Your next score will use this name."
      : "Your next score will show as Guest, or your first name if you are signed in.";
  });

  async function boot() {
    if (window.SpellQuestAuth) {
      await window.SpellQuestAuth.init();
      await mergeCloudProgress();
      window.addEventListener("spellquest:auth", async () => {
        await mergeCloudProgress();
        window.SpellQuestAuth.renderAuthBar();
      });
    }
    showScreen("home");
  }
  boot();
})();
