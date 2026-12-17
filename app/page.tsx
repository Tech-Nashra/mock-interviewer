"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type InterviewAnswer = {
  question: string;
  answer: string;
};

export default function Home() {
  const [role, setRole] = useState("");
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  async function startInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoadingQuestions(true);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "questions",
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create interview questions.");
      }

      if (!Array.isArray(data.questions) || data.questions.length !== 5) {
        throw new Error("Gemini did not return five questions. Please try again.");
      }

      setQuestions(data.questions);
      setAnswers([]);
      setCurrentQuestion(0);
      setAnswer("");
      setFeedback("");
      setStarted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
    } finally {
      setLoadingQuestions(false);
    }
  }

  async function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const currentAnswer: InterviewAnswer = {
      question: questions[currentQuestion],
      answer: answer.trim(),
    };

    const allAnswers = [...answers, currentAnswer];
    setAnswers(allAnswers);

    const isLastQuestion = currentQuestion === questions.length - 1;

    if (!isLastQuestion) {
      setCurrentQuestion(currentQuestion + 1);
      setAnswer("");
      return;
    }

    setSubmittingAnswer(true);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "feedback",
          role,
          answers: allAnswers,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not get interview feedback.");
      }

      setFeedback(data.feedback || "Gemini returned no feedback.");
    } catch (err) {
      // Keep the final answer so the user can retry without retyping it.
      setAnswers(allAnswers);
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
    } finally {
      setSubmittingAnswer(false);
    }
  }

  function retryFeedback() {
    setError("");
    setAnswer(answers[answers.length - 1]?.answer ?? "");
    setCurrentQuestion(questions.length - 1);
    setAnswers(answers.slice(0, -1));
  }

  function startOver() {
    setStarted(false);
    setQuestions([]);
    setCurrentQuestion(0);
    setAnswer("");
    setAnswers([]);
    setFeedback("");
    setError("");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-white">
      <div className="mx-auto max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Practice makes progress
        </p>

        <h1 className="text-4xl font-bold sm:text-5xl">Mock Interviewer</h1>

        <p className="mt-4 text-slate-300">
          Practise interview questions and get helpful feedback from Gemini.
        </p>

        {!started ? (
          <form
            onSubmit={startInterview}
            className="mt-10 rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <label htmlFor="role" className="mb-2 block font-medium">
              What role or topic do you want to practise?
            </label>

            <input
              id="role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              placeholder="For example: Frontend Developer"
              className="w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              required
            />

            <button
              type="submit"
              disabled={loadingQuestions}
              className="mt-5 rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingQuestions ? "Preparing questions..." : "Start practice"}
            </button>

            {error && (
              <p className="mt-4 rounded-lg border border-red-800 bg-red-950 p-4 text-red-200">
                {error}
              </p>
            )}
          </form>
        ) : feedback ? (
          <section className="mt-10 rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <p className="text-sm text-cyan-400">Interview topic: {role}</p>

            <h2 className="mt-4 text-2xl font-semibold">Interview feedback</h2>

            <div className="mt-5 whitespace-pre-wrap leading-7 text-slate-200">
              {feedback}
            </div>

            <button
              type="button"
              onClick={startOver}
              className="mt-7 rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Practise another interview
            </button>
          </section>
        ) : (
          <section className="mt-10 rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <p className="text-sm text-cyan-400">Interview topic: {role}</p>

            <div className="mt-5 flex items-center justify-between text-sm text-slate-400">
              <span>Question {currentQuestion + 1} of {questions.length}</span>
              <span>{Math.round(((currentQuestion + 1) / questions.length) * 100)}%</span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all"
                style={{
                  width: `${((currentQuestion + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            <h2 className="mt-6 text-xl font-semibold">
              {questions[currentQuestion]}
            </h2>

            <form onSubmit={submitAnswer} className="mt-6">
              <label htmlFor="answer" className="mb-2 block font-medium">
                Your answer
              </label>

              <textarea
                id="answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Type your answer here..."
                rows={6}
                className="w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                required
              />

              <button
                type="submit"
                disabled={submittingAnswer}
                className="mt-4 rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submittingAnswer
                  ? "Reviewing your interview..."
                  : currentQuestion === questions.length - 1
                    ? "Finish and get feedback"
                    : "Submit and continue"}
              </button>
            </form>

            {error && (
              <div className="mt-5 rounded-lg border border-red-800 bg-red-950 p-4 text-red-200">
                <p>{error}</p>
                {currentQuestion === questions.length - 1 && (
                  <button
                    type="button"
                    onClick={retryFeedback}
                    className="mt-3 underline"
                  >
                    Retry final feedback
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}