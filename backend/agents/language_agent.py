"""Language & Localization Agent.

Supports 10 languages:
  English (en), Hindi (hi), Hinglish (hinglish), Bengali (bn), Marathi (mr),
  Tamil (ta), Telugu (te), Gujarati (gu), Kannada (kn), Punjabi (pa).
Provides deterministic translations, voice locale codes, and multilingual wrappers
for AI responses so Demo Mode works fully offline without paid translation APIs.
"""
from __future__ import annotations

from typing import Dict, List

SUPPORTED_LANGUAGES: List[Dict[str, str]] = [
    {"code": "en", "name": "English", "native_name": "English", "speech_locale": "en-IN"},
    {"code": "hi", "name": "Hindi", "native_name": "हिन्दी", "speech_locale": "hi-IN"},
    {"code": "hinglish", "name": "Hinglish", "native_name": "Hinglish", "speech_locale": "en-IN"},
    {"code": "bn", "name": "Bengali", "native_name": "বাংলা", "speech_locale": "bn-IN"},
    {"code": "mr", "name": "Marathi", "native_name": "मराठी", "speech_locale": "mr-IN"},
    {"code": "ta", "name": "Tamil", "native_name": "தமிழ்", "speech_locale": "ta-IN"},
    {"code": "te", "name": "Telugu", "native_name": "తెలుగు", "speech_locale": "te-IN"},
    {"code": "gu", "name": "Gujarati", "native_name": "ગુજરાતી", "speech_locale": "gu-IN"},
    {"code": "kn", "name": "Kannada", "native_name": "ಕನ್ನಡ", "speech_locale": "kn-IN"},
    {"code": "pa", "name": "Punjabi", "native_name": "ਪੰਜਾਬੀ", "speech_locale": "pa-IN"},
]

LANGUAGE_MAP = {l["code"]: l for l in SUPPORTED_LANGUAGES}

