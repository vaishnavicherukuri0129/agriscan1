"""
Scan2Farm AI - Live Weather, Mandi Price & AI Farming Assistant Routes

Registered as a Flask Blueprint inside backend/app.py so all existing Soil
Scanner endpoints (/detect, /predict, and model loaders) remain 100% untouched.

Environment variables (NEVER hardcode keys or commit .env):
  - OPENWEATHER_API_KEY   (optional; if unset, uses keyless Open-Meteo API)
  - DATA_GOV_IN_API_KEY   (optional; Agmarknet mandi price API from data.gov.in)
  - GEMINI_API_KEY        (optional; Google Gemini API for AI Farming Assistant)
  - GEMINI_MODEL          (optional; default: gemini-flash-latest)
  - OPENAI_API_KEY        (optional; OpenAI API fallback for AI Farming Assistant)
  - OPENAI_MODEL          (optional; default: gpt-4o-mini)

Never fabricates weather values, mandi prices, or AI replies.
When no AI API key is configured (or an AI call fails), /api/assistant uses the
honest rule-based fallback in backend/assistant_fallback.py and reports
aiConnected=false and provider="fallback".
"""

import datetime
import hashlib
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from flask import Blueprint, jsonify, request

try:
    from assistant_fallback import generate_fallback_reply
except ImportError:
    from backend.assistant_fallback import generate_fallback_reply

agri_bp = Blueprint("agri_routes", __name__)

# Lightweight in-memory TTL cache to keep repeated questions fast & avoid unnecessary API calls
_ASSISTANT_CACHE = {}
_ASSISTANT_CACHE_TTL_SEC = 300
_ASSISTANT_CACHE_MAX_ITEMS = 100


# Minimal .env loader (no extra dependency required)
def _load_dotenv_if_present():
    env_path = Path(__file__).resolve().parent / ".env"
    if not env_path.exists():
        return
    try:
        for line in env_path.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            key, val = stripped.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except Exception:
        pass


_load_dotenv_if_present()


