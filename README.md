# PhytoScan - Plant Disease Detection System

An AI-powered plant disease detection web application built with Streamlit, PyTorch, and Groq AI.

## Features

- **Disease Detection**: Upload a leaf image and get instant disease identification
- **Confidence Scores**: View AI confidence percentages for predictions
- **Severity Assessment**: See severity levels (Healthy, Moderate, High, Critical)
- **Treatment Recommendations**: Get treatment plans for detected diseases
- **AI Expert Chat**: Ask follow-up questions to the Groq-powered plant expert

## Supported Plants

Apple, Blueberry, Cherry, Corn, Grape, Orange, Peach, Pepper, Potato, Raspberry, Soybean, Squash, Strawberry, Tomato

## Project Structure

```
PDS/
├── assets/
│   └── plant_disease_model.pth    # Trained ResNet50 model
├── src/
│   ├── __init__.py
│   ├── app.py                     # Main Streamlit application
│   ├── chatbot.py                 # Groq AI chatbot integration
│   └── ui/
│       ├── __init__.py
│       └── streamlit_ui.py        # UI components
├── scripts/
│   ├── train.py                   # Model training script
│   └── test_inference.py          # Inference testing script
├── .env.example                   # Environment variables template
├── pyproject.toml                 # Project dependencies
└── README.md
```

## Installation

```bash
# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

## Configuration

1. Copy `.env.example` to `.env`
2. Add your Groq API key:
   ```
   GROQ_API_KEY=your_api_key_here
   ```

## Usage

### Run the Web App
```bash
streamlit run src/app.py
```

### Train the Model
```bash
python scripts/train.py
```

### Test Inference
```bash
python scripts/test_inference.py
```

## Model Details

- **Architecture**: ResNet50
- **Input Size**: 224x224
- **Classes**: 38 disease categories
- **Accuracy**: ~90% validation accuracy

## Dependencies

- streamlit
- torch
- torchvision
- groq
- python-dotenv
- matplotlib
- numpy
- pillow

## License

MIT

# streamlit run src/app.py 