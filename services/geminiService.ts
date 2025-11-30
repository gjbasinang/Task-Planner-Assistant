import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Task, CalendarEvent, AIGeneratedSchedule, Quadrant } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey });

export const suggestPrioritization = async (taskTitle: string, taskDescription: string): Promise<{ quadrant: Quadrant; reason: string }> => {
  if (!apiKey) return { quadrant: Quadrant.Q2, reason: "API Key missing" };

  try {
    const prompt = `
      Analyze this task based on the Eisenhower Matrix principles.
      Task: "${taskTitle}"
      Details: "${taskDescription}"
      
      Classify into:
      Q1 (Do): Urgent & Important (Crises, deadlines)
      Q2 (Schedule): Not Urgent & Important (Planning, growth)
      Q3 (Delegate): Urgent & Not Important (Interruptions)
      Q4 (Eliminate): Not Urgent & Not Important (Time wasters)
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            quadrant: { type: Type.STRING, enum: [Quadrant.Q1, Quadrant.Q2, Quadrant.Q3, Quadrant.Q4] },
            reason: { type: Type.STRING }
          },
          required: ["quadrant", "reason"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);

  } catch (error) {
    console.error("AI Prioritization failed", error);
    return { quadrant: Quadrant.Q2, reason: "Failed to analyze" };
  }
};

export const suggestTaskDuration = async (taskTitle: string, taskDescription: string): Promise<{ duration: number; reason: string }> => {
  if (!apiKey) return { duration: 30, reason: "API Key missing" };

  try {
    const prompt = `
      Estimate the time required to complete this task in minutes.
      Task: "${taskTitle}"
      Details: "${taskDescription}"
      
      Consider typical productivity standards. 
      Return a realistic duration in minutes (e.g., 15, 30, 60, 120).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            duration: { type: Type.NUMBER },
            reason: { type: Type.STRING }
          },
          required: ["duration", "reason"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);

  } catch (error) {
    console.error("AI Duration Estimate failed", error);
    return { duration: 30, reason: "Failed to estimate" };
  }
};

export const generateDailySchedule = async (tasks: Task[], events: CalendarEvent[]): Promise<AIGeneratedSchedule> => {
  if (!apiKey) throw new Error("API Key is missing");

  // Filter for active tasks (Todo or InProgress)
  const activeTasks = tasks.filter(t => t.status === 'Todo' || t.status === 'InProgress');
  
  const now = new Date();
  const dayOfWeek = now.toLocaleDateString('en-US', { weekday: 'long' });
  const isWeekend = dayOfWeek === 'Saturday' || dayOfWeek === 'Sunday';

  // Prepare context with new prioritization fields
  const contextData = {
    currentDay: dayOfWeek,
    isWeekend: isWeekend,
    tasks: activeTasks.map(t => ({
      id: t.id,
      title: t.title,
      quadrant: t.quadrant,
      duration: t.durationMinutes,
      priorityLevel: t.priority,
      score: t.priorityScore, // Use score for detailed AI decision making
      due: t.dueDate,
      project: t.project,
      tags: t.tags
    })),
    fixedEvents: events.map(e => ({
      title: e.title,
      start: e.startTime,
      end: e.endTime
    })),
    rules: {
        shiftStart: "09:00",
        shiftEnd: "18:00",
        lunchBreak: "12:00-13:00 (Fixed - No tasks here)",
        dailyReview: "17:45-18:00 (Fixed - Mandatory)",
        emailBlocks: [
            "09:00-09:30 (Morning Check)",
            "13:00-13:30 (Post-Lunch Check)",
            "17:15-17:45 (Pre-Close Check)"
        ],
        deepWorkThreshold: 120, // minutes
        restDayPolicy: "On Saturdays and Sundays, ONLY schedule tasks tagged 'Personal' OR tasks with 'Critical' priority. Do NOT schedule 'Work' tasks unless critical."
    }
  };

  const prompt = `
    You are an expert productivity planner using the Eisenhower Matrix and Time Blocking. Create an optimal schedule for today (${dayOfWeek}).
    
    MANDATORY SCHEDULE RULES (DO NOT VIOLATE):
    1. Work Shift: 9:00 AM to 6:00 PM.
    2. Fixed Lunch: 12:00 PM to 1:00 PM is STRICTLY for Lunch. No tasks.
    3. Daily Review: 5:45 PM to 6:00 PM is STRICTLY for "Daily Review".
    4. Email/Admin Blocks (Insert these as fixed tasks):
       - Morning: 9:00 AM - 9:30 AM
       - Post-Lunch: 1:00 PM - 1:30 PM
       - Pre-Review: 5:15 PM - 5:45 PM
    5. Fixed Calendar Events: Respect provided meeting times (contextData.fixedEvents). Do not overlap.
    6. REST DAY POLICY: Today is ${dayOfWeek}. ${isWeekend ? "Strictly NO 'Work' tag tasks unless priority is Critical. Focus on Personal tasks." : "Standard work day."}

    PLANNING LOGIC:
    1. Fill remaining time slots with high-priority tasks (High Score/Q1/Q2).
    2. Batching: Group small, low-priority tasks into any remaining small gaps.
    3. Buffers: If a task is > 90 mins, add a 15 min "Rest" block after it.
    4. Return a JSON object with the schedule. Include the 'taskId' from context if the item corresponds to a specific task.

    Context: ${JSON.stringify(contextData)}
  `;

  // Define Schema explicitly using Type enum
  const itemSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        time: { type: Type.STRING, description: "Start time formatted as HH:MM AM/PM" },
        taskId: { type: Type.STRING, nullable: true },
        taskTitle: { type: Type.STRING },
        type: { type: Type.STRING, enum: ["meeting", "task", "break", "review", "admin"] },
        duration: { type: Type.NUMBER, description: "Duration in minutes" },
        quadrant: { type: Type.STRING, enum: [Quadrant.Q1, Quadrant.Q2, Quadrant.Q3, Quadrant.Q4], nullable: true }
      },
      required: ["time", "taskTitle", "type", "duration"]
  };

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          schedule: {
            type: Type.ARRAY,
            items: itemSchema
          },
          rationale: { type: Type.STRING }
        },
        required: ["schedule", "rationale"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate schedule");
  return JSON.parse(text);
};