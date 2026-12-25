package com.drscreening.service;

import com.drscreening.model.LocalizedView;
import com.drscreening.model.ScreeningResult;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * Separates machine-readable ScreeningResult from plain, friendly human-facing text
 * and natural spoken voice scripts in English, Hindi, Kannada, Marathi, Tamil, and Bengali.
 */
@Service
public class MultilingualService {

    public record LanguageOption(String code, String nativeName, String englishName) {}

    private static final List<LanguageOption> LANGUAGES = List.of(
        new LanguageOption("en", "English", "English"),
        new LanguageOption("hi", "हिन्दी", "Hindi"),
        new LanguageOption("kn", "ಕನ್ನಡ", "Kannada"),
        new LanguageOption("mr", "मराठी", "Marathi"),
        new LanguageOption("ta", "தமிழ்", "Tamil"),
        new LanguageOption("bn", "বাংলা", "Bengali")
    );

    public List<LanguageOption> getSupportedLanguages() {
        return LANGUAGES;
    }

    public LocalizedView localize(ScreeningResult result, String langCode) {
        String code = normalizeLang(langCode);
        String summary = result.reliability().summaryCode();

        String qLevel = result.imageQuality().level();
        String sLevel = result.stabilityLevel();
        String cLevel = result.explanationConsistencyLevel();

        return switch (code) {
            case "hi" -> buildHindi(summary, qLevel, sLevel, cLevel);
            case "kn" -> buildKannada(summary, qLevel, sLevel, cLevel);
            case "mr" -> buildMarathi(summary, qLevel, sLevel, cLevel);
            case "ta" -> buildTamil(summary, qLevel, sLevel, cLevel);
            case "bn" -> buildBengali(summary, qLevel, sLevel, cLevel);
            default -> buildEnglish(summary, qLevel, sLevel, cLevel);
        };
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "en";
        String lower = lang.trim().toLowerCase();
        return switch (lower) {
            case "hi", "kn", "mr", "ta", "bn" -> lower;
            default -> "en";
        };
    }

    private LocalizedView buildEnglish(String summary, String q, String s, String c) {
        Map<String, String> lv = Map.of(
            "Good", "Clear", "Borderline", "Okay", "Poor", "Blurry or dark",
            "High", "Consistent", "Moderate", "Slightly varied", "Low", "Unstable"
        );
        return switch (summary) {
            case "SCREENING_POSSIBLE_SIGNS" -> new LocalizedView(
                "en", "English", "English", "Screening Result", "Possible Signs Found",
                "An eye specialist should take a look at this scan",
                "The screening tool noticed small spots in the retina photo that look similar to diabetic eye changes. This is only an early check, not a medical diagnosis.",
                "What to do next",
                "Please visit an eye doctor or clinic soon for a proper eye examination.",
                "Educational & research tool only · AI is not a doctor and does not diagnose.",
                "Listen to Result",
                "Here is your eye screening result. The photo is clear, and the tool noticed a few small spots that look similar to early diabetic eye changes. Remember, this tool is not a doctor. Please visit an eye specialist soon for a proper checkup.",
                "Photo clarity", lv.getOrDefault(q, q),
                "Result consistency", lv.getOrDefault(s, s),
                "AI focus match", lv.getOrDefault(c, c),
                "Highlighted spots show where the AI looked in the photo. This is not a medical diagnosis."
            );
            case "SCREENING_NO_APPARENT_SIGNS" -> new LocalizedView(
                "en", "English", "English", "Screening Result", "No Apparent Signs",
                "No obvious signs were flagged in this eye photo",
                "The photo was clear and stable, and the tool did not notice obvious warning signs. However, a computer check never replaces a real eye doctor.",
                "What to do next",
                "Please keep up with your regular eye checkups as advised by your doctor.",
                "Educational & research tool only · AI is not a doctor and does not diagnose.",
                "Listen to Result",
                "Here is your eye screening result. The photo is clear, and no obvious warning signs were noticed. Still, this tool is not a doctor, so please continue your regular eye checkups.",
                "Photo clarity", lv.getOrDefault(q, q),
                "Result consistency", lv.getOrDefault(s, s),
                "AI focus match", lv.getOrDefault(c, c),
                "Highlighted spots show where the AI looked in the photo. This is not a medical diagnosis."
            );
            case "UNCERTAIN_LOW_QUALITY" -> new LocalizedView(
                "en", "English", "English", "Screening Result", "Uncertain — Retake Photo",
                "This eye photo is too blurry or dark to trust",
                "Because the photo is unclear, any AI score on this image cannot be trusted. Dr.Screening safely refuses to guess.",
                "What to do next",
                "Please take a brighter, clearer photo of the eye or visit an eye specialist.",
                "Educational & research tool only · AI is not a doctor and does not diagnose.",
                "Listen to Result",
                "This result is uncertain. The eye photo is too dark or blurry to check safely. Please take a clearer photo in good light, or visit an eye doctor directly.",
                "Photo clarity", lv.getOrDefault(q, q),
                "Result consistency", lv.getOrDefault(s, s),
                "AI focus match", lv.getOrDefault(c, c),
                "Highlighted spots show where the AI looked in the photo. This is not a medical diagnosis."
            );
            default -> new LocalizedView(
                "en", "English", "English", "Screening Result", "Uncertain — Needs Doctor Review",
                "The AI result was not steady enough to trust",
                "When tested with small lighting and framing checks, the AI answer changed too much. To keep you safe, the result is marked uncertain.",
                "What to do next",
                "Please take a fresh eye photo and have an eye specialist review it.",
                "Educational & research tool only · AI is not a doctor and does not diagnose.",
                "Listen to Result",
                "This result is uncertain. The tool gave an unsteady answer when double-checking the photo, so we should not rely on it. Please take another clear photo or ask an eye doctor to check it.",
                "Photo clarity", lv.getOrDefault(q, q),
                "Result consistency", lv.getOrDefault(s, s),
                "AI focus match", lv.getOrDefault(c, c),
                "Highlighted spots show where the AI looked in the photo. This is not a medical diagnosis."
            );
        };
    }

