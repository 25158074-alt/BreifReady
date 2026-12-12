export type ReviewStatus = 'confirmed' | 'unclear' | 'missing'

export type FieldId =
  | 'scope'
  | 'deadline'
  | 'budget'
  | 'audience'
  | 'platform'
  | 'content'
  | 'outcome'
  | 'design'
  | 'integrations'
  | 'support'

export interface ReviewFinding {
  id: FieldId
  label: string
  status: ReviewStatus
  evidence?: string
  evidenceStart?: number
  evidenceEnd?: number
  note: string
  question: string
  priority: number
}

export interface VagueFlag {
  phrase: string
  start: number
  end: number
}

export interface ChecklistSuggestion {
  id: string
  text: string
  checked: boolean
}

export interface ClientQuestion {
  id: string
  text: string
  priority: number
  topic: string
}

export interface RequestAnalysis {
  source: string
  findings: ReviewFinding[]
  vagueFlags: VagueFlag[]
  checklist: ChecklistSuggestion[]
  questions: ClientQuestion[]
  draft: string
}

interface Span {
  text: string
  start: number
  end: number
}

interface FieldRule {
  id: FieldId
  label: string
  matchers: RegExp[]
  question: string
  priority: number
}

const FIELD_RULES: FieldRule[] = [
  {
    id: 'scope',
    label: 'Deliverables & scope',
    matchers: [
      /\b(?:build|create|design|develop|make|deliver|implement|include|need|want|looking for)\b/i,
      /\b(?:landing page|website|web app|mobile app|dashboard|report|prototype|tool|feature)\b/i,
    ],
    question: 'What exactly should be delivered, and what is outside the first version?',
    priority: 1,
  },
  {
    id: 'deadline',
    label: 'Timing',
    matchers: [/\b(?:deadline|due|by|before|ready|launch|ship|ASAP|soon|next week|next month|this month)\b/i],
    question: 'What is the target delivery date, including the year and any review milestones?',
    priority: 1,
  },
  {
    id: 'budget',
    label: 'Budget',
    matchers: [/\b(?:budget|price|cost|fee|spend|quote|around\s*[$€£]?\s*\d|under\s*[$€£]?\s*\d)\b/i, /[$€£]\s?\d|\b\d[\d,.]*\s?(?:USD|EUR|GBP|dollars|euros|pounds)\b/i],
    question: 'What budget range and payment assumptions should the proposal use?',
    priority: 1,
  },
  {
    id: 'audience',
    label: 'Audience',
    matchers: [/\b(?:for|aimed at|target(?:ing)?|used by|serves|help(?:s)?|audience|customer|user)\b/i],
    question: 'Who is the primary audience, and what do they need to accomplish?',
    priority: 2,
  },
  {
    id: 'platform',
    label: 'Platform & devices',
    matchers: [/\b(?:website|web app|web application|browser|mobile|responsive|desktop|iOS|iPadOS|Android|Windows|macOS)\b/i],
    question: 'Which platform and devices must be supported?',
    priority: 2,
  },
  {
    id: 'content',
    label: 'Content & assets',
    matchers: [/\b(?:content|copy|text|logo|photography|photos|images|assets|provide|send|supply|write)\b/i],
    question: 'Who will provide the copy, images, logo, and other required assets, and by when?',
    priority: 2,
  },
  {
    id: 'outcome',
    label: 'Goal & success criteria',
    matchers: [/\b(?:goal|success|should|must|help|improve|increase|reduce|criteria|measure|metric|convert)\b/i],
    question: 'How will the client decide the work is successful, and what must be true for sign-off?',
    priority: 1,
  },
  {
    id: 'design',
    label: 'Visual direction',
    matchers: [/\b(?:modern|simple|clean|minimal|premium|intuitive|user[- ]friendly|look|feel|style|visual|design|color|colour|font|brand|responsive)\b/i],
    question: 'What specific examples, brand rules, or visual references should guide the design?',
    priority: 3,
  },
  {
    id: 'integrations',
    label: 'Integrations & external links',
    matchers: [/\b(?:integration|integrate|connect|API|link|Instagram|TikTok|Stripe|Shopify|Salesforce|HubSpot|Slack|Google Analytics)\b/i],
    question: 'Which external services or links are required, and what should each one do?',
    priority: 2,
  },
  {
    id: 'support',
    label: 'Post-launch support',
    matchers: [/\b(?:maintenance|support|updates?|bug fixes|post[- ]launch|after launch|warranty|handover)\b/i],
    question: 'Is post-launch support included, and for what period and response time?',
    priority: 3,
  },
]

const VAGUE_TERMS = /\b(?:modern|simple|ASAP|soon|intuitive|user[- ]friendly|seamless|easy to use)\b/gi

