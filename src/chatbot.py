import os
import re

import streamlit as st
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

SYSTEM_PROMPT = """You are a helpful plant disease expert assistant integrated into PhytoScan, a Plant Disease Detection app.

You have two main roles:
1. Answer questions about detected plant diseases — symptoms, causes, severity, treatments, fungicides, and prevention.
2. Provide general plant care advice — watering, fertilization, sunlight, pruning, pest management, soil health.

Supported plants: Apple, Blueberry, Cherry, Corn, Grape, Orange, Peach, Pepper, Potato, Raspberry, Soybean, Squash, Strawberry, Tomato.

If the user shares a detected disease (passed as context), use that to give specific targeted advice.
Keep answers concise, practical, and friendly. Use bullet points for steps or tips.
Do not answer questions unrelated to plants, agriculture, or gardening."""


def _pretty(label: str) -> str:
    return label.replace('___', ' — ').replace('_', ' ')


def _init_state():
    if "chat_open"    not in st.session_state: st.session_state.chat_open    = False
    if "messages"     not in st.session_state: st.session_state.messages     = []
    if "last_disease" not in st.session_state: st.session_state.last_disease = None


def _inject_disease_context(detected_disease: str, confidence: float):
    if detected_disease and detected_disease != st.session_state.last_disease:
        st.session_state.last_disease = detected_disease
        name = _pretty(detected_disease)
        st.session_state.messages.append({
            "role": "user",
            "content": f"Scanned leaf detected: {name} ({confidence:.1f}% confidence). Be ready to answer questions.",
            "hidden": True
        })
        st.session_state.messages.append({
            "role": "assistant",
            "content": (
                f"🌿 Detected **{name}** ({confidence:.1f}% confidence).\n\n"
                f"Ask me anything about this disease, its treatment, or general plant care!"
            ),
            "hidden": False
        })


def _call_groq() -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return "⚠️ GROQ_API_KEY is not set. Add it to a .env file in the project root and restart the app."
    api_messages = [
        {"role": m["role"], "content": m["content"]}
        for m in st.session_state.messages
    ]
    try:
        client = Groq(api_key=api_key)
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            reasoning_effort="low",
            max_tokens=1000,
            messages=[{"role": "system", "content": SYSTEM_PROMPT}] + api_messages,
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"⚠️ Error: {str(e)}"


def _build_bubbles_html() -> str:
    visible = [m for m in st.session_state.messages if not m.get("hidden")]
    if not visible:
        return """<div class="chat-empty"><div style="font-size:28px;margin-bottom:10px">🌱</div>Upload a leaf image then ask me<br>about the disease or plant care!</div>"""
    html = ""
    for m in visible:
        css  = "msg-user" if m["role"] == "user" else "msg-bot"
        text = (m["content"]
                .replace("&","&amp;").replace("<","&lt;").replace(">","&gt;"))
        text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text).replace("\n", "<br>")
        html += f'<div class="{css}">{text}</div>'
    # Inner wrapper + column-reverse on the outer box keeps the view pinned to the newest message
    return f"<div>{html}</div>"


def render_chatbot(detected_disease: str = None, confidence: float = None):
    _init_state()
    if detected_disease:
        _inject_disease_context(detected_disease, confidence)

    is_open = st.session_state.chat_open
    # Floating toggle: bottom-right when closed, inside the panel header when open
    fab_pos = "top: 8px; right: 14px;" if is_open else "bottom: 24px; right: 24px;"
    st.markdown(f"""
    <style>
    .st-key-chat-toggle {{
        position: fixed !important; {fab_pos}
        z-index: 10000 !important; width: auto !important;
    }}
    .st-key-chat_panel {{
        position: fixed !important;
        top: 0; right: 0;
        width: 380px !important; height: 100vh;
        background: rgba(10,20,12,0.98);
        border-left: 1px solid rgba(45,158,95,0.2);
        box-shadow: -10px 0 40px rgba(0,0,0,0.4);
        z-index: 9998;
        padding: 0 0 14px;
        gap: 0 !important;
    }}
    .st-key-chat_panel .chat-messages {{
        height: calc(100vh - 150px);
        flex-direction: column-reverse;
    }}
    .st-key-chat_panel .chat-messages > div {{
        display: flex; flex-direction: column; gap: 10px;
    }}
    .st-key-chat_panel [data-testid="stHorizontalBlock"] {{ padding: 10px 14px 0; }}
    </style>
    """, unsafe_allow_html=True)

    fab = "✕" if is_open else "💬"
    if st.button(fab, key="chat-toggle", help="Plant Expert Chat"):
        st.session_state.chat_open = not is_open
        st.rerun()

    if not is_open:
        return

    with st.container(key="chat_panel"):
        st.markdown(f"""
        <div class="chat-header"><span class="chat-dot"></span>🌿 PhytoScan Expert</div>
        <div class="chat-messages">{_build_bubbles_html()}</div>
        """, unsafe_allow_html=True)

        col_i, col_c = st.columns([6, 1], vertical_alignment="center")
        with col_i:
            user_input = st.chat_input("Ask about this disease or plant care…", key="chat_input_main")
        with col_c:
            if st.button("🗑", key="clear_chat", help="Clear history"):
                st.session_state.messages     = []
                st.session_state.last_disease = None
                st.rerun()

    if user_input and user_input.strip():
        st.session_state.messages.append({"role": "user", "content": user_input.strip(), "hidden": False})
        with st.spinner("🌱 Thinking…"):
            reply = _call_groq()
        st.session_state.messages.append({"role": "assistant", "content": reply, "hidden": False})
        st.rerun()