    private LocalizedView buildHindi(String summary, String q, String s, String c) {
        Map<String, String> lv = Map.of(
            "Good", "साफ", "Borderline", "ठीक-ठाक", "Poor", "धुंधली या कम रोशनी",
            "High", "स्थिर", "Moderate", "थोड़ा बदलाव", "Low", "अस्थिर"
        );
        return switch (summary) {
            case "SCREENING_POSSIBLE_SIGNS" -> new LocalizedView(
                "hi", "हिन्दी", "Hindi", "जांच का परिणाम", "संभावित संकेत मिले",
                "आंखों के डॉक्टर से इसकी जांच करवाना जरूरी है",
                "इस फोटो में ऐसे हल्के निशान दिखे हैं जो शुगर से जुड़ी आंखों की समस्या के शुरुआती संकेत हो सकते हैं। यह केवल शुरुआती जांच है, डॉक्टर की रिपोर्ट नहीं।",
                "आगे क्या करें",
                "कृपया जल्द ही किसी नेत्र विशेषज्ञ या आंखों के डॉक्टर से अपनी आंखों की पूरी जांच करवाएं।",
                "यह केवल शिक्षा और शोध के लिए है · कंप्यूटर डॉक्टर नहीं है।",
                "परिणाम सुनें",
                "आपकी आंख की जांच का परिणाम तैयार है। फोटो साफ है, और इसमें कुछ ऐसे छोटे निशान दिखे हैं जिन्हें आंखों के डॉक्टर को दिखाना जरूरी है। ध्यान रहे, यह कंप्यूटर डॉक्टर नहीं है। कृपया जल्द ही किसी आंखों के डॉक्टर से जांच करवाएं।",
                "फोटो की सफाई", lv.getOrDefault(q, q),
                "परिणाम की स्थिरता", lv.getOrDefault(s, s),
                "फोकस की स्थिरता", lv.getOrDefault(c, c),
                "रंगीन हिस्सा सिर्फ यह दिखाता है कि कंप्यूटर ने फोटो के किस भाग को देखा। यह बीमारी की पुष्टि नहीं है।"
            );
            case "SCREENING_NO_APPARENT_SIGNS" -> new LocalizedView(
                "hi", "हिन्दी", "Hindi", "जांच का परिणाम", "कोई बड़ा संकेत नहीं",
                "इस फोटो में कोई स्पष्ट समस्या नहीं दिखी",
                "फोटो साफ थी और जांच में कोई बड़ा संकेत नहीं मिला। फिर भी, कंप्यूटर जांच कभी भी डॉक्टर की जगह नहीं ले सकती।",
                "आगे क्या करें",
                "अपने डॉक्टर की सलाह के अनुसार समय-समय पर आंखों की नियमित जांच करवाते रहें।",
                "यह केवल शिक्षा और शोध के लिए है · कंप्यूटर डॉक्टर नहीं है।",
                "परिणाम सुनें",
                "आपकी आंख की जांच का परिणाम तैयार है। फोटो साफ है और इसमें कोई बड़ा संकेत नहीं मिला है। फिर भी यह कंप्यूटर डॉक्टर की जगह नहीं ले सकता, इसलिए समय पर आंखों की जांच करवाते रहें।",
                "फोटो की सफाई", lv.getOrDefault(q, q),
                "परिणाम की स्थिरता", lv.getOrDefault(s, s),
                "फोकस की स्थिरता", lv.getOrDefault(c, c),
                "रंगीन हिस्सा सिर्फ यह दिखाता है कि कंप्यूटर ने फोटो के किस भाग को देखा। यह बीमारी की पुष्टि नहीं है।"
            );
            case "UNCERTAIN_LOW_QUALITY" -> new LocalizedView(
                "hi", "हिन्दी", "Hindi", "जांच का परिणाम", "अनिश्चित — दोबारा फोटो लें",
                "यह फोटो धुंधली या बहुत अंधेरी है",
                "फोटो साफ न होने के कारण कंप्यूटर के स्कोर पर भरोसा नहीं किया जा सकता। आपकी सुरक्षा के लिए परिणाम को अनिश्चित रखा गया है।",
                "आगे क्या करें",
                "कृपया अच्छी रोशनी में दोबारा साफ फोटो लें या सीधे आंखों के डॉक्टर को दिखाएं।",
                "यह केवल शिक्षा और शोध के लिए है · कंप्यूटर डॉक्टर नहीं है।",
                "परिणाम सुनें",
                "यह परिणाम अनिश्चित है। आंख की यह फोटो बहुत धुंधली या अंधेरी है, इसलिए इस पर भरोसा नहीं किया जा सकता। कृपया अच्छी रोशनी में साफ फोटो दोबारा लें या आंखों के डॉक्टर से मिलें।",
                "फोटो की सफाई", lv.getOrDefault(q, q),
                "परिणाम की स्थिरता", lv.getOrDefault(s, s),
                "फोकस की स्थिरता", lv.getOrDefault(c, c),
                "रंगीन हिस्सा सिर्फ यह दिखाता है कि कंप्यूटर ने फोटो के किस भाग को देखा। यह बीमारी की पुष्टि नहीं है।"
            );
            default -> new LocalizedView(
                "hi", "हिन्दी", "Hindi", "जांच का परिणाम", "अनिश्चित — डॉक्टर की सलाह लें",
                "कंप्यूटर का परिणाम पूरी तरह स्थिर नहीं है",
                "फोटो की दोबारा जांच करने पर परिणाम बार-बार बदल रहा था। इसलिए इस नतीजे पर भरोसा करना सही नहीं है।",
                "आगे क्या करें",
                "कृपया एक नई साफ फोटो लें और आंखों के डॉक्टर से जांच करवाएं।",
                "यह केवल शिक्षा और शोध के लिए है · कंप्यूटर डॉक्टर नहीं है।",
                "परिणाम सुनें",
                "यह परिणाम अनिश्चित है। दोबारा जांच करने पर कंप्यूटर का जवाब स्थिर नहीं रहा, इसलिए इस पर भरोसा न करें। कृपया नई साफ फोटो लें या आंखों के डॉक्टर से जांच करवाएं।",
                "फोटो की सफाई", lv.getOrDefault(q, q),
                "परिणाम की स्थिरता", lv.getOrDefault(s, s),
                "फोकस की स्थिरता", lv.getOrDefault(c, c),
                "रंगीन हिस्सा सिर्फ यह दिखाता है कि कंप्यूटर ने फोटो के किस भाग को देखा। यह बीमारी की पुष्टि नहीं है।"
            );
        };
    }

