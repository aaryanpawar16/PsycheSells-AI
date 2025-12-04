PsycheSales AI - Backend

This backend serves as the "Brain" of the PsycheSales agent. It uses LangGraph to manage the stateful negotiation logic and Ollama to run the LLM locally.

Prerequisites

Python 3.10+

Ollama: Download here

Setup Instructions

1. Install & Run Ollama

Make sure Ollama is installed, then pull the Llama 3 model (or change MODEL_NAME in backend.py to mistral).

ollama run llama3


Keep this terminal window running or ensure the Ollama service is active.

2. Install Dependencies

Navigate to this backend folder and install the required Python packages:

pip install -r requirements.txt


3. Run the Server

Start the FastAPI server:

python -m app.backend


OR

uvicorn app.backend:app --reload


The API will run at http://localhost:8000.

API Endpoints

POST /chat

Accepts user input and current game state, returns the AI response and updated brain stats.

Payload:

{
  "message": "I'll give you $4000",
  "current_patience": 100,
  "current_offer": 0,
  "sentiment": "neutral"
}
