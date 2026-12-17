import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

type AnswerItem = {
  question: string;
  answer: string;
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing. Check your .env.local file." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const ai = new GoogleGenAI({ apiKey });

    if (body.action === "questions") {
      const role = typeof body.role === "string" ? body.role.trim() : "";

      if (!role) {
        return NextResponse.json(
          { error: "Please provide an interview role or topic." },
          { status: 400 }
        );
      }

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Create exactly 5 realistic, high-quality interview questions for a candidate interviewing for this role: ${role}.

Make the questions varied:
- one about relevant experience or motivation
- two about role-specific skills or problem-solving
- one behavioral question
- one question about collaboration, trade-offs, or learning

Questions must be clear, professional, appropriate for a mock interview, and tailored to the role. Return only valid JSON in this exact format, with no markdown fences:
{"questions":["Question 1","Question 2","Question 3","Question 4","Question 5"]}`,
      });

      const text = result.text?.trim();

      if (!text) {
        throw new Error("Gemini returned an empty question list.");
      }

      const parsed = JSON.parse(text);
      const questions = parsed.questions;

      if (
        !Array.isArray(questions) ||
        questions.length !== 5 ||
        questions.some((item: unknown) => typeof item !== "string")
      ) {
        throw new Error("Gemini returned an invalid question list.");
      }

      return NextResponse.json({ questions });
    }

    if (body.action === "feedback") {
      const role = typeof body.role === "string" ? body.role.trim() : "";
      const answers = body.answers as AnswerItem[];

      if (
        !role ||
        !Array.isArray(answers) ||
        answers.length !== 5 ||
        answers.some(
          (item) =>
            typeof item?.question !== "string" ||
            typeof item?.answer !== "string" ||
            !item.answer.trim()
        )
      ) {
        return NextResponse.json(
          { error: "Please provide answers to all 5 interview questions." },
          { status: 400 }
        );
      }

      const transcript = answers
        .map(
          (item, index) =>
            `Question ${index + 1}: ${item.question}\nCandidate's answer: ${item.answer}`
        )
        .join("\n\n");

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `You are a fair, supportive, and practical interview coach. Review this complete mock interview for the role of ${role}.

${transcript}

Give specific feedback based only on the candidate's answers. Do not invent experience or facts. Use these headings:
Overall impression
What went well
Top improvements
Answer-by-answer notes
One practical tip for the next interview`,
      });

      return NextResponse.json({
        feedback: result.text || "Gemini did not return feedback. Please try again.",
      });
    }

    return NextResponse.json(
      { error: "Unknown request. Expected action 'questions' or 'feedback'." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Interview API error:", error);

    return NextResponse.json(
      { error: "Gemini could not complete this request. Check the terminal for details." },
      { status: 500 }
    );
  }
}