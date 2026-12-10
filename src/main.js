import {
  DEFAULT_SUGGESTIONS,
  MAX_INPUT_LENGTH,
  PREDEFINED_RULES,
  QUICK_REPLIES,
  getBotResponse,
  validateUserInput,
} from './chatbot.js';
import {
  initCursorAndPointerEffects,
  initParticleCanvas,
  playUiSound,
  setSoundEnabled,
} from './effects.js';

const STORAGE_KEYS = {
  theme: 'task4_theme',
  sound: 'task4_sound',
  autoSpeak: 'task4_autospeak',
  sessions: 'task4_sessions',
  activeSessionId: 'task4_active_session_id',
};

const EMOJI_CHOICES = [
  '👋', '😊', '🤖', '✨', '💡', '👍', '🙌', '🎉',
  '☀️', '🌟', '💬', '⚡', '❤️', '🙏', '🔥', '🚀',
  '🤔', '😄', '📘', '🛠️', '✅', '🎯', '🌈', '👏',
];

const state = {
  theme: 'light',
  soundEnabled: true,
  autoSpeak: false,
  activeView: 'welcome',
  sessions: [],
  activeSessionId: null,
  searchQuery: '',
  pendingBotTimer: null,
  pendingConfirmAction: null,
  speakingMessageId: null,
  recognition: null,
  isListening: false,
  highlightedMessageId: null,
};

const dom = {};

function cacheDom() {
  dom.html = document.documentElement;
  dom.navLinks = Array.from(document.querySelectorAll('[data-nav]'));
  dom.views = {
    welcome: document.getElementById('welcome-view'),
    chat: document.getElementById('chat-view'),
    rules: document.getElementById('rules-view'),
    architecture: document.getElementById('architecture-view'),
  };
  dom.navHomeBtn = document.getElementById('nav-home-btn');
  dom.navStartChatBtn = document.getElementById('nav-start-chat-btn');
  dom.startChattingBtn = document.getElementById('start-chatting-btn');
  dom.welcomeInspectRulesBtn = document.getElementById('welcome-inspect-rules-btn');

  dom.soundToggleBtn = document.getElementById('sound-toggle-btn');
  dom.soundOnIcon = document.getElementById('sound-on-icon');
  dom.soundOffIcon = document.getElementById('sound-off-icon');
  dom.themeToggleBtn = document.getElementById('theme-toggle-btn');
  dom.themeMoonIcon = document.getElementById('theme-moon-icon');
  dom.themeSunIcon = document.getElementById('theme-sun-icon');

  dom.openSettingsBtn = document.getElementById('open-settings-btn');
  dom.settingsBackdrop = document.getElementById('settings-backdrop');
  dom.closeSettingsBtn = document.getElementById('close-settings-btn');
  dom.themeChoices = Array.from(document.querySelectorAll('[data-theme-choice]'));
  dom.settingsSoundSwitch = document.getElementById('settings-sound-switch');
  dom.settingsAutoSpeakSwitch = document.getElementById('settings-autospeak-switch');
  dom.speechSupportStatus = document.getElementById('speech-support-status');
  dom.settingsClearAllBtn = document.getElementById('settings-clear-all-btn');

  dom.chatSidebar = document.getElementById('chat-sidebar');
  dom.mobileSidebarToggle = document.getElementById('mobile-sidebar-toggle');
  dom.closeMobileSidebarBtn = document.getElementById('close-mobile-sidebar-btn');
  dom.newChatBtn = document.getElementById('new-chat-btn');
  dom.sessionCountLabel = document.getElementById('session-count-label');
  dom.sessionList = document.getElementById('session-list');

  dom.activeSessionTitle = document.getElementById('active-session-title');
  dom.chatTurnSummary = document.getElementById('chat-turn-summary');
  dom.chatSearchInput = document.getElementById('chat-search-input');
  dom.searchMatchCount = document.getElementById('search-match-count');
  dom.exportTxtBtn = document.getElementById('export-txt-btn');
  dom.clearChatBtn = document.getElementById('clear-chat-btn');

  dom.chatMessages = document.getElementById('chat-messages');
  dom.scrollBottomBtn = document.getElementById('scroll-bottom-btn');
  dom.quickRepliesContainer = document.getElementById('quick-replies-container');
  dom.suggestedQuestionsContainer = document.getElementById('suggested-questions-container');

  dom.voiceStatusBanner = document.getElementById('voice-status-banner');
  dom.inputErrorBanner = document.getElementById('input-error-banner');
  dom.emojiPopover = document.getElementById('emoji-popover');
  dom.emojiGrid = document.getElementById('emoji-grid');
  dom.emojiToggleBtn = document.getElementById('emoji-toggle-btn');
  dom.chatInput = document.getElementById('chat-input');
  dom.voiceInputBtn = document.getElementById('voice-input-btn');
  dom.sendBtn = document.getElementById('send-btn');
  dom.charCounter = document.getElementById('char-counter');

  dom.ruleTesterInput = document.getElementById('rule-tester-input');
  dom.ruleTesterBtn = document.getElementById('rule-tester-btn');
  dom.ruleTesterOutput = document.getElementById('rule-tester-output');
  dom.rulesCatalog = document.getElementById('rules-catalog');

  dom.confirmBackdrop = document.getElementById('confirm-backdrop');
  dom.confirmTitle = document.getElementById('confirm-title');
  dom.confirmBody = document.getElementById('confirm-body');
  dom.confirmCancelBtn = document.getElementById('confirm-cancel-btn');
  dom.confirmYesBtn = document.getElementById('confirm-yes-btn');
  dom.toastContainer = document.getElementById('toast-container');
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(timestamp) {
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatShortDate(timestamp) {
  try {
    return new Date(timestamp).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function createWelcomeMessage() {
  return {
    id: createId('msg'),
    role: 'bot',
    text: 'Hello! Welcome to your Task 4 Virtual Chatbot Assistant. Try typing "hello", "how are you", "good morning", "what is your name", "help", "thank you", or "bye"—or click a quick reply below.',
    timestamp: Date.now(),
    sourceType: 'Predefined Rule · Welcome',
    ruleLabel: 'Welcome',
    userPrompt: null,
    suggestedFollowUps: ['hello', 'how are you', 'good morning', 'what is your name'],
  };
}

function createSession(title = 'New Conversation') {
  const now = Date.now();
  return {
    id: createId('session'),
    title,
    createdAt: now,
    updatedAt: now,
    messages: [createWelcomeMessage()],
  };
}

function getActiveSession() {
  return (
    state.sessions.find((session) => session.id === state.activeSessionId) ||
    state.sessions[0] ||
    null
  );
}

function savePreferences() {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, state.theme);
    localStorage.setItem(STORAGE_KEYS.sound, String(state.soundEnabled));
    localStorage.setItem(STORAGE_KEYS.autoSpeak, String(state.autoSpeak));
  } catch {
    // Ignore storage quota errors safely
  }
}

function saveSessions() {
  try {
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(state.sessions));
    if (state.activeSessionId) {
      localStorage.setItem(STORAGE_KEYS.activeSessionId, state.activeSessionId);
    }
  } catch {
    // Ignore storage quota errors safely
  }
}

function loadStateFromStorage() {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      state.theme = savedTheme;
    }

    const savedSound = localStorage.getItem(STORAGE_KEYS.sound);
    if (savedSound !== null) {
      state.soundEnabled = savedSound !== 'false';
    }

    const savedAutoSpeak = localStorage.getItem(STORAGE_KEYS.autoSpeak);
    if (savedAutoSpeak !== null) {
      state.autoSpeak = savedAutoSpeak === 'true';
    }

    const rawSessions = localStorage.getItem(STORAGE_KEYS.sessions);
    if (rawSessions) {
      const parsed = JSON.parse(rawSessions);
      if (Array.isArray(parsed) && parsed.length > 0) {
        state.sessions = parsed.filter(
          (item) => item && typeof item.id === 'string' && Array.isArray(item.messages)
        );
      }
    }

    const savedActiveId = localStorage.getItem(STORAGE_KEYS.activeSessionId);
    if (savedActiveId && state.sessions.some((s) => s.id === savedActiveId)) {
      state.activeSessionId = savedActiveId;
    }
  } catch {
    state.sessions = [];
  }

  if (state.sessions.length === 0) {
    const initial = createSession('Welcome Session');
    state.sessions = [initial];
    state.activeSessionId = initial.id;
    saveSessions();
  } else if (!state.activeSessionId) {
    state.activeSessionId = state.sessions[0].id;
  }
}

