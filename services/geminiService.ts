
import { GoogleGenAI, Type } from "@google/genai";
import { VoiceCommandResponse, IntentType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function processVoiceCommand(
  audioBase64: string,
  enrollmentSamples: string[],
  userHistory: string[]
): Promise<VoiceCommandResponse> {
  // We use Gemini 3 Flash for complex reasoning and multimodal analysis
  // It handles both voice verification (biometric simulation) and intent recognition
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          {
            text: `You are a Secure Financial Assistant. Your task is to:
            1. Transcribe the provided audio.
            2. Verify if the voice matches the user's previously enrolled samples (Biometric Check).
            3. Recognize the intent (CHECK_BALANCE, VIEW_TRANSACTIONS, EXPENSE_SUMMARY, BILL_REMINDERS, TRANSFER_FUNDS).
            4. Evaluate if the command matches user behavior history (Behavioral Check).
            5. Flag sensitive actions (TRANSFER_FUNDS).

            Enrollment samples provided: ${enrollmentSamples.length} samples.
            Behavior History: [${userHistory.join(', ')}]

            Respond in JSON format only.`
          },
          {
            inlineData: {
              mimeType: 'audio/webm',
              data: audioBase64
            }
          }
        ]
      }
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intent: { type: Type.STRING },
          text: { type: Type.STRING },
          isSensitive: { type: Type.BOOLEAN },
          confidence: { type: Type.NUMBER, description: 'Biometric match score 0-1' },
          isVerified: { type: Type.BOOLEAN },
          behaviorScore: { type: Type.NUMBER, description: 'Score 0-1' },
          response: { type: Type.STRING }
        },
        required: ['intent', 'text', 'isSensitive', 'confidence', 'isVerified', 'behaviorScore', 'response']
      }
    }
  });

  try {
    const result = JSON.parse(response.text || '{}');
    return result as VoiceCommandResponse;
  } catch (e) {
    throw new Error("Failed to parse assistant response");
  }
}

export async function verifyEnrollment(audioBase64: string): Promise<boolean> {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          { text: "Assess if this voice sample is clear and suitable for biometric enrollment. Answer 'true' or 'false'." },
          { inlineData: { mimeType: 'audio/webm', data: audioBase64 } }
        ]
      }
    ]
  });
  return response.text.toLowerCase().includes('true');
}
