import express from "express";
import mongoose from "mongoose";
import User from "./models/User.js";
import OpenAI from "openai";
import Groq from "groq-sdk";

import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());

mongoose.connect("mongodb://localhost:27017/aiDB");


const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
// OpenAI setup
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 1️⃣ Generate a question for a user
// 1️⃣ Generate a question
app.post("/users/:id/generate-question", async (req, res) => {
  const { topic } = req.body; // e.g., "data structures"
  const user = await User.findById(req.params.id);

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile", // you can also try gemma2-9b-it
    messages: [
      { role: "system", content: "You are a question generator." },
      { role: "user", content: `Generate one programming question on ${topic}.` },
    ],
  });

  const question = completion.choices[0].message.content;

  user.qas.push({ question }); // answer empty initially
  await user.save();

  res.json({ question });
});


// 2️⃣ User submits an answer
app.post("/users/:id/answer", async (req, res) => {
  const { questionId, answer } = req.body;
  const user = await User.findById(req.params.id);

  const qa = user.qas.id(questionId);
  qa.answer = answer;

  // AI evaluates the answer
  const evaluation = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: "You are an evaluator. Score answers 0–10. Reply with only the number." },
      { role: "user", content: `Question: ${qa.question}\nAnswer: ${answer}` },
    ],
  });

  const scoreText = evaluation.choices[0].message.content.trim();
  const score = parseInt(scoreText, 10);

  qa.score = score;
  qa.evaluated = true;

  // Update rating: increase if good, decrease if bad
  user.rating += score >= 7 ? 20 : -10;

  await user.save();

  res.json({
    question: qa.question,
    answer: qa.answer,
    score,
    newRating: user.rating,
  });
});



app.post("/register", async (req, res) => {
  try {
    const { name, email } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create new user
    const newUser = new User({
      name,
      email,
      qas: [], // empty initially
      rating: 1000, // default
    });

    await newUser.save();

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        rating: newUser.rating,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Error registering user", error });
  }
});



app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});