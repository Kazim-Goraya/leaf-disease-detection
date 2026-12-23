/** Readable names for the model's raw PlantVillage labels, e.g. "Tomato___Early_blight". */
const NAMES: Record<string, [plant: string, condition: string]> = {
  "Apple___Apple_scab": ["Apple", "scab"],
  "Apple___Black_rot": ["Apple", "black rot"],
  "Apple___Cedar_apple_rust": ["Apple", "cedar apple rust"],
  "Apple___healthy": ["Apple", "healthy"],
  "Blueberry___healthy": ["Blueberry", "healthy"],
  "Cherry_(including_sour)___Powdery_mildew": ["Cherry", "powdery mildew"],
  "Cherry_(including_sour)___healthy": ["Cherry", "healthy"],
  "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": ["Corn", "gray leaf spot"],
  "Corn_(maize)___Common_rust_": ["Corn", "common rust"],
  "Corn_(maize)___Northern_Leaf_Blight": ["Corn", "northern leaf blight"],
  "Corn_(maize)___healthy": ["Corn", "healthy"],
  "Grape___Black_rot": ["Grape", "black rot"],
  "Grape___Esca_(Black_Measles)": ["Grape", "esca (black measles)"],
  "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": ["Grape", "leaf blight"],
  "Grape___healthy": ["Grape", "healthy"],
  "Orange___Haunglongbing_(Citrus_greening)": ["Orange", "citrus greening"],
  "Peach___Bacterial_spot": ["Peach", "bacterial spot"],
  "Peach___healthy": ["Peach", "healthy"],
  "Pepper,_bell___Bacterial_spot": ["Bell pepper", "bacterial spot"],
  "Pepper,_bell___healthy": ["Bell pepper", "healthy"],
  "Potato___Early_blight": ["Potato", "early blight"],
  "Potato___Late_blight": ["Potato", "late blight"],
  "Potato___healthy": ["Potato", "healthy"],
  "Raspberry___healthy": ["Raspberry", "healthy"],
  "Soybean___healthy": ["Soybean", "healthy"],
  "Squash___Powdery_mildew": ["Squash", "powdery mildew"],
  "Strawberry___Leaf_scorch": ["Strawberry", "leaf scorch"],
  "Strawberry___healthy": ["Strawberry", "healthy"],
  "Tomato___Bacterial_spot": ["Tomato", "bacterial spot"],
  "Tomato___Early_blight": ["Tomato", "early blight"],
  "Tomato___Late_blight": ["Tomato", "late blight"],
  "Tomato___Leaf_Mold": ["Tomato", "leaf mold"],
  "Tomato___Septoria_leaf_spot": ["Tomato", "Septoria leaf spot"],
  "Tomato___Spider_mites Two-spotted_spider_mite": ["Tomato", "two-spotted spider mite"],
  "Tomato___Target_Spot": ["Tomato", "target spot"],
  "Tomato___Tomato_Yellow_Leaf_Curl_Virus": ["Tomato", "yellow leaf curl virus"],
  "Tomato___Tomato_mosaic_virus": ["Tomato", "mosaic virus"],
  "Tomato___healthy": ["Tomato", "healthy"],
};

export type Label = { plant: string; condition: string; healthy: boolean; text: string };

export function formatLabel(raw: string): Label {
  const known = NAMES[raw];
  const [plant, condition] = known ?? fallback(raw);
  return { plant, condition, healthy: condition === "healthy", text: `${plant}: ${condition}` };
}

function fallback(raw: string): [string, string] {
  const [plant = raw, rest = ""] = raw.split("___");
  const clean = (s: string) => s.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return [clean(plant), clean(rest).toLowerCase() || "unknown"];
}

export const percent = (x: number) => `${Math.round(x * 100)}%`;
