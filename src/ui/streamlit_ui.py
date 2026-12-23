import streamlit as st


def set_page_config():
    st.set_page_config(
        page_title="PhytoScan — Plant Disease AI",
        page_icon="🌿",
        layout="wide",
        initial_sidebar_state="collapsed"
    )


def inject_css():
    st.markdown("""
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');

    /* ══ ROOT VARIABLES ══ */
    :root {
        --bg-deep:      #0a0f0a;
        --bg-card:      rgba(255,255,255,0.04);
        --bg-card-hover:rgba(255,255,255,0.07);
        --green-primary:#2d9e5f;
        --green-light:  #4eca82;
        --green-glow:   rgba(45,158,95,0.35);
        --green-muted:  rgba(45,158,95,0.15);
        --amber:        #f0a500;
        --red:          #e05252;
        --text-primary: #eef2ee;
        --text-muted:   #7a9e82;
        --border:       rgba(45,158,95,0.2);
        --glass:        rgba(255,255,255,0.03);
    }

    /* ══ GLOBAL RESET ══ */
    html, body, [class*="css"], [data-testid="stAppViewContainer"] {
        background: var(--bg-deep) !important;
        font-family: 'DM Sans', sans-serif !important;
        color: var(--text-primary) !important;
    }

    /* Animated mesh background */
    [data-testid="stAppViewContainer"]::before {
        content: '';
        position: fixed;
        inset: 0;
        background:
            radial-gradient(ellipse 80% 60% at 10% 20%, rgba(20,80,40,0.45) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 90% 80%, rgba(10,50,25,0.35) 0%, transparent 55%),
            radial-gradient(ellipse 40% 40% at 50% 50%, rgba(45,158,95,0.06) 0%, transparent 70%);
        pointer-events: none;
        z-index: 0;
    }

    /* Subtle dot grid texture */
    [data-testid="stAppViewContainer"]::after {
        content: '';
        position: fixed;
        inset: 0;
        background-image: radial-gradient(circle, rgba(45,158,95,0.08) 1px, transparent 1px);
        background-size: 32px 32px;
        pointer-events: none;
        z-index: 0;
    }

    /* ══ HIDE STREAMLIT CHROME ══ */
    #MainMenu, footer, header,
    [data-testid="stToolbar"],
    [data-testid="stDecoration"],
    [data-testid="stStatusWidget"] { display: none !important; }

    /* ══ MAIN CONTENT ══ */
    .main .block-container {
        padding: 0 !important;
        max-width: 100% !important;
        position: relative;
        z-index: 1;
    }

    /* ══ HERO HEADER ══ */
    .phyto-hero {
        background: linear-gradient(135deg,
            rgba(10,25,15,0.98) 0%,
            rgba(15,35,20,0.95) 50%,
            rgba(8,20,12,0.98) 100%);
        border-bottom: 1px solid var(--border);
        padding: 40px 60px 36px;
        position: relative;
        overflow: hidden;
    }
    .phyto-hero::before {
        content: '';
        position: absolute;
        top: -80px; right: -80px;
        width: 400px; height: 400px;
        background: radial-gradient(circle, rgba(45,158,95,0.12) 0%, transparent 65%);
        pointer-events: none;
    }
    .phyto-hero::after {
        content: '';
        position: absolute;
        bottom: -60px; left: 20%;
        width: 300px; height: 200px;
        background: radial-gradient(ellipse, rgba(45,158,95,0.08) 0%, transparent 70%);
        pointer-events: none;
    }
    .hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: var(--green-muted);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 4px 14px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 1.5px;
        text-transform: uppercase;
        color: var(--green-light);
        margin-bottom: 16px;
    }
    .hero-title {
        font-family: 'Playfair Display', serif !important;
        font-size: 52px !important;
        font-weight: 700 !important;
        line-height: 1.1 !important;
        color: var(--text-primary) !important;
        margin: 0 0 12px !important;
        letter-spacing: -1px;
    }
    .hero-title span {
        background: linear-gradient(135deg, var(--green-light), #8bffc0);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }
    .hero-subtitle {
        color: var(--text-muted) !important;
        font-size: 16px !important;
        font-weight: 300 !important;
        max-width: 520px;
        line-height: 1.7;
        margin: 0 !important;
    }
    .hero-stats {
        display: flex;
        gap: 32px;
        margin-top: 28px;
    }
    .stat-pill {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }
    .stat-num {
        font-family: 'Playfair Display', serif;
        font-size: 26px;
        font-weight: 700;
        color: var(--green-light);
        line-height: 1;
    }
    .stat-label {
        font-size: 11px;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 1px;
        font-weight: 500;
    }
    .hero-divider {
        width: 1px;
        height: 40px;
        background: var(--border);
        align-self: center;
    }

    /* ══ CONTENT WRAPPER ══ */
    .phyto-content {
        padding: 40px 60px;
        max-width: 1200px;
        margin: 0 auto;
    }

    /* ══ SECTION LABEL ══ */
    .section-label {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 3px;
        text-transform: uppercase;
        color: var(--green-primary);
        margin-bottom: 8px;
    }
    .section-title {
        font-family: 'Playfair Display', serif;
        font-size: 26px;
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 6px;
    }
    .section-desc {
        color: var(--text-muted);
        font-size: 14px;
        margin-bottom: 24px;
        line-height: 1.6;
    }

    /* ══ GLASS CARD ══ */
    .glass-card {
        background: var(--bg-card);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 28px;
        backdrop-filter: blur(12px);
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
    }
    .glass-card::before {
        content: '';
        position: absolute;
        top: 0; left: 0; right: 0;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(45,158,95,0.4), transparent);
    }

    /* ══ FILE UPLOADER — full restyle ══ */
    [data-testid="stFileUploader"] {
        background: transparent !important;
    }
    [data-testid="stFileUploadDropzone"] {
        background: var(--bg-card) !important;
        border: 2px dashed rgba(45,158,95,0.35) !important;
        border-radius: 18px !important;
        padding: 48px 32px !important;
        text-align: center !important;
        transition: all 0.3s ease !important;
        cursor: pointer !important;
    }
    [data-testid="stFileUploadDropzone"] [data-testid="stMarkdownContainer"] p {
        color: var(--text-muted) !important;
    }
    [data-testid="stFileUploadDropzone"]:hover {
        border-color: var(--green-primary) !important;
        background: rgba(45,158,95,0.06) !important;
        box-shadow: 0 0 40px var(--green-glow) !important;
    }
    [data-testid="stFileUploadDropzone"] p {
        color: var(--text-muted) !important;
        font-size: 14px !important;
    }
    [data-testid="stFileUploadDropzone"] small {
        color: rgba(122,158,130,0.6) !important;
    }

    /* ══ RESULT CARDS ══ */
    .result-card {
        background: linear-gradient(135deg,
            rgba(45,158,95,0.08) 0%,
            rgba(10,25,15,0.6) 100%);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 28px;
        position: relative;
        overflow: hidden;
    }
    .result-card::after {
        content: '';
        position: absolute;
        top: -30px; right: -30px;
        width: 120px; height: 120px;
        background: radial-gradient(circle, rgba(45,158,95,0.12) 0%, transparent 70%);
    }
    .result-label {
        font-size: 10px;
        letter-spacing: 2.5px;
        text-transform: uppercase;
        color: var(--green-primary);
        font-weight: 700;
        margin-bottom: 6px;
    }
    .result-disease {
        font-family: 'Playfair Display', serif;
        font-size: 22px;
        font-weight: 600;
        color: var(--text-primary);
        line-height: 1.3;
        margin-bottom: 16px;
    }
    .result-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
    }
    .result-key {
        font-size: 12px;
        color: var(--text-muted);
        font-weight: 500;
        min-width: 90px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .result-val {
        font-size: 14px;
        font-weight: 600;
        color: var(--text-primary);
    }

    /* Severity badges */
    .badge-none     { background:rgba(78,202,130,0.15); color:#4eca82; border:1px solid rgba(78,202,130,0.3);  padding:3px 12px; border-radius:20px; font-size:12px; font-weight:600; }
    .badge-moderate { background:rgba(240,165,0,0.15);  color:#f0a500; border:1px solid rgba(240,165,0,0.3);   padding:3px 12px; border-radius:20px; font-size:12px; font-weight:600; }
    .badge-high     { background:rgba(255,120,50,0.15); color:#ff7832; border:1px solid rgba(255,120,50,0.3);  padding:3px 12px; border-radius:20px; font-size:12px; font-weight:600; }
    .badge-critical { background:rgba(224,82,82,0.15);  color:#e05252; border:1px solid rgba(224,82,82,0.3);   padding:3px 12px; border-radius:20px; font-size:12px; font-weight:600; }

    /* Confidence bar */
    .conf-bar-track {
        background: rgba(255,255,255,0.06);
        border-radius: 8px;
        height: 8px;
        overflow: hidden;
        margin-top: 4px;
    }
    .conf-bar-fill {
        height: 100%;
        border-radius: 8px;
        background: linear-gradient(90deg, var(--green-primary), var(--green-light));
        box-shadow: 0 0 10px var(--green-glow);
        transition: width 0.8s cubic-bezier(0.4,0,0.2,1);
    }

    /* ══ TREATMENT CARD ══ */
    .treatment-card {
        border-radius: 16px;
        padding: 22px 24px;
        margin-top: 8px;
        border-left: 3px solid;
        position: relative;
    }
    .treatment-none     { background:rgba(78,202,130,0.06); border-color:#4eca82; }
    .treatment-moderate { background:rgba(240,165,0,0.06);  border-color:#f0a500; }
    .treatment-high     { background:rgba(255,120,50,0.06); border-color:#ff7832; }
    .treatment-critical { background:rgba(224,82,82,0.07);  border-color:#e05252; }
    .treatment-title {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 2px;
        text-transform: uppercase;
        margin-bottom: 8px;
        opacity: 0.7;
    }
    .treatment-text {
        font-size: 14px;
        line-height: 1.7;
        color: var(--text-primary);
    }

    /* ══ INVALID IMAGE CARD ══ */
    .invalid-card {
        background: rgba(224,82,82,0.06);
        border: 1px solid rgba(224,82,82,0.25);
        border-radius: 20px;
        padding: 32px;
        text-align: center;
    }
    .invalid-icon { font-size: 40px; margin-bottom: 12px; }
    .invalid-title {
        font-family: 'Playfair Display', serif;
        font-size: 22px;
        color: #e05252;
        margin-bottom: 8px;
    }
    .invalid-sub {
        color: var(--text-muted);
        font-size: 14px;
        line-height: 1.6;
    }
    .invalid-tips {
        margin-top: 20px;
        text-align: left;
        background: rgba(255,255,255,0.03);
        border-radius: 12px;
        padding: 16px 20px;
    }
    .invalid-tip {
        font-size: 13px;
        color: var(--text-muted);
        padding: 4px 0;
        display: flex;
        gap: 8px;
        align-items: flex-start;
    }

    /* ══ SUPPORTED PLANTS GRID ══ */
    .plants-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 16px;
    }
    .plant-chip {
        background: var(--green-muted);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 5px 14px;
        font-size: 12px;
        color: var(--green-light);
        font-weight: 500;
    }

    /* ══ TOP-5 CHART SECTION ══ */
    .chart-card {
        background: var(--bg-card);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 24px 28px;
        margin-top: 24px;
    }
    .chart-title {
        font-size: 10px;
        letter-spacing: 3px;
        text-transform: uppercase;
        color: var(--green-primary);
        font-weight: 700;
        margin-bottom: 16px;
    }

    /* Style matplotlib figure */
    [data-testid="stImage"] img { border-radius: 12px; }

    /* ══ STREAMLIT WIDGETS OVERRIDE ══ */
    [data-testid="stImage"] {
        border-radius: 16px !important;
        overflow: hidden !important;
    }

    /* Spinner */
    [data-testid="stSpinner"] {
        color: var(--green-light) !important;
    }

    /* Success box */
    [data-testid="stAlert"][data-baseweb="notification"] {
        border-radius: 12px !important;
        border: none !important;
        background: rgba(45,158,95,0.1) !important;
    }

    /* ══ FOOTER ══ */
    .phyto-footer {
        text-align: center;
        padding: 32px 60px;
        border-top: 1px solid var(--border);
        color: var(--text-muted);
        font-size: 12px;
        letter-spacing: 0.5px;
        margin-top: 40px;
    }
    .phyto-footer span { color: var(--green-primary); }

    /* ══ CHATBOT — Split Screen Layout ══ */
    .chat-panel {
        position: fixed;
        top: 0;
        right: 0;
        width: 380px;
        height: 100vh;
        background: rgba(10,20,12,0.98);
        border-left: 1px solid var(--border);
        box-shadow: -10px 0 40px rgba(0,0,0,0.4);
        display: flex;
        flex-direction: column;
        z-index: 9998;
        overflow: hidden;
        backdrop-filter: blur(20px);
        transform: translateX(100%);
        transition: transform 0.3s ease;
    }
    .chat-panel.open {
        transform: translateX(0);
    }
    .chat-header {
        background: linear-gradient(135deg, rgba(20,60,30,0.98), rgba(10,35,18,0.98));
        border-bottom: 1px solid var(--border);
        color: var(--text-primary);
        padding: 14px 18px;
        font-weight: 600;
        font-size: 13px;
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
        letter-spacing: 0.3px;
    }
    .chat-dot {
        width: 8px; height: 8px;
        background: var(--green-light);
        border-radius: 50%;
        box-shadow: 0 0 8px var(--green-light);
        animation: pulse-dot 2s infinite;
        flex-shrink: 0;
    }
    @keyframes pulse-dot {
        0%,100% { opacity:1; transform:scale(1); }
        50%      { opacity:0.5; transform:scale(0.85); }
    }
    .chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        background: rgba(8,15,10,0.6);
    }
    .chat-input-area {
        padding: 14px;
        background: rgba(10,20,12,0.95);
        border-top: 1px solid var(--border);
    }
    .chat-messages::-webkit-scrollbar { width: 3px; }
    .chat-messages::-webkit-scrollbar-thumb { background: rgba(45,158,95,0.3); border-radius: 3px; }
    .msg-user {
        align-self: flex-end;
        background: linear-gradient(135deg, #1e6e40, #27913a);
        color: #fff;
        padding: 10px 14px;
        border-radius: 18px 18px 4px 18px;
        max-width: 80%;
        font-size: 13px;
        line-height: 1.55;
        word-wrap: break-word;
        box-shadow: 0 2px 12px rgba(45,158,95,0.25);
    }
    .msg-bot {
        align-self: flex-start;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(45,158,95,0.15);
        color: var(--text-primary);
        padding: 10px 14px;
        border-radius: 18px 18px 18px 4px;
        max-width: 80%;
        font-size: 13px;
        line-height: 1.55;
        word-wrap: break-word;
    }
    .chat-empty {
        text-align: center;
        color: var(--text-muted);
        font-size: 13px;
        padding: 30px 16px;
        line-height: 2;
        margin: auto;
    }

    /* ══ SCROLL ANIMATIONS ══ */
    @keyframes fadeUp {
        from { opacity:0; transform:translateY(20px); }
        to   { opacity:1; transform:translateY(0); }
    }
    .animate-up {
        animation: fadeUp 0.6s ease forwards;
    }
    .delay-1 { animation-delay: 0.1s; opacity:0; }
    .delay-2 { animation-delay: 0.2s; opacity:0; }
    .delay-3 { animation-delay: 0.3s; opacity:0; }

    </style>
    """, unsafe_allow_html=True)


