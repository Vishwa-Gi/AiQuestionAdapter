import mongoose from "mongoose";

// Question-Answer Pair Schema
const QA_Schema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
  },
  answer: {
    type: String,
    default: "", // initially empty until user answers
  },
  generatedByAI: {
    type: Boolean,
    default: true, // since AI generates questions
  },
  evaluated: {
    type: Boolean,
    default: false, // becomes true once AI evaluates
  },
  score: {
    type: Number,
    default: null, // AI can assign score 0–10
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
});

// User Schema
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  qas: [QA_Schema], // multiple AI-generated questions with answers
  rating: { type: Number, default: 1000 }, // like Codeforces rating
});

export default mongoose.model("User", UserSchema);
