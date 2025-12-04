PsycheSales AI - Frontend

The React interface for the negotiation agent. It visualizes the hidden state (Patience, Logic) in real-time.

Setup

Install Dependencies:

npm install


Run Development Server:

npm run dev


Open in Browser:
Go to http://localhost:3000 (or the port shown in your terminal).

Connecting to Backend

Ensure your Python backend is running on port 8000. The frontend is configured to send POST requests to http://localhost:8000/chat.

If you see a "Connection Error" in the chat:

Check if python backend.py is running.

Check if the Ollama service is running.