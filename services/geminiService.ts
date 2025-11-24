import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

// Helper to get the AI instance.
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const checkApiKey = async (): Promise<boolean> => {
  const win = window as any;
  if (win.aistudio && win.aistudio.hasSelectedApiKey) {
    return await win.aistudio.hasSelectedApiKey();
  }
  return true; 
};

export const requestApiKey = async (): Promise<void> => {
  const win = window as any;
  if (win.aistudio && win.aistudio.openSelectKey) {
    await win.aistudio.openSelectKey();
  }
};

/**
 * Higher-order function to wrap API calls with auto-retry logic for 404 errors.
 */
async function withAutoRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    const isNotFound = error.message?.includes("Requested entity was not found") || 
                       error.status === 404 ||
                       error.code === 404;

    if (isNotFound) {
      console.warn("API Key or Project Resource missing (404). Triggering key re-selection...");
      await requestApiKey();
      try {
        return await operation();
      } catch (retryError: any) {
        console.error("Retry failed:", retryError);
        throw new Error("Operation failed. Please check your API key.");
      }
    }
    throw error;
  }
}

/**
 * Analyzes the image to get a description and technical metrics for quoting.
 */
export const analyzeImageFor3D = async (base64Image: string, mimeType: string): Promise<AnalysisResult> => {
  return withAutoRetry(async () => {
    const ai = getAI();
    
    // Prompt engineered for 3D Modeling estimation with STRICT calibration
    // HOURS REDUCED BY 50% AS REQUESTED
    const prompt = `
      You are a Senior 3D Lead Artist. Analyze this image to estimate the effort required to create a production-ready 3D model.
      
      TASK: Identify the object type (Accessory vs Weapon) and complexity automatically.

      CRITICAL BENCHMARKING RULES (HOURS HALVED FOR EFFICIENCY):
      1. 'Simple Accessory': 
         - Examples: Tactical grip, simple pouch, knife, magazine, simple geometric shape.
         - Complexity Score: 10-35 (Low).
         - Time: 1.5 - 2.5 HOURS maximum.
      
      2. 'Standard Prop': 
         - Examples: Crate, barrel, simple furniture, basic helmet, electronic device, simple pistol.
         - Complexity Score: 35-65 (Medium).
         - Time: 3 - 6 HOURS.
      
      3. 'Complex Weapon' / 'High-Fidelity Asset': 
         - Examples: Detailed sci-fi rifle, ornate armor, character bust, intricate machinery.
         - Complexity Score: 65-100 (High).
         - Time: 7.5 - 20 HOURS.
      
      Output Requirements:
      1. 'name': A short, technical title (e.g., "Polymer Foregrip").
      2. 'category': Choose exactly one: 'Simple Accessory', 'Standard Prop', 'Complex Weapon', 'High-Fidelity Asset'.
      3. 'description': Concise technical description.
      4. 'modeling_notes': Specific topology/workflow advice (Hard surface vs organic).
      5. 'estimated_hours': Be strict. High efficiency.
      6. 'metrics': precise 0-100 scores.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            category: { type: Type.STRING, enum: ['Simple Accessory', 'Standard Prop', 'Complex Weapon', 'High-Fidelity Asset'] },
            description: { type: Type.STRING },
            modeling_notes: { type: Type.STRING },
            estimated_hours: { type: Type.NUMBER },
            metrics: {
              type: Type.OBJECT,
              properties: {
                complexity: { type: Type.NUMBER },
                metallic: { type: Type.NUMBER },
                roughness: { type: Type.NUMBER },
                geometric: { type: Type.NUMBER },
                organic: { type: Type.NUMBER },
              },
              required: ["complexity", "metallic", "roughness", "geometric", "organic"]
            }
          },
          required: ["name", "category", "description", "modeling_notes", "estimated_hours", "metrics"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No analysis returned");
    return JSON.parse(text) as AnalysisResult;
  });
};