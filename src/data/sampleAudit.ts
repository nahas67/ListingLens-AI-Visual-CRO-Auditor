import type { FinalAuditReport, ProductContext, UploadedSlide } from '../types/audit';

export const SAMPLE_PRODUCT_CONTEXT: ProductContext = {
  productName: 'Veloce — Triple-Wall Titanium Travel Tumbler (16oz)',
  price: '$48',
  platform: 'Shopify',
  targetBuyer: 'Design-conscious commuters & specialty pour-over coffee drinkers',
};

export const SAMPLE_SLIDES: UploadedSlide[] = [
  {
    id: 'sample-slide-1',
    name: '01-veloce-hero-studio.jpg',
    previewUrl: '/images/sample-hero.jpg',
    base64Data: '',
    mimeType: 'image/jpeg',
    width: 1024,
    height: 1024,
    sizeBytes: 480000,
  },
  {
    id: 'sample-slide-2',
    name: '02-veloce-pourover-lifestyle.jpg',
    previewUrl: '/images/sample-lifestyle.jpg',
    base64Data: '',
    mimeType: 'image/jpeg',
    width: 1024,
    height: 1024,
    sizeBytes: 695000,
  },
  {
    id: 'sample-slide-3',
    name: '03-veloce-lid-macro-detail.jpg',
    previewUrl: '/images/sample-detail.jpg',
    base64Data: '',
    mimeType: 'image/jpeg',
    width: 1024,
    height: 1024,
    sizeBytes: 685000,
  },
  {
    id: 'sample-slide-4',
    name: '04-veloce-commuter-cafe.jpg',
    previewUrl: '/images/sample-inhand.jpg',
    base64Data: '',
    mimeType: 'image/jpeg',
    width: 1024,
    height: 1024,
    sizeBytes: 736000,
  },
];

