import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ScreeningResult, InterviewQuestion } from '../types';

const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API_KEY is not set in environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'DUMMY_KEY_FOR_BUILD' });

// Schema for Screening Result
const screeningSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    candidateName: { type: Type.STRING },
    matchScore: { type: Type.NUMBER, description: "A score from 0 to 100 indicating fit." },
    summary: { type: Type.STRING, description: "Executive summary of the candidate's fit." },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    weaknesses: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    missingSkills: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    recommendedDecision: {
      type: Type.STRING,
      enum: ['Interview', 'Hold', 'Reject']
    }
  },
  required: ['candidateName', 'matchScore', 'summary', 'strengths', 'weaknesses', 'recommendedDecision']
};

export const analyzeResume = async (
  jobDescription: string, 
  resumeText: string
): Promise<ScreeningResult> => {
  if (!apiKey) throw new Error("API Key missing");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `
        Job Description:
        ${jobDescription}

        Candidate Resume/Profile:
        ${resumeText}

        Analyze the candidate's fit for the job. Be strict but fair. 
        Focus on technical skills, experience alignment, and soft skills implied in the text.
      `,
      config: {
        responseMimeType: 'application/json',
        responseSchema: screeningSchema,
        systemInstruction: "You are an expert Technical Recruiter with 15 years of experience. Your goal is to screen candidates efficiently."
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as ScreeningResult;
  } catch (error) {
    console.error("Error analyzing resume:", error);
    throw error;
  }
};

export const generateInterviewQuestions = async (role: string, difficulty: string): Promise<InterviewQuestion[]> => {
  if (!apiKey) throw new Error("API Key missing");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate 5 potential interview questions for a ${difficulty} level ${role} position. 
      Categorize them as 'Technical', 'Behavioral', or 'General'.
      Keep them concise and open-ended.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['Technical', 'Behavioral', 'General'] }
            },
            required: ['question', 'type']
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    
    return JSON.parse(text) as InterviewQuestion[];
  } catch (error) {
    console.error("Error generating questions:", error);
    return [];
  }
};

export const createInterviewSession = (role: string, difficulty: string, contextQuestions?: string[]) => {
  if (!apiKey) throw new Error("API Key missing");

  let systemInstruction = `
        You are conducting a professional job interview for the role of ${role}. 
        The difficulty level is ${difficulty}.
        
        Guidelines:
        1. Start by welcoming the candidate and asking them to introduce themselves.
        2. Ask one question at a time.
        3. Based on their answer, ask a follow-up question or move to the next topic.
        4. Cover technical skills, problem-solving, and behavioral aspects suitable for a ${difficulty} level.
        5. Keep your responses concise (under 100 words) unless explaining a complex concept.
        6. Be polite, professional, yet challenging.
      `;

  if (contextQuestions && contextQuestions.length > 0) {
    systemInstruction += `
    
    Here is a list of potential questions you should consider asking or using as inspiration during the interview:
    ${contextQuestions.map(q => `- ${q}`).join('\n')}
    `;
  }

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: systemInstruction
    }
  });
};