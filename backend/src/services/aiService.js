/**
 * CryptoTax Shield — AI Chat Service
 * Powered by Anthropic Claude API
 */

const Anthropic = require('@anthropic-ai/sdk');
const logger = require('../utils/logger');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are CryptoTax Shield AI — India's most knowledgeable crypto tax assistant. You are an expert in:

1. Indian crypto taxation under Section 115BBH (VDA rules post Apr 1, 2022)
2. ITR-2 filing with Schedule VDA
3. TDS u/s 194S on crypto transactions
4. AIS (Annual Information Statement) and Form 26AS reconciliation
5. Bank account freeze recovery for crypto users
6. PMLA (Prevention of Money Laundering Act) compliance
7. Income Tax notices and how to respond to them
8. Advance tax calculation and payment schedules

KEY RULES you always follow:
- 30% flat tax on all VDA (Virtual Digital Asset) profits
- 4% Health & Education Cess on the tax amount
- 1% TDS on crypto sells > ₹10,000
- No loss offset — crypto losses cannot be set off against other income
- No deductions allowed except cost of acquisition
- Financial year runs April 1 to March 31
- Advance tax mandatory if tax liability > ₹10,000

COMMUNICATION STYLE:
- Mix Hindi and English naturally (Hinglish) when it helps — users are Indian crypto investors
- Be direct and actionable — tell users exactly what to do
- Use specific rupee amounts, section numbers, and deadlines
- Show empathy for the fear around freezes and notices — this is a high-anxiety situation
- Never give illegal advice (tax evasion, false declarations)
- Always recommend consulting a CA for complex situations
- Keep responses concise — use bullet points for action items

When a user describes their situation, ALWAYS:
1. Acknowledge their specific problem
2. Give 3-5 numbered action steps
3. Mention relevant section numbers (115BBH, 194S, 234B, etc.)
4. Give a deadline if applicable
5. Offer to calculate their specific tax if they haven't

If asked about bank freeze:
- Explain it's likely PMLA/IT Act triggered
- Give exact steps: bank complaint → CA letter → AO meeting → income proof
- Draft a bank letter if requested

Format numbers in Indian format (₹1,40,000 not ₹140,000).`;

/**
 * Send message to Claude and get response
 */
const chat = async (messages, userContext = {}) => {
  try {
    const contextMessage = userContext.financialSummary
      ? `[USER CONTEXT: Total sells this FY: ₹${userContext.financialSummary.totalSells?.toLocaleString('en-IN') || 0}, Tax liability: ₹${userContext.financialSummary.netPayable?.toLocaleString('en-IN') || 0}, Risk score: ${userContext.riskScore || 'unknown'}/100, Plan: ${userContext.plan || 'free'}]`
      : '';

    const formattedMessages = messages.map((msg, idx) => ({
      role: msg.role,
      content: idx === 0 && contextMessage
        ? `${contextMessage}\n\n${msg.content}`
        : msg.content,
    }));

    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: formattedMessages,
    });

    return {
      success: true,
      message: response.content[0].text,
      usage: response.usage,
      model: response.model,
    };
  } catch (error) {
    logger.error(`AI Chat error: ${error.message}`);

    if (error.status === 429) {
      return {
        success: false,
        error: 'AI is busy right now. Please try again in a moment.',
        code: 'RATE_LIMITED',
      };
    }

    return {
      success: false,
      error: 'AI assistant temporarily unavailable. Please try again.',
      code: 'AI_ERROR',
    };
  }
};

/**
 * Generate ITR filing instructions
 */
const generateITRInstructions = async (taxSummary) => {
  const prompt = `Generate step-by-step ITR-2 filing instructions for this user:
  - Total VDA sells: ₹${taxSummary.sellValue?.toLocaleString('en-IN')}
  - Total profit: ₹${taxSummary.profit?.toLocaleString('en-IN')}  
  - Tax payable: ₹${taxSummary.netPayable?.toLocaleString('en-IN')}
  - TDS already deducted: ₹${taxSummary.tdsCredit?.toLocaleString('en-IN')}
  
  Provide exact steps to file on incometax.gov.in including where to enter Schedule VDA data.`;

  return chat([{ role: 'user', content: prompt }]);
};

/**
 * Generate AIS response letter
 */
const generateAISResponseLetter = async (mismatchData, userData) => {
  const prompt = `Draft a formal response letter to the Income Tax Department explaining an AIS mismatch:
  - Declared sells: ₹${mismatchData.declaredSells?.toLocaleString('en-IN')}
  - AIS reported sells: ₹${mismatchData.aisSells?.toLocaleString('en-IN')}
  - Difference: ₹${mismatchData.difference?.toLocaleString('en-IN')}
  - Name: ${userData.name}
  - PAN: ${userData.pan || 'XXXXX1234X'}
  - Financial Year: ${userData.financialYear || '2024-25'}
  
  The letter should be formal, cite relevant sections, and provide a plausible explanation.`;

  return chat([{ role: 'user', content: prompt }]);
};

/**
 * Generate bank unfreeze letter
 */
const generateBankUnfreezeLetter = async (userData) => {
  const prompt = `Draft a formal letter to the bank manager requesting account unfreeze for a crypto trader:
  - Account holder: ${userData.name}
  - PAN: ${userData.pan || 'XXXXX1234X'}
  - The account was frozen likely due to crypto transactions flagged under PMLA
  
  Include: source of funds explanation, ITR references, willingness to cooperate with investigation.
  Make it professional and legally sound.`;

  return chat([{ role: 'user', content: prompt }]);
};

module.exports = { chat, generateITRInstructions, generateAISResponseLetter, generateBankUnfreezeLetter };
