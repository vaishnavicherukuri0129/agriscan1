"""
Scan2Farm AI - Rule-Based Farming Assistant Fallback (English & Telugu)

Used ONLY when no live AI API key (GEMINI_API_KEY / OPENAI_API_KEY) is
configured, or when the live AI API call fails (timeout, quota, network error).

Honesty rules:
- Always clearly identified by the API as provider="fallback", aiConnected=False.
- Never fabricates mandi prices, yields, costs, lab NPK values, or weather data.
- Grounds guidance in whatever live farm context the frontend supplies.
- Covers all 7 core farming topics:
  1. Soil types and soil health
  2. Crop selection
  3. Fertilizers and nutrients
  4. Irrigation and water management
  5. Plant diseases and prevention
  6. Farming techniques
  7. Weather-related farming advice
"""

import re

TELUGU_CHAR_RE = re.compile(r"[\u0C00-\u0C7F]")

TOPIC_KEYWORDS = {
    "greeting": [
        "hi", "hello", "hey", "namaste", "good morning", "good evening", "good afternoon",
        "help", "who are you", "what can you do", "start",
        "నమస్కారం", "హలో", "హాయ్", "సహాయం",
    ],
    "soil": [
        "soil", "black soil", "red soil", "clay", "sandy", "loamy", "loam", "silty", "alluvial",
        "ph", "acidic", "alkaline", "saline", "organic carbon", "organic matter", "soil health",
        "soil test", "soil testing", "soil health card", "gypsum", "lime", "humus", "texture",
        "drainage", "compost", "green manure", "vermicompost", "land prep",
        "నేల", "మట్టి", "నల్ల రేగడి", "ఎర్ర నేల", "ఇసుక", "బంకమట్టి", "సారవంత", "పిహెచ్",
        "భూసార పరీక్ష", "నేల ఆరోగ్యం",
    ],
    "crop_selection": [
        "crop", "crops", "best crop", "which crop", "recommend", "suitable", "select", "selection",
        "grow", "plant", "sow", "sowing", "variety", "varieties", "season", "kharif", "rabi", "zaid",
        "paddy", "rice", "cotton", "chilli", "chillies", "groundnut", "peanut", "maize", "corn",
        "turmeric", "sugarcane", "pulses", "gram", "dal", "millet", "millets", "sunflower",
        "tomato", "onion", "wheat", "banana", "mango", "rotation",
        "పంట", "పంటలు", "ఏ పంట", "విత్త", "విత్తే", "విత్తనం", "రబీ", "ఖరీఫ్", "కాలం",
        "వరి", "పత్తి", "మిర్చి", "వేరుశనగ", "మొక్కజొన్న", "పసుపు", "చెరకు", "పప్పు",
    ],
    "fertilizer": [
        "fertilizer", "fertiliser", "fertilizers", "nutrient", "nutrients", "npk", "urea",
        "dap", "mop", "potash", "nitrogen", "phosphorus", "potassium", "zinc", "boron", "iron",
        "sulphur", "sulfur", "magnesium", "micronutrient", "manure", "fym", "organic",
        "biofertilizer", "rhizobium", "azospirillum", "psb", "neem coated", "top dressing",
        "basal", "deficiency", "yellow leaves", "yellowing", "chlorosis", "dosage", "dose",
        "ఎరువు", "ఎరువులు", "పోషకాలు", "యూరియా", "డిఎపి", "పొటాష్", "నత్రజని", "భాస్వరం",
        "జింక్", "పశువుల ఎరువు", "సేంద్రియ", "ఆకులు పసుపు",
    ],
    "irrigation": [
        "water", "watering", "irrigate", "irrigation", "drip", "sprinkler", "furrow", "flood",
        "moisture", "wet", "dry", "drainage", "waterlog", "waterlogging", "mulch", "mulching",
        "canal", "borewell", "pond", "rainwater", "harvesting", "awd", "schedule", "frequency",
        "critical stage", "save water", "water management",
        "నీరు", "నీటి", "తడి", "తడులు", "డ్రిప్", "బిందు", "స్ప్రింక్లర్", "తేమ", "నీటి నిర్వహణ",
        "మురుగు నీరు", "మల్చింగ్",
    ],
    "disease": [
        "disease", "diseases", "pest", "pests", "insect", "insects", "fungus", "fungal",
        "bacteria", "bacterial", "virus", "viral", "blight", "rust", "mildew", "leaf spot",
        "wilt", "rot", "root rot", "stem borer", "bollworm", "aphid", "aphids", "whitefly",
        "thrips", "mite", "mites", "caterpillar", "worm", "bug", "beetle", "control", "prevent",
        "prevention", "spray", "pesticide", "fungicide", "insecticide", "neem oil", "trichoderma",
        "pseudomonas", "ipm", "infection", "spots", "curling", "curl", "damaged", "dying",
        "తెగులు", "తెగుళ్లు", "పురుగు", "పురుగులు", "రోగం", "ఫంగస్", "వేప నూనె", "మందు",
        "పిచికారీ", "ఆకు ముడత", "మచ్చలు", "ఎండు", "నివారణ",
    ],
    "technique": [
        "technique", "techniques", "method", "methods", "practice", "practices", "tillage",
        "plough", "plowing", "sri", "intercrop", "intercropping", "mixed cropping", "crop rotation",
        "spacing", "seed treatment", "seed priming", "raised bed", "nursery", "transplanting",
        "direct seeding", "weed", "weeding", "herbicide", "harvest", "harvesting", "storage",
        "post harvest", "organic farming", "natural farming", "zbnf", "integrated farming",
        "precision", "modern farming", "smart farming", "how to grow", "how to farm", "yield",
        "increase yield", "improve yield", "productivity",
        "పద్ధతి", "పద్ధతులు", "సాగు", "విధానం", "అంతర పంట", "పంట మార్పిడి", "కలుపు",
        "విత్తన శుద్ధి", "కోత", "నిల్వ", "దిగుబడి", "సేంద్రియ వ్యవసాయం", "ప్రకృతి వ్యవసాయం",
    ],
    "weather": [
        "weather", "rain", "rainfall", "monsoon", "heavy rain", "flood", "drought", "dry spell",
        "heat", "heatwave", "hot", "temperature", "temp", "humidity", "humid", "wind", "storm",
        "cyclone", "cloud", "cloudy", "forecast", "climate", "frost", "cold", "dew", "summer",
        "winter", "sun", "sunny",
        "వాతావరణం", "వర్షం", "ఎండ", "వేడి", "తేమ", "గాలి", "తుఫాను", "కరువు", "వరద",
        "చలి", "ఉష్ణోగ్రత", "రుతుపవనం",
    ],
    "profit": [
        "profit", "cost", "expense", "expenses", "budget", "price", "market", "mandi",
        "revenue", "income", "return", "roi", "money", "rupee", "inr", "quintal", "acre",
        "లాభం", "ఖర్చు", "ధర", "మార్కెట్", "మండి", "ఆదాయం", "బడ్జెట్", "ఎకరానికి",
    ],
}