def render_header():
    st.markdown("""
    <div class="phyto-hero animate-up">
        <div class="hero-badge">🌿 AI-Powered</div>
        <h1 class="hero-title">PhytoScan<br><span>Disease Intelligence</span></h1>
        <p class="hero-subtitle">Upload a plant leaf image and get instant AI-powered disease detection, severity analysis, and treatment recommendations.</p>
        <div class="hero-stats">
            <div class="stat-pill">
                <span class="stat-num">90.87%</span>
                <span class="stat-label">Accuracy</span>
            </div>
            <div class="hero-divider"></div>
            <div class="stat-pill">
                <span class="stat-num">38</span>
                <span class="stat-label">Disease Classes</span>
            </div>
            <div class="hero-divider"></div>
            <div class="stat-pill">
                <span class="stat-num">14</span>
                <span class="stat-label">Plant Species</span>
            </div>
            <div class="hero-divider"></div>
            <div class="stat-pill">
                <span class="stat-num">MobileNetV2</span>
                <span class="stat-label">Architecture</span>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)


def render_footer():
    st.markdown("""
    <div class="phyto-footer">
        PhytoScan &nbsp;·&nbsp; Final Year Project 2025 &nbsp;·&nbsp;
        Built with <span>PyTorch</span> + <span>Streamlit</span> + <span>Groq AI</span>
    </div>
    """, unsafe_allow_html=True)


def render_upload_section():
    st.markdown("""
    <div style="padding: 36px 60px 0">
        <div class="section-label">Step 01</div>
        <div class="section-title">Upload Leaf Image</div>
        <div class="section-desc">Take a clear, close-up photo of the plant leaf in good lighting. The leaf should fill most of the frame.</div>
    </div>
    """, unsafe_allow_html=True)

    with st.container():
        st.markdown('<div style="padding: 0 60px">', unsafe_allow_html=True)
        uploaded = st.file_uploader(
            "Upload leaf image",
            type=['jpg', 'jpeg', 'png'],
            label_visibility="collapsed"
        )
        st.markdown('</div>', unsafe_allow_html=True)
    return uploaded


def render_no_image_placeholder():
    st.markdown("""
    <div style="padding: 0 60px">
        <div class="glass-card animate-up delay-1" style="text-align:center; padding: 60px 40px;">
            <div style="font-size:56px; margin-bottom:16px; opacity:0.4">🌱</div>
            <div style="font-family:'Playfair Display',serif; font-size:22px; color:var(--text-primary); margin-bottom:10px;">
                Ready to Diagnose
            </div>
            <div style="color:var(--text-muted); font-size:14px; max-width:380px; margin:0 auto 32px; line-height:1.7;">
                Upload a leaf image above to get started. The AI will analyze it instantly.
            </div>
            <div class="section-label" style="text-align:center; margin-bottom:12px;">Supported Plants</div>
            <div class="plants-grid" style="justify-content:center">
                <span class="plant-chip">🍎 Apple</span>
                <span class="plant-chip">🫐 Blueberry</span>
                <span class="plant-chip">🍒 Cherry</span>
                <span class="plant-chip">🌽 Corn</span>
                <span class="plant-chip">🍇 Grape</span>
                <span class="plant-chip">🍊 Orange</span>
                <span class="plant-chip">🍑 Peach</span>
                <span class="plant-chip">🫑 Pepper</span>
                <span class="plant-chip">🥔 Potato</span>
                <span class="plant-chip">🍓 Strawberry</span>
                <span class="plant-chip">🫘 Soybean</span>
                <span class="plant-chip">🎃 Squash</span>
                <span class="plant-chip">🫐 Raspberry</span>
                <span class="plant-chip">🍅 Tomato</span>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)


