import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Literal, Optional, TypedDict, Annotated
import json
import logging

# LangChain / LangGraph Imports
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langchain_core.messages import AnyMessage, HumanMessage, AIMessage

# --- CONFIGURATION ---
# Make sure you have run `ollama run llama3` (or mistral) in your terminal
MODEL_NAME = "llama3" 
PORT = 8000

# Setup Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("PsycheSales")

# --- 1. STATE DEFINITIONS ---

class AgentState(TypedDict):
    """The internal brain of the agent."""
    messages: Annotated[List[AnyMessage], add_messages]
    patience: int          # 0-100
    sentiment: str         # "neutral", "happy", "angry", "done"
    deal_prob: int         # 0-100
    last_thought: str      # Internal monologue log
    current_offer: int     # The user's last detected number
    min_price: int         # The AI's hidden floor price

# --- 2. LLM SETUP ---

# JSON Mode for the Analyzer (Logic Brain)
llm_json = ChatOllama(model=MODEL_NAME, format="json", temperature=0.1)
# Chat Mode for the Responder (Creative Mouth)
llm_chat = ChatOllama(model=MODEL_NAME, temperature=0.7)

# --- 3. NODE LOGIC ---

def analyzer_node(state: AgentState):
    """
    Analyzes the user's latest message to update the internal state variables.
    Does NOT generate the reply text.
    """
    messages = state["messages"]
    last_msg = messages[-1].content if messages else ""
    
    cur_patience = state.get("patience", 100)
    cur_offer = state.get("current_offer", 0)
    min_price = state.get("min_price", 4000)
    
    logger.info(f"Analyzing input: {last_msg} | Current Patience: {cur_patience}")

    prompt = ChatPromptTemplate.from_template(
        """You are the internal game engine for a negotiation NPC.
        
        Current Stats:
        - Patience: {patience}/100
        - Best Offer So Far: ${current_offer}
        - Minimum Acceptable Price: ${min_price}
        
        User Input: "{user_input}"
        
        Analyze the input and output JSON updates:
        1. Extract any number as 'detected_offer'. If none, null.
        2. 'patience_change': 
           - Rude/Swearing -> -15
           - Lowball (< $3000) -> -20
           - Good offer (> $4500) -> +10
           - Neutral chatting -> -2 (Time decay)
        3. 'sentiment':
           - "angry" if patience < 30
           - "happy" if offer >= {min_price}
           - "done" if patience <= 0
           - otherwise "neutral"
        4. 'deal_prob': Estimate 0-100 based on progress.
        5. 'internal_thought': A brief system log like "[LOGIC]: User lowballed. Decreasing patience."

        Output strictly valid JSON:
        {{
            "patience_change": int,
            "detected_offer": int or null,
            "sentiment": "string",
            "deal_prob": int,
            "internal_thought": "string"
        }}
        """
    )
    
    # Chain
    chain = prompt | llm_json
    
    try:
        response = chain.invoke({
            "patience": cur_patience,
            "current_offer": cur_offer,
            "min_price": min_price,
            "user_input": last_msg
        })
        data = json.loads(response.content)
    except Exception as e:
        logger.error(f"LLM Parsing Error: {e}")
        # Fallback safety
        data = {
            "patience_change": -2,
            "detected_offer": None,
            "sentiment": "neutral",
            "deal_prob": 30,
            "internal_thought": "[ERROR]: Cognitive failure. Defaulting to time decay."
        }

    # Apply Updates
    new_patience = max(0, min(100, cur_patience + data.get("patience_change", 0)))
    new_offer = data.get("detected_offer") if data.get("detected_offer") else cur_offer
    
    # Override sentiment if patience is critically low
    final_sentiment = "done" if new_patience <= 0 else data.get("sentiment", "neutral")

    return {
        "patience": new_patience,
        "sentiment": final_sentiment,
        "deal_prob": data.get("deal_prob", 30),
        "last_thought": data.get("internal_thought", "Processing..."),
        "current_offer": new_offer
    }

def responder_node(state: AgentState):
    """
    Generates the spoken response based on the updated state.
    """
    sentiment = state["sentiment"]
    last_msg = state["messages"][-1].content
    
    if sentiment == "done":
        return {"messages": [AIMessage(content="I'm done wasting my time. Get out.")]}
    
    prompt = ChatPromptTemplate.from_template(
        """You are a vintage Cyberpunk Watch Seller.
        
        State:
        - Mood: {sentiment}
        - Patience: {patience}/100
        - User's Last Offer: ${offer}
        
        Instructions:
        - Be concise (max 2 sentences).
        - If 'angry': Be rude, dismissive.
        - If 'happy': Be excited, accept the deal.
        - If 'neutral': Be tough, professional, push for $5000.
        
        User said: "{last_msg}"
        
        Reply:
        """
    )
    
    chain = prompt | llm_chat
    response = chain.invoke({
        "sentiment": sentiment,
        "patience": state["patience"],
        "offer": state["current_offer"],
        "last_msg": last_msg
    })
    
    return {"messages": [response]}

# --- 4. GRAPH CONSTRUCTION ---

workflow = StateGraph(AgentState)
workflow.add_node("analyzer", analyzer_node)
workflow.add_node("responder", responder_node)

workflow.set_entry_point("analyzer")
workflow.add_edge("analyzer", "responder")
workflow.add_edge("responder", END)

app_graph = workflow.compile()

# --- 5. FASTAPI API ---

app = FastAPI(title="PsycheSales AI Backend")

# Allow CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str
    # Frontend passes current state context back to us to maintain continuity
    # in this simple stateless-backend architecture
    current_patience: Optional[int] = 100
    current_offer: Optional[int] = 0
    sentiment: Optional[str] = "neutral"

class ChatResponse(BaseModel):
    reply: str
    patience: int
    sentiment: str
    deal_prob: int
    last_thought: str
    current_offer: int

@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    logger.info(f"Received message: {req.message}")
    
    # 1. Reconstruct State
    initial_state = {
        "messages": [HumanMessage(content=req.message)],
        "patience": req.current_patience,
        "sentiment": req.sentiment,
        "current_offer": req.current_offer,
        "deal_prob": 30, # default re-init if not tracking history deeply
        "min_price": 4500, # Hardcoded floor price
        "last_thought": ""
    }
    
    # 2. Run LangGraph
    try:
        final_state = app_graph.invoke(initial_state)
    except Exception as e:
        logger.error(f"Graph execution failed: {e}")
        raise HTTPException(status_code=500, detail="Neural Link Severed (Backend Error)")
    
    # 3. Extract Result
    ai_response = final_state["messages"][-1].content
    
    return {
        "reply": ai_response,
        "patience": final_state["patience"],
        "sentiment": final_state["sentiment"],
        "deal_prob": final_state["deal_prob"],
        "last_thought": final_state["last_thought"],
        "current_offer": final_state["current_offer"]
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=PORT)