def _detect_lang(message: str, requested_lang: str) -> str:
    if TELUGU_CHAR_RE.search(message or ""):
        return "te"
    return "te" if str(requested_lang or "").lower().startswith("te") else "en"


def _match_topics(message: str):
    q = re.sub(r"[^a-zA-Z0-9\u0C00-\u0C7F\s]", " ", (message or "").lower())
    q_raw = (message or "").lower()
    crop_name_only = {
        "paddy", "rice", "cotton", "chilli", "chillies", "groundnut", "peanut", "maize", "corn",
        "turmeric", "sugarcane", "pulses", "gram", "dal", "millet", "millets", "sunflower",
        "tomato", "onion", "wheat", "banana", "mango",
        "వరి", "పత్తి", "మిర్చి", "వేరుశనగ", "మొక్కజొన్న", "పసుపు", "చెరకు", "పప్పు",
    }
    scores = {}
    for topic, keywords in TOPIC_KEYWORDS.items():
        score = 0
        for kw in keywords:
            weight_bonus = -1 if (topic == "crop_selection" and kw in crop_name_only) else 0
            if " " in kw or TELUGU_CHAR_RE.search(kw):
                if kw in q_raw:
                    score += max(1, (3 if len(kw) > 6 else 2) + weight_bonus)
            else:
                if f" {kw} " in q:
                    score += max(1, (2 if len(kw) >= 5 else 1) + weight_bonus)
                elif kw in q_raw and len(kw) >= 6:
                    score += max(1, 1 + weight_bonus)
        if score > 0:
            scores[topic] = score

    if not scores:
        return []
    ranked = sorted(scores.items(), key=lambda item: item[1], reverse=True)
    # Remove greeting if a real farming topic also matched
    non_greeting = [t for t, _ in ranked if t != "greeting"]
    if non_greeting:
        return non_greeting[:2]
    return ["greeting"]


def _extract_context(context: dict):
    ctx = context if isinstance(context, dict) else {}
    soil = ctx.get("soilScanResult") if isinstance(ctx.get("soilScanResult"), dict) else None
    weather = ctx.get("liveWeather") if isinstance(ctx.get("liveWeather"), dict) else None
    season = ctx.get("agriculturalSeason") if isinstance(ctx.get("agriculturalSeason"), dict) else None
    lab = ctx.get("labSoilMeasurements") if isinstance(ctx.get("labSoilMeasurements"), dict) else None
    crops = ctx.get("top3RecommendedCrops") if isinstance(ctx.get("top3RecommendedCrops"), list) else []
    location = str(ctx.get("registeredLocation") or "").strip()
    if location.lower().startswith("not saved"):
        location = ""
    water = str(ctx.get("waterAvailability") or "").strip()
    if water.lower().startswith("not specified"):
        water = ""
    return {
        "soil": soil,
        "weather": weather,
        "season": season,
        "lab": lab,
        "crops": crops,
        "location": location,
        "water": water,
    }