function showToast(message) {
  if (!dom.toastContainer) return;
  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(6px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    window.setTimeout(() => toast.remove(), 220);
  }, 2600);
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  dom.html.setAttribute('data-theme', state.theme);

  const isDark = state.theme === 'dark';
  dom.themeMoonIcon?.classList.toggle('hidden', isDark);
  dom.themeSunIcon?.classList.toggle('hidden', !isDark);
  dom.themeToggleBtn?.setAttribute(
    'data-tooltip',
    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
  );

  for (const btn of dom.themeChoices) {
    const choice = btn.getAttribute('data-theme-choice');
    btn.classList.toggle('is-selected', choice === state.theme);
  }

  savePreferences();
}

function applySoundSetting(enabled) {
  state.soundEnabled = Boolean(enabled);
  setSoundEnabled(state.soundEnabled);

  dom.soundOnIcon?.classList.toggle('hidden', !state.soundEnabled);
  dom.soundOffIcon?.classList.toggle('hidden', state.soundEnabled);
  dom.soundToggleBtn?.setAttribute('aria-pressed', String(state.soundEnabled));
  dom.soundToggleBtn?.setAttribute(
    'data-tooltip',
    state.soundEnabled ? 'Sound Effects: On' : 'Sound Effects: Off'
  );

  if (dom.settingsSoundSwitch) {
    dom.settingsSoundSwitch.setAttribute('aria-checked', String(state.soundEnabled));
    dom.settingsSoundSwitch.textContent = state.soundEnabled ? 'On' : 'Off';
  }

  savePreferences();
}

function applyAutoSpeakSetting(enabled) {
  state.autoSpeak = Boolean(enabled);
  if (dom.settingsAutoSpeakSwitch) {
    dom.settingsAutoSpeakSwitch.setAttribute('aria-checked', String(state.autoSpeak));
    dom.settingsAutoSpeakSwitch.textContent = state.autoSpeak ? 'On' : 'Off';
  }
  savePreferences();
}

