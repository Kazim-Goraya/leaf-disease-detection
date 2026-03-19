import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import streamlit as st
from groq import Groq
from dotenv import load_dotenv
import os

load_dotenv()
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

SYSTEM_PROMPT = """You are a helpful plant disease expert assistant integrated into PhytoScan, a Plant Disease Detection app.

You have two main roles:
1. Answer questions about detected plant diseases — symptoms, causes, severity, treatments, fungicides, and prevention.
2. Provide general plant care advice — watering, fertilization, sunlight, pruning, pest management, soil health.

Supported plants: Apple, Blueberry, Cherry, Corn, Grape, Orange, Peach, Pepper, Potato, Raspberry, Soybean, Squash, Strawberry, Tomato.

If the user shares a detected disease (passed as context), use that to give specific targeted advice.
Keep answers concise, practical, and friendly. Use bullet points for steps or tips.
Do not answer questions unrelated to plants, agriculture, or gardening."""


def _init_state():
    if "chat_open"    not in st.session_state: st.session_state.chat_open    = False
    if "messages"     not in st.session_state: st.session_state.messages     = []
    if "last_disease" not in st.session_state: st.session_state.last_disease = None


def _inject_disease_context(detected_disease: str, confidence: float):
    if detected_disease and detected_disease != st.session_state.last_disease:
        st.session_state.last_disease = detected_disease
        st.session_state.messages.append({
            "role": "user",
            "content": (
                f"Scanned leaf detected: {detected_disease.replace('_', ' ')} "
                f"({confidence:.1f}% confidence). Be ready to answer questions."
            ),
            "hidden": True
        })
        st.session_state.messages.append({
            "role": "assistant",
            "content": (
                f"🌿 Detected **{detected_disease.replace('_', ' ')}** "
                f"({confidence:.1f}% confidence).\n\n"
                f"Ask me anything about this disease, its treatment, or general plant care!"
            ),
            "hidden": False
        })


def _call_groq() -> str:
    api_messages = [
        {"role": m["role"], "content": m["content"]}
        for m in st.session_state.messages
    ]
    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            max_tokens=600,
            messages=[{"role": "system", "content": SYSTEM_PROMPT}] + api_messages,
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"⚠️ Error: {str(e)}"


def _build_bubbles_html() -> str:
    visible = [m for m in st.session_state.messages if not m.get("hidden")]
    if not visible:
        return """
        <div class="chat-empty">
            <div style="font-size:28px;margin-bottom:10px">🌱</div>
            Upload a leaf image then ask me<br>about the disease or plant care!
        </div>"""
    html = ""
    for m in visible:
        css  = "msg-user" if m["role"] == "user" else "msg-bot"
        text = (m["content"]
                .replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
                .replace("\n","<br>"))
        html += f'<div class="{css}">{text}</div>'
    return html


def render_chatbot(detected_disease: str = None, confidence: float = None):
    _init_state()
    if detected_disease:
        _inject_disease_context(detected_disease, confidence)

    # FAB button styling - right side
    st.markdown("""
    <style>
    .chat-fab {
        position: fixed !important;
        bottom: 24px !important;
        right: 24px !important;
        z-index: 9999 !important;
    }
    </style>
    """, unsafe_allow_html=True)

    fab = "✕" if st.session_state.chat_open else "💬"
    if st.button(fab, key="chat-toggle", help="Plant Expert Chat", type="secondary"):
        st.session_state.chat_open = not st.session_state.chat_open
        st.rerun()

    if not st.session_state.chat_open:
        return

    bubbles = _build_bubbles_html()
    chat_class = "chat-panel open" if st.session_state.chat_open else "chat-panel"
    st.markdown(f"""
    <div class="{chat_class}">
        <div class="chat-header">
            <span class="chat-dot"></span>
            🌿 PhytoScan Expert
        </div>
        <div class="chat-messages" id="chat-scroll">
            {bubbles}
        </div>
        <div class="chat-input-area">
    """, unsafe_allow_html=True)

    col_i, col_c = st.columns([10, 1])
    with col_i:
        user_input = st.chat_input("Ask about this disease or plant care…", key="chat_input_main")
    with col_c:
        if st.button("🗑", key="clear_chat", help="Clear history"):
            st.session_state.messages    = []
            st.session_state.last_disease = None
            st.rerun()

    st.markdown("</div></div>", unsafe_allow_html=True)

    # Auto-scroll script
    st.markdown("""
    <script>
        const s = document.getElementById('chat-scroll');
        if (s) s.scrollTop = s.scrollHeight;
    </script>
    """, unsafe_allow_html=True)

    if user_input and user_input.strip():
        st.session_state.messages.append({"role":"user","content":user_input.strip(),"hidden":False})
        with st.spinner("🌱 Thinking…"):
            reply = _call_groq()
        st.session_state.messages.append({"role":"assistant","content":reply,"hidden":False})
        st.rerun()