function getSpans(source: string): Span[] {
  const spans: Span[] = []
  const pattern = /[^.!?\n]+(?:[.!?]+(?=\s|$)|$)/g
  for (const match of source.matchAll(pattern)) {
    const raw = match[0]
    const leading = raw.search(/\S/)
    if (leading < 0) continue
    const trailing = raw.length - raw.trimEnd().length
    const start = (match.index ?? 0) + leading
    const end = (match.index ?? 0) + raw.length - trailing
    spans.push({ text: source.slice(start, end), start, end })
  }
  return spans
}

function firstEvidence(spans: Span[], rule: FieldRule): Span | undefined {
  const candidates = spans.filter((span) => rule.matchers.some((matcher) => matcher.test(span.text)))
  return candidates.find((span) => isConcrete(rule, span.text)) ?? candidates[0]
}

function hasExactDate(text: string): boolean {
  return /\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?)\b/i.test(text)
}

function hasAmount(text: string): boolean {
  return /(?:[$€£]\s?\d[\d,.]*(?:\s?(?:k|m|thousand|million))?|\b\d[\d,.]*\s?(?:USD|EUR|GBP|dollars|euros|pounds)\b)/i.test(text)
}

function isConcrete(rule: FieldRule, evidence: string): boolean {
  switch (rule.id) {
    case 'scope':
      return /\b(?:landing page|website|web app|web application|mobile app|dashboard|report|prototype|checkout|calendar|cards?|API|feature|tool|portal|newsletter|logo|video|design|site)\b/i.test(evidence)
    case 'deadline':
      return hasExactDate(evidence) || /\b(?:within\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)|in\s+\d+\s+(?:days?|weeks?)|no later than\s+\d{4}-\d{2}-\d{2})\b/i.test(evidence)
    case 'budget':
      return hasAmount(evidence) && !/\b(?:about|around|roughly|approximately|maybe|up to|at least|budget of around)\b/i.test(evidence)
    case 'audience':
      return /\b(?:for|aimed at|targeting|used by|serves|help(?:s)?)\s+(?:busy parents|parents|freelancers|small teams|developers|designers|students|teachers|customers|clients)\b/i.test(evidence)
        && !/\b(?:everyone|anyone|all users|general public)\b/i.test(evidence)
    case 'platform':
      return /\b(?:website|web app|web application|browser|mobile|responsive|desktop|iOS|iPadOS|Android|Windows|macOS)\b/i.test(evidence)
    case 'content':
      return /\b(?:I|we|client|you)\s+(?:can|will|can provide|will provide|will send|can send|provide|send|supply)\b/i.test(evidence)
        || /\b(?:provided|supplied|written) by\s+(?:the )?(?:client|customer|team|you|us)\b/i.test(evidence)
    case 'outcome':
      return /\b(?:at least|no more than|under|within)\s+\d+\s?(?:%|percent|seconds?|minutes?|hours?|days?|sign[- ]ups?|sales|users|conversions)\b/i.test(evidence)
        || /\b(?:acceptance criteria|must pass|must include|sign[- ]off requires)\b/i.test(evidence)
    case 'design':
      return /\b(?:#[0-9a-f]{3,8}|font(?: family)?\s+(?:is|:)|colou?rs?\s+(?:are|:)|brand guidelines|design system|reference (?:site|image|board))\b/i.test(evidence)
    case 'integrations':
      return /\b(?:integration|integrate|connect|link|API|Instagram|TikTok|Stripe|Shopify|Salesforce|HubSpot|Slack|Google Analytics)\b/i.test(evidence)
    case 'support':
      return /\b(?:for|within)\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)\b/i.test(evidence)
        && /\b(?:maintenance|support|updates?|bug fixes|post[- ]launch|after launch|warranty|handover)\b/i.test(evidence)
  }
}

function findFlags(source: string): VagueFlag[] {
  const flags: VagueFlag[] = []
  VAGUE_TERMS.lastIndex = 0
  for (const match of source.matchAll(VAGUE_TERMS)) {
    const start = match.index ?? 0
    const phrase = match[0]
    flags.push({ phrase, start, end: start + phrase.length })
  }
  return flags
}

function buildFindings(spans: Span[]): ReviewFinding[] {
  return FIELD_RULES.map((rule) => {
    const evidence = firstEvidence(spans, rule)
    if (!evidence) {
      return {
        id: rule.id,
        label: rule.label,
        status: 'missing',
        note: 'Not settled in the request.',
        question: rule.question,
        priority: rule.priority,
      }
    }
    const status: ReviewStatus = isConcrete(rule, evidence.text) ? 'confirmed' : 'unclear'
    return {
      id: rule.id,
      label: rule.label,
      status,
      evidence: evidence.text,
      evidenceStart: evidence.start,
      evidenceEnd: evidence.end,
      note: status === 'confirmed'
        ? 'Explicitly stated. Check that this interpretation matches the client’s intent.'
        : 'Mentioned, but the wording leaves a decision open.',
      question: rule.question,
      priority: rule.priority,
    }
  })
}