function updateSpeechCapabilitiesBanner() {
  if (!dom.speechSupportStatus) return;
  const hasSTT = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const hasTTS = 'speechSynthesis' in window;
  dom.speechSupportStatus.textContent = `Voice Input (STT): ${
    hasSTT ? 'Supported' : 'Not supported'
  } · Read Aloud (TTS): ${hasTTS ? 'Supported' : 'Not supported'}`;
}

function switchView(viewName) {
  const target = dom.views[viewName] ? viewName : 'welcome';
  state.activeView = target;

  for (const [key, section] of Object.entries(dom.views)) {
    if (!section) continue;
    section.classList.toggle('is-active', key === target);
  }

  for (const link of dom.navLinks) {
    const navTarget = link.getAttribute('data-nav');
    link.classList.toggle('is-active', navTarget === target);
  }

  closeMobileSidebar();

  if (target === 'chat') {
    scrollChatToBottom();
    window.setTimeout(() => dom.chatInput?.focus(), 60);
  }
}

function openMobileSidebar() {
  dom.chatSidebar?.classList.add('is-open');
}

function closeMobileSidebar() {
  dom.chatSidebar?.classList.remove('is-open');
}

function cancelPendingBotReply() {
  if (state.pendingBotTimer !== null) {
    window.clearTimeout(state.pendingBotTimer);
    state.pendingBotTimer = null;
  }
  removeTypingIndicator();
}

function stopSpeechSynthesis() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  state.speakingMessageId = null;
  renderMessages();
}

function speakText(text, messageId = null) {
  if (!('speechSynthesis' in window)) {
    showToast('Text-to-speech is not supported by your browser.');
    return;
  }

  if (messageId && state.speakingMessageId === messageId) {
    stopSpeechSynthesis();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 1;
  utterance.pitch = 1;

  state.speakingMessageId = messageId;
  renderMessages();

  utterance.onend = () => {
    state.speakingMessageId = null;
    renderMessages();
  };
  utterance.onerror = () => {
    state.speakingMessageId = null;
    renderMessages();
  };

  window.speechSynthesis.speak(utterance);
}

function createBotAvatarSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon-svg');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');

  const rect = document.createElementNS(ns, 'rect');
  rect.setAttribute('x', '4');
  rect.setAttribute('y', '7');
  rect.setAttribute('width', '16');
  rect.setAttribute('height', '12');
  rect.setAttribute('rx', '4');

  const antenna = document.createElementNS(ns, 'path');
  antenna.setAttribute('d', 'M12 3v4');

  const eye1 = document.createElementNS(ns, 'circle');
  eye1.setAttribute('cx', '9.5');
  eye1.setAttribute('cy', '13');
  eye1.setAttribute('r', '1.2');
  eye1.setAttribute('fill', 'currentColor');
  eye1.setAttribute('stroke', 'none');

  const eye2 = document.createElementNS(ns, 'circle');
  eye2.setAttribute('cx', '14.5');
  eye2.setAttribute('cy', '13');
  eye2.setAttribute('r', '1.2');
  eye2.setAttribute('fill', 'currentColor');
  eye2.setAttribute('stroke', 'none');

  svg.append(rect, antenna, eye1, eye2);
  return svg;
}

function renderSessionsSidebar() {
  if (!dom.sessionList || !dom.sessionCountLabel) return;
  dom.sessionList.innerHTML = '';
  dom.sessionCountLabel.textContent = String(state.sessions.length);

  for (let i = 0; i < state.sessions.length; i += 1) {
    const session = state.sessions[i];
    const item = document.createElement('div');
    item.className = 'session-item';
    if (session.id === state.activeSessionId) {
      item.classList.add('is-active');
    }

    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'session-select-btn';
    selectBtn.addEventListener('click', () => {
      if (state.activeSessionId === session.id) {
        closeMobileSidebar();
        return;
      }
      cancelPendingBotReply();
      stopSpeechSynthesis();
      state.activeSessionId = session.id;
      saveSessions();
      renderAllChatUi();
      closeMobileSidebar();
      playUiSound('click');
    });

    const titleEl = document.createElement('div');
    titleEl.className = 'session-title';
    titleEl.textContent = session.title;

    const subEl = document.createElement('div');
    subEl.className = 'session-sub mono-num';
    subEl.textContent = `${session.messages.length} msgs · ${formatShortDate(session.updatedAt)}`;

    selectBtn.append(titleEl, subEl);
    item.appendChild(selectBtn);

    if (state.sessions.length > 1) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'session-delete-btn';
      delBtn.setAttribute('aria-label', `Delete ${session.title}`);
      delBtn.title = 'Delete session';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        deleteSession(session.id);
      });
      item.appendChild(delBtn);
    }

    dom.sessionList.appendChild(item);
  }
}

function deleteSession(sessionId) {
  if (state.sessions.length <= 1) {
    showToast('At least one session must remain active.');
    return;
  }
  cancelPendingBotReply();
  state.sessions = state.sessions.filter((s) => s.id !== sessionId);
  if (state.activeSessionId === sessionId) {
    state.activeSessionId = state.sessions[0].id;
  }
  saveSessions();
  renderAllChatUi();
  showToast('Conversation deleted.');
}

function renderChatHeaderMeta() {
  const session = getActiveSession();
  if (!session) return;
  if (dom.activeSessionTitle) {
    dom.activeSessionTitle.textContent = session.title;
  }
  if (dom.chatTurnSummary) {
    const userCount = session.messages.filter((m) => m.role === 'user').length;
    const botCount = session.messages.filter((m) => m.role === 'bot').length;
    dom.chatTurnSummary.textContent = `${session.messages.length} messages (${userCount} user · ${botCount} bot) · Predefined Rules`;
  }
}

