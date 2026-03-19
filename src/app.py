import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import streamlit as st
import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np

from src.ui import (
    set_page_config, inject_css,
    render_header, render_footer,
    render_upload_section, render_no_image_placeholder,
    render_low_confidence, render_result, render_treatment,
)
from src.chatbot import render_chatbot

# ── Page setup — must be first ────────────────
set_page_config()
inject_css()

# ── Disease database ──────────────────────────
DISEASE_INFO = {
    'Apple___Apple_scab':                                {'cure':'Apply fungicides containing captan or myclobutanil. Remove and destroy infected leaves immediately.',                    'severity':'Moderate'},
    'Apple___Black_rot':                                 {'cure':'Prune and destroy infected branches. Apply copper-based fungicide every 7–10 days during wet weather.',               'severity':'High'},
    'Apple___Cedar_apple_rust':                          {'cure':'Apply myclobutanil fungicide in early spring. Remove nearby juniper/cedar trees if possible.',                         'severity':'Moderate'},
    'Apple___healthy':                                   {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Blueberry___healthy':                               {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Cherry_(including_sour)___Powdery_mildew':          {'cure':'Apply sulfur-based fungicide or potassium bicarbonate. Improve air circulation by pruning dense growth.',             'severity':'Moderate'},
    'Cherry_(including_sour)___healthy':                 {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot':{'cure':'Plant resistant varieties. Apply strobilurin or triazole fungicides at first sign of disease.',                       'severity':'High'},
    'Corn_(maize)___Common_rust_':                       {'cure':'Apply fungicides (mancozeb or propiconazole) early. Use rust-resistant hybrids for future planting.',                'severity':'Moderate'},
    'Corn_(maize)___Northern_Leaf_Blight':               {'cure':'Apply fungicide (azoxystrobin) at tasseling stage. Use resistant varieties in future seasons.',                       'severity':'High'},
    'Corn_(maize)___healthy':                            {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Grape___Black_rot':                                 {'cure':'Apply mancozeb or myclobutanil starting at bud break. Remove and destroy all mummified fruit.',                      'severity':'High'},
    'Grape___Esca_(Black_Measles)':                      {'cure':'Prune out infected wood. Apply wound sealants after pruning. No chemical cure currently available.',                 'severity':'High'},
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)':        {'cure':'Apply copper-based fungicide. Ensure good drainage and air circulation around the vine.',                            'severity':'Moderate'},
    'Grape___healthy':                                   {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Orange___Haunglongbing_(Citrus_greening)':          {'cure':'No cure available. Remove and destroy infected trees immediately to prevent spread to healthy trees.',                'severity':'Critical'},
    'Peach___Bacterial_spot':                            {'cure':'Apply copper-based bactericide during dormancy and early season. Use resistant varieties for replanting.',            'severity':'High'},
    'Peach___healthy':                                   {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Pepper,_bell___Bacterial_spot':                     {'cure':'Apply copper bactericide every 5–7 days. Avoid overhead irrigation and remove infected plant debris.',               'severity':'Moderate'},
    'Pepper,_bell___healthy':                            {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Potato___Early_blight':                             {'cure':'Apply chlorothalonil or mancozeb fungicide. Remove and destroy infected lower leaves promptly.',                      'severity':'Moderate'},
    'Potato___Late_blight':                              {'cure':'Apply metalaxyl or chlorothalonil fungicide immediately. Destroy all infected plant material — do not compost.',      'severity':'Critical'},
    'Potato___healthy':                                  {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Raspberry___healthy':                               {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Soybean___healthy':                                 {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Squash___Powdery_mildew':                           {'cure':'Apply potassium bicarbonate, neem oil, or sulfur spray. Improve airflow and avoid wetting leaves.',                  'severity':'Moderate'},
    'Strawberry___Leaf_scorch':                          {'cure':'Apply captan or myclobutanil fungicide. Remove infected leaves and improve air circulation.',                         'severity':'Moderate'},
    'Strawberry___healthy':                              {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
    'Tomato___Bacterial_spot':                           {'cure':'Apply copper bactericide preventively. Use certified disease-free seeds and avoid overhead watering.',               'severity':'High'},
    'Tomato___Early_blight':                             {'cure':'Apply chlorothalonil or mancozeb every 7–10 days. Rotate crops and remove infected lower leaves.',                   'severity':'Moderate'},
    'Tomato___Late_blight':                              {'cure':'Apply metalaxyl or chlorothalonil immediately. Remove all infected plants and do not compost them.',                 'severity':'Critical'},
    'Tomato___Leaf_Mold':                                {'cure':'Improve greenhouse ventilation. Apply copper fungicide or chlorothalonil at first symptoms.',                         'severity':'Moderate'},
    'Tomato___Septoria_leaf_spot':                       {'cure':'Apply chlorothalonil fungicide every 7–10 days. Remove and destroy infected lower leaves.',                          'severity':'Moderate'},
    'Tomato___Spider_mites Two-spotted_spider_mite':     {'cure':'Apply miticide, insecticidal soap, or neem oil. Increase humidity and avoid plant stress.',                          'severity':'Moderate'},
    'Tomato___Target_Spot':                              {'cure':'Apply chlorothalonil or mancozeb fungicide. Avoid overhead watering and improve air circulation.',                   'severity':'Moderate'},
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus':            {'cure':'No chemical cure. Control whitefly vectors with insecticides. Remove and destroy all infected plants.',              'severity':'Critical'},
    'Tomato___Tomato_mosaic_virus':                      {'cure':'No cure available. Remove infected plants immediately. Disinfect all tools with bleach solution.',                   'severity':'High'},
    'Tomato___healthy':                                  {'cure':'No treatment needed. Your plant is healthy!',                                                                          'severity':'None'},
}

SEVERITY_COLOR = {'None':'🟢','Moderate':'🟡','High':'🟠','Critical':'🔴'}
CONFIDENCE_THRESHOLD = 60.0


# ── Model loader ──────────────────────────────
@st.cache_resource
def load_model():
    MODEL_PATH = r'C:\Users\goray\Desktop\FYP\PDS\assets\plant_disease_model.pth'
    device     = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    checkpoint = torch.load(MODEL_PATH, map_location=device)
    class_to_idx = checkpoint['class_to_idx']
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    num_classes  = len(class_to_idx)
    model = models.resnet50(weights=None)
    model.fc = nn.Sequential(
        nn.Dropout(0.4),
        nn.Linear(model.fc.in_features, num_classes)
    )
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(device).eval()
    return model, idx_to_class, device


transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225]),
])


def render_top5_chart(top5, idx_to_class):
    """Render a dark-themed horizontal bar chart matching the app aesthetic."""
    labels = [idx_to_class[i.item()].replace('___',' — ').replace('_',' ')
              for i in top5.indices]
    values = [v.item() * 100 for v in top5.values]

    fig, ax = plt.subplots(figsize=(9, 3.2))
    fig.patch.set_facecolor('#0d1a0f')
    ax.set_facecolor('#0d1a0f')

    bar_colors = ['#2d9e5f' if i == 0 else '#1a4d2e' for i in range(5)]
    bars = ax.barh(labels[::-1], values[::-1], color=bar_colors[::-1],
                   height=0.55, edgecolor='none')

    # Glow on top bar
    bars[-1].set_facecolor('#4eca82')

    ax.set_xlabel('Confidence (%)', color='#7a9e82', fontsize=10)
    ax.set_xlim(0, 105)
    ax.tick_params(colors='#7a9e82', labelsize=9)
    ax.spines[['top','right','bottom','left']].set_visible(False)
    ax.xaxis.grid(True, color=(0.18, 0.62, 0.37, 0.15), linewidth=0.5)
    ax.set_axisbelow(True)

    for bar, val in zip(bars, values[::-1]):
        ax.text(bar.get_width() + 1.5, bar.get_y() + bar.get_height()/2,
                f'{val:.1f}%', va='center', ha='left',
                color='#eef2ee', fontsize=9, fontweight='600')

    plt.tight_layout(pad=1.2)
    return fig


# ══════════════════════════════════════════════
# MAIN APP
# ══════════════════════════════════════════════
render_header()

# Model loading
with st.spinner('Initializing AI model…'):
    model, idx_to_class, device = load_model()
st.markdown("""
<div style="padding: 12px 60px 0">
    <div style="background:rgba(45,158,95,0.1); border:1px solid rgba(45,158,95,0.25);
                border-radius:10px; padding:10px 16px; color:#4eca82;
                font-size:13px; font-weight:500; display:inline-flex; gap:8px; align-items:center">
        ✅ &nbsp; AI Model loaded and ready
    </div>
</div>
""", unsafe_allow_html=True)

st.markdown("<div style='height:8px'></div>", unsafe_allow_html=True)

# Upload section
uploaded = render_upload_section()

st.markdown("<div style='height:32px'></div>", unsafe_allow_html=True)

if uploaded:
    img = Image.open(uploaded).convert('RGB')

    # ── Analysis section header ────────────────
    st.markdown("""
    <div style="padding: 0 60px">
        <div class="section-label">Step 02</div>
        <div class="section-title">Analysis Results</div>
        <div class="section-desc">AI prediction results with confidence scores and severity assessment.</div>
    </div>
    """, unsafe_allow_html=True)

    st.markdown("<div style='padding: 0 60px'>", unsafe_allow_html=True)
    col1, col2 = st.columns([1, 1], gap="large")

    with col1:
        st.markdown("""
        <div style="border-radius:16px; overflow:hidden;
                    border:1px solid rgba(45,158,95,0.2);
                    box-shadow:0 8px 32px rgba(0,0,0,0.4)">
        """, unsafe_allow_html=True)
        st.image(img, caption='', use_container_width=True)
        st.markdown("</div>", unsafe_allow_html=True)

    # Predict
    with st.spinner('Analyzing leaf…'):
        tensor = transform(img).unsqueeze(0).to(device)
        with torch.no_grad():
            output = model(tensor)
            probs  = torch.softmax(output, dim=1)[0]
            top5   = probs.topk(5)

    top_label = idx_to_class[top5.indices[0].item()]
    top_prob  = top5.values[0].item() * 100

    with col2:
        if top_prob < CONFIDENCE_THRESHOLD:
            st.session_state["detected_disease"]    = None
            st.session_state["detected_confidence"] = None
            render_low_confidence(top_prob, CONFIDENCE_THRESHOLD)
        else:
            st.session_state["detected_disease"]    = top_label
            st.session_state["detected_confidence"] = top_prob
            info     = DISEASE_INFO.get(top_label, {'cure':'Consult an expert.','severity':'Unknown'})
            severity = info['severity']
            sev_icon = SEVERITY_COLOR.get(severity,'⚪')
            render_result(top_label, top_prob, sev_icon, severity)

    st.markdown("</div>", unsafe_allow_html=True)

    # Treatment + chart only on valid detection
    if top_prob >= CONFIDENCE_THRESHOLD:
        info     = DISEASE_INFO.get(top_label, {'cure':'Consult an expert.','severity':'Unknown'})
        severity = info['severity']
        render_treatment(severity, info['cure'])

        # Top-5 chart
        st.markdown("""
        <div style="padding: 24px 60px 0">
            <div class="section-label">Step 03</div>
            <div class="section-title">Top 5 Predictions</div>
            <div class="section-desc">Confidence distribution across the top candidate diagnoses.</div>
            <div class="chart-card">
        """, unsafe_allow_html=True)
        fig = render_top5_chart(top5, idx_to_class)
        st.pyplot(fig, use_container_width=True)
        plt.close(fig)
        st.markdown("</div></div>", unsafe_allow_html=True)

else:
    st.session_state["detected_disease"]    = None
    st.session_state["detected_confidence"] = None
    render_no_image_placeholder()

render_footer()

# ── Chatbot ───────────────────────────────────
render_chatbot(
    detected_disease=st.session_state.get("detected_disease"),
    confidence=st.session_state.get("detected_confidence"),
)