    private LocalizedView buildKannada(String summary, String q, String s, String c) {
        Map<String, String> lv = Map.of(
            "Good", "ಸ್ಪಷ್ಟವಾಗಿದೆ", "Borderline", "ಸಾಧಾರಣ", "Poor", "ಮಸುಕಾಗಿದೆ",
            "High", "ಸ್ಥಿರವಾಗಿದೆ", "Moderate", "ಸ್ವಲ್ಪ ಬದಲಾವಣೆ", "Low", "ಅಸ್ಥಿರವಾಗಿದೆ"
        );
        return switch (summary) {
            case "SCREENING_POSSIBLE_SIGNS" -> new LocalizedView(
                "kn", "ಕನ್ನಡ", "Kannada", "ತಪಾಸಣಾ ಫಲಿತಾಂಶ", "ಸಂಭವನೀಯ ಲಕ್ಷಣಗಳು",
                "ಕಣ್ಣಿನ ವೈದ್ಯರಿಂದ ಪರಿಶೀಲನೆ ಮಾಡಿಸಿಕೊಳ್ಳುವುದು ಉತ್ತಮ",
                "ಈ ಕಣ್ಣಿನ ಚಿತ್ರದಲ್ಲಿ ಸಕ್ಕರೆ ಕಾಯಿಲೆಗೆ ಸಂಬಂಧಿಸಿದ ಕೆಲವು ಸಣ್ಣ ಬದಲಾವಣೆಗಳಂತೆ ಕಾಣುವ ಗುರುತುಗಳಿವೆ. ಇದು ವೈದ್ಯಕೀಯ ತೀರ್ಪಲ್ಲ.",
                "ಮುಂದೇನು ಮಾಡಬೇಕು", "ದಯವಿಟ್ಟು ಶೀಘ್ರದಲ್ಲೇ ನೇತ್ರ ತಜ್ಞರನ್ನು ಭೇಟಿ ಮಾಡಿ ಕಣ್ಣಿನ ಸಂಪೂರ್ಣ ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ.",
                "ಶೈಕ್ಷಣಿಕ ಮತ್ತು ಸಂಶೋಧನಾ ಸಾಧನ ಮಾತ್ರ · ಕಂಪ್ಯೂಟರ್ ವೈದ್ಯರಲ್ಲ.", "ಫಲಿತಾಂಶ ಕೇಳಿ",
                "ನಿಮ್ಮ ಕಣ್ಣಿನ ತಪಾಸಣಾ ಫಲಿತಾಂಶ ಸಿದ್ಧವಾಗಿದೆ. ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿದೆ ಮತ್ತು ಇದರಲ್ಲಿ ಕಣ್ಣಿನ ವೈದ್ಯರು ಗಮನಿಸಬೇಕಾದ ಕೆಲವು ಸಣ್ಣ ಗುರುತುಗಳು ಕಂಡುಬಂದಿವೆ. ದಯವಿಟ್ಟು ಶೀಘ್ರದಲ್ಲೇ ಕಣ್ಣಿನ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
                "ಚಿತ್ರದ ಸ್ಪಷ್ಟತೆ", lv.getOrDefault(q, q), "ಫಲಿತಾಂಶದ ಸ್ಥಿರತೆ", lv.getOrDefault(s, s),
                "ಗಮನದ ಸ್ಥಿರತೆ", lv.getOrDefault(c, c), "ಬಣ್ಣದ ಗುರುತು ಕಂಪ್ಯೂಟರ್ ಎಲ್ಲಿ ನೋಡಿದೆ ಎಂಬುದನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ."
            );
            case "SCREENING_NO_APPARENT_SIGNS" -> new LocalizedView(
                "kn", "ಕನ್ನಡ", "Kannada", "ತಪಾಸಣಾ ಫಲಿತಾಂಶ", "ಸ್ಪಷ್ಟ ಲಕ್ಷಣಗಳಿಲ್ಲ",
                "ಈ ಚಿತ್ರದಲ್ಲಿ ಯಾವುದೇ ಪ್ರಮುಖ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ",
                "ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿದೆ ಮತ್ತು ದೊಡ್ಡ ಎಚ್ಚರಿಕೆಯ ಗುರುತುಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಆದರೆ ಕಂಪ್ಯೂಟರ್ ಎಂದಿಗೂ ಕಣ್ಣಿನ ವೈದ್ಯರಿಗೆ ಬದಲಿಯಲ್ಲ.",
                "ಮುಂದೇನು ಮಾಡಬೇಕು", "ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯಂತೆ ನಿಯಮಿತವಾಗಿ ಕಣ್ಣಿನ ತಪಾಸಣೆಯನ್ನು ಮುಂದುವರಿಸಿ.",
                "ಶೈಕ್ಷಣಿಕ ಮತ್ತು ಸಂಶೋಧನಾ ಸಾಧನ ಮಾತ್ರ · ಕಂಪ್ಯೂಟರ್ ವೈದ್ಯರಲ್ಲ.", "ಫಲಿತಾಂಶ ಕೇಳಿ",
                "ನಿಮ್ಮ ಕಣ್ಣಿನ ತಪಾಸಣಾ ಫಲಿತಾಂಶ ಸಿದ್ಧವಾಗಿದೆ. ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿದೆ ಮತ್ತು ಯಾವುದೇ ಪ್ರಮುಖ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ನಿಯಮಿತವಾಗಿ ಕಣ್ಣಿನ ವೈದ್ಯರ ಬಳಿ ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ.",
                "ಚಿತ್ರದ ಸ್ಪಷ್ಟತೆ", lv.getOrDefault(q, q), "ಫಲಿತಾಂಶದ ಸ್ಥಿರತೆ", lv.getOrDefault(s, s),
                "ಗಮನದ ಸ್ಥಿರತೆ", lv.getOrDefault(c, c), "ಬಣ್ಣದ ಗುರುತು ಕಂಪ್ಯೂಟರ್ ಎಲ್ಲಿ ನೋಡಿದೆ ಎಂಬುದನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ."
            );
            default -> new LocalizedView(
                "kn", "ಕನ್ನಡ", "Kannada", "ತಪಾಸಣಾ ಫಲಿತಾಂಶ", "ಅನಿಶ್ಚಿತ — ವೈದ್ಯರ ಸಲಹೆ ಪಡೆಯಿರಿ",
                "ಈ ಚಿತ್ರದ ಫಲಿತಾಂಶವು ಅನಿಶ್ಚಿತವಾಗಿದೆ",
                "ಚಿತ್ರ ಮಸುಕಾಗಿರುವುದರಿಂದ ಅಥವಾ ಫಲಿತಾಂಶ ಸ್ಥಿರವಾಗಿಲ್ಲದಿರುವುದರಿಂದ ಇದರ ಮೇಲೆ ನಂಬಿಕೆ ಇಡಲು ಸಾಧ್ಯವಿಲ್ಲ.",
                "ಮುಂದೇನು ಮಾಡಬೇಕು", "ದಯವಿಟ್ಟು ಉತ್ತಮ ಬೆಳಕಿನಲ್ಲಿ ಸ್ಪಷ್ಟ ಚಿತ್ರ ತೆಗೆಯಿರಿ ಅಥವಾ ಕಣ್ಣಿನ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
                "ಶೈಕ್ಷಣಿಕ ಮತ್ತು ಸಂಶೋಧನಾ ಸಾಧನ ಮಾತ್ರ · ಕಂಪ್ಯೂಟರ್ ವೈದ್ಯರಲ್ಲ.", "ಫಲಿತಾಂಶ ಕೇಳಿ",
                "ಈ ಫಲಿತಾಂಶವು ಅನಿಶ್ಚಿತವಾಗಿದೆ. ದಯವಿಟ್ಟು ಉತ್ತಮ ಬೆಳಕಿನಲ್ಲಿ ಮತ್ತೊಂದು ಸ್ಪಷ್ಟ ಚಿತ್ರ ತೆಗೆಯಿರಿ ಅಥವಾ ಕಣ್ಣಿನ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.",
                "ಚಿತ್ರದ ಸ್ಪಷ್ಟತೆ", lv.getOrDefault(q, q), "ಫಲಿತಾಂಶದ ಸ್ಥಿರತೆ", lv.getOrDefault(s, s),
                "ಗಮನದ ಸ್ಥಿರತೆ", lv.getOrDefault(c, c), "ಬಣ್ಣದ ಗುರುತು ಕಂಪ್ಯೂಟರ್ ಎಲ್ಲಿ ನೋಡಿದೆ ಎಂಬುದನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ."
            );
        };
    }