function renderMessages() {
  const session = getActiveSession();
  if (!session || !dom.chatMessages) return;

  const hadTyping = Boolean(document.getElementById('typing-row'));
  dom.chatMessages.innerHTML = '';

  const query = state.searchQuery.trim().toLowerCase();
  let matchCount = 0;

  for (let i = 0; i < session.messages.length; i += 1) {
    const msg = session.messages[i];
    const row = document.createElement('div');
    row.className = `message-row ${msg.role === 'user' ? 'is-user' : 'is-bot'}`;

    if (msg.id === state.highlightedMessageId) {
      row.classList.add('is-new-bot');
    }

    if (query) {
      const matches = msg.text.toLowerCase().includes(query);
      if (matches) {
        matchCount += 1;
        row.classList.add('is-search-match');
      } else {
        row.classList.add('is-search-dimmed');
      }
    }

    // Avatar
    const avatar = document.createElement('div');
    avatar.className = `msg-avatar ${msg.role === 'user' ? 'user-av' : 'bot-av'}`;
    avatar.setAttribute('aria-hidden', 'true');
    if (msg.role === 'user') {
      avatar.textContent = 'You';
    } else {
      avatar.appendChild(createBotAvatarSvg());
    }

    // Content column
    const content = document.createElement('div');
    content.className = 'msg-content';

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const senderName = document.createElement('span');
    senderName.className = 'msg-sender-name';
    senderName.textContent = msg.role === 'user' ? 'You' : 'Virtual Assistant';

    const timeSpan = document.createElement('span');
    timeSpan.className = 'mono-num';
    timeSpan.textContent = formatTime(msg.timestamp);

    meta.append(senderName, timeSpan);

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = msg.text;

    const actions = document.createElement('div');
    actions.className = 'msg-actions';

    // Copy button
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'msg-action-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', () => copyTextToClipboard(msg.text));
    actions.appendChild(copyBtn);

    if (msg.role === 'bot') {
      // Listen / Stop TTS button
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'msg-action-btn';
      speakBtn.textContent = state.speakingMessageId === msg.id ? 'Stop Audio' : 'Listen';
      speakBtn.addEventListener('click', () => speakText(msg.text, msg.id));
      actions.appendChild(speakBtn);

      // Regenerate response button for user-triggered turns
      if (msg.userPrompt) {
        const regenBtn = document.createElement('button');
        regenBtn.type = 'button';
        regenBtn.className = 'msg-action-btn';
        regenBtn.textContent = 'Regenerate';
        regenBtn.addEventListener('click', () => regenerateBotMessage(msg.id));
        actions.appendChild(regenBtn);
      }

      if (msg.sourceType) {
        const ruleNote = document.createElement('span');
        ruleNote.className = 'msg-rule-note';
        ruleNote.textContent = msg.sourceType;
        actions.appendChild(ruleNote);
      }
    }

    content.append(meta, bubble, actions);
    row.append(avatar, content);
    dom.chatMessages.appendChild(row);
  }

  if (hadTyping) {
    showTypingIndicator();
  }

  if (dom.searchMatchCount) {
    if (query) {
      dom.searchMatchCount.textContent = `${matchCount}`;
      dom.searchMatchCount.classList.remove('hidden');
    } else {
      dom.searchMatchCount.classList.add('hidden');
    }
  }

  updateScrollBottomButton();
}

function showTypingIndicator() {
  if (!dom.chatMessages || document.getElementById('typing-row')) return;
  const row = document.createElement('div');
  row.id = 'typing-row';
  row.className = 'typing-row';

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar bot-av';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.appendChild(createBotAvatarSvg());

  const bubble = document.createElement('div');
  bubble.className = 'typing-bubble';

  const dots = document.createElement('div');
  dots.className = 'typing-dots';
  dots.append(
    document.createElement('span'),
    document.createElement('span'),
    document.createElement('span')
  );

  const label = document.createElement('span');
  label.textContent = 'Matching rule...';

  bubble.append(dots, label);
  row.append(avatar, bubble);
  dom.chatMessages.appendChild(row);
  scrollChatToBottom();
}

function removeTypingIndicator() {
  document.getElementById('typing-row')?.remove();
}

function renderSuggestions() {
  if (dom.quickRepliesContainer) {
    dom.quickRepliesContainer.innerHTML = '';
    for (let i = 0; i < QUICK_REPLIES.length; i += 1) {
      const item = QUICK_REPLIES[i];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'suggestion-chip ripple-btn';
      chip.textContent = item.label;
      chip.addEventListener('click', () => {
        playUiSound('click');
        sendUserMessage(item.value);
      });
      dom.quickRepliesContainer.appendChild(chip);
    }
  }

  if (dom.suggestedQuestionsContainer) {
    dom.suggestedQuestionsContainer.innerHTML = '';
    const session = getActiveSession();
    const lastBot = session
      ? [...session.messages].reverse().find((m) => m.role === 'bot')
      : null;

    const suggestions =
      lastBot && Array.isArray(lastBot.suggestedFollowUps) && lastBot.suggestedFollowUps.length > 0
        ? lastBot.suggestedFollowUps
        : DEFAULT_SUGGESTIONS;

    for (let i = 0; i < suggestions.length; i += 1) {
      const promptText = suggestions[i];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'suggestion-chip is-followup ripple-btn';
      chip.textContent = promptText;
      chip.addEventListener('click', () => {
        playUiSound('click');
        sendUserMessage(promptText);
      });
      dom.suggestedQuestionsContainer.appendChild(chip);
    }
  }
}

