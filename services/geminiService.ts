
import { GoogleGenAI, Type } from "@google/genai";
import { Video } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const searchVideosAI = async (query: string, videos: Video[]): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Search Query: "${query}"\n\nVideo List:\n${videos.map(v => `ID: ${v.id} | Title: ${v.title} | Desc: ${v.description}`).join('\n')}\n\nTask: Find the most relevant video IDs for this query based on semantic meaning. Return ONLY a JSON array of ID strings.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("AI Search Error:", error);
    // Fallback to simple local search
    return videos
      .filter(v => v.title.toLowerCase().includes(query.toLowerCase()) || v.description.toLowerCase().includes(query.toLowerCase()))
      .map(v => v.id);
  }
};