def _soil_specific_tip(soil_name: str, q_lower: str) -> str:
    combined = f"{soil_name} {q_lower}".lower()
    if "black" in combined or "cotton" in combined or "నల్ల" in combined:
        return (
            "• **Black soil (Vertisol):** High moisture retention, swells when wet and cracks when dry. "
            "Avoid working it while overly wet; ensure drainage channels during heavy rain. "
            "Well suited for cotton, chilli, turmeric, pulses, sunflower, and maize."
        )
    if "red" in combined or "ఎర్ర" in combined:
        return (
            "• **Red soil:** Drains quickly and is often low in nitrogen, phosphorus, and organic matter. "
            "Add FYM/compost and green manure regularly, and split nitrogen applications. "
            "Well suited for groundnut, millets, pulses, red gram, maize, and chilli with irrigation."
        )
    if "sandy" in combined or "ఇసుక" in combined:
        return (
            "• **Sandy soil:** Very fast drainage and low nutrient holding. "
            "Irrigate lightly and frequently, mulch to conserve moisture, and build organic matter with compost. "
            "Apply fertilizers in smaller split doses to reduce leaching."
        )
    if "clay" in combined or "బంక" in combined:
        return (
            "• **Clay soil:** Holds water and nutrients strongly but drains slowly and compacts easily. "
            "Use raised beds or drainage furrows, add organic matter to improve aeration, and avoid heavy machinery when wet."
        )
    if "loam" in combined:
        return (
            "• **Loamy soil:** Balanced sand, silt, and clay with good aeration, drainage, and nutrient retention. "
            "Maintain it with annual organic compost and crop rotation."
        )
    if "silt" in combined or "alluvial" in combined:
        return (
            "• **Silty / Alluvial soil:** Fertile and moisture-retentive, ideal for paddy, sugarcane, maize, pulses, and vegetables. "
            "Protect against surface crusting and erosion using mulch and cover crops."
        )
    return ""


def _answer_soil(c: dict, q_lower: str, is_te: bool) -> str:
    soil = c["soil"]
    if is_te:
        lines = ["**నేల రకాలు & నేల ఆరోగ్య సలహాలు:**"]
        if soil:
            lines.append(
                f"• మీ సేవ్ చేసిన నేల: **{soil.get('soilType')}** "
                f"(నీటి నిలుపుదల: {soil.get('waterRetention', 'అందుబాటులో లేదు')}, డ్రైనేజీ: {soil.get('drainage', 'అందుబాటులో లేదు')})."
            )
        else:
            lines.append("• మీ నేల స్కాన్ ఫలితం ఇంకా అందుబాటులో లేదు. ఖచ్చితమైన సూచన కోసం Soil Scanner ఉపయోగించండి.")
        lines.extend([
            "• **భూసార పరీక్ష:** ప్రతి 2–3 సంవత్సరాలకు ఒకసారి ల్యాబ్‌లో N, P, K మరియు pH పరీక్ష చేయించుకోండి (Soil Health Card).",
            "• **సేంద్రియ కార్బన్ పెంచడానికి:** ఎకరానికి 3–5 టన్నుల కుళ్ళిన పశువుల ఎరువు (FYM) లేదా కంపోస్ట్ వేయండి; పచ్చి రొట్ట ఎరువులు (జనుము/జీలుగ) సాగు చేయండి.",
            "• **pH నిర్వహణ:** నేల ఆమ్లంగా (pH < 6.0) ఉంటే నిపుణుల సూచనతో సున్నం (lime), క్షారంగా (pH > 8.0) ఉంటే జిప్సం (gypsum) వాడండి.",
            "• **పంట మార్పిడి:** ప్రతి సీజన్‌లో పప్పుధాన్యాలను మార్పిడిగా వేస్తే నేలలోని నత్రజని సహజంగా పెరుగుతుంది.",
        ])
        return "\n".join(lines)

    lines = ["**Soil Types & Soil Health Guidance:**"]
    if soil:
        lines.append(
            f"• Your saved soil: **{soil.get('soilType')}** "
            f"(Water retention: {soil.get('waterRetention', 'unavailable')}, Drainage: {soil.get('drainage', 'unavailable')})."
        )
    else:
        lines.append("• No soil scan is saved yet. Run the **Soil Scanner** for soil-specific suggestions.")

    tip = _soil_specific_tip(soil.get("soilType", "") if soil else "", q_lower)
    if tip:
        lines.append(tip)

    if c["lab"]:
        lab = c["lab"]
        lines.append(
            f"• Your entered lab values: N={lab.get('N') or '—'}, P={lab.get('P') or '—'}, "
            f"K={lab.get('K') or '—'}, pH={lab.get('pH') or '—'}."
        )
    else:
        lines.append("• **Soil testing:** Lab NPK/pH values are not provided yet. Test soil every 2–3 years at a soil lab or KVK before finalizing fertilizer doses.")

    lines.extend([
        "• **Build organic matter:** Add well-decomposed FYM/compost and grow green manure crops (sunhemp or dhaincha) before sowing.",
        "• **pH balance:** Acidic soils (pH < 6.0) may need agricultural lime; alkaline/sodic soils (pH > 8.0) may need gypsum based on lab advice.",
        "• **Drainage & rotation:** Keep field drains clear and rotate cereals/cash crops with legumes to protect long-term soil health.",
    ])
    return "\n".join(lines)


