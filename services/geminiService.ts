import { Appointment } from "../types";

const GROQ_URL = "/api/groq/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

async function callLLM(systemPrompt: string, userMessage: string): Promise<string> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY || "";

  if (!apiKey) {
    return "AI advice is disabled. Please configure an API key.";
  }

  try {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.5,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const err = await response.json();
        detail = err?.error?.message ?? detail;
      } catch {
        // ignore json parse failure
      }
      throw new Error(detail);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    return typeof text === "string" ? text.trim() : "No response received.";
  } catch (error: any) {
    console.error("LLM Error:", error);
    throw error;
  }
}

const TRIAGE_SYSTEM_PROMPT = `You are a medical triage assistant for an outpatient scheduling system.
The user will describe their symptoms. Respond briefly and clearly with:
1. Potential medical specialty needed.
2. Urgency level (Routine, Urgent, Emergency).
3. One key question they should prepare for the doctor.
Keep it professional and concise. Add a short disclaimer that you are an AI and not a substitute for professional medical advice.`;

export const getTriageAdvice = async (symptoms: string) => {
  try {
    return await callLLM(TRIAGE_SYSTEM_PROMPT, `The patient says: "${symptoms}"`);
  } catch {
    return "The AI service is temporarily unavailable. Please try again in a moment, or consult a doctor directly.";
  }
};

export const generateReminderText = async (appointment: Appointment, medium: "SMS" | "Email") => {
  const system = `You write polite and professional appointment reminders. Return ONLY the reminder text, nothing else.`;
  const user = `Write a ${medium} appointment reminder for a patient named ${appointment.patientName}.
Details: Doctor ${appointment.doctorName}, Specialty ${appointment.specialty}, Time ${appointment.time}, Date ${appointment.date}.
Keep the SMS under 160 characters.
Make the Email slightly more detailed and include a "Prepare for your visit" tip.`;

  try {
    return await callLLM(system, user);
  } catch {
    return `Reminder: You have an appointment with ${appointment.doctorName} on ${appointment.date} at ${appointment.time}.`;
  }
};

export const getProjectArchitectureSummary = async () => {
  const system = "You are a software architecture advisor. Answer concisely.";
  const user =
    "Explain the benefits of choosing EffectTS with Bun vs. Kotlin with Spring Boot for a high-concurrency outpatient appointment system.";
  try {
    return await callLLM(system, user);
  } catch {
    return "Architecture analysis unavailable.";
  }
};