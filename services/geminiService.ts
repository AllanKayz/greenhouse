
import { GoogleGenAI, Type } from "@google/genai";
import { GreenhouseDimensions, MaterialType, IntegrityReport, OptimizationReport, MaterialItem, PriceReport, EnvironmentData } from "../types";

// Always create a fresh instance right before making an API call to ensure the latest API key is used.

export const getDesignAdvice = async (dims: GreenhouseDimensions, material: MaterialType): Promise<IntegrityReport | string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Perform a structural integrity analysis for a commercial-scale greenhouse facility.
Dimensions: ${dims.length}m Length, ${dims.width}m Width, ${dims.height}m Height.
System: ${dims.spanCount} span(s) gutter-connected.
Material: ${material}.

Focus on:
1. Gutter drainage and overflow risks for multi-span setups.
2. Foundation depth requirements for increased structural height (${dims.height}m).
3. Wind resistance for large surface area glazing.
4. Material fatigue for ${material} under commercial environmental loads.`,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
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

    return JSON.parse(response.text || '{}') as IntegrityReport;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Could not retrieve AI structural advice.";
  }
};

export const getMaterialOptimization = async (dims: GreenhouseDimensions, material: MaterialType, currentList: MaterialItem[]): Promise<OptimizationReport | string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Analyze this commercial greenhouse design for CAPEX and OPEX optimization.
Dimensions: ${dims.length}m x ${dims.width}m x ${dims.spanCount} spans.
Materials: ${JSON.stringify(currentList)}.

Focus on:
1. Economies of scale for multi-span materials.
2. Energy efficiency of large-scale HVAC/cooling.
3. Logistics and assembly speed optimizations.
4. Automation integration ROI.`,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            estimatedSavings: { type: Type.STRING },
            wasteReductionTips: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["suggestions", "estimatedSavings", "wasteReductionTips"]
        }
      }
    });

    return JSON.parse(response.text || '{}') as OptimizationReport;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Could not retrieve optimization report.";
  }
};

export const getLocalizedPrices = async (lat: number, lng: number, materials: string[]): Promise<PriceReport | string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Provide current market price estimations for greenhouse construction materials at coordinates: Lat ${lat}, Lng ${lng}.
Materials to price: ${materials.join(", ")}.
Please provide the local currency symbol and estimated unit costs for each item in that region.
Ensure the 'name' in the response exactly matches the material names provided above.`,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            locationName: { type: Type.STRING, description: "Name of the city/region found" },
            currency: { type: Type.STRING, description: "Currency symbol or code (e.g. $, €, £)" },
            prices: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Exact name of the material" },
                  cost: { type: Type.NUMBER, description: "Estimated unit cost" }
                },
                required: ["name", "cost"]
              },
              description: "List of estimated unit costs for each material"
            }
          },
          required: ["locationName", "currency", "prices"]
        }
      }
    });

    return JSON.parse(response.text || '{}') as PriceReport;
  } catch (error) {
    console.error("Gemini Price API Error:", error);
    return "Could not retrieve localized price data.";
  }
};

export const getEnvironmentData = async (lat: number, lng: number): Promise<EnvironmentData | string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find the typical current UV index and the average daily peak sun hours for coordinates: Lat ${lat}, Lng ${lng}. 
      Provide a concise 1-sentence summary of the solar conditions for greenhouse operations.
      Respond exactly in this format for parsing:
      UV INDEX: [number]
      PEAK SUN HOURS: [number]
      SUMMARY: [one sentence description]`,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    const text = response.text || "";
    // Robust manual parse for environment data using flexible regex
    const uvMatch = text.match(/UV INDEX:\s*([\d.]+)/i);
    const sunMatch = text.match(/PEAK SUN HOURS:\s*([\d.]+)/i);
    const summaryMatch = text.match(/SUMMARY:\s*(.*)/i);

    const uvIndex = uvMatch ? parseFloat(uvMatch[1]) : 0;
    const peakSunHours = sunMatch ? parseFloat(sunMatch[1]) : 0;
    const summary = summaryMatch ? summaryMatch[1].trim() : "Environmental data retrieved via grounded search.";

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        uri: chunk.web.uri,
        title: chunk.web.title || "Reference Source"
      }));

    return { uvIndex, peakSunHours, summary, sources } as EnvironmentData;
  } catch (error) {
    console.error("Gemini Environment API Error:", error);
    return "Could not retrieve localized environment data.";
  }
};
