import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getHealthAdvice(stats: any) {
  const prompt = `
    You are a professional health and wellness coach. 
    Based on the following health data from a Huawei Band 8 user, provide 3 concise, actionable tips in Indonesian.
    
    Data:
    - Steps: ${stats.steps}
    - Heart Rate: ${stats.heartRate} bpm
    - Sleep: ${stats.sleepHours} hours
    - Calories: ${stats.calories} kcal
    
    Format the response as a simple list of 3 points.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ parts: [{ text: prompt }] }],
    });
    return response.text || "Maaf, saya tidak bisa memberikan saran saat ini.";
  } catch (error) {
    console.error("Error getting health advice:", error);
    return "Maaf, saya tidak bisa memberikan saran saat ini. Silakan coba lagi nanti.";
  }
}