def _answer_crop_selection(c: dict, q_lower: str, is_te: bool) -> str:
    crops = c["crops"]
    soil = c["soil"]
    season = c["season"]
    if is_te:
        lines = ["**పంట ఎంపిక సలహాలు:**"]
        if soil:
            lines.append(f"• నేల: **{soil.get('soilType')}**" + (f" | ప్రాంతం: {c['location']}" if c["location"] else ""))
        else:
            lines.append("• నేల స్కాన్ ఇంకా పూర్తి కాలేదు — ముందుగా మీ నేలను స్కాన్ చేయండి లేదా ఎంపిక చేయండి.")
        if season:
            lines.append(f"• ప్రస్తుత సాగు కాలం: **{season.get('season')}** ({season.get('sowingEn', '')})")
        if crops:
            lines.append("• మీ పొలం వివరాల ప్రకారం సూచించిన పంటలు:")
            for item in crops[:3]:
                lines.append(
                    f"  {item.get('rank')}. **{item.get('crop')}** — నీటి అవసరం: {item.get('waterRequirement', '—')}, "
                    f"కాలపరిమితి: {item.get('duration', '—')}."
                )
        else:
            lines.append(
                "• **సాధారణ సూచన:** ఖరీఫ్‌లో వరి, పత్తి, మొక్కజొన్న, మిర్చి, వేరుశనగ; రబీలో శనగ, మినుము, వేరుశనగ, సూర్యకాంతి; "
                "తక్కువ నీటి వనరులకు చిరుధాన్యాలు మరియు పప్పుధాన్యాలు అనుకూలం."
            )
        lines.append("• తుది ఎంపికకు ముందు ల్యాబ్ భూసార పరీక్ష మరియు స్థానిక KVK సలహా తీసుకోండి.")
        return "\n".join(lines)

    lines = ["**Crop Selection Guidance:**"]
    if soil:
        loc_part = f" | Location: {c['location']}" if c["location"] else ""
        lines.append(f"• Soil: **{soil.get('soilType')}**{loc_part}")
    else:
        lines.append("• Soil scan result is unavailable. Scan or select your soil in the **Soil Scanner** for ranked matches.")
    if season:
        lines.append(f"• Current season: **{season.get('season')}** — Sowing window: {season.get('sowingEn', 'check local calendar')}.")
    if c["water"]:
        lines.append(f"• Water availability: **{c['water']}**.")

    if crops:
        lines.append("• Top crops from your current farm profile:")
        for item in crops[:3]:
            raw_why = item.get("whySuitable") or ""
            if isinstance(raw_why, list):
                why = "; ".join(str(x).strip() for x in raw_why if str(x).strip())
            else:
                why = str(raw_why).strip()
            lines.append(
                f"  {item.get('rank')}. **{item.get('crop')}** — Soil: {item.get('soilCompatibility', '—')}, "
                f"Water: {item.get('waterRequirement', '—')}, Duration: {item.get('duration', '—')}."
                + (f" ({why})" if why else "")
            )
    else:
        lines.extend([
            "• **Kharif (Jun–Oct):** Paddy, cotton, maize, chilli, turmeric, soybean, groundnut, and red gram depending on rainfall and drainage.",
            "• **Rabi (Nov–Feb):** Chickpea, black/green gram, groundnut, wheat, mustard, and sunflower using residual or irrigated moisture.",
            "• **Summer / Zaid (Mar–Jun):** Short-duration green gram, sesame, watermelon, fodder, or vegetables with assured irrigation.",
            "• **Low-water option:** Millets (jowar, bajra, ragi) and pulses tolerate dry spells better than paddy or sugarcane.",
        ])
    lines.append("• Confirm variety selection with your local KVK or agriculture officer based on seed availability and disease tolerance.")
    return "\n".join(lines)


def _answer_fertilizer(c: dict, q_lower: str, is_te: bool) -> str:
    lab = c["lab"]
    if is_te:
        lines = ["**ఎరువులు & పోషకాల నిర్వహణ:**"]
        if lab:
            lines.append(
                f"• మీ ల్యాబ్ విలువలు: N={lab.get('N') or '—'}, P={lab.get('P') or '—'}, K={lab.get('K') or '—'}, pH={lab.get('pH') or '—'}."
            )
        else:
            lines.append("• ల్యాబ్ NPK/pH విలువలు నమోదు కాలేదు — కచ్చితమైన మోతాదు కోసం భూసార పరీక్ష తప్పనిసరి.")
        lines.extend([
            "• **సమతుల్య పోషకాలు (NPK):** నత్రజని (యూరియా) ఆకుల పెరుగుదలకు, భాస్వరం (DAP/SSP) వేర్లు & పుష్పాలకు, పొటాషియం (MOP) కాయ నాణ్యత & రోగనిరోధక శక్తికి అవసరం.",
            "• **విడతలవారీగా వేయండి:** భాస్వరం మరియు సగం పొటాష్ దుక్కిలో వేయండి; యూరియాను 2–3 విడతలుగా వేస్తే వృథా తగ్గుతుంది.",
            "• **సేంద్రియ & జీవ ఎరువులు:** FYM/వర్మీకంపోస్ట్, జింక్ లోపం ఉంటే జింక్ సల్ఫేట్, మరియు పప్పుధాన్యాలకు రైజోబియం విత్తన శుద్ధి ఉపయోగించండి.",
            "• **ముఖ్య సూచన:** ఎరువులు వేసే ముందు నేలలో తగినంత తేమ ఉండాలి; భారీ వర్షం సూచన ఉన్నప్పుడు యూరియా వేయవద్దు.",
        ])
        return "\n".join(lines)

    lines = ["**Fertilizers & Nutrient Management:**"]
    if lab:
        lines.append(
            f"• Your entered lab measurements: N={lab.get('N') or '—'}, P={lab.get('P') or '—'}, "
            f"K={lab.get('K') or '—'}, pH={lab.get('pH') or '—'}."
        )
    else:
        lines.append("• Lab NPK/pH values are unavailable. Exact fertilizer quantities must be based on a **soil test report** (do not guess doses).")
    lines.extend([
        "• **Core NPK roles:** **Nitrogen (Urea)** drives leaf/vegetative growth; **Phosphorus (DAP/SSP)** builds roots and flowering; **Potassium (MOP)** improves grain fill, quality, and stress tolerance.",
        "• **Split application:** Apply phosphorus as basal dose during land preparation, and split nitrogen into 2–3 top dressings at active growth stages to prevent leaching.",
        "• **Organic & bio-fertilizers:** Combine chemical fertilizers with FYM/vermicompost (INM), and use Rhizobium (pulses) or Azospirillum/PSB to boost uptake.",
        "• **Micronutrients & yellowing:** Older-leaf yellowing often indicates nitrogen deficiency; young-leaf yellowing may indicate iron or zinc deficiency. Confirm before foliar spraying.",
        "• **Timing tip:** Apply fertilizers into moist soil and avoid broadcasting urea right before heavy rainfall.",
    ])
    return "\n".join(lines)