function renderAllChatUi() {
  renderSessionsSidebar();
  renderChatHeaderMeta();
  renderMessages();
  renderSuggestions();
}

function scrollChatToBottom() {
  if (!dom.chatMessages) return;
  dom.chatMessages.scrollTo({
    top: dom.chatMessages.scrollHeight,
    behavior: 'smooth',
  });
}

function updateScrollBottomButton() {
  if (!dom.chatMessages || !dom.scrollBottomBtn) return;
  const distanceFromBottom =
    dom.chatMessages.scrollHeight -
    dom.chatMessages.scrollTop -
    dom.chatMessages.clientHeight;
  dom.scrollBottomBtn.classList.toggle('hidden', distanceFromBottom < 80);
}

function showInputError(message) {
  if (!dom.inputErrorBanner) return;
  dom.inputErrorBanner.textContent = message;
  dom.inputErrorBanner.classList.remove('hidden');
}

function clearInputError() {
  if (!dom.inputErrorBanner) return;
  dom.inputErrorBanner.textContent = '';
  dom.inputErrorBanner.classList.add('hidden');
}

function updateComposerState() {
  if (!dom.chatInput || !dom.charCounter) return;
  const len = dom.chatInput.value.length;
  dom.charCounter.textContent = `${len} / ${MAX_INPUT_LENGTH}`;
  dom.charCounter.style.color =
    len > MAX_INPUT_LENGTH - 40 ? 'var(--danger)' : '';

  // Auto-resize textarea height
  dom.chatInput.style.height = 'auto';
  dom.chatInput.style.height = `${Math.min(dom.chatInput.scrollHeight, 130)}px`;
}

function sendUserMessage(overrideText = null) {
  const rawText = overrideText !== null ? overrideText : dom.chatInput?.value || '';
  const validation = validateUserInput(rawText);

  if (!validation.valid) {
    showInputError(validation.error);
    dom.chatInput?.focus();
    return;
  }

  clearInputError();
  closeEmojiPopover();
  cancelPendingBotReply();

  const session = getActiveSession();
  if (!session) return;

  const userMsg = {
    id: createId('msg'),
    role: 'user',
    text: validation.cleaned,
    timestamp: Date.now(),
  };

  session.messages.push(userMsg);
  session.updatedAt = Date.now();

  // Auto-name session from first user prompt if still generic
  const userMessageCount = session.messages.filter((m) => m.role === 'user').length;
  if (
    userMessageCount === 1 &&
    (session.title === 'New Conversation' || session.title === 'Welcome Session')
  ) {
    session.title =
      validation.cleaned.length > 28
        ? `${validation.cleaned.slice(0, 28)}...`
        : validation.cleaned;
  }

  if (overrideText === null && dom.chatInput) {
    dom.chatInput.value = '';
    updateComposerState();
  }

  if (dom.sendBtn) {
    dom.sendBtn.classList.remove('is-sending');
    void dom.sendBtn.offsetWidth;
    dom.sendBtn.classList.add('is-sending');
    window.setTimeout(() => dom.sendBtn?.classList.remove('is-sending'), 420);
  }

  playUiSound('send');
  saveSessions();
  renderAllChatUi();
  showTypingIndicator();

  const capturedSessionId = session.id;
  state.pendingBotTimer = window.setTimeout(() => {
    state.pendingBotTimer = null;
    removeTypingIndicator();

    const targetSession = state.sessions.find((s) => s.id === capturedSessionId);
    if (!targetSession) return;

    const result = getBotResponse(validation.cleaned);
    const botMsg = {
      id: createId('msg'),
      role: 'bot',
      text: result.reply,
      timestamp: Date.now(),
      sourceType: `${result.sourceType} · ${result.branchUsed}`,
      ruleLabel: result.ruleLabel,
      userPrompt: validation.cleaned,
      suggestedFollowUps: result.suggestedFollowUps,
    };

    targetSession.messages.push(botMsg);
    targetSession.updatedAt = Date.now();
    state.highlightedMessageId = botMsg.id;

    playUiSound('receive');
    saveSessions();
    renderAllChatUi();
    scrollChatToBottom();

    window.setTimeout(() => {
      if (state.highlightedMessageId === botMsg.id) {
        state.highlightedMessageId = null;
      }
    }, 1500);

    if (state.autoSpeak) {
      speakText(botMsg.text, botMsg.id);
    }
  }, 340);
}

function regenerateBotMessage(messageId) {
  const session = getActiveSession();
  if (!session) return;
  const target = session.messages.find((m) => m.id === messageId);
  if (!target || !target.userPrompt) return;

  const regenerated = getBotResponse(target.userPrompt, {
    isRegenerate: true,
    previousReply: target.text,
  });

  target.text = regenerated.reply;
  target.timestamp = Date.now();
  target.sourceType = `${regenerated.sourceType} · ${regenerated.branchUsed}`;
  target.suggestedFollowUps = regenerated.suggestedFollowUps;
  state.highlightedMessageId = target.id;

  playUiSound('receive');
  saveSessions();
  renderAllChatUi();
  showToast('Regenerated rule-based response.');
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied message to clipboard.');
  } catch {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    document.execCommand('copy');
    temp.remove();
    showToast('Copied message to clipboard.');
  }
}