# Localized common healthcare phrases & disclaimers
PHRASES: Dict[str, Dict[str, str]] = {
    "disclaimer": {
        "en": "RuralCare AI is a prototype decision-support and referral coordination system. It does not provide medical diagnosis or replace qualified healthcare professionals. Facility, transport, and availability information shown in Demo Mode may be simulated.",
        "hi": "RuralCare AI एक प्रोटोटाइप निर्णय-सहायता और रेफरल समन्वय प्रणाली है। यह चिकित्सीय निदान नहीं करती और न ही योग्य डॉक्टर का स्थान लेती है। डेमो मोड में दिखाई गई सुविधा और परिवहन जानकारी सिम्युलेटेड हो सकती है।",
        "hinglish": "RuralCare AI ek prototype decision-support aur referral coordination system hai. Yeh medical diagnosis nahi deta aur qualified doctor ka replacement nahi hai. Demo Mode mein facility aur transport info simulated ho sakti hai.",
        "bn": "RuralCare AI একটি প্রোটোটাইপ সিদ্ধান্ত-সহায়তা এবং রেফারেল সমন্বয় ব্যবস্থা। এটি রোগ নির্ণয় করে না বা যোগ্য চিকিৎসকের বিকল্প নয়।",
        "mr": "RuralCare AI ही एक प्रोटोटाइप निर्णय-सहाय्य आणि रेफरल समन्वय प्रणाली आहे. हे वैद्यकीय निदान देत नाही किंवा पात्र डॉक्टरांची जागा घेत नाही.",
        "ta": "RuralCare AI என்பது ஒரு மாதிரி முடிவு-ஆதரவு மற்றும் பரிந்துரை ஒருங்கிணைப்பு அமைப்பு. இது மருத்துவ நோயறிதலை வழங்காது அல்லது தகுதியான மருத்துவரை மாற்றாது.",
        "te": "RuralCare AI అనేది ఒక ప్రోటోటైప్ నిర్ణయ-సహాయక మరియు రిఫరల్ సమన్వయ వ్యవస్థ. ఇది వైద్య నిర్ధారణ ఇవ్వదు లేదా అర్హత గల వైద్యుల ప్రత్యామ్నాయం కాదు.",
        "gu": "RuralCare AI એ પ્રોટોટાઇપ નિર્ણય-સહાય અને રેફરલ સંકલન સિસ્ટમ છે. તે તબીબી નિદાન કરતી નથી કે લાયક ડૉક્ટરનો વિકલ્પ નથી.",
        "kn": "RuralCare AI ಒಂದು ಮಾದರಿ ನಿರ್ಧಾರ-ಬೆಂಬಲ ಮತ್ತು ರೆಫರಲ್ ಸಮನ್ವಯ ವ್ಯವಸ್ಥೆ. ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ನೀಡುವುದಿಲ್ಲ ಅಥವಾ ಅರ್ಹ ವೈದ್ಯರ ಬದಲಿಯಲ್ಲ.",
        "pa": "RuralCare AI ਇੱਕ ਪ੍ਰੋਟੋਟਾਈਪ ਫੈਸਲਾ-ਸਹਾਇਤਾ ਅਤੇ ਰੈਫਰਲ ਤਾਲਮੇਲ ਸਿਸਟਮ ਹੈ। ਇਹ ਡਾਕਟਰੀ ਜਾਂਚ ਜਾਂ ਯੋਗ ਡਾਕਟਰ ਦਾ ਬਦਲ ਨਹੀਂ ਹੈ।",
    },
    "emergency_warning": {
        "en": "If this is a real medical emergency, contact local emergency services or a qualified healthcare professional immediately.",
        "hi": "यदि यह वास्तविक चिकित्सीय आपातकाल है, तो तुरंत स्थानीय आपातकालीन सेवाओं या योग्य डॉक्टर से संपर्क करें।",
        "hinglish": "Agar yeh asli medical emergency hai, to turant local emergency services ya qualified doctor se sampark karein.",
        "bn": "এটি প্রকৃত জরুরি অবস্থা হলে অবিলম্বে স্থানীয় জরুরি পরিষেবা বা চিকিৎসকের সাথে যোগাযোগ করুন।",
        "mr": "ही खरी वैद्यकीय आणीबाणी असल्यास तात्काळ स्थानिक आपत्कालीन सेवेशी किंवा डॉक्टरांशी संपर्क साधा.",
        "ta": "இது உண்மையான மருத்துவ அவசரநிலை என்றால், உடனடியாக உள்ளூர் அவசர சேவைகள் அல்லது மருத்துவரை தொடர்பு கொள்ளவும்.",
        "te": "ఇది నిజమైన వైద్య అత్యవసర పరిస్థితి అయితే, వెంటనే స్థానిక అత్యవసర సేవలను లేదా వైద్యుడిని సంప్రదించండి.",
        "gu": "જો આ ખરેખર તબીબી કટોકટી હોય, તો તરત જ સ્થાનિક કટોકટી સેવાઓ અથવા ડૉક્ટરનો સંપર્ક કરો.",
        "kn": "ಇದು ನಿಜವಾದ ವೈದ್ಯಕೀಯ ತುರ್ತುಸ್ಥಿತಿಯಾಗಿದ್ದರೆ, ತಕ್ಷಣ ಸ್ಥಳೀಯ ತುರ್ತು ಸೇವೆಗಳನ್ನು ಅಥವಾ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
        "pa": "ਜੇ ਇਹ ਅਸਲੀ ਡਾਕਟਰੀ ਐਮਰਜੈਂਸੀ ਹੈ, ਤਾਂ ਤੁਰੰਤ ਸਥਾਨਕ ਐਮਰਜੈਂਸੀ ਸੇਵਾਵਾਂ ਜਾਂ ਯੋਗ ਡਾਕਟਰ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।",
    },
    "urgency_prefix": {
        "en": "Urgency Assessment",
        "hi": "आवश्यकता मूल्यांकन",
        "hinglish": "Urgency Assessment",
        "bn": "জরুরি মূল্যায়ন",
        "mr": "तातडीचे मूल्यांकन",
        "ta": "அவசர மதிப்பீடு",
        "te": "అత్యవసర అంచనా",
        "gu": "તાત્કાલિક મૂल्यांकन",
        "kn": "ತುರ್ತು ಮೌಲ್ಯಮಾಪನ",
        "pa": "ਜ਼ਰੂਰੀ ਮੁਲਾਂਕਣ",
    },
    "right_care_note": {
        "en": "Recommended based on specialist availability, emergency readiness, workload, and reachability — not only shortest distance.",
        "hi": "सिर्फ सबसे कम दूरी नहीं, बल्कि विशेषज्ञ की उपलब्धता, आपातकालीन तैयारी, कार्यभार और पहुँच के आधार पर सुझाया गया।",
        "hinglish": "Sirf nearest distance nahi, balki specialist availability, emergency readiness, workload aur reachability ke basis par recommend kiya gaya hai.",
        "bn": "শুধুমাত্র দূরত্ব নয়, বিশেষজ্ঞ, জরুরি প্রস্তুতি এবং পৌঁছানোর সুবিধার ভিত্তিতে প্রস্তাবিত।",
        "mr": "फक्त कमी अंतर नव्हे तर तज्ञ उपलब्धता, आणीबाणी तयारी, कामाचा ताण आणि पोहोचण्याच्या सुविधेवर आधारित शिफारस.",
        "ta": "குறைந்த தூரம் மட்டுமல்லாமல், நிபுணர் இருப்பு, அவசர தயார்நிலை மற்றும் அணுகல் அடிப்படையில் பரிந்துரைக்கப்பட்டது.",
        "te": "తక్కువ దూరం మాత్రమే కాకుండా నిపుణుల లభ్యత, అత్యవసర సిద్ధత, పనిభారం మరియు చేరుకునే సౌకర్యం ఆధారంగా సూచించబడింది.",
        "gu": "માત્ર ઓછા અંતર પર નહીં, પરંતુ નિષ્ણાતની ઉપલબ્ધતા, કટોકટી તૈયારી અને પહોંચના આધારે ભલામણ કરેલ.",
        "kn": "ಕಡಿಮೆ ದೂರದ ಆಧಾರದಲ್ಲಿ ಮಾತ್ರವಲ್ಲದೆ ತಜ್ಞರ ಲಭ್ಯತೆ, ತುರ್ತು ಸಿದ್ಧತೆ ಮತ್ತು ತಲುಪುವಿಕೆಯ ಆಧಾರದ ಮೇಲೆ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.",
        "pa": "ਸਿਰਫ ਘੱਟ ਦੂਰੀ ਨਹੀਂ, ਸਗੋਂ ਮਾਹਿਰ ਦੀ ਉਪਲਬਧਤਾ, ਐਮਰਜੈਂਸੀ ਤਿਆਰੀ ਅਤੇ ਪਹੁੰਚ ਦੇ ਆਧਾਰ ਤੇ ਸੁਝਾਅ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
    },
}