def _answer_irrigation(c: dict, q_lower: str, is_te: bool) -> str:
    w = c["weather"]
    soil = c["soil"]
    if is_te:
        lines = ["**నీటి తడులు & నీటి నిర్వహణ:**"]
        if w:
            lines.append(
                f"• ప్రస్తుత వాతావరణం: **{w.get('temperatureC')}°C**, తేమ **{w.get('humidityPct')}%**, "
                f"రాబోయే 7 రోజుల వర్షం అంచనా **{w.get('next7DaysRainMm')} mm**."
            )
        else:
            lines.append("• లైవ్ వాతావరణ సమాచారం ప్రస్తుతం అందుబాటులో లేదు; నీరు పెట్టే ముందు నేల తేమను చెక్ చేయండి.")
        lines.extend([
            "• **సమర్థవంతమైన పద్ధతులు:** మిర్చి, పత్తి, కూరగాయలకు **డ్రిప్ (బిందు సేద్యం)**; వేరుశనగ, పప్పుధాన్యాలకు **స్ప్రింక్లర్** వాడితే 30–50% నీరు ఆదా అవుతుంది.",
            "• **వరిలో AWD:** నీరు నిరంతరం నిల్వ ఉంచకుండా, అవసరమైనప్పుడు మాత్రమే తడి పెట్టండి.",
            "• **కీలక దశలు:** మొలక, పూత, మరియు కాయ/గింజ గట్టే దశల్లో నీటి ఎద్దడి రాకుండా చూసుకోండి.",
            "• **తేమ నిల్వ:** కలుపు/గడ్డి మల్చింగ్ వాడితే ఎండకు ఆవిరి నష్టం తగ్గుతుంది. భారీ వర్షాల్లో మురుగునీటి కాలువలు తెరిచి ఉంచండి.",
        ])
        return "\n".join(lines)

    lines = ["**Irrigation & Water Management:**"]
    if w:
        rain7 = float(w.get("next7DaysRainMm") or 0)
        lines.append(
            f"• Live weather: **{w.get('temperatureC')}°C**, humidity **{w.get('humidityPct')}%**, "
            f"7-day forecast rain **{rain7} mm** ({w.get('condition', '')})."
        )
        if rain7 >= 20:
            lines.append("• Forecast shows significant rain — delay routine irrigation and clear field drainage channels to prevent root rot.")
        elif rain7 <= 2 and float(w.get("temperatureC") or 0) >= 34:
            lines.append("• Hot and dry conditions — irrigate in early morning or late evening to reduce evaporation loss.")
    else:
        lines.append("• Live weather is unavailable right now — check soil moisture 5–8 cm deep by hand before irrigating.")

    if soil:
        lines.append(f"• Soil water retention ({soil.get('soilType')}): **{soil.get('waterRetention', '—')}**; Drainage: **{soil.get('drainage', '—')}**.")

    lines.extend([
        "• **Efficient systems:** Use **drip irrigation** for chilli, cotton, turmeric, and vegetables, and **sprinklers** for groundnut and pulses to cut water use.",
        "• **Rice water saving:** Use Alternate Wetting and Drying (AWD) instead of continuous deep flooding.",
        "• **Critical stages:** Never skip water during germination, flowering, pod/grain filling, and boll development.",
        "• **Conservation:** Apply organic mulch to reduce evaporation and dig farm ponds/contour bunds for rainwater harvesting.",
    ])
    return "\n".join(lines)