    private LocalizedView buildMarathi(String summary, String q, String s, String c) {
        Map<String, String> lv = Map.of(
            "Good", "स्पष्ट", "Borderline", "मध्यम", "Poor", "अस्पष्ट किंवा अंधारलेला",
            "High", "स्थिर", "Moderate", "थोडा बदल", "Low", "अस्थिर"
        );
        return switch (summary) {
            case "SCREENING_POSSIBLE_SIGNS" -> new LocalizedView(
                "mr", "मराठी", "Marathi", "तपासणीचा निकाल", "संभाव्य लक्षणे",
                "नेत्रतज्ञांकडून डोळ्यांची तपासणी करून घ्यावी",
                "या फोटोमध्ये मधुमेहामुळे डोळ्यांवर होणाऱ्या बदलांसारखे काही लहान ठिपके दिसले आहेत. हे वैद्यकीय निदान नाही.",
                "पुढे काय करावे", "कृपया लवकरात लवकर डोळ्यांच्या डॉक्टरांची भेट घेऊन संपूर्ण तपासणी करा.",
                "केवळ शैक्षणिक आणि संशोधन साधन · संगणक डॉक्टर नाही.", "निकाल ऐका",
                "तुमच्या डोळ्यांच्या तपासणीचा निकाल तयार आहे. फोटो स्पष्ट आहे आणि त्यामध्ये काही लहान खुणा दिसल्या आहेत ज्या नेत्रतज्ञांनी पाहणे गरजेचे आहे. कृपया लवकरच डोळ्यांच्या डॉक्टरांकडे जा.",
                "फोटोची स्पष्टता", lv.getOrDefault(q, q), "निकालाची स्थिरता", lv.getOrDefault(s, s),
                "लक्ष केंद्रित स्थिरता", lv.getOrDefault(c, c), "रंगीत भाग फक्त संगणकाने फोटोच्या कोणत्या भागाकडे पाहिले ते दाखवतो."
            );
            case "SCREENING_NO_APPARENT_SIGNS" -> new LocalizedView(
                "mr", "मराठी", "Marathi", "तपासणीचा निकाल", "स्पष्ट लक्षणे नाहीत",
                "या फोटोमध्ये कोणतीही मोठी लक्षणे आढळली नाहीत",
                "फोटो स्पष्ट होता आणि कोणतेही मोठे संकेत दिसले नाहीत. तरीही, संगणक तपासणी डॉक्टरांची जागा घेऊ शकत नाही.",
                "पुढे काय करावे", "डॉक्टरांच्या सल्ल्यानुसार नियमित डोळ्यांची तपासणी सुरू ठेवा.",
                "केवळ शैक्षणिक आणि संशोधन साधन · संगणक डॉक्टर नाही.", "निकाल ऐका",
                "तुमच्या डोळ्यांच्या तपासणीचा निकाल तयार आहे. फोटो स्पष्ट आहे आणि कोणतीही मोठी लक्षणे दिसलेली नाहीत. तरीही नियमित डोळ्यांची तपासणी सुरू ठेवा.",
                "फोटोची स्पष्टता", lv.getOrDefault(q, q), "निकालाची स्थिरता", lv.getOrDefault(s, s),
                "लक्ष केंद्रित स्थिरता", lv.getOrDefault(c, c), "रंगीत भाग फक्त संगणकाने फोटोच्या कोणत्या भागाकडे पाहिले ते दाखवतो."
            );
            default -> new LocalizedView(
                "mr", "मराठी", "Marathi", "तपासणीचा निकाल", "अनिश्चित — डॉक्टरांचा सल्ला घ्या",
                "हा निकाल अनिश्चित आहे",
                "फोटो अस्पष्ट असल्याने किंवा निकाल स्थिर नसल्याने यावर विश्वास ठेवता येत नाही.",
                "पुढे काय करावे", "कृपया चांगल्या प्रकाशात स्पष्ट फोटो पुन्हा घ्या किंवा डोळ्यांच्या डॉक्टरांना दाखवा.",
                "केवळ शैक्षणिक आणि संशोधन साधन · संगणक डॉक्टर नाही.", "निकाल ऐका",
                "हा निकाल अनिश्चित आहे. कृपया चांगल्या प्रकाशात पुन्हा स्पष्ट फोटो घ्या किंवा डोळ्यांच्या डॉक्टरांना भेटा.",
                "फोटोची स्पष्टता", lv.getOrDefault(q, q), "निकालाची स्थिरता", lv.getOrDefault(s, s),
                "लक्ष केंद्रित स्थिरता", lv.getOrDefault(c, c), "रंगीत भाग फक्त संगणकाने फोटोच्या कोणत्या भागाकडे पाहिले ते दाखवतो."
            );
        };
    }