export const SAMPLE_AUDIT_REPORT: FinalAuditReport = {
  id: 'sample-veloce-audit-01',
  createdAt: '2026-12-09T18:40:00.000Z',
  isSample: true,
  productContext: SAMPLE_PRODUCT_CONTEXT,
  slides: SAMPLE_SLIDES.map((s, idx) => ({
    slideNumber: idx + 1,
    name: s.name,
    previewUrl: s.previewUrl,
  })),
  vision: {
    slides: [
      {
        slideNumber: 1,
        visibleText: [],
        mobileReadabilityIssues: [
          'Zero overlay typography or capacity indicator; mobile shoppers cannot distinguish 12oz vs 16oz or stainless vs titanium at thumb-scroll speed.',
        ],
        heroFraming:
          'Centered straight-on studio shot; tumbler occupies roughly 52% of vertical frame with excessive empty light-gray margin above and around the silhouette.',
        badgeAndIconClutter: 'Zero badges or icons present (clean, but under-communicating key differentiation).',
        lightingAndContrast:
          'Even softbox lighting with strong black-on-gray contrast; slight specular glare across the brushed metallic rim.',
        missingVisualProof: [
          'No volume/oz scale indicator',
          'No heat/cold retention hour proof',
          'No visible material callout justifying the $48 titanium tier',
        ],
      },
      {
        slideNumber: 2,
        visibleText: ['AE (tiny faint monogram at lower base)'],
        mobileReadabilityIssues: [
          'Lower monogram is nearly invisible at 390px mobile width; zero benefit headline explaining why this tumbler preserves pour-over flavor.',
        ],
        heroFraming:
          'Medium lifestyle counter composition; glass pour-over carafe on the right competes visually with the black tumbler.',
        badgeAndIconClutter: 'No graphic overlays or clutter.',
        lightingAndContrast:
          'Warm window light creates rich mood, but the tumbler sits slightly backlit with crushed blacks on the left wall.',
        missingVisualProof: [
          'No ceramic-lined or pure titanium taste-neutrality explanation',
          'No thermal retention duration readout',
        ],
      },
      {
        slideNumber: 3,
        visibleText: [],
        mobileReadabilityIssues: [
          'High-resolution macro of the sliding sip latch and clear silicone gasket lacks any callout pointers explaining leak-proof locking or dishwasher safety.',
        ],
        heroFraming:
          'Tight 45-degree diagonal macro filling ~82% of the frame; clearly reveals sliding lid rails, gasket seal, and brushed steel/titanium collar.',
        badgeAndIconClutter: 'Zero graphic callouts or annotations.',
        lightingAndContrast:
          'Crisp cool studio lighting with strong specular definition on metal grain and silicone ring.',
        missingVisualProof: [
          'No annotated leak-proof seal proof (e.g., 360-degree bag-safe test)',
          'No BPA-free or top-rack dishwasher-safe callout',
        ],
      },
      {
        slideNumber: 4,
        visibleText: [],
        mobileReadabilityIssues: [
          'Zero text overlay; matte black bottle merges into the model’s dark charcoal wool coat on small mobile thumbnails.',
        ],
        heroFraming:
          'Mid-shot outdoor cafe portrait; model’s face and background diners draw primary focal weight away from the product.',
        badgeAndIconClutter: 'None.',
        lightingAndContrast:
          'Natural overcast daylight; poor figure-ground contrast between black tumbler and black coat reduces instant product recognition.',
        missingVisualProof: [
          'No car cup-holder fit dimension (e.g., 2.8" base diameter)',
          'No lightweight gram weight comparison vs steel tumblers',
        ],
      },
    ],
    gallerySummary:
      'All four slides exhibit clean editorial photography with zero graphic clutter, yet not a single frame communicates thermal hours, leak-proof engineering, cup-holder fit, or why a shopper should pay $48 over a $22 stainless tumbler.',
  },
  strategy: {
    overallScore: 64,
    verdict:
      'Editorial photography matches a $48 premium brand, but zero visual proof, weak mobile figure-ground separation on Slide 4, and completely unannotated lid/material engineering suppress add-to-cart conversion.',
    rubricScores: {
      mobileReadability: 52,
      heroClarity: 68,
      trustAndProof: 41,
      benefitHierarchy: 49,
      visualPolish: 86,
    },
    topKillers: [
      {
        title: 'Zero Price Justification for $48 Titanium Tier',
        slideRef: 'Slide 1 & Slide 2',
        severity: 'Critical',
        diagnosis:
          'Both opening frames show an unlabeled matte black tumbler identical at a glance to $18 Amazon stainless knockoffs. Nothing visually explains triple-wall titanium insulation, zero metallic aftertaste, or 8-hour heat retention.',
        revenueImpact:
          'Mobile shoppers bounce before scrolling to product descriptions when visual value fails to justify a 2x price premium within 3 seconds.',
      },
      {
        title: 'Unannotated Lid Macro Wastes Highest-Intent Proof Asset',
        slideRef: 'Slide 3',
        severity: 'Critical',
        diagnosis:
          'Slide 3 captures the exact silicone gasket and precision slider commuters worry about leaking in laptop bags, yet leaves the frame silent with zero callout arrows, lock-state proof, or cleaning clarity.',
        revenueImpact:
          'Leak anxiety is the #1 objection in travel tumblers; failing to explicitly certify "100% Bag-Safe Seal" costs high-intent add-to-carts.',
      },
      {
        title: 'Matte Black Tumbler Disappears Against Dark Coat',
        slideRef: 'Slide 4',
        severity: 'High',
        diagnosis:
          'The obsidian cylinder sits directly over a dark charcoal coat while the model’s face occupies the upper focal third, collapsing product silhouette contrast on 390px phone screens.',
        revenueImpact:
          'Wastes the final social-context slide instead of proving everyday portability, featherweight titanium feel, and standard car cup-holder fit.',
      },
    ],
  },
  creative: {
    slideBreakdowns: [
      {
        slideNumber: 1,
        whatWorks: [
          'Clean neutral light-gray studio backdrop isolates the matte obsidian silhouette cleanly.',
          'Brushed metallic collar creates an immediate premium hardware cue at thumbnail size.',
        ],
        whatHurts: [
          'Tumbler fills only ~52% of vertical canvas, making it look smaller than competing 16oz hero shots in Shopify collections.',
          'Offers zero instant specs (16oz capacity, 8hr hot / 18hr iced, pure titanium interior) to anchor the $48 price.',
        ],
        overlayCopyRewrite: {
          headline: 'Pure Titanium. Zero Metallic Taste.',
          subheadline: '16oz triple-wall vacuum tumbler — piping hot for 8 hours, iced for 18.',
        },
      },
      {
        slideNumber: 2,
        whatWorks: [
          'Glass pour-over carafe and whole coffee beans immediately signal specialty coffee credibility.',
          'Warm natural morning light establishes authentic D2C editorial warmth.',
        ],
        whatHurts: [
          'Backlighting crushes detail on the left side of the tumbler while the carafe steals primary visual focus.',
          'Missing benefit overlay fails to connect the pour-over scene to titanium’s non-reactive flavor preservation.',
        ],
        overlayCopyRewrite: {
          headline: 'Tastes Like Your Ceramic Mug',
          subheadline: 'Medical-grade titanium interior never leaches steel taste into single-origin roasts.',
        },
      },
      {
        slideNumber: 3,
        whatWorks: [
          'Sharp 45-degree macro clearly displays precision machining on the brushed rim and thick silicone gasket.',
          'Cool neutral studio background provides generous upper-right negative space ideal for clean technical callouts.',
        ],
        whatHurts: [
          'Zero pointer annotations explaining how the magnetic slider disassembles for deep cleaning or prevents bag leaks.',
          'Shoppers cannot tell if the lid is dishwasher-safe or BPA-free from the raw photo alone.',
        ],
        overlayCopyRewrite: {
          headline: 'Toss It in Your Bag. Zero Leaks.',
          subheadline: 'Dual-compression silicone gasket + snap-off magnetic slider (top-rack dishwasher safe).',
        },
      },
      {
        slideNumber: 4,
        whatWorks: [
          'In-hand grip naturally demonstrates realistic 16oz proportion and matte finish texture.',
          'Cafe table context reinforces daily commuter utility alongside notebook and sunglasses.',
        ],
        whatHurts: [
          'Dark tumbler silhouette melts into the dark charcoal coat behind it, killing mobile scroll-stop contrast.',
          'Fails to answer practical commuter specs: cup-holder diameter and featherweight carry weight.',
        ],
        overlayCopyRewrite: {
          headline: '42% Lighter Than Steel. Fits Every Cup Holder.',
          subheadline: 'Just 215g empty with a tapered 2.8" base engineered for cars, strollers, and bike cages.',
        },
      },
    ],
    nextShotsToCreate: [
      {
        shotTitle: 'X-Ray Cutaway & Thermal Proof Infographic',
        concept:
          'Split architectural cutaway showing the triple-wall vacuum barrier + pure titanium inner lining alongside verified temperature retention milestones.',
        exactHeadline: 'Engineered for 8 Hours Hot — Zero Aftertaste',
        subtext: 'Grade-1 titanium inner wall + copper-lined vacuum chamber keeps coffee at 152°F at hour 6.',
        visualLayout:
          'Top 20%: Bold Inter 700 headline in Slate-900 on #F8FAFC canvas. Center 55%: 3D/photographic cross-section of tumbler wall with 3 crisp 1px horizontal callout leaders. Bottom 25%: 3-column JetBrains Mono spec strip (8 HRS HOT · 18 HRS ICED · 215G WEIGHT).',
        whyItConverts:
          'Directly resolves the #1 conversion killer by giving analytical $48 buyers tangible engineering proof that separates Veloce from $20 stainless mugs.',
      },
      {
        shotTitle: 'Upside-Down Laptop Bag Leak-Proof Proof Shot',
        concept:
          'Action lifestyle frame showing the tumbler tilted upside-down next to an open leather commuter tote, MacBook sleeve, and white linen notebook — completely dry.',
        exactHeadline: 'Laptop-Safe Seal. Tested to 1,000 Shakes.',
        subtext: '360° silicone compression lock prevents drips even upside-down in packed commuter bags.',
        visualLayout:
          'Full-bleed bright daylight studio overhead shot on light travertine surface (high contrast against matte black bottle). Top-left clean white scrim card with headline + subtext and a subtle bottom-right circular inset magnifying the locked slider.',
        whyItConverts:
          'Neutralizes the highest-friction objection for commuters in a single glanceable frame.',
      },
      {
        shotTitle: 'Side-by-Side Comparison Matrix (Veloce vs. Standard Steel)',
        concept:
          'Minimalist 2-column visual comparison table contrasting Veloce Titanium ($48) against generic 18/8 stainless travel mugs across taste, weight, leak protection, and warranty.',
        exactHeadline: 'Why Coffee Snobs Ditch Stainless Steel',
        subtext: 'Compare pure titanium flavor neutrality, weight savings, and lifetime thermal guarantee.',
        visualLayout:
          'Clean white canvas divided into left featured column (Veloce Tumbler thumbnail + Emerald #059669 checkmarks) and muted right column (Generic Steel + Slate-400 X marks) across 4 bold rows: Zero Metallic Taste, 215g Featherweight, Snap-Off Magnetic Lid, Lifetime Guarantee.',
        whyItConverts:
          'Anchors the $48 price against inferior alternatives right inside the image gallery before shoppers tab away to compare competitors.',
      },
    ],
  },
  execution: {
    stages: [
      {
        stage: 1,
        stageLabel: 'Vision',
        requestedProvider: 'gemini',
        requestedModel: 'gemini-2.5-flash',
        actualProvider: 'gemini',
        actualModel: 'gemini-2.5-flash',
        latencyMs: 2420,
        usedFallback: false,
      },
      {
        stage: 2,
        stageLabel: 'Strategy',
        requestedProvider: 'gemini',
        requestedModel: 'gemini-2.5-pro',
        actualProvider: 'gemini',
        actualModel: 'gemini-2.5-pro',
        latencyMs: 3810,
        usedFallback: false,
      },
      {
        stage: 3,
        stageLabel: 'Copy',
        requestedProvider: 'gemini',
        requestedModel: 'gemini-2.5-pro',
        actualProvider: 'gemini',
        actualModel: 'gemini-2.5-pro',
        latencyMs: 4650,
        usedFallback: false,
      },
    ],
    totalLatencyMs: 10880,
    fallbackNotices: [],
  },
};