def _answer_disease(c: dict, q_lower: str, is_te: bool) -> str:
    w = c["weather"]
    if is_te:
        lines = ["**పంట తెగుళ్లు, పురుగులు & నివారణ (IPM):**"]
        if w and float(w.get("humidityPct") or 0) >= 75:
            lines.append(f"• గాలిలో తేమ అధికంగా (**{w.get('humidityPct')}%**) ఉన్నందున శిలీంధ్ర తెగుళ్ల (leaf spot/blight) ప్రమాదం ఎక్కువ.")
        lines.extend([
            "• **నివారణ ముందు:** నాణ్యమైన, తెగులు తట్టుకునే విత్తనాలను ఎంచుకొని ట్రైకోడెర్మా/సూడోమోనాస్‌తో విత్తన శుద్ధి చేయండి.",
            "• **సహజ & IPM నియంత్రణ:** పసుపు/నీలి జిగురు అట్టలు (aphids/whitefly/thrips కోసం), లింగాకర్షక బుట్టలు, మరియు వేప నూనె (5 ml/లీటర్) వాడండి.",
            "• **పరిశుభ్రత:** తెగులు సోకిన ఆకులు/మొక్కలను వెంటనే తొలగించి నాశనం చేయండి; సరైన మొక్కల మధ్య దూరం పాటించండి.",
            "• **జాగ్రత్త:** రసాయన పురుగుమందులు వాడే ముందు స్థానిక KVK లేదా వ్యవసాయ అధికారిని సంప్రదించండి; గాలి/వర్షం సమయంలో పిచికారీ చేయవద్దు.",
        ])
        return "\n".join(lines)

    lines = ["**Plant Diseases, Pests & Prevention (IPM):**"]
    if w and float(w.get("humidityPct") or 0) >= 75:
        lines.append(
            f"• Current humidity is high (**{w.get('humidityPct')}%**), which increases fungal risk (leaf spot, blight, powdery mildew). Scout lower leaves regularly."
        )
    lines.extend([
        "• **Prevention first:** Use certified, disease-resistant seeds and perform **seed treatment** (e.g., *Trichoderma* or *Pseudomonas* for soil-borne fungi/wilts).",
        "• **Cultural control:** Maintain proper plant spacing for airflow, remove infected plant debris promptly, avoid over-irrigating, and rotate crops every season.",
        "• **Biological & trap methods (IPM):** Install yellow/blue sticky traps (whitefly, aphids, thrips), pheromone traps (stem borer, bollworm), and spray neem-oil solution early at low pest levels.",
        "• **Common symptoms:** Brown/black leaf spots or powdery coating suggest fungi; wilting despite moist soil suggests root rot/bacterial wilt; leaf curling/silvering often indicates sucking pests.",
        "• **Chemical safety:** Confirm the exact pest/disease with your local **KVK / agriculture officer** before applying any fungicide or pesticide, and avoid spraying in high wind or just before rain.",
    ])
    return "\n".join(lines)


def _answer_technique(c: dict, q_lower: str, is_te: bool) -> str:
    if is_te:
        return "\n".join([
            "**ఆధునిక & సుస్థిర వ్యవసాయ పద్ధతులు:**",
            "• **విత్తన శుద్ధి & నాణ్యమైన విత్తనాలు:** మొలక శాతం పెంచి, ప్రారంభ తెగుళ్లను తగ్గిస్తాయి.",
            "• **వరిలో SRI పద్ధతి:** లేత నారును దూరంగా నాటితే విత్తనాలు, నీరు తగ్గుతాయి మరియు పిలకలు ఎక్కువ వస్తాయి.",
            "• **అంతర పంట & పంట మార్పిడి:** పత్తి/కంది లేదా మొక్కజొన్న/పప్పుధాన్యాల అంతర పంట వల్ల రిస్క్ తగ్గి నేల సారం పెరుగుతుంది.",
            "• **కలుపు నిర్వహణ:** ప్రారంభ 30–45 రోజులు కలుపు లేకుండా ఉంచండి; మల్చింగ్ మరియు సమయానికి అంతరకృషి ఉపయోగపడుతుంది.",
            "• **కోత & నిల్వ:** సరైన తేమ వద్ద పంట కోసి, బాగా ఎండబెట్టి గాలి చొరబడని సంచుల్లో నిల్వ చేయండి.",
        ])

    return "\n".join([
        "**Effective Farming Techniques:**",
        "• **Land & seed prep:** Prepare a fine, well-levelled seedbed; use raised beds in heavy/clay soils and treat/prime seeds before sowing.",
        "• **SRI method (for rice):** Transplant young seedlings at wider spacing with alternate wetting/drying to save seed and water while encouraging stronger tillering.",
        "• **Intercropping & crop rotation:** Pair main crops with legumes (e.g., cotton + red gram, maize + pulses) to cut pest buildup, fix nitrogen, and spread risk.",
        "• **Weed & canopy care:** Keep the field weed-free during the critical first 30–45 days using mulching, inter-cultivation, or timely hand weeding.",
        "• **Minimum tillage & organic care:** Retain crop residues as mulch where possible to curb erosion and boost soil microbes.",
        "• **Harvest & storage:** Harvest at physiological maturity and dry grains thoroughly before bagging to avoid mold and storage pests.",
    ])