def _http_get_json(url: str, timeout: int = 12, headers=None):
    req = urllib.request.Request(url, headers=headers or {"User-Agent": "Scan2FarmAI/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _http_post_json(url: str, payload: dict, timeout: int = 25, headers=None):
    data = json.dumps(payload).encode("utf-8")
    req_headers = {"Content-Type": "application/json", "User-Agent": "Scan2FarmAI/1.0"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=data, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _wmo_condition(code: int):
    c = int(code or 0)
    if c == 0:
        return ("Clear Sky", "స్పష్టమైన ఆకాశం", "sun")
    if c == 1:
        return ("Mainly Clear", "ఎక్కువగా స్పష్టంగా", "sun")
    if c == 2:
        return ("Partly Cloudy", "పాక్షికంగా మేఘావృతం", "cloud")
    if c == 3:
        return ("Overcast", "దట్టమైన మేఘాలు", "cloud")
    if c in (45, 48):
        return ("Fog / Mist", "పొగమంచు", "cloud")
    if 51 <= c <= 57:
        return ("Drizzle", "చిరుజల్లులు", "cloudRain")
    if 61 <= c <= 67:
        return ("Rain", "వర్షం", "cloudRain")
    if 71 <= c <= 77:
        return ("Snow / Sleet", "మంచు", "cloud")
    if 80 <= c <= 82:
        return ("Rain Showers", "వర్షపు జల్లులు", "cloudRain")
    if 95 <= c <= 99:
        return ("Thunderstorm", "ఉరుములతో కూడిన వర్షం", "cloudRain")
    return ("Variable Weather", "మారుతున్న వాతావరణం", "cloud")


def _geocode_open_meteo(location_text: str):
    parts = [p.strip() for p in location_text.replace("|", ",").split(",") if p.strip()]
    candidates = []
    if parts:
        candidates.append(parts[0])
    if len(parts) >= 2:
        candidates.append(parts[1])
    if location_text.strip():
        candidates.append(location_text.strip())

    q_lower = location_text.lower()
    seen = set()
    for cand in candidates:
        key = cand.lower()
        if not cand or key in seen:
            continue
        seen.add(key)
        params = urllib.parse.urlencode({
            "name": cand,
            "count": 5,
            "language": "en",
            "format": "json",
            "countryCode": "IN",
        })
        data = _http_get_json(f"https://geocoding-api.open-meteo.com/v1/search?{params}")
        results = data.get("results") or []
        if results:
            chosen = results[0]
            for r in results:
                a1 = str(r.get("admin1") or "").lower()
                a2 = str(r.get("admin2") or "").lower()
                if (a1 and a1 in q_lower) or (a2 and a2 in q_lower):
                    chosen = r
                    break
            resolved = ", ".join([x for x in [chosen.get("name"), chosen.get("admin2"), chosen.get("admin1")] if x])
            return float(chosen["latitude"]), float(chosen["longitude"]), resolved
    return None


@agri_bp.get("/api/weather")
def api_weather():
    location_text = (request.args.get("location") or "").strip()
    if not location_text:
        return jsonify({
            "available": False,
            "error": "No saved farmer location provided. Update your location in My Profile.",
        }), 400

    try:
        geo = _geocode_open_meteo(location_text)
        if not geo:
            return jsonify({
                "available": False,
                "error": f"Location '{location_text}' could not be geocoded. Please check the village/district spelling in My Profile.",
            }), 404

        lat, lon, resolved_name = geo
        ow_key = os.environ.get("OPENWEATHER_API_KEY", "").strip()

        if ow_key:
            # Optional OpenWeatherMap 5-day/3-hour forecast + current
            cur_url = (
                "https://api.openweathermap.org/data/2.5/weather?"
                + urllib.parse.urlencode({"lat": lat, "lon": lon, "appid": ow_key, "units": "metric"})
            )
            fc_url = (
                "https://api.openweathermap.org/data/2.5/forecast?"
                + urllib.parse.urlencode({"lat": lat, "lon": lon, "appid": ow_key, "units": "metric"})
            )
            cur = _http_get_json(cur_url)
            fc = _http_get_json(fc_url)

            by_day = {}
            for item in fc.get("list") or []:
                dt_txt = str(item.get("dt_txt") or "")
                day = dt_txt.split(" ")[0]
                if not day:
                    continue
                slot = by_day.setdefault(day, {"temps": [], "rain": 0.0, "cond": "", "probs": []})
                slot["temps"].append(float((item.get("main") or {}).get("temp", 0)))
                slot["rain"] += float((item.get("rain") or {}).get("3h", 0))
                if not slot["cond"]:
                    w_list = item.get("weather") or [{}]
                    slot["cond"] = w_list[0].get("description", "Clear")
                slot["probs"].append(float(item.get("pop", 0)) * 100)

            forecast = []
            for day in sorted(by_day.keys())[:7]:
                s = by_day[day]
                c_txt = s["cond"].title()
                icon = "cloudRain" if s["rain"] >= 1 else ("cloud" if "cloud" in c_txt.lower() else "sun")
                forecast.append({
                    "date": day,
                    "tempMax": round(max(s["temps"])),
                    "tempMin": round(min(s["temps"])),
                    "rainfallMm": round(s["rain"], 1),
                    "rainProb": round(max(s["probs"])) if s["probs"] else None,
                    "conditionEn": c_txt,
                    "conditionTe": c_txt,
                    "icon": icon,
                })

            w_cur = (cur.get("weather") or [{}])[0]
            rain_1h = float((cur.get("rain") or {}).get("1h", 0))
            cond_en = str(w_cur.get("description") or "Clear").title()
            icon = "cloudRain" if rain_1h > 0 or "rain" in cond_en.lower() else ("cloud" if "cloud" in cond_en.lower() else "sun")

            return jsonify({
                "available": True,
                "source": "openweather",
                "sourceLabelEn": "Live Weather — OpenWeatherMap",
                "sourceLabelTe": "లైవ్ వాతావరణం — OpenWeatherMap",
                "resolvedName": resolved_name,
                "temp": round(float((cur.get("main") or {}).get("temp"))),
                "humidity": round(float((cur.get("main") or {}).get("humidity", 0))),
                "rainfallMm": round(rain_1h, 1),
                "weeklyRainMm": round(sum(d["rainfallMm"] for d in forecast), 1),
                "windKmh": round(float((cur.get("wind") or {}).get("speed", 0)) * 3.6),
                "conditionEn": cond_en,
                "conditionTe": cond_en,
                "icon": icon,
                "forecast": forecast,
                "fetchedAt": datetime.datetime.now().strftime("%b %d, %I:%M %p"),
            })

        # Default keyless Open-Meteo API
        om_url = (
            "https://api.open-meteo.com/v1/forecast?"
            + urllib.parse.urlencode({
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
                "forecast_days": 7,
                "timezone": "Asia/Kolkata",
            })
        )
        data = _http_get_json(om_url)
        cur = data.get("current") or {}
        if cur.get("temperature_2m") is None:
            return jsonify({"available": False, "error": "Weather API returned incomplete current data."}), 502

        cond_en, cond_te, icon = _wmo_condition(cur.get("weather_code", 0))
        daily = data.get("daily") or {}
        times = daily.get("time") or []
        forecast = []
        for i, d_str in enumerate(times):
            dc_en, dc_te, dc_icon = _wmo_condition((daily.get("weather_code") or [0] * len(times))[i])
            probs = daily.get("precipitation_probability_max") or []
            rain_prob = round(float(probs[i])) if i < len(probs) and probs[i] is not None else None
            forecast.append({
                "date": d_str,
                "tempMax": round(float((daily.get("temperature_2m_max") or [0] * len(times))[i])),
                "tempMin": round(float((daily.get("temperature_2m_min") or [0] * len(times))[i])),
                "rainfallMm": round(float((daily.get("precipitation_sum") or [0] * len(times))[i]), 1),
                "rainProb": rain_prob,
                "conditionEn": dc_en,
                "conditionTe": dc_te,
                "icon": dc_icon,
            })

        return jsonify({
            "available": True,
            "source": "open-meteo",
            "sourceLabelEn": "Live Weather — Open-Meteo",
            "sourceLabelTe": "లైవ్ వాతావరణం — Open-Meteo",
            "resolvedName": resolved_name,
            "temp": round(float(cur["temperature_2m"])),
            "humidity": round(float(cur.get("relative_humidity_2m") or 0)),
            "rainfallMm": round(float(cur.get("precipitation") or 0), 1),
            "weeklyRainMm": round(sum(d["rainfallMm"] for d in forecast), 1),
            "windKmh": round(float(cur.get("wind_speed_10m") or 0)),
            "conditionEn": cond_en,
            "conditionTe": cond_te,
            "icon": icon,
            "forecast": forecast,
            "fetchedAt": datetime.datetime.now().strftime("%b %d, %I:%M %p"),
        })
    except urllib.error.HTTPError as exc:
        return jsonify({"available": False, "error": f"Weather API HTTP error {exc.code}."}), 502
    except Exception as exc:
        return jsonify({"available": False, "error": f"Unable to fetch live weather: {exc}"}), 502


@agri_bp.get("/api/mandi")
def api_mandi():
    api_key = os.environ.get("DATA_GOV_IN_API_KEY", "").strip()
    if not api_key:
        return jsonify({
            "available": False,
            "status": "not_configured",
            "reason": "Live mandi price API is not configured (set DATA_GOV_IN_API_KEY in backend/.env from data.gov.in / Agmarknet). No prices are fabricated.",
        }), 503

    crop = (request.args.get("crop") or "").strip()
    state = (request.args.get("state") or "").strip()
    district = (request.args.get("district") or "").strip()
    if not crop:
        return jsonify({"available": False, "reason": "Missing 'crop' parameter."}), 400

    # Agmarknet daily market prices dataset on data.gov.in
    resource_id = "9ef84268-d588-465a-a308-a864a43d0070"
    attempts = []
    if state and district:
        attempts.append({"filters[state]": state, "filters[district]": district, "filters[commodity]": crop})
    if state:
        attempts.append({"filters[state]": state, "filters[commodity]": crop})
    attempts.append({"filters[commodity]": crop})

    try:
        for filt in attempts:
            params = {"api-key": api_key, "format": "json", "limit": 5}
            params.update(filt)
            url = f"https://api.data.gov.in/resource/{resource_id}?{urllib.parse.urlencode(params)}"
            data = _http_get_json(url, timeout=12)
            records = data.get("records") or []
            if records:
                rec = records[0]
                modal = float(rec.get("modal_price") or 0)
                if modal > 0:
                    return jsonify({
                        "available": True,
                        "source": "Agmarknet (data.gov.in)",
                        "commodity": rec.get("commodity") or crop,
                        "market": rec.get("market") or "",
                        "district": rec.get("district") or district,
                        "state": rec.get("state") or state,
                        "date": rec.get("arrival_date") or "",
                        "minPrice": float(rec.get("min_price") or modal),
                        "maxPrice": float(rec.get("max_price") or modal),
                        "modalPrice": modal,
                        "unit": "₹/quintal",
                    })
        return jsonify({
            "available": False,
            "status": "no_records",
            "reason": f"No recent Agmarknet mandi price records found for '{crop}'" + (f" in {state}." if state else "."),
        }), 404
    except urllib.error.HTTPError as exc:
        return jsonify({"available": False, "reason": f"Agmarknet API HTTP error {exc.code}."}), 502
    except Exception as exc:
        return jsonify({"available": False, "reason": f"Unable to fetch mandi price: {exc}"}), 502


def _build_assistant_system_prompt(lang: str, context: dict) -> str:
    ctx_json = json.dumps(context or {}, ensure_ascii=False, indent=2)
    lang_rule = (
        "Respond strictly in clear, simple, natural Telugu (తెలుగు) that farmers can easily understand. "
        "Do not mix random English sentences; keep only necessary units/numbers or crop names clear."
        if lang == "te"
        else "Respond in clear, simple, practical English tailored for farmers."
    )
    return (
        "You are Scan2Farm AI Farming Assistant helping farmers in India (especially Andhra Pradesh).\n"
        f"LANGUAGE REQUIREMENT: {lang_rule}\n"
        "Also, if the farmer writes their latest question in Telugu, reply in Telugu; if in English, reply in English.\n\n"
        "STRICT HONESTY RULES:\n"
        "1. Ground every recommendation in the LIVE FARM CONTEXT provided below.\n"
        "2. If any value is missing or marked unavailable (e.g., soil scan not done, live weather unavailable, "
        "lab NPK missing, mandi price or cultivation cost unavailable), explicitly state that it is unavailable — "
        "NEVER invent market prices, yields, costs, soil nutrients, or weather numbers.\n"
        "3. Never guarantee crop profit or exact yield. Remind farmers that estimates are approximate and "
        "laboratory soil testing / local KVK advice should confirm field decisions.\n"
        "4. Answer clearly and concisely using short bullet points where helpful.\n\n"
        f"LIVE FARM CONTEXT:\n{ctx_json}"
    )


def get_assistant_config() -> dict:
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
    if gemini_key:
        return {
            "aiConfigured": True,
            "provider": "gemini",
            "model": os.environ.get("GEMINI_MODEL", "gemini-flash-latest").strip() or "gemini-flash-latest",
            "mode": "ai",
        }
    if openai_key:
        return {
            "aiConfigured": True,
            "provider": "openai",
            "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini",
            "mode": "ai",
        }
    return {
        "aiConfigured": False,
        "provider": "fallback",
        "model": "rule-based-farming-guide",
        "mode": "fallback",
    }


def _cache_key(message: str, lang: str, context: dict, history: list, provider: str, model: str) -> str:
    # Only cache standalone/fresh or identical-history requests to keep answers contextually accurate
    payload = json.dumps(
        {
            "m": " ".join(message.lower().split()),
            "l": lang,
            "c": context or {},
            "h": [{"r": h.get("role"), "t": str(h.get("text") or "").strip()} for h in history[-4:]],
            "p": provider,
            "md": model,
        },
        sort_keys=True,
        ensure_ascii=False,
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _cache_get(key: str):
    entry = _ASSISTANT_CACHE.get(key)
    if not entry:
        return None
    ts, value = entry
    if time.monotonic() - ts > _ASSISTANT_CACHE_TTL_SEC:
        _ASSISTANT_CACHE.pop(key, None)
        return None
    return value


def _cache_set(key: str, value: dict):
    if len(_ASSISTANT_CACHE) >= _ASSISTANT_CACHE_MAX_ITEMS:
        oldest_key = min(_ASSISTANT_CACHE, key=lambda k: _ASSISTANT_CACHE[k][0])
        _ASSISTANT_CACHE.pop(oldest_key, None)
    _ASSISTANT_CACHE[key] = (time.monotonic(), value)


@agri_bp.get("/api/assistant/status")
def api_assistant_status():
    cfg = get_assistant_config()
    return jsonify({
        "available": True,
        "aiConfigured": cfg["aiConfigured"],
        "aiConnected": cfg["aiConfigured"],
        "provider": cfg["provider"],
        "model": cfg["model"],
        "mode": cfg["mode"],
        "fallbackAvailable": True,
    })


@agri_bp.post("/api/assistant")
def api_assistant():
    body = request.get_json(silent=True)
    if body is None or not isinstance(body, dict):
        return jsonify({"available": False, "error": "Invalid JSON request body."}), 400

    message = str(body.get("message") or "").strip()
    has_telugu = any("\u0C00" <= ch <= "\u0C7F" for ch in message)
    lang = "te" if (has_telugu or str(body.get("lang") or "en").lower().startswith("te")) else "en"
    context = body.get("context") if isinstance(body.get("context"), dict) else {}
    history = body.get("history") if isinstance(body.get("history"), list) else []

    if not message:
        return jsonify({"available": False, "error": "Please enter a farming question."}), 400

    if len(message) > 2000:
        return jsonify({"available": False, "error": "Question is too long. Please keep it under 2000 characters."}), 400

    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()

    # No API key configured -> immediate rule-based fallback (honestly labeled)
    if not gemini_key and not openai_key:
        fb = generate_fallback_reply(message, lang=lang, context=context)
        return jsonify({
            "available": True,
            "reply": fb["reply"],
            "lang": fb["lang"],
            "provider": "fallback",
            "model": "rule-based-farming-guide",
            "aiConnected": False,
            "fallbackUsed": True,
            "fallbackReason": "GEMINI_API_KEY is not configured in backend/.env. Using rule-based farming guidance.",
            "topics": fb["topics"],
        })

    cfg = get_assistant_config()
    ck = _cache_key(message, lang, context, history, cfg["provider"], cfg["model"])
    cached = _cache_get(ck)
    if cached:
        return jsonify({**cached, "cached": True})

    sys_prompt = _build_assistant_system_prompt(lang, context)
    fallback_reason = None

    try:
        if gemini_key:
            model = cfg["model"]
            contents = []
            for h in history[-8:]:
                role = "model" if h.get("role") == "assistant" else "user"
                txt = str(h.get("text") or "").strip()
                if txt:
                    contents.append({"role": role, "parts": [{"text": txt}]})
            contents.append({"role": "user", "parts": [{"text": message}]})

            url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(gemini_key)}"
            resp_json = _http_post_json(
                url,
                {
                    "system_instruction": {"parts": [{"text": sys_prompt}]},
                    "contents": contents,
                    "generationConfig": {"temperature": 0.4, "maxOutputTokens": 700},
                },
                timeout=15,
            )
            cands = resp_json.get("candidates") or []
            parts = ((cands[0].get("content") or {}).get("parts") or []) if cands else []
            reply = "".join(str(p.get("text") or "") for p in parts).strip()
            if not reply:
                raise RuntimeError("Gemini API returned an empty response.")
            result = {
                "available": True,
                "reply": reply,
                "lang": lang,
                "provider": "gemini",
                "model": model,
                "aiConnected": True,
                "fallbackUsed": False,
                "cached": False,
            }
            _cache_set(ck, result)
            return jsonify(result)

        # OpenAI fallback when only OPENAI_API_KEY is configured
        model = cfg["model"]
        messages = [{"role": "system", "content": sys_prompt}]
        for h in history[-8:]:
            role = "assistant" if h.get("role") == "assistant" else "user"
            txt = str(h.get("text") or "").strip()
            if txt:
                messages.append({"role": role, "content": txt})
        messages.append({"role": "user", "content": message})

        resp_json = _http_post_json(
            "https://api.openai.com/v1/chat/completions",
            {"model": model, "messages": messages, "temperature": 0.4, "max_tokens": 700},
            timeout=15,
            headers={"Authorization": f"Bearer {openai_key}"},
        )
        choices = resp_json.get("choices") or []
        reply = str(((choices[0].get("message") or {}).get("content")) or "").strip() if choices else ""
        if not reply:
            raise RuntimeError("OpenAI API returned an empty response.")
        result = {
            "available": True,
            "reply": reply,
            "lang": lang,
            "provider": "openai",
            "model": model,
            "aiConnected": True,
            "fallbackUsed": False,
            "cached": False,
        }
        _cache_set(ck, result)
        return jsonify(result)
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            detail = exc.read().decode("utf-8", errors="ignore")[:180].strip()
        except Exception:
            pass
        fallback_reason = f"Live AI API returned HTTP {exc.code}. Showing rule-based farming guidance instead."
        if exc.code in (401, 403):
            fallback_reason = f"Live AI API rejected the API key (HTTP {exc.code}). Showing rule-based farming guidance instead."
        elif exc.code == 429:
            fallback_reason = "Live AI API quota/rate limit reached (HTTP 429). Showing rule-based farming guidance instead."
        elif detail:
            print(f"[assistant] AI HTTP {exc.code}: {detail}")
    except Exception as exc:
        print(f"[assistant] AI request failed: {exc}")
        fallback_reason = "Live AI API is temporarily unreachable. Showing rule-based farming guidance instead."

    fb = generate_fallback_reply(message, lang=lang, context=context)
    return jsonify({
        "available": True,
        "reply": fb["reply"],
        "lang": fb["lang"],
        "provider": "fallback",
        "model": "rule-based-farming-guide",
        "aiConnected": False,
        "fallbackUsed": True,
        "fallbackReason": fallback_reason,
        "topics": fb["topics"],
    })