    private LocalizedView buildTamil(String summary, String q, String s, String c) {
        Map<String, String> lv = Map.of(
            "Good", "தெளிவானது", "Borderline", "சுமார்", "Poor", "மங்கலானது",
            "High", "நிலையானது", "Moderate", "சிறிது மாறுபடுகிறது", "Low", "நிலையற்றது"
        );
        return switch (summary) {
            case "SCREENING_POSSIBLE_SIGNS" -> new LocalizedView(
                "ta", "தமிழ்", "Tamil", "பரிசோதனை முடிவு", "சாத்தியமான அறிகுறிகள்",
                "கண் மருத்துவரை அணுகி பரிசோதிப்பது நல்லது",
                "இந்தப் படத்தில் சர்க்கரை நோயால் கண்ணில் ஏற்படும் மாற்றங்களைப் போன்ற சில சிறிய புள்ளிகள் தென்படுகின்றன. இது மருத்துவத் தீர்ப்பு அல்ல.",
                "அடுத்து என்ன செய்ய வேண்டும்", "தயவுசெய்து விரைவில் கண் மருத்துவரைச் சந்தித்து முழுமையான பரிசோதனை செய்து கொள்ளுங்கள்.",
                "கல்வி மற்றும் ஆராய்ச்சி கருவி மட்டுமே · கணினி மருத்துவர் அல்ல.", "முடிவைக் கேளுங்கள்",
                "உங்கள் கண் பரிசோதனை முடிவு தயாராக உள்ளது. படம் தெளிவாக உள்ளது, ஆனால் கண் மருத்துவர் பார்க்க வேண்டிய சில சிறிய அடையாளங்கள் தென்படுகின்றன. தயவுசெய்து விரைவில் கண் மருத்துவரைச் சந்தியுங்கள்.",
                "படத்தின் தெளிவு", lv.getOrDefault(q, q), "முடிவின் நிலைத்தன்மை", lv.getOrDefault(s, s),
                "கவன நிலைத்தன்மை", lv.getOrDefault(c, c), "நிறமிடப்பட்ட பகுதி கணினி எங்கே கவனித்தது என்பதை மட்டும் காட்டுகிறது."
            );
            case "SCREENING_NO_APPARENT_SIGNS" -> new LocalizedView(
                "ta", "தமிழ்", "Tamil", "பரிசோதனை முடிவு", "தெளிவான அறிகுறிகள் இல்லை",
                "இந்தப் படத்தில் பெரிய அறிகுறிகள் எதுவும் தெரியவில்லை",
                "படம் தெளிவாக இருந்தது, பெரிய எச்சரிக்கை அறிகுறிகள் எதுவும் இல்லை. கணினி ஒரு மருத்துவருக்கு மாற்றாகாது.",
                "அடுத்து என்ன செய்ய வேண்டும்", "உங்கள் மருத்துவர் ஆலோசனைப்படி வழக்கமான கண் பரிசோதனையைத் தொடருங்கள்.",
                "கல்வி மற்றும் ஆராய்ச்சி கருவி மட்டுமே · கணினி மருத்துவர் அல்ல.", "முடிவைக் கேளுங்கள்",
                "உங்கள் கண் பரிசோதனை முடிவு தயாராக உள்ளது. படம் தெளிவாக உள்ளது, பெரிய அறிகுறிகள் எதுவும் இல்லை. வழக்கமான கண் பரிசோதனையைத் தொடருங்கள்.",
                "படத்தின் தெளிவு", lv.getOrDefault(q, q), "முடிவின் நிலைத்தன்மை", lv.getOrDefault(s, s),
                "கவன நிலைத்தன்மை", lv.getOrDefault(c, c), "நிறமிடப்பட்ட பகுதி கணினி எங்கே கவனித்தது என்பதை மட்டும் காட்டுகிறது."
            );
            default -> new LocalizedView(
                "ta", "தமிழ்", "Tamil", "பரிசோதனை முடிவு", "உறுதியற்றது — மருத்துவர் ஆலோசனை தேவை",
                "இந்த முடிவு உறுதியற்றது",
                "படம் மங்கலாகவோ அல்லது முடிவு நிலையாகவோ இல்லாததால் இதை நம்ப முடியாது.",
                "அடுத்து என்ன செய்ய வேண்டும்", "தயவுசெய்து நல்ல வெளிச்சத்தில் தெளிவான புதிய படம் எடுக்கவும் அல்லது கண் மருத்துவரைச் சந்திக்கவும்.",
                "கல்வி மற்றும் ஆராய்ச்சி கருவி மட்டுமே · கணினி மருத்துவர் அல்ல.", "முடிவைக் கேளுங்கள்",
                "இந்த முடிவு உறுதியற்றது. தயவுசெய்து நல்ல வெளிச்சத்தில் தெளிவான படம் எடுக்கவும் அல்லது கண் மருத்துவரைப் பாருங்கள்.",
                "படத்தின் தெளிவு", lv.getOrDefault(q, q), "முடிவின் நிலைத்தன்மை", lv.getOrDefault(s, s),
                "கவன நிலைத்தன்மை", lv.getOrDefault(c, c), "நிறமிடப்பட்ட பகுதி கணினி எங்கே கவனித்தது என்பதை மட்டும் காட்டுகிறது."
            );
        };
    }