def _answer_weather(c: dict, q_lower: str, is_te: bool) -> str:
    w = c["weather"]
    season = c["season"]
    if is_te:
        lines = ["**వాతావరణ ఆధారిత వ్యవసాయ సలహాలు:**"]
        if w:
            lines.append(
                f"• మీ ప్రాంతం ({w.get('resolvedLocation', c['location'] or 'సేవ్ చేసిన స్థలం')}): "
                f"**{w.get('temperatureC')}°C**, తేమ **{w.get('humidityPct')}%**, "
                f"ప్రస్తుత స్థితి: {w.get('condition', '—')}, రాబోయే 7 రోజుల వర్షం: **{w.get('next7DaysRainMm')} mm**."
            )
            rain7 = float(w.get("next7DaysRainMm") or 0)
            temp = float(w.get("temperatureC") or 0)
            if rain7 >= 20:
                lines.append("• **వర్ష హెచ్చరిక:** పిచికారీ & యూరియా వేయడం వాయిదా వేయండి; పొలంలో మురుగునీటి కాలువలు క్లియర్ చేయండి.")
            elif temp >= 35:
                lines.append("• **వేడి హెచ్చరిక:** ఉదయం లేదా సాయంత్రం మాత్రమే నీటి తడులు పెట్టండి; మల్చింగ్ ద్వారా వేర్లను రక్షించండి.")
            else:
                lines.append("• సాధారణ వ్యవసాయ పనులు మరియు పంట పరిశీలనకు అనుకూలమైన వాతావరణం.")
        else:
            lines.append("• లైవ్ వాతావరణ డేటా ప్రస్తుతం అందుబాటులో లేదు — Weather పేజీని తెరిచి రిఫ్రెష్ చేయండి.")
        if season:
            lines.append(f"• ప్రస్తుత కాలం: **{season.get('season')}** ({season.get('sowingEn', '')}).")
        lines.append("• గాలి వేగం ఎక్కువగా ఉన్నప్పుడు లేదా వర్షం పడే ముందు మందుల పిచికారీ చేయవద్దు.")
        return "\n".join(lines)

    lines = ["**Weather-Related Farming Advice:**"]
    if w:
        rain7 = float(w.get("next7DaysRainMm") or 0)
        temp = float(w.get("temperatureC") or 0)
        hum = float(w.get("humidityPct") or 0)
        lines.append(
            f"• Live weather ({w.get('resolvedLocation', c['location'] or 'your location')}): "
            f"**{temp:g}°C**, humidity **{hum:g}%**, condition **{w.get('condition', '—')}**, "
            f"7-day rain forecast **{rain7:g} mm**."
        )
        if rain7 >= 25:
            lines.append("• **Heavy rain action:** Postpone spraying and top-dressing urea; clear drainage outlets and harvest mature crops early if safe.")
        elif rain7 >= 5:
            lines.append("• **Light/moderate rain:** Hold off on routine irrigation and avoid spraying immediately before rainfall.")
        if temp >= 35:
            lines.append("• **Heat advice:** Irrigate during early morning/evening, maintain mulch, and watch for wilting in young seedlings.")
        if hum >= 75:
            lines.append("• **High humidity:** Monitor crops closely for fungal leaf spots, blight, and mildew.")
    else:
        lines.append("• Live weather data is currently unavailable — open the **Weather** tab to refresh your location's forecast.")
        lines.extend([
            "• **Rainy periods:** Ensure drainage, pause urea broadcasting, and avoid spraying before rain.",
            "• **Hot/dry spells:** Water early morning or evening and apply mulch to retain soil moisture.",
            "• **High wind:** Do not spray pesticides/herbicides during gusty weather to prevent drift.",
        ])
    if season:
        lines.append(f"• Season note: **{season.get('season')}** — {season.get('noteEn', '')}")
    return "\n".join(lines)


def _answer_profit(c: dict, q_lower: str, is_te: bool) -> str:
    crops = c["crops"]
    if is_te:
        lines = ["**సాగు ఖర్చు, దిగుబడి & లాభం అంచనా:**"]
        if not crops:
            lines.append("• ఖర్చు/దిగుబడి వివరాలు ప్రస్తుతం అందుబాటులో లేవు. ముందుగా Soil Scanner లో నేలను స్కాన్ చేసి Crop Recommendation పేజీలో మీ ఖర్చు వివరాలు నమోదు చేయండి.")
        else:
            for item in crops[:3]:
                price = item.get("mandiPricePerQuintalINR")
                cost = item.get("farmerEnteredCostPerAcreINR")
                yld = item.get("farmerEnteredYieldPerAcre")
                net = item.get("estimatedNetProfitPerAcreINR")
                price_txt = f"₹{price}/క్వింటాల్ ({item.get('mandiPriceSource')})" if price is not None else "మండి ధర అందుబాటులో లేదు"
                cost_txt = f"₹{cost}/ఎకరా" if cost is not None else "నమోదు కాలేదు"
                yld_txt = f"{yld} {item.get('yieldUnit', '')}/ఎకరా" if yld is not None else "నమోదు కాలేదు"
                net_txt = f"₹{net}/ఎకరా" if net is not None else "అందుబాటులో లేదు"
                lines.append(f"• **{item.get('crop')}:** ధర: {price_txt} | ఖర్చు: {cost_txt} | దిగుబడి: {yld_txt} | అంచనా నికర లాభం: {net_txt}")
        lines.append("• గమనిక: ఖచ్చితమైన మండి ధర లేదా లాభానికి ఎటువంటి హామీ లేదు; అంచనాలు వాస్తవ మార్కెట్ పరిస్థితులపై మారుతాయి.")
        return "\n".join(lines)

    lines = ["**Cost, Yield & Profit Summary:**"]
    if not crops:
        lines.append("• Cost, yield, and mandi price details are unavailable because no crop recommendations are active yet. Scan or select your soil first.")
    else:
        for item in crops[:3]:
            price = item.get("mandiPricePerQuintalINR")
            cost = item.get("farmerEnteredCostPerAcreINR")
            yld = item.get("farmerEnteredYieldPerAcre")
            net = item.get("estimatedNetProfitPerAcreINR")
            price_txt = f"₹{price}/q ({item.get('mandiPriceSource')})" if price is not None else "mandi price unavailable"
            cost_txt = f"₹{cost}/acre" if cost is not None else "not entered"
            yld_txt = f"{yld} {item.get('yieldUnit', '')}/acre" if yld is not None else "not entered"
            net_txt = f"₹{net}/acre" if net is not None else "unavailable (enter cost, yield & price)"
            lines.append(f"• **{item.get('crop')}:** Price: {price_txt} | Cost: {cost_txt} | Yield: {yld_txt} | Est. Net Profit: {net_txt}")
    lines.append("• Note: No prices or yields are fabricated. Exact market prices and profits are never guaranteed; verify with your local mandi/Agmarknet.")
    return "\n".join(lines)


