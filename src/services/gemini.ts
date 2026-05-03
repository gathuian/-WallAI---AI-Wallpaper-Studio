import { GoogleGenAI, Type, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Helper to check for Pro model API key
export const checkProApiKey = async () => {
  if (typeof window !== 'undefined' && (window as any).aistudio) {
    const hasKey = await (window as any).aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio.openSelectKey();
    }
    return true;
  }
  return false;
};

export const generateWallpaper = async (prompt: string, aspectRatio: "1:1" | "16:9" | "9:16" | "4:3" | "3:4" = "1:1") => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio,
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

export const generateProWallpaper = async (prompt: string, aspectRatio: "1:1" | "16:9" | "9:16" | "4:3" | "3:4" = "1:1", size: "1K" | "2K" | "4K" = "1K") => {
  await checkProApiKey();
  const proAi = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const response = await proAi.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio,
        imageSize: size,
      },
      tools: [{ googleSearch: {} }],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No Pro image generated");
};

export const editWallpaper = async (base64Image: string, editPrompt: string, maskBase64?: string) => {
  const parts: any[] = [
    {
      inlineData: {
        data: base64Image.split(',')[1],
        mimeType: "image/png",
      },
    },
  ];

  if (maskBase64) {
    parts.push({
      inlineData: {
        data: maskBase64.split(',')[1],
        mimeType: "image/png",
      },
    });
  }

  parts.push({ text: editPrompt });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts,
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Image edit failed");
};

export const analyzeImage = async (base64Image: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image.split(',')[1],
            mimeType: "image/png",
          },
        },
        { text: "Analyze this image and provide a detailed prompt that could recreate its style, composition, and subject matter. Return as JSON." },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          prompt: { type: Type.STRING },
          style: { type: Type.STRING },
          colors: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["prompt", "style", "colors"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
};

export const enhancePrompt = async (userPrompt: string, deviceType: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: `Enhance this wallpaper prompt for a ${deviceType} device. 
    User prompt: "${userPrompt}"
    Return a JSON object with:
    - enhancedPrompt: A detailed descriptive prompt for an image generator.
    - styleRecommendation: A short tip for this device.
    - suggestedAspectRatio: One of "1:1", "16:9", "9:16", "4:3", "3:4".`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          enhancedPrompt: { type: Type.STRING },
          styleRecommendation: { type: Type.STRING },
          suggestedAspectRatio: { type: Type.STRING },
        },
        required: ["enhancedPrompt", "styleRecommendation", "suggestedAspectRatio"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
};

export const getStudioAdvice = async (history: { role: string, parts: { text: string }[] }[]) => {
  const chat = ai.chats.create({
    model: "gemini-3.1-pro-preview",
    config: {
      systemInstruction: "You are WallAI Assistant, a world-class expert in digital art, wallpaper design, and interior aesthetics. Help users refine their wallpaper ideas, suggest color palettes, and explain how to get the best out of Gemini Nano Banana.",
    },
  });

  const lastMessage = history[history.length - 1].parts[0].text;
  const response = await chat.sendMessage({ message: lastMessage });
  return response.text;
};
