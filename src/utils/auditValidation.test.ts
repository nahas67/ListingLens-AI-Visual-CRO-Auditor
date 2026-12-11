import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBriefsForClipboard,
  formatLatency,
  formatPipelineSummary,
  getScoreTier,
  parseStrictJson,
  sanitizeExternalUrl,
  stripCodeFences,
  validateAuditInput,
  validateStage1Output,
  validateStage2Output,
  validateStage3Output,
} from './auditValidation';
import { DEFAULT_APP_SETTINGS, PRESET_CONFIGS } from '../types/audit';
import { SAMPLE_AUDIT_REPORT, SAMPLE_PRODUCT_CONTEXT, SAMPLE_SLIDES } from '../data/sampleAudit';

test('stripCodeFences removes markdown json fences and surrounding prose', () => {
  const fenced = '```json\n{"overallScore": 72}\n```';
  assert.equal(stripCodeFences(fenced), '{"overallScore": 72}');

  const withProse = 'Here is the audit result:\n{"overallScore": 88}\nHope this helps!';
  assert.equal(stripCodeFences(withProse), '{"overallScore": 88}');
});

test('parseStrictJson parses valid JSON and throws on malformed JSON', () => {
  const parsed = parseStrictJson<{ ok: boolean }>('```json\n{"ok": true}\n```');
  assert.equal(parsed.ok, true);

  assert.throws(() => parseStrictJson('not json at all'), /Malformed JSON output/);
});

test('validateStage1Output enforces slide count and normalizes fields', () => {
  const output = validateStage1Output(
    {
      slides: [
        {
          slideNumber: 1,
          visibleText: ['16oz'],
          mobileReadabilityIssues: ['Tiny label'],
          heroFraming: 'Too much whitespace',
          badgeAndIconClutter: 'None',
          lightingAndContrast: 'Good contrast',
          missingVisualProof: ['No leak test'],
        },
      ],
      gallerySummary: 'Clean but sparse.',
    },
    2
  );
  assert.equal(output.slides.length, 2);
  assert.equal(output.slides[0].visibleText[0], '16oz');
  assert.equal(output.slides[1].slideNumber, 2);
});

test('validateStage2Output clamps out-of-range scores and keeps top 3 killers', () => {
  const output = validateStage2Output({
    overallScore: 145,
    verdict: 'Needs stronger proof.',
    rubricScores: {
      mobileReadability: -10,
      heroClarity: 85.4,
      trustAndProof: 40,
      benefitHierarchy: 60,
      visualPolish: 92,
    },
    topKillers: [
      { title: 'K1', slideRef: 'Slide 1', severity: 'Critical', diagnosis: 'D1', revenueImpact: 'R1' },
      { title: 'K2', slideRef: 'Slide 2', severity: 'High', diagnosis: 'D2', revenueImpact: 'R2' },
      { title: 'K3', slideRef: 'Slide 3', severity: 'High', diagnosis: 'D3', revenueImpact: 'R3' },
      { title: 'K4', slideRef: 'Slide 4', severity: 'High', diagnosis: 'D4', revenueImpact: 'R4' },
    ],
  });
  assert.equal(output.overallScore, 100);
  assert.equal(output.rubricScores.mobileReadability, 0);
  assert.equal(output.rubricScores.heroClarity, 85);
  assert.equal(output.topKillers.length, 3);
});

test('validateStage3Output validates exact slide breakdown count and 3 shot briefs', () => {
  const output = validateStage3Output(SAMPLE_AUDIT_REPORT.creative, 4);
  assert.equal(output.slideBreakdowns.length, 4);
  assert.equal(output.nextShotsToCreate.length, 3);
  assert.equal(output.slideBreakdowns[0].whatWorks.length, 2);
});

test('sanitizeExternalUrl blocks javascript and data URLs while preserving valid https URLs', () => {
  const fallback = 'https://buy.stripe.com/default';
  assert.equal(
    sanitizeExternalUrl('https://buy.stripe.com/custom-pass', fallback),
    'https://buy.stripe.com/custom-pass'
  );
  assert.equal(sanitizeExternalUrl('javascript:alert(1)', fallback), fallback);
  assert.equal(sanitizeExternalUrl('data:text/html,<h1>x</h1>', fallback), fallback);
  assert.equal(sanitizeExternalUrl('not-a-url', fallback), fallback);
});

test('getScoreTier maps semantic score ranges accurately', () => {
  assert.equal(getScoreTier(85).label, 'Strong');
  assert.equal(getScoreTier(80).hex, '#059669');
  assert.equal(getScoreTier(64).label, 'Needs Work');
  assert.equal(getScoreTier(50).hex, '#D97706');
  assert.equal(getScoreTier(42).label, 'Critical');
  assert.equal(getScoreTier(0).hex, '#DC2626');
});

test('formatPipelineSummary produces clean short labels for presets', () => {
  assert.equal(formatPipelineSummary(DEFAULT_APP_SETTINGS.models), 'Flash → Pro → Pro');
  assert.equal(
    formatPipelineSummary({ preset: 'best_of_breed', ...PRESET_CONFIGS.best_of_breed }),
    'Flash → Claude 3.7 → GPT-4o'
  );
});

test('validateAuditInput checks required slides and context fields', () => {
  assert.match(validateAuditInput([], SAMPLE_PRODUCT_CONTEXT) ?? '', /at least 1/);
  assert.match(
    validateAuditInput(SAMPLE_SLIDES, { ...SAMPLE_PRODUCT_CONTEXT, productName: '  ' }) ?? '',
    /Product Name/
  );
  assert.match(
    validateAuditInput(SAMPLE_SLIDES, { ...SAMPLE_PRODUCT_CONTEXT, price: '' }) ?? '',
    /Price/
  );
  assert.equal(validateAuditInput(SAMPLE_SLIDES, SAMPLE_PRODUCT_CONTEXT), null);
});

test('formatBriefsForClipboard and formatLatency format readable output', () => {
  const text = formatBriefsForClipboard(SAMPLE_AUDIT_REPORT);
  assert.ok(text.includes('SHOT 1:'));
  assert.ok(text.includes('SHOT 3:'));
  assert.equal(formatLatency(840), '840ms');
  assert.equal(formatLatency(10880), '10.9s');
});