class LanguageAgent:
    AGENT_NAME = "Language & Localization Agent"

    def get_supported_languages(self) -> List[Dict[str, str]]:
        return SUPPORTED_LANGUAGES

    def normalize_code(self, code: str | None) -> str:
        if not code:
            return "en"
        c = code.strip().lower()
        return c if c in LANGUAGE_MAP else "en"

    def get_phrase(self, key: str, lang: str = "en") -> str:
        code = self.normalize_code(lang)
        entry = PHRASES.get(key, {})
        return entry.get(code) or entry.get("en", "")

    def translate_text(self, text: str, target_language: str, source_language: str = "en") -> dict:
        target = self.normalize_code(target_language)
        lang_info = LANGUAGE_MAP[target]

        if target == "en":
            return {
                "original_text": text,
                "translated_text": text,
                "source_language": source_language,
                "target_language": target,
                "target_name": lang_info["name"],
                "mode": "identity",
                "is_simulated": False,
            }

        lower = text.strip().lower()
        # Check exact known phrase keys
        for key, translations in PHRASES.items():
            if translations["en"].lower() in lower or lower in translations["en"].lower():
                if target in translations and len(lower) > 15:
                    return {
                        "original_text": text,
                        "translated_text": translations[target],
                        "source_language": source_language,
                        "target_language": target,
                        "target_name": lang_info["name"],
                        "mode": "phrasebook",
                        "is_simulated": False,
                    }

        # Deterministic keyword-assisted rural healthcare translation hints (Demo Mode)
        glossary = {
            "hi": {
                "fever": "बुखार",
                "cough": "खांसी",
                "breathing difficulty": "सांस लेने में तकलीफ",
                "chest pain": "सीने में दर्द",
                "headache": "सिरदर्द",
                "high": "उच्च (HIGH)",
                "medium": "मध्यम (MEDIUM)",
                "low": "कम (LOW)",
                "emergency": "आपातकाल (EMERGENCY)",
                "referral": "रेफरल",
                "follow-up": "फ़ॉलो-अप",
                "recommended facility": "सुझाई गई स्वास्थ्य सुविधा",
                "ambulance": "एम्बुलेंस",
                "doctor": "डॉक्टर",
                "specialist": "विशेषज्ञ",
            },
            "hinglish": {
                "breathing difficulty": "saans lene mein takleef",
                "chest pain": "seene mein dard",
                "fever": "bukhar",
                "cough": "khansi",
                "recommended facility": "best suitable hospital",
                "follow-up": "follow-up check",
            },
            "bn": {"fever": "জ্বর", "cough": "কাশি", "chest pain": "বুকে ব্যথা", "emergency": "জরুরি", "referral": "রেফারেল"},
            "mr": {"fever": "ताप", "cough": "खोकला", "chest pain": "छातीत दुखणे", "emergency": "आणीबाणी", "referral": "रेफरल"},
            "ta": {"fever": "காய்ச்சல்", "cough": "இருமல்", "chest pain": "நெஞ்சு வலி", "emergency": "அவசரம்", "referral": "பரிந்துரை"},
            "te": {"fever": "జ్వరం", "cough": "దగ్గు", "chest pain": "ఛాతీ నొప్పి", "emergency": "అత్యవసరం", "referral": "రిఫరల్"},
            "gu": {"fever": "તાવ", "cough": "ખાંસી", "chest pain": "છાતીમાં દુખાવો", "emergency": "કટોકટી", "referral": "રેફરલ"},
            "kn": {"fever": "ಜ್ವರ", "cough": "ಕೆಮ್ಮು", "chest pain": "ಎದೆ ನೋವು", "emergency": "ತುರ್ತು", "referral": "ರೆಫರಲ್"},
            "pa": {"fever": "ਬੁਖ਼ਾਰ", "cough": "ਖੰਘ", "chest pain": "ਛਾਤੀ ਵਿੱਚ ਦਰਦ", "emergency": "ਐਮਰਜੈਂਸੀ", "referral": "ਰੈਫਰਲ"},
        }

        translated = text
        for en_term, loc_term in glossary.get(target, {}).items():
            if en_term in translated.lower():
                import re
                translated = re.sub(re.escape(en_term), loc_term, translated, flags=re.IGNORECASE)

        prefix_map = {
            "hi": "[हिन्दी डेमो अनुवाद] ",
            "hinglish": "[Hinglish] ",
            "bn": "[বাংলা ডেমো অনুবাদ] ",
            "mr": "[मराठी डेमो भाषांतर] ",
            "ta": "[தமிழ் டெமோ மொழிபெயர்ப்பு] ",
            "te": "[తెలుగు డెమో అనువాదం] ",
            "gu": "[ગુજરાતી ડેમો અનુવાદ] ",
            "kn": "[ಕನ್ನಡ ಡೆಮೊ ಅನುವಾದ] ",
            "pa": "[ਪੰਜਾਬੀ ਡੈਮੋ ਅਨੁਵਾਦ] ",
        }

        return {
            "original_text": text,
            "translated_text": f"{prefix_map.get(target, '')}{translated}",
            "source_language": source_language,
            "target_language": target,
            "target_name": lang_info["name"],
            "mode": "demo_deterministic_glossary",
            "is_simulated": True,
        }


language_agent = LanguageAgent()
