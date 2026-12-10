/**
 * Task 4: Rule-Based Chatbot Engine (Pure JavaScript)
 *
 * Demonstrates:
 * - Functions
 * - String handling (trim, lowercasing, whitespace collapsing, punctuation stripping)
 * - Input validation
 * - if / else if / else decision branching
 * - Loops (pattern matching & rule evaluation tracing)
 * - Clear separation between deterministic predefined rules and future AI APIs
 */

export const MAX_INPUT_LENGTH = 500;

export const PREDEFINED_RULES = [
  {
    id: 'rule-hello',
    label: 'Greeting',
    patterns: ['hello', 'hi', 'hey', 'greetings'],
    matchMode: 'exact',
    reply: 'Hi! How can I help you?',
    alternateReplies: [
      'Hi! How can I help you?',
      'Hello there! How can I help you today?',
    ],
    suggestedFollowUps: ['how are you', 'what is your name', 'help'],
  },
  {
    id: 'rule-how-are-you',
    label: 'Well-Being Check',
    patterns: ['how are you', 'how are you doing', 'how r u', 'how do you do'],
    matchMode: 'exact',
    reply: "I'm fine, thanks!",
    alternateReplies: [
      "I'm fine, thanks!",
      "I'm fine, thanks! Ready whenever you are.",
    ],
    suggestedFollowUps: ['what is your name', 'good morning', 'help'],
  },
  {
    id: 'rule-good-morning',
    label: 'Morning Greeting',
    patterns: ['good morning', 'morning'],
    matchMode: 'exact',
    reply: 'Good morning! Have a great day!',
    alternateReplies: [
      'Good morning! Have a great day!',
      'Good morning! Wishing you a productive and great day ahead!',
    ],
    suggestedFollowUps: ['how are you', 'help', 'what is your name'],
  },
  {
    id: 'rule-name',
    label: 'Assistant Identity',
    patterns: ['what is your name', 'who are you', 'your name'],
    matchMode: 'contains',
    reply: "I'm your virtual chatbot assistant.",
    alternateReplies: [
      "I'm your virtual chatbot assistant.",
      "I'm your virtual chatbot assistant—powered by Task 4 JavaScript rules!",
    ],
    suggestedFollowUps: ['help', 'what can you do', 'thank you'],
  },
  {
    id: 'rule-help',
    label: 'Help & Commands',
    patterns: ['help', 'commands', 'options', 'support'],
    matchMode: 'contains',
    reply: 'Sure! What would you like help with?',
    alternateReplies: [
      'Sure! What would you like help with?',
      'Sure! What would you like help with? You can ask "hello", "how are you", "good morning", "what is your name", "thank you", or "bye".',
    ],
    suggestedFollowUps: ['what is your name', 'good morning', 'thank you'],
  },
  {
    id: 'rule-thanks',
    label: 'Gratitude',
    patterns: ['thank you', 'thanks', 'thank u', 'thx'],
    matchMode: 'contains',
    reply: "You're welcome!",
    alternateReplies: [
      "You're welcome!",
      "You're welcome! Let me know if you'd like to test another prompt.",
    ],
    suggestedFollowUps: ['help', 'hello', 'bye'],
  },
  {
    id: 'rule-bye',
    label: 'Farewell',
    patterns: ['bye', 'goodbye', 'good bye', 'see you', 'exit'],
    matchMode: 'exact',
    reply: 'Goodbye! Have a wonderful day!',
    alternateReplies: [
      'Goodbye! Have a wonderful day!',
      'Goodbye! Have a wonderful day! Feel free to start another chat anytime.',
    ],
    suggestedFollowUps: ['hello', 'good morning'],
  },
  {
    id: 'rule-capabilities',
    label: 'Rule Engine Overview',
    patterns: ['what can you do', 'about', 'rules'],
    matchMode: 'contains',
    reply:
      'I match predefined inputs using JavaScript functions, if-else branching, loops, and string normalization. Try clicking any quick reply below!',
    alternateReplies: [
      'I match predefined inputs using JavaScript functions, if-else branching, loops, and string normalization. Try clicking any quick reply below!',
    ],
    suggestedFollowUps: ['what is your name', 'help', 'bye'],
  },
];

export const QUICK_REPLIES = [
  { label: 'Hello', value: 'hello' },
  { label: 'How are you?', value: 'how are you' },
  { label: 'Good morning', value: 'good morning' },
  { label: 'What is your name?', value: 'what is your name' },
  { label: 'Help', value: 'help' },
  { label: 'Thank you', value: 'thank you' },
  { label: 'Bye', value: 'bye' },
];

