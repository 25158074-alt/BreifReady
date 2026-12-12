import { describe, expect, it } from 'vitest'
import { analyzeRequest } from './analysis'

describe('analyzeRequest', () => {
  it('keeps every quoted finding as an exact substring of the request', () => {
    const request = 'Build a landing page for busy parents. The budget is $3,000. Due 12 Dec 2026.'
    const analysis = analyzeRequest(request)
    const sourced = analysis.findings.filter((finding) => finding.status !== 'missing')

    expect(sourced.length).toBeGreaterThan(0)
    for (const finding of sourced) {
      expect(finding.evidence).toBeTruthy()
      expect(request.slice(finding.evidenceStart, finding.evidenceEnd)).toBe(finding.evidence)
      expect(request.includes(finding.evidence ?? '')).toBe(true)
    }
  })

  it('confirms specific scope and audience while keeping approximate money and relative timing unclear', () => {
    const analysis = analyzeRequest(
      'Build a landing page for busy parents. It should be ready next month. The price is around $2,500.',
    )
    const findings = new Map(analysis.findings.map((finding) => [finding.id, finding]))

    expect(findings.get('scope')?.status).toBe('confirmed')
    expect(findings.get('audience')?.status).toBe('confirmed')
    expect(findings.get('deadline')?.status).toBe('unclear')
    expect(findings.get('budget')?.status).toBe('unclear')
  })

  it('uses the explicit audience clause rather than a project phrase such as “for my meal app”', () => {
    const analysis = analyzeRequest('Build a landing page for my meal app. The page should help busy parents plan dinners faster.')
    const audience = analysis.findings.find((finding) => finding.id === 'audience')

    expect(audience?.status).toBe('confirmed')
    expect(audience?.evidence).toBe('The page should help busy parents plan dinners faster.')
  })

  it('flags vague language without upgrading it to confirmed', () => {
    const request = 'Make it modern and simple. It should be ready ASAP.'
    const analysis = analyzeRequest(request)
    const design = analysis.findings.find((finding) => finding.id === 'design')
    const deadline = analysis.findings.find((finding) => finding.id === 'deadline')

    expect(analysis.vagueFlags.map((flag) => flag.phrase)).toEqual(['modern', 'simple', 'ASAP'])
    expect(design?.status).toBe('unclear')
    expect(deadline?.status).toBe('unclear')
    expect(analysis.vagueFlags.every((flag) => request.slice(flag.start, flag.end) === flag.phrase)).toBe(true)
  })

  it('keeps absent requirements marked To be confirmed in the editable brief', () => {
    const analysis = analyzeRequest('Build a website.')
    const findings = new Map(analysis.findings.map((finding) => [finding.id, finding]))

    expect(findings.get('budget')?.status).toBe('missing')
    expect(findings.get('deadline')?.status).toBe('missing')
    expect(analysis.draft).toContain('Budget: To be confirmed')
    expect(analysis.draft).toContain('Target date: To be confirmed')
    expect(analysis.draft).toContain('OPEN DECISIONS')
  })

  it('ranks high-impact open questions first and caps the list at five', () => {
    const analysis = analyzeRequest('Make it look modern and add Instagram.')

    expect(analysis.questions).toHaveLength(5)
    expect(analysis.questions[0]?.priority).toBe(1)
    expect(analysis.questions.some((question) => question.topic === 'Timing')).toBe(true)
    expect(analysis.questions.every((question) => question.text.length > 10)).toBe(true)
  })

  it('suggests deliverables only from named phrases in the request', () => {
    const analysis = analyzeRequest('Include a weekly meal calendar, recipe cards, and favorites.')
    const suggestions = analysis.checklist.map((item) => item.text.toLowerCase())

    expect(suggestions).toContain('weekly meal calendar')
    expect(suggestions).toContain('recipe cards')
    expect(suggestions).toContain('favorites')
  })
})
