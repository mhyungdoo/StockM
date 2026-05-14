import { GoogleGenAI } from "@google/genai";

/**
 * Translates news titles to Korean using Gemini.
 */
export async function translateNewsTitles(titles: string[]): Promise<string[]> {
  if (!titles || titles.length === 0) return [];

  // Filter out empty titles and trim
  const validTitles = titles.filter(t => t && typeof t === 'string' && t.trim().length > 0);
  if (validTitles.length === 0) return titles;

  try {
    const apiKey = process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is missing in browser environment, skipping translation");
      return titles;
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following stock news titles into natural-sounding Korean. 
      Keep the context of stock market and finance. 
      Return ONLY a JSON array of strings, where each string is the translation of the corresponding input title.
      
      Titles: ${JSON.stringify(validTitles)}`,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) return titles;

    try {
      const translated = JSON.parse(text);
      if (Array.isArray(translated)) {
        // Map back to original length if needed, filling with original if translation is missing
        return validTitles.map((_, i) => translated[i] || validTitles[i]);
      }
    } catch (e) {
      console.error("JSON parse error in translation:", e, "Text:", text);
      // Try to extract array using regex if JSON.parse fails
      const match = text.match(/\[.*\]/s);
      if (match) {
        try {
          const extracted = JSON.parse(match[0]);
          if (Array.isArray(extracted)) {
            return validTitles.map((_, i) => extracted[i] || validTitles[i]);
          }
        } catch (inner) {}
      }
    }
    return titles; // Fallback to original
  } catch (error) {
    console.error("Translation error:", error);
    return titles; // Fallback to original
  }
}
