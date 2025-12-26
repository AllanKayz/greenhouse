
import { GoogleGenAI, Type } from "@google/genai";
import { GreenhouseDimensions, MaterialType, IntegrityReport, OptimizationReport, MaterialItem } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getDesignAdvice = async (dims: GreenhouseDimensions, material: MaterialType): Promise<IntegrityReport | string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Perform a detailed structural integrity analysis for a greenhouse.
Dimensions: Length ${dims.length} meters, Width ${dims.width} meters, Height ${dims.height} meters.
Roof Pitch: ${dims.roofPitch} meters.
Framing Material: ${material}.

Analyze specifically:
1. Aspect ratio stability.
2. Wind load vulnerability based on height-to-width ratio.
3. Snow load capacity based on roof pitch.
4. Material span limits for the chosen material (${material}) in metric units.
5. Potential weak points at joints or foundation.`,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A high-level summary of the structural health." },
            flags: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  severity: { type: Type.STRING, enum: ["low", "medium", "high"] },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["severity", "title", "description"]
              }
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["summary", "flags", "recommendations"]
        }
      }
    });

    try {
      return JSON.parse(response.text || '{}') as IntegrityReport;
    } catch (e) {
      return response.text || "Failed to parse integrity report.";
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Could not retrieve AI advice at this time.";
  }
};

export const getMaterialOptimization = async (dims: GreenhouseDimensions, material: MaterialType, currentList: MaterialItem[]): Promise<OptimizationReport | string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Analyze the following greenhouse design and material list to suggest optimizations for cost and waste reduction.
Dimensions: ${dims.length}m x ${dims.width}m x ${dims.height}m. 
Material: ${material}.
Current Materials: ${JSON.stringify(currentList)}.

Focus on:
1. Standard lumber/metal lengths to minimize offcuts.
2. Glazing panel sizing to avoid custom cuts.
3. Foundation volume optimization.
4. Structural efficiency (e.g., spacing adjustments).`,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            estimatedSavings: { type: Type.STRING, description: "Estimated percentage or value of savings" },
            wasteReductionTips: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["suggestions", "estimatedSavings", "wasteReductionTips"]
        }
      }
    });

    try {
      return JSON.parse(response.text || '{}') as OptimizationReport;
    } catch (e) {
      return response.text || "Failed to parse optimization report.";
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Could not retrieve optimization suggestions.";
  }
};