def render_low_confidence(top_prob: float, threshold: float):
    st.markdown(f"""
    <div style="padding: 0 60px">
        <div class="invalid-card animate-up">
            <div class="invalid-icon">⚠️</div>
            <div class="invalid-title">Image Not Recognized</div>
            <div class="invalid-sub">
                Confidence score of <strong style="color:#e05252">{top_prob:.1f}%</strong> is below the
                <strong>{threshold:.0f}%</strong> threshold required for a reliable diagnosis.
            </div>
            <div class="invalid-tips">
                <div class="invalid-tip"><span>✅</span><span>Upload a <strong>clear, well-lit</strong> close-up photo of a single leaf</span></div>
                <div class="invalid-tip"><span>✅</span><span>Leaf should <strong>fill most of the frame</strong> with minimal background</span></div>
                <div class="invalid-tip"><span>✅</span><span>Avoid <strong>blurry, dark</strong>, or heavily shadowed images</span></div>
                <div class="invalid-tip"><span>✅</span><span>Use one of the <strong>14 supported plant species</strong> listed above</span></div>
                <div class="invalid-tip"><span>❌</span><span>Random, non-plant, or irrelevant images will not be recognized</span></div>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)


def severity_badge(severity: str) -> str:
    badges = {
        'None':     '<span class="badge-none">🟢 Healthy</span>',
        'Moderate': '<span class="badge-moderate">🟡 Moderate</span>',
        'High':     '<span class="badge-high">🟠 High</span>',
        'Critical': '<span class="badge-critical">🔴 Critical</span>',
    }
    return badges.get(severity, f'<span>{severity}</span>')


def render_result(top_label: str, top_prob: float, sev_icon: str, severity: str):
    badge = severity_badge(severity)
    bar_w = int(top_prob)
    clean = top_label.replace('___', ' — ').replace('_', ' ')
    st.markdown(f"""
    <div class="result-card animate-up delay-1">
        <div class="result-label">Detection Result</div>
        <div class="result-disease">{clean}</div>
        <div class="result-row">
            <span class="result-key">Severity</span>
            {badge}
        </div>
        <div class="result-row" style="flex-direction:column; align-items:flex-start; gap:6px">
            <div style="display:flex; justify-content:space-between; width:100%; align-items:center">
                <span class="result-key">Confidence</span>
                <span class="result-val" style="color:var(--green-light)">{top_prob:.1f}%</span>
            </div>
            <div class="conf-bar-track" style="width:100%">
                <div class="conf-bar-fill" style="width:{bar_w}%"></div>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)


def render_treatment(severity: str, cure: str):
    classes = {
        'None':     ('treatment-none',     '💚 Plant is Healthy'),
        'Moderate': ('treatment-moderate', '⚡ Treatment Recommended'),
        'High':     ('treatment-high',     '🚨 Urgent Treatment Needed'),
        'Critical': ('treatment-critical', '🔴 Critical — Act Immediately'),
    }
    css, title = classes.get(severity, ('treatment-moderate', '💊 Treatment'))
    st.markdown(f"""
    <div style="padding: 0 60px; margin-top: 24px;">
        <div class="section-label">Treatment Plan</div>
        <div class="treatment-card {css} animate-up delay-2">
            <div class="treatment-title">{title}</div>
            <div class="treatment-text">{cure}</div>
        </div>
    </div>
    """, unsafe_allow_html=True)