    private LocalizedView buildBengali(String summary, String q, String s, String c) {
        Map<String, String> lv = Map.of(
            "Good", "পরিষ্কার", "Borderline", "মোটামুটি", "Poor", "ঝাপসা বা অন্ধকার",
            "High", "স্থির", "Moderate", "সামান্য পরিবর্তনশীল", "Low", "অস্থির"
        );
        return switch (summary) {
            case "SCREENING_POSSIBLE_SIGNS" -> new LocalizedView(
                "bn", "বাংলা", "Bengali", "স্ক্রিনিং ফলাফল", "সম্ভাব্য লক্ষণ",
                "চক্ষু বিশেষজ্ঞের কাছে চোখ পরীক্ষা করানো উচিত",
                "এই ছবিতে ডায়াবেটিসজনিত চোখের পরিবর্তনের মতো কিছু ছোট দাগ দেখা গেছে। এটি চূড়ান্ত রোগ নির্ণয় নয়।",
                "এরপর কী করবেন", "অনুগ্রহ করে দ্রুত একজন চক্ষু বিশেষজ্ঞের কাছে গিয়ে সম্পূর্ণ চোখ পরীক্ষা করান।",
                "শুধুমাত্র শিক্ষামূলক ও গবেষণা টুল · কম্পিউটার ডাক্তার নয়।", "ফলাফল শুনুন",
                "আপনার চোখের পরীক্ষার ফলাফল তৈরি হয়েছে। ছবিটি পরিষ্কার এবং এতে এমন কিছু ছোট চিহ্ন দেখা গেছে যা চক্ষু ডাক্তারের দেখা উচিত। অনুগ্রহ করে দ্রুত একজন চক্ষু বিশেষজ্ঞের সাথে দেখা করুন।",
                "ছবির স্বচ্ছতা", lv.getOrDefault(q, q), "ফলাফলের স্থায়িত্ব", lv.getOrDefault(s, s),
                "ফোকাসের সামঞ্জস্য", lv.getOrDefault(c, c), "রঙিন অংশ শুধু দেখায় কম্পিউটার ছবির কোন জায়গায় নজর দিয়েছে।"
            );
            case "SCREENING_NO_APPARENT_SIGNS" -> new LocalizedView(
                "bn", "বাংলা", "Bengali", "স্ক্রিনিং ফলাফল", "স্পষ্ট কোনো লক্ষণ নেই",
                "এই ছবিতে উল্লেখযোগ্য কোনো লক্ষণ দেখা যায়নি",
                "ছবিটি পরিষ্কার ছিল এবং বড় কোনো সতর্কতামূলক লক্ষণ পাওয়া যায়নি। কম্পিউটার ডাক্তারের বিকল্প নয়।",
                "এরপর কী করবেন", "আপনার ডাক্তারের পরামর্শ অনুযায়ী নিয়মিত চোখ পরীক্ষা চালিয়ে যান।",
                "শুধুমাত্র শিক্ষামূলক ও গবেষণা টুল · কম্পিউটার ডাক্তার নয়।", "ফলাফল শুনুন",
                "আপনার চোখের পরীক্ষার ফলাফল তৈরি হয়েছে। ছবিটি পরিষ্কার এবং বড় কোনো লক্ষণ দেখা যায়নি। নিয়মিত চক্ষু ডাক্তারের কাছে পরীক্ষা করিয়ে নেবেন।",
                "ছবির স্বচ্ছতা", lv.getOrDefault(q, q), "ফলাফলের স্থায়িত্ব", lv.getOrDefault(s, s),
                "ফোকাসের সামঞ্জস্য", lv.getOrDefault(c, c), "রঙিন অংশ শুধু দেখায় কম্পিউটার ছবির কোন জায়গায় নজর দিয়েছে।"
            );
            default -> new LocalizedView(
                "bn", "বাংলা", "Bengali", "স্ক্রিনিং ফলাফল", "অনিশ্চিত — ডাক্তারের পরামর্শ নিন",
                "এই ফলাফলটি অনিশ্চিত",
                "ছবি ঝাপসা বা ফলাফল অস্থির হওয়ায় এর ওপর ভরসা করা নিরাপদ নয়।",
                "এরপর কী করবেন", "অনুগ্রহ করে ভালো আলোতে পরিষ্কার ছবি তুলুন অথবা চক্ষু ডাক্তার দেখান।",
                "শুধুমাত্র শিক্ষামূলক ও গবেষণা টুল · কম্পিউটার ডাক্তার নয়।", "ফলাফল শুনুন",
                "এই ফলাফলটি অনিশ্চিত। অনুগ্রহ করে ভালো আলোতে আরেকটি পরিষ্কার ছবি তুলুন অথবা চক্ষু ডাক্তারের সাথে দেখা করুন।",
                "ছবির স্বচ্ছতা", lv.getOrDefault(q, q), "ফলাফলের স্থায়িত্ব", lv.getOrDefault(s, s),
                "ফোকাসের সামঞ্জস্য", lv.getOrDefault(c, c), "রঙিন অংশ শুধু দেখায় কম্পিউটার ছবির কোন জায়গায় নজর দিয়েছে।"
            );
        };
    }
}
