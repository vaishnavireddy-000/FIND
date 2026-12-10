import { GoogleGenAI, Type } from '@google/genai';
import type { AiItemMetadata, ItemReport } from '../src/types.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured in environment secrets.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  return {
    mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
    data: match[2],
  };
}

export async function analyzeItemImageWithGemini(
  imageDataUrl: string,
  optionalContext?: string
): Promise<AiItemMetadata> {
  const parsed = parseDataUrl(imageDataUrl);
  if (!parsed) {
    const err = new Error('Invalid image format. Please provide a JPEG, PNG, or WebP image.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: parsed.mimeType,
            data: parsed.data,
          },
        },
        {
          text:
            'Analyze this lost or found item image for FINDIT AI. Extract only visually observable characteristics. ' +
            'Do not invent brand names, serial numbers, or details not clearly visible. ' +
            (optionalContext ? `User context: ${optionalContext}` : ''),
        },
      ],
    },
    config: {
      systemInstruction:
        'You are the FINDIT AI Item Analysis Agent. Extract structured, factual visual metadata from item photos. Return "Unknown" if a brand or text is not clearly legible.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          item_type: { type: Type.STRING },
          primary_color: { type: Type.STRING },
          secondary_color: { type: Type.STRING },
          brand: { type: Type.STRING },
          shape: { type: Type.STRING },
          material: { type: Type.STRING },
          visible_characteristics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          visual_features: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          approximate_condition: { type: Type.STRING },
          visible_text: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: [
          'category',
          'item_type',
          'primary_color',
          'secondary_color',
          'brand',
          'visual_features',
          'confidence',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as AiItemMetadata;
}

export interface SemanticMatchAssessment {
  imageScore: number;
  descriptionScore: number;
  explanation: string;
  keySimilarities: string[];
  keyDifferences: string[];
}

export async function evaluateMatchWithGemini(
  lostItem: ItemReport,
  foundItem: ItemReport,
  lostImageDataUrl?: string,
  foundImageDataUrl?: string
): Promise<SemanticMatchAssessment> {
  const ai = getGeminiClient();

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  if (lostImageDataUrl) {
    const parsedLost = parseDataUrl(lostImageDataUrl);
    if (parsedLost) {
      parts.push({ inlineData: parsedLost });
      parts.push({ text: 'Image 1: Lost item photo.' });
    }
  }
  if (foundImageDataUrl) {
    const parsedFound = parseDataUrl(foundImageDataUrl);
    if (parsedFound) {
      parts.push({ inlineData: parsedFound });
      parts.push({ text: 'Image 2: Found item photo.' });
    }
  }

  parts.push({
    text: `Compare these two Lost & Found reports and rate visual similarity (0-100) and description semantic similarity (0-100).
Lost Item:
- Title: ${lostItem.title}
- Category: ${lostItem.category}
- Brand: ${lostItem.brand || 'Unknown'}
- Color: ${lostItem.color || 'Unknown'}
- Description: ${lostItem.description}
- Distinctive Features: ${lostItem.distinctiveFeatures || 'None specified'}
- Location: ${lostItem.location}, ${lostItem.city}
- Date: ${lostItem.eventDate}

Found Item (public fields only):
- Title: ${foundItem.title}
- Category: ${foundItem.category}
- Brand: ${foundItem.brand || 'Unknown'}
- Color: ${foundItem.color || 'Unknown'}
- Description: ${foundItem.description}
- Distinctive Features: ${foundItem.distinctiveFeatures || 'None specified'}
- Location: ${foundItem.location}, ${foundItem.city}
- Date: ${foundItem.eventDate}

Note: Do NOT treat high similarity as proof of ownership.`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction:
        'You are the FINDIT AI Matching Agent. Provide objective, explainable semantic and visual similarity scores from 0 to 100.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          imageScore: { type: Type.NUMBER },
          descriptionScore: { type: Type.NUMBER },
          explanation: { type: Type.STRING },
          keySimilarities: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyDifferences: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'imageScore',
          'descriptionScore',
          'explanation',
          'keySimilarities',
          'keyDifferences',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as SemanticMatchAssessment;
}

export interface OwnershipVerificationAssessment {
  consistencyScore: number;
  flagged: boolean;
  recommendedStatus: 'Under Review' | 'Additional Information Required';
  summary: string;
  flags: string[];
}

export async function assessOwnershipVerificationWithGemini(payload: {
  itemTitle: string;
  itemDescription: string;
  finderPrivateNotes: string;
  claimantAnswers: {
    hiddenMarkAnswer: string;
    distinctiveFeatureAnswer: string;
    proofOfPurchaseNote: string;
    privateDetailAnswer: string;
  };
}): Promise<OwnershipVerificationAssessment> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Privately compare the claimant's ownership verification responses against the finder's confidential custody notes for "${payload.itemTitle}".
CRITICAL PRIVACY RULE: Your output summary will be shown only as a high-level review recommendation. NEVER quote or leak the finder's secret serial numbers, wallet contents, exact storage location, or private marks in the summary!

Public item description: ${payload.itemDescription}
Finder private notes (CONFIDENTIAL - DO NOT REPEAT VERBATIM): ${payload.finderPrivateNotes || 'No private notes recorded yet'}
Claimant submitted answers:
- Hidden mark: ${payload.claimantAnswers.hiddenMarkAnswer}
- Distinctive feature: ${payload.claimantAnswers.distinctiveFeatureAnswer}
- Proof of purchase: ${payload.claimantAnswers.proofOfPurchaseNote}
- Private detail: ${payload.claimantAnswers.privateDetailAnswer}`,
    config: {
      systemInstruction:
        'You are the FINDIT AI Verification Agent. Evaluate alignment between claimant proof and finder records without ever revealing either party’s private details. Never issue a final legal ownership ruling; recommend human review.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          consistencyScore: { type: Type.NUMBER },
          flagged: { type: Type.BOOLEAN },
          recommendedStatus: { type: Type.STRING },
          summary: { type: Type.STRING },
          flags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['consistencyScore', 'flagged', 'recommendedStatus', 'summary', 'flags'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  const parsed = JSON.parse(text) as OwnershipVerificationAssessment;
  return {
    ...parsed,
    recommendedStatus:
      parsed.recommendedStatus === 'Additional Information Required'
        ? 'Additional Information Required'
        : 'Under Review',
  };
}

export async function orchestrateAgentSummaryWithGemini(payload: {
  trigger: 'lost_submitted' | 'found_submitted' | 'verification_submitted' | 'recovery_proposed';
  itemTitle: string;
  matchScore?: number;
  location?: string;
}): Promise<{
  steps: Array<{ agent: string; action: string; requiresHumanApproval: boolean }>;
  suggestedPublicHandoverSpots: string[];
}> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate an agentic coordination plan for trigger "${payload.trigger}" on item "${payload.itemTitle}" (match score: ${payload.matchScore ?? 'N/A'}%, area: ${payload.location || 'City Center'}).
Include 6 structured agent steps (Item Analysis, Matching, Verification, Notification, Recovery Coordination, Administrator Support) and 3 safe public handover venue suggestions near ${payload.location || 'the area'} (e.g., transit security desk, university welcome center, police lobby).`,
    config: {
      systemInstruction:
        'You are the FINDIT AI Multi-Agent Orchestrator. Never disclose private addresses or auto-approve disputed ownership.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                agent: { type: Type.STRING },
                action: { type: Type.STRING },
                requiresHumanApproval: { type: Type.BOOLEAN },
              },
              required: ['agent', 'action', 'requiresHumanApproval'],
            },
          },
          suggestedPublicHandoverSpots: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['steps', 'suggestedPublicHandoverSpots'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as {
    steps: Array<{ agent: string; action: string; requiresHumanApproval: boolean }>;
    suggestedPublicHandoverSpots: string[];
  };
}