function buildChecklist(source: string): ChecklistSuggestion[] {
  const patterns = [
    /\b(?:landing page|home ?page|website|web application|web app|mobile app|weekly meal calendar|meal calendar|calendar|recipe cards?|favorites?|dashboard|checkout|admin panel|API|newsletter|contact page|booking system|search feature|prototype|report|logo|video|portal)\b/gi,
  ]
  const matches: Array<{ text: string; start: number }> = []
  for (const pattern of patterns) {
    pattern.lastIndex = 0
    for (const match of source.matchAll(pattern)) {
      matches.push({ text: match[0], start: match.index ?? 0 })
    }
  }
  const unique = new Map<string, { text: string; start: number }>()
  for (const item of matches.sort((a, b) => a.start - b.start)) {
    const key = item.text.toLowerCase()
    if (!unique.has(key)) unique.set(key, item)
  }
  if (!unique.size) {
    return [{ id: 'check-define-scope', text: 'Confirm the deliverables with the client before build', checked: false }]
  }
  return [...unique.values()].map((item, index) => ({
    id: `deliverable-${index + 1}`,
    text: item.text.charAt(0).toUpperCase() + item.text.slice(1),
    checked: false,
  }))
}

function fieldValue(finding: ReviewFinding | undefined): string {
  if (!finding || finding.status === 'missing') return 'To be confirmed'
  if (finding.status === 'unclear') return `To be confirmed — request says: “${finding.evidence}”`
  return finding.evidence ?? 'To be confirmed'
}

function buildDraft(findings: ReviewFinding[], checklist: ChecklistSuggestion[]): string {
  const byId = new Map(findings.map((finding) => [finding.id, finding]))
  const outputs = checklist.map((item) => `- [ ] ${item.text}`).join('\n')
  const fields: Array<[string, string]> = [
    ['Project / scope', fieldValue(byId.get('scope'))],
    ['Goal and success criteria', fieldValue(byId.get('outcome'))],
    ['Primary audience', fieldValue(byId.get('audience'))],
    ['Platform and devices', fieldValue(byId.get('platform'))],
    ['Content and assets', fieldValue(byId.get('content'))],
    ['Budget', fieldValue(byId.get('budget'))],
    ['Target date', fieldValue(byId.get('deadline'))],
    ['Visual direction', fieldValue(byId.get('design'))],
    ['Integrations', fieldValue(byId.get('integrations'))],
    ['Post-launch support', fieldValue(byId.get('support'))],
  ]
  return [
    'PROJECT BRIEF',
    '',
    ...fields.map(([label, value]) => `${label}: ${value}`),
    '',
    'DELIVERABLES CHECKLIST',
    outputs,
    '',
    'OPEN DECISIONS',
    ...findings.filter((finding) => finding.status !== 'confirmed').map((finding) => `- ${finding.label}: To be confirmed`),
  ].join('\n')
}

function buildQuestions(findings: ReviewFinding[]): ClientQuestion[] {
  return findings
    .filter((finding) => finding.status !== 'confirmed')
    .sort((a, b) => a.priority - b.priority || FIELD_RULES.findIndex((rule) => rule.id === a.id) - FIELD_RULES.findIndex((rule) => rule.id === b.id))
    .slice(0, 5)
    .map((finding, index) => {
      let text = finding.question
      if (finding.status === 'unclear' && finding.evidence) {
        text = `${finding.question} The request says “${finding.evidence}”.`
      }
      return {
        id: `question-${finding.id}-${index + 1}`,
        text,
        priority: finding.priority,
        topic: finding.label,
      }
    })
}

export function analyzeRequest(source: string): RequestAnalysis {
  const spans = getSpans(source)
  const findings = buildFindings(spans)
  const vagueFlags = findFlags(source)
  const checklist = buildChecklist(source)
  const questions = buildQuestions(findings)
  return {
    source,
    findings,
    vagueFlags,
    checklist,
    questions,
    draft: buildDraft(findings, checklist),
  }
}

export const SAMPLE_REQUEST = 'Hi! Can you build a modern landing page for my new meal planning app? I need it to feel simple and work well on mobile. Include a weekly meal calendar, recipe cards, and a way to save favorites. It would be great to have it ready ASAP. I can send the logo and food photography. Please include contact links to Instagram and TikTok. I’m hoping for a price around $2,500. I don’t know the exact launch date yet, but ideally sometime next month. The page should help busy parents plan dinners faster.'