export const DEFAULT_SUGGESTIONS = [
  'hello',
  'how are you',
  'good morning',
  'what is your name',
];

const FALLBACK_RESPONSES = [
  'I did not find a predefined rule for that phrase yet. Try "hello", "how are you", "good morning", "what is your name", "help", "thank you", or "bye".',
  'That input reached the default else branch (Rule-Based Mode). Try asking "help" or clicking a quick-reply chip below.',
];

/**
 * Normalize raw text using string handling:
 * trim outer whitespace, lowercase, strip trailing punctuation, collapse internal spaces.
 */
export function normalizeInput(rawText) {
  if (typeof rawText !== 'string') return '';
  return rawText
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Validate user input before passing it to the rule matcher.
 */
export function validateUserInput(rawText) {
  if (typeof rawText !== 'string') {
    return { valid: false, error: 'Message must be valid text.' };
  }
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter a message before sending.',
    };
  }
  if (trimmed.length > MAX_INPUT_LENGTH) {
    return {
      valid: false,
      error: `Message is too long (${trimmed.length}/${MAX_INPUT_LENGTH} characters).`,
    };
  }
  return { valid: true, error: null, cleaned: trimmed };
}

/**
 * Match normalized input against a rule's pattern list using a for loop.
 */
function matchesRulePatterns(normalized, rule) {
  for (let i = 0; i < rule.patterns.length; i += 1) {
    const pattern = rule.patterns[i];
    if (rule.matchMode === 'exact') {
      if (normalized === pattern) return true;
    } else if (normalized.includes(pattern)) {
      return true;
    }
  }
  return false;
}

/**
 * Core Task 4 chatbot evaluator using explicit if / else if / else branching and loops.
 * When `isRegenerate` is true, rotates cleanly to an alternate phrasing while preserving rule truth.
 */
export function getBotResponse(rawInput, options = {}) {
  const normalized = normalizeInput(rawInput);
  const { isRegenerate = false, previousReply = '' } = options;
  const traceSteps = [];

  let matchedRule = null;
  let branchLabel = 'else (Default Fallback)';

  for (let idx = 0; idx < PREDEFINED_RULES.length; idx += 1) {
    const rule = PREDEFINED_RULES[idx];
    const keyword = idx === 0 ? 'if' : 'else if';

    if (matchedRule !== null) {
      traceSteps.push({
        branch: keyword,
        label: rule.label,
        status: 'not_reached',
      });
      continue;
    }

    if (matchesRulePatterns(normalized, rule)) {
      matchedRule = rule;
      branchLabel = `${keyword} · ${rule.label}`;
      traceSteps.push({
        branch: keyword,
        label: rule.label,
        status: 'matched',
      });
    } else {
      traceSteps.push({
        branch: keyword,
        label: rule.label,
        status: 'skipped',
      });
    }
  }

  traceSteps.push({
    branch: 'else',
    label: 'Default Fallback',
    status: matchedRule === null ? 'matched' : 'not_reached',
  });

  if (matchedRule !== null) {
    let reply = matchedRule.reply;
    if (isRegenerate && matchedRule.alternateReplies?.length > 1) {
      const alt = matchedRule.alternateReplies.find((item) => item !== previousReply);
      if (alt) reply = alt;
    }

    return {
      rawInput,
      normalizedInput: normalized,
      matched: true,
      ruleId: matchedRule.id,
      ruleLabel: matchedRule.label,
      branchUsed: branchLabel,
      sourceType: 'Predefined Rule',
      reply,
      suggestedFollowUps: matchedRule.suggestedFollowUps,
      traceSteps,
    };
  }

  let fallbackReply = FALLBACK_RESPONSES[0];
  if (isRegenerate && previousReply === FALLBACK_RESPONSES[0]) {
    fallbackReply = FALLBACK_RESPONSES[1];
  }

  return {
    rawInput,
    normalizedInput: normalized,
    matched: false,
    ruleId: null,
    ruleLabel: 'Default Fallback',
    branchUsed: 'else · Default Response',
    sourceType: 'Default Fallback (Rule-Based)',
    reply: fallbackReply,
    suggestedFollowUps: ['hello', 'how are you', 'help'],
    traceSteps,
  };
}