function exportSessionAsTxt() {
  const session = getActiveSession();
  if (!session) return;

  const lines = [
    'RuleBot Lab — Task 4 Basic Chatbot Transcript',
    `Session: ${session.title}`,
    `Exported: ${new Date().toLocaleString()}`,
    'Engine: Predefined JavaScript Rules (if / else if / else)',
    '------------------------------------------------------------',
    '',
  ];

  for (let i = 0; i < session.messages.length; i += 1) {
    const msg = session.messages[i];
    const speaker = msg.role === 'user' ? 'User' : 'Virtual Assistant';
    const time = formatTime(msg.timestamp);
    lines.push(`[${time}] ${speaker}:`);
    lines.push(msg.text);
    if (msg.sourceType) {
      lines.push(`  (${msg.sourceType})`);
    }
    lines.push('');
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `chatbot-conversation-${datePart}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast('Conversation exported as TXT.');
}

function openConfirmDialog({ title, body, yesLabel, onConfirm }) {
  if (!dom.confirmBackdrop) return;
  dom.confirmTitle.textContent = title;
  dom.confirmBody.textContent = body;
  dom.confirmYesBtn.textContent = yesLabel;
  state.pendingConfirmAction = onConfirm;
  dom.confirmBackdrop.classList.remove('hidden');
  dom.confirmBackdrop.setAttribute('aria-hidden', 'false');
}

function closeConfirmDialog() {
  if (!dom.confirmBackdrop) return;
  dom.confirmBackdrop.classList.add('hidden');
  dom.confirmBackdrop.setAttribute('aria-hidden', 'true');
  state.pendingConfirmAction = null;
}

function openSettingsModal() {
  if (!dom.settingsBackdrop) return;
  updateSpeechCapabilitiesBanner();
  dom.settingsBackdrop.classList.remove('hidden');
  dom.settingsBackdrop.setAttribute('aria-hidden', 'false');
}

function closeSettingsModal() {
  if (!dom.settingsBackdrop) return;
  dom.settingsBackdrop.classList.add('hidden');
  dom.settingsBackdrop.setAttribute('aria-hidden', 'true');
}

function populateEmojiGrid() {
  if (!dom.emojiGrid) return;
  dom.emojiGrid.innerHTML = '';

  for (let i = 0; i < EMOJI_CHOICES.length; i += 1) {
    const emoji = EMOJI_CHOICES[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'emoji-item-btn';
    btn.textContent = emoji;
    btn.setAttribute('aria-label', `Insert ${emoji}`);
    btn.addEventListener('click', () => {
      insertTextAtCursor(emoji);
      closeEmojiPopover();
    });
    dom.emojiGrid.appendChild(btn);
  }
}

function insertTextAtCursor(text) {
  if (!dom.chatInput) return;
  const start = dom.chatInput.selectionStart ?? dom.chatInput.value.length;
  const end = dom.chatInput.selectionEnd ?? dom.chatInput.value.length;
  const current = dom.chatInput.value;
  const next = `${current.slice(0, start)}${text}${current.slice(end)}`;
  dom.chatInput.value = next.slice(0, MAX_INPUT_LENGTH);
  const newPos = Math.min(start + text.length, dom.chatInput.value.length);
  dom.chatInput.setSelectionRange(newPos, newPos);
  dom.chatInput.focus();
  updateComposerState();
  clearInputError();
}

function toggleEmojiPopover() {
  if (!dom.emojiPopover || !dom.emojiToggleBtn) return;
  const willOpen = dom.emojiPopover.classList.contains('hidden');
  dom.emojiPopover.classList.toggle('hidden', !willOpen);
  dom.emojiToggleBtn.setAttribute('aria-expanded', String(willOpen));
}

function closeEmojiPopover() {
  if (!dom.emojiPopover || !dom.emojiToggleBtn) return;
  dom.emojiPopover.classList.add('hidden');
  dom.emojiToggleBtn.setAttribute('aria-expanded', 'false');
}

function setVoiceUiActive(active) {
  state.isListening = active;
  dom.voiceInputBtn?.classList.toggle('is-active', active);
  dom.voiceInputBtn?.setAttribute('aria-pressed', String(active));
  dom.voiceStatusBanner?.classList.toggle('hidden', !active);
}

function toggleVoiceRecognition() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    showToast('Speech recognition is not supported in this browser. Please type your message.');
    return;
  }

  if (state.isListening && state.recognition) {
    state.recognition.stop();
    setVoiceUiActive(false);
    return;
  }

  const recognition = new SpeechRec();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  state.recognition = recognition;

  recognition.onstart = () => {
    setVoiceUiActive(true);
  };

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    if (transcript.trim() && dom.chatInput) {
      const existing = dom.chatInput.value.trim();
      dom.chatInput.value = existing ? `${existing} ${transcript.trim()}` : transcript.trim();
      updateComposerState();
      clearInputError();
      dom.chatInput.focus();
      showToast('Voice transcript inserted.');
    }
  };

  recognition.onerror = (event) => {
    setVoiceUiActive(false);
    const reason =
      event.error === 'not-allowed'
        ? 'Microphone permission denied.'
        : 'Could not capture voice input. Try again.';
    showToast(reason);
  };

  recognition.onend = () => {
    setVoiceUiActive(false);
  };

  try {
    recognition.start();
  } catch {
    setVoiceUiActive(false);
    showToast('Unable to start microphone.');
  }
}

function renderRulesCatalog() {
  if (!dom.rulesCatalog) return;
  dom.rulesCatalog.innerHTML = '';

  for (let i = 0; i < PREDEFINED_RULES.length; i += 1) {
    const rule = PREDEFINED_RULES[i];
    const card = document.createElement('article');
    card.className = 'rule-card glass-card';

    const head = document.createElement('div');
    head.className = 'rule-card-head';

    const branchSpan = document.createElement('span');
    branchSpan.className = 'rule-branch-code';
    branchSpan.textContent = i === 0 ? `if (${rule.matchMode})` : `else if (${rule.matchMode})`;

    const labelSpan = document.createElement('span');
    labelSpan.textContent = rule.label;

    head.append(branchSpan, labelSpan);

    const patterns = document.createElement('div');
    patterns.className = 'rule-patterns';
    patterns.textContent = `Inputs: ${rule.patterns.map((p) => `"${p}"`).join(', ')}`;

    const reply = document.createElement('div');
    reply.className = 'rule-reply-preview';
    reply.textContent = `→ "${rule.reply}"`;

    const tryBtn = document.createElement('button');
    tryBtn.type = 'button';
    tryBtn.className = 'glass-btn';
    tryBtn.textContent = `Test "${rule.patterns[0]}"`;
    tryBtn.addEventListener('click', () => {
      if (dom.ruleTesterInput) {
        dom.ruleTesterInput.value = rule.patterns[0];
        runRuleTester();
      }
    });

    card.append(head, patterns, reply, tryBtn);
    dom.rulesCatalog.appendChild(card);
  }

  // Fallback else card
  const fallbackCard = document.createElement('article');
  fallbackCard.className = 'rule-card glass-card';

  const fbHead = document.createElement('div');
  fbHead.className = 'rule-card-head';
  const fbBranch = document.createElement('span');
  fbBranch.className = 'rule-branch-code';
  fbBranch.textContent = 'else (default)';
  const fbLabel = document.createElement('span');
  fbLabel.textContent = 'Unknown Message Fallback';
  fbHead.append(fbBranch, fbLabel);

  const fbPat = document.createElement('div');
  fbPat.className = 'rule-patterns';
  fbPat.textContent = 'Inputs: Any unrecognized phrase';

  const fbReply = document.createElement('div');
  fbReply.className = 'rule-reply-preview';
  fbReply.textContent = '→ Helpful guidance message so the user always gets a reply.';

  fallbackCard.append(fbHead, fbPat, fbReply);
  dom.rulesCatalog.appendChild(fallbackCard);
}

function runRuleTester() {
  if (!dom.ruleTesterInput || !dom.ruleTesterOutput) return;
  const raw = dom.ruleTesterInput.value;
  const validation = validateUserInput(raw);

  dom.ruleTesterOutput.innerHTML = '';

  if (!validation.valid) {
    const err = document.createElement('strong');
    err.style.color = 'var(--danger)';
    err.textContent = `Validation failed: ${validation.error}`;
    dom.ruleTesterOutput.appendChild(err);
    return;
  }

  const res = getBotResponse(validation.cleaned);

  const summary = document.createElement('div');
  summary.textContent = `Normalized: "${res.normalizedInput}" · Branch: ${res.branchUsed} · Source: ${res.sourceType}`;

  const replyLine = document.createElement('div');
  replyLine.style.marginTop = '6px';
  replyLine.style.fontWeight = '700';
  replyLine.style.color = 'var(--text-primary)';
  replyLine.textContent = `Reply: "${res.reply}"`;

  const traceList = document.createElement('div');
  traceList.className = 'mono-num';
  traceList.style.marginTop = '8px';
  traceList.style.fontSize = '12px';
  traceList.textContent = res.traceSteps
    .map((step) => `[${step.status.toUpperCase()}] ${step.branch} (${step.label})`)
    .join('  →  ');

  dom.ruleTesterOutput.append(summary, replyLine, traceList);
}

function bindEvents() {
  for (const navEl of dom.navLinks) {
    navEl.addEventListener('click', () => {
      playUiSound('click');
      switchView(navEl.getAttribute('data-nav'));
    });
  }

  dom.navHomeBtn?.addEventListener('click', () => {
    playUiSound('click');
    switchView('welcome');
  });

  dom.navStartChatBtn?.addEventListener('click', () => {
    playUiSound('click');
    switchView('chat');
  });

  dom.startChattingBtn?.addEventListener('click', () => {
    playUiSound('click');
    switchView('chat');
  });

  dom.welcomeInspectRulesBtn?.addEventListener('click', () => {
    playUiSound('click');
    switchView('rules');
  });

  dom.themeToggleBtn?.addEventListener('click', () => {
    playUiSound('click');
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
    showToast(`Switched to ${state.theme === 'light' ? 'Light' : 'Dark'} Theme.`);
  });

  dom.soundToggleBtn?.addEventListener('click', () => {
    applySoundSetting(!state.soundEnabled);
    if (state.soundEnabled) playUiSound('click');
    showToast(`UI sound effects ${state.soundEnabled ? 'enabled' : 'muted'}.`);
  });

  dom.openSettingsBtn?.addEventListener('click', () => {
    playUiSound('click');
    openSettingsModal();
  });

  dom.closeSettingsBtn?.addEventListener('click', closeSettingsModal);
  dom.settingsBackdrop?.addEventListener('click', (event) => {
    if (event.target === dom.settingsBackdrop) closeSettingsModal();
  });

  for (const btn of dom.themeChoices) {
    btn.addEventListener('click', () => {
      playUiSound('click');
      applyTheme(btn.getAttribute('data-theme-choice'));
    });
  }

  dom.settingsSoundSwitch?.addEventListener('click', () => {
    applySoundSetting(!state.soundEnabled);
    if (state.soundEnabled) playUiSound('click');
  });

  dom.settingsAutoSpeakSwitch?.addEventListener('click', () => {
    playUiSound('click');
    applyAutoSpeakSetting(!state.autoSpeak);
  });

  dom.settingsClearAllBtn?.addEventListener('click', () => {
    closeSettingsModal();
    openConfirmDialog({
      title: 'Reset all saved history?',
      body: 'All chat sessions saved in LocalStorage will be erased and replaced with a fresh session.',
      yesLabel: 'Reset All',
      onConfirm: () => {
        cancelPendingBotReply();
        stopSpeechSynthesis();
        const fresh = createSession('Welcome Session');
        state.sessions = [fresh];
        state.activeSessionId = fresh.id;
        state.searchQuery = '';
        if (dom.chatSearchInput) dom.chatSearchInput.value = '';
        saveSessions();
        renderAllChatUi();
        showToast('All saved history reset.');
      },
    });
  });

  dom.mobileSidebarToggle?.addEventListener('click', openMobileSidebar);
  dom.closeMobileSidebarBtn?.addEventListener('click', closeMobileSidebar);

  dom.newChatBtn?.addEventListener('click', () => {
    cancelPendingBotReply();
    stopSpeechSynthesis();
    const created = createSession('New Conversation');
    state.sessions.unshift(created);
    state.activeSessionId = created.id;
    state.searchQuery = '';
    if (dom.chatSearchInput) dom.chatSearchInput.value = '';
    saveSessions();
    renderAllChatUi();
    closeMobileSidebar();
    playUiSound('click');
    showToast('Started a new chat session.');
    dom.chatInput?.focus();
  });

  dom.chatSearchInput?.addEventListener('input', () => {
    state.searchQuery = dom.chatSearchInput.value;
    renderMessages();
  });

  dom.exportTxtBtn?.addEventListener('click', () => {
    playUiSound('click');
    exportSessionAsTxt();
  });

  dom.clearChatBtn?.addEventListener('click', () => {
    openConfirmDialog({
      title: 'Clear this conversation?',
      body: 'All messages in the current session will be cleared and reset to the welcome greeting.',
      yesLabel: 'Yes, Clear Chat',
      onConfirm: () => {
        cancelPendingBotReply();
        stopSpeechSynthesis();
        const session = getActiveSession();
        if (!session) return;
        session.messages = [createWelcomeMessage()];
        session.updatedAt = Date.now();
        saveSessions();
        renderAllChatUi();
        showToast('Conversation cleared.');
      },
    });
  });

  dom.confirmCancelBtn?.addEventListener('click', closeConfirmDialog);
  dom.confirmBackdrop?.addEventListener('click', (event) => {
    if (event.target === dom.confirmBackdrop) closeConfirmDialog();
  });
  dom.confirmYesBtn?.addEventListener('click', () => {
    const action = state.pendingConfirmAction;
    closeConfirmDialog();
    if (typeof action === 'function') action();
  });

  dom.chatMessages?.addEventListener('scroll', updateScrollBottomButton);
  dom.scrollBottomBtn?.addEventListener('click', scrollChatToBottom);

  dom.emojiToggleBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleEmojiPopover();
  });

  document.addEventListener('click', (event) => {
    if (
      dom.emojiPopover &&
      !dom.emojiPopover.classList.contains('hidden') &&
      !dom.emojiPopover.contains(event.target) &&
      event.target !== dom.emojiToggleBtn
    ) {
      closeEmojiPopover();
    }
  });

  dom.chatInput?.addEventListener('input', () => {
    clearInputError();
    updateComposerState();
  });

  dom.chatInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendUserMessage();
    }
  });

  dom.sendBtn?.addEventListener('click', () => sendUserMessage());
  dom.voiceInputBtn?.addEventListener('click', toggleVoiceRecognition);

  dom.ruleTesterBtn?.addEventListener('click', runRuleTester);
  dom.ruleTesterInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runRuleTester();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeEmojiPopover();
      closeSettingsModal();
      closeConfirmDialog();
      closeMobileSidebar();
    }
  });
}

function init() {
  cacheDom();
  loadStateFromStorage();
  applyTheme(state.theme);
  applySoundSetting(state.soundEnabled);
  applyAutoSpeakSetting(state.autoSpeak);
  updateSpeechCapabilitiesBanner();
  populateEmojiGrid();
  renderRulesCatalog();
  renderAllChatUi();
  updateComposerState();
  bindEvents();
  initParticleCanvas();
  initCursorAndPointerEffects();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
