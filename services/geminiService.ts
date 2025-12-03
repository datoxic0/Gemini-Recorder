import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const analyzeVideo = async (
  videoBlob: Blob,
  promptText: string
): Promise<string> => {
  try {
    const ai = getClient();
    
    // Convert Blob to Base64
    const base64Data = await blobToBase64(videoBlob);
    
    // Clean mime type (remove codecs information which APIs often reject)
    // e.g. "video/webm;codecs=vp9,opus" -> "video/webm"
    let mimeType = videoBlob.type || 'video/webm';
    if (mimeType.includes(';')) {
      mimeType = mimeType.split(';')[0];
    }

    // Use flash for multimodal efficiency
    const modelId = "gemini-2.5-flash";

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: promptText
          }
        ]
      }
    });

    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw new Error("Failed to analyze video. Ensure the video is not too long for the inline quota.");
  }
};

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove data URL prefix (e.g., "data:video/webm;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};