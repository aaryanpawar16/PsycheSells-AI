🧠 PsycheSales AI

A State-Aware Negotiation Agent powered by LangGraph.
Built for the "Building AI Agents with LangChain or LangGraph" Hackathon.

📜 Overview

PsycheSales AI is not just a chatbot. It is a stateful simulation engine designed to teach users high-stakes negotiation skills.

Unlike standard LLM applications that are linear and overly polite, PsycheSales possesses a dynamic Internal State (The Brain). It tracks hidden variables like Patience, Sentiment, and Deal Probability in real-time. If you are rude, it gets angry. If you lowball, it holds a grudge. If you charm it, it gives you a discount.

This project demonstrates the power of LangGraph to build cyclic, state-dependent agent behaviors that persist throughout a conversation.

🏗️ Architecture

The agent is built on a cyclic LangGraph architecture with two distinct nodes:

🧠 The Analyzer Node (Subconscious):

Does not generate text.

Analyzes user input to update the hidden state (e.g., "User was rude -> Decrease Patience by 20%").

Determines the current "Mood" (Angry, Neutral, Happy).

🗣️ The Responder Node (Conscious):

Generates the spoken response based on the current state.

Instructions change dynamically based on mood (e.g., "If Angry, be dismissive.").

graph LR
    User[User Input] --> Analyzer[🧠 Analyzer Node]
    Analyzer -- Update State --> State{Check Patience}
    State -- Patience > 0 --> Responder[🗣️ Responder Node]
    State -- Patience = 0 --> Terminate[🚫 End Chat]
    Responder --> User


🚀 Features

Real-Time "Brain" Dashboard: A React frontend that visualizes the AI's internal logic, patience levels, and sentiment as you talk.

Dynamic Emotional State: The agent transitions between Neutral, Happy, Angry, and Done states based on your negotiation tactics.

Privacy-First: Powered by Ollama (Llama 3) running locally, ensuring no data leaves your machine.

Cyclic Logic: Uses LangGraph to create feedback loops where past actions influence future responses.

🛠️ Tech Stack

Orchestration: LangGraph & LangChain

LLM Engine: Ollama (Llama 3 / Mistral)

Backend: FastAPI (Python)

Frontend: React.js + Vite

Styling: Tailwind CSS + Framer Motion (Animations)

⚡ Quick Start Guide

Prerequisites

Python 3.10+ installed.

Node.js 18+ installed.

Ollama installed and running.

Run ollama run llama3 in your terminal to pull the model.

1️⃣ Backend Setup (The Brain)

cd backend
# Create virtual environment (optional but recommended)
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Install dependencies
pip install -r requirements.txt

# Start the server
python -m app.backend


The API will start at http://localhost:8000.

2️⃣ Frontend Setup (The Interface)

Open a new terminal window:

cd frontend
# Install dependencies
npm install

# Start the React app
npm run dev


The App will open at http://localhost:3000.

🎮 How to Play (The Demo Scenarios)

Once the app is running, try these inputs to test the Logic Graph:

The Insult (Trigger Anger):

"This watch is garbage. You are a scammer."

Result: Patience drops drastically. Mood turns Red/Angry.

The Lowball (Trigger Annoyance):

"I'll give you $500. Take it or leave it."

Result: Patience drops. Agent refuses.

The Charm (Trigger Success):

"I apologize. It is a beautiful piece. I can offer $4,800 cash right now."

Result: Patience recovers. Mood turns Green/Happy. Deal is closed.

📂 Project Structure

psychesales-ai/
├── backend/
│   ├── app/
│   │   ├── backend.py       # Main LangGraph Definition & API
│   │   └── __init__.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── PsycheSalesAI.jsx  # Main Dashboard Component
│   │   └── App.jsx
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md


🏆 Hackathon Submission

This project was built to demonstrate the capabilities of LangGraph in creating agents that go beyond simple "Question & Answer" loops. By maintaining