def _answer_greeting_or_default(c: dict, is_te: bool, matched_greeting: bool) -> str:
    if is_te:
        intro = (
            "నమస్కారం! నేను Scan2Farm AI వ్యవసాయ సహాయకుడిని (ప్రస్తుతం **రూల్-బేస్డ్ ఫాల్‌బ్యాక్ మోడ్**‌లో పనిచేస్తున్నాను — లైవ్ Gemini AI కోసం `backend/.env` లో `GEMINI_API_KEY` చేర్చండి)."
            if matched_greeting
            else "ఈ ప్రశ్నకు సంబంధించిన పూర్తి వివరాలు నా ప్రాథమిక మార్గదర్శకంలో లేవు, కానీ నేను ఈ క్రింది అంశాలపై సహాయం చేయగలను:"
        )
        return "\n".join([
            intro,
            "• **నేల రకాలు & ఆరోగ్యం** (నల్ల/ఎర్ర/ఇసుక/బంకమట్టి నేలలు, pH, భూసార పరీక్ష)",
            "• **పంట ఎంపిక** (ఖరీఫ్, రబీ, మీ నేలకు అనుకూల పంటలు)",
            "• **ఎరువులు & పోషకాలు** (NPK, యూరియా, DAP, సేంద్రియ ఎరువులు)",
            "• **నీటి తడులు & నిర్వహణ** (డ్రిప్, స్ప్రింక్లర్, మల్చింగ్)",
            "• **తెగుళ్లు & నివారణ** (ఫంగల్, పురుగులు, వేప నూనె, IPM)",
            "• **వ్యవసాయ పద్ధతులు & వాతావరణ సలహాలు** (SRI, పంట మార్పిడి, వర్షం/ఎండ సూచనలు)",
        ])

    intro = (
        "Hello! I am the Scan2Farm AI Farming Assistant (currently running in **rule-based fallback mode** — add `GEMINI_API_KEY` in `backend/.env` to enable live Gemini AI)."
        if matched_greeting
        else "I couldn't match a specific topic from your question in offline fallback mode, so try asking directly about one of these topics:"
    )
    return "\n".join([
        intro,
        "• **Soil types & soil health** (black, red, sandy, clay, loamy soils, pH, soil testing)",
        "• **Crop selection** (best crops for your soil, Kharif/Rabi/Summer seasons)",
        "• **Fertilizers & nutrients** (NPK, urea, DAP, MOP, organic manure, deficiencies)",
        "• **Irrigation & water management** (drip, sprinkler, AWD, mulching, drainage)",
        "• **Plant diseases & prevention** (leaf spot, wilt, aphids, whitefly, neem oil, IPM)",
        "• **Farming techniques** (SRI, intercropping, crop rotation, seed treatment, weeding)",
        "• **Weather-related farming advice** (rain, heatwave, humidity, spraying precautions)",
    ])


TOPIC_HANDLERS = {
    "soil": _answer_soil,
    "crop_selection": _answer_crop_selection,
    "fertilizer": _answer_fertilizer,
    "irrigation": _answer_irrigation,
    "disease": _answer_disease,
    "technique": _answer_technique,
    "weather": _answer_weather,
    "profit": _answer_profit,
}


def generate_fallback_reply(message: str, lang: str = "en", context: dict = None) -> dict:
    """Return a structured rule-based farming answer with matched topic metadata."""
    resolved_lang = _detect_lang(message, lang)
    is_te = resolved_lang == "te"
    q_lower = str(message or "").lower()
    extracted = _extract_context(context)
    topics = _match_topics(message)

    if not topics:
        reply = _answer_greeting_or_default(extracted, is_te, matched_greeting=False)
        return {"reply": reply, "lang": resolved_lang, "topics": ["general"]}

    if topics == ["greeting"]:
        reply = _answer_greeting_or_default(extracted, is_te, matched_greeting=True)
        return {"reply": reply, "lang": resolved_lang, "topics": ["greeting"]}

    sections = []
    for topic in topics:
        handler = TOPIC_HANDLERS.get(topic)
        if handler:
            sections.append(handler(extracted, q_lower, is_te))

    reply = "\n\n".join(sections) if sections else _answer_greeting_or_default(extracted, is_te, matched_greeting=False)
    return {"reply": reply, "lang": resolved_lang, "topics": topics}
