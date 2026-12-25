import type { ScreeningResult, SupportedLanguage } from './types';

export interface LanguageMetadata {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  speechLocale: string;
  tier: 'Version 1 Primary' | 'Rural India Architecture';
}

export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    speechLocale: 'en-IN',
    tier: 'Version 1 Primary',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    speechLocale: 'hi-IN',
    tier: 'Version 1 Primary',
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    speechLocale: 'kn-IN',
    tier: 'Rural India Architecture',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    speechLocale: 'mr-IN',
    tier: 'Rural India Architecture',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    speechLocale: 'ta-IN',
    tier: 'Rural India Architecture',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    speechLocale: 'bn-IN',
    tier: 'Rural India Architecture',
  },
];

export interface LocalizedScreeningMessage {
  language: SupportedLanguage;
  languageName: string;
  englishLanguageName: string;
  speechLocale: string;
  sectionHeader: string;
  outcomeBadge: string;
  headline: string;
  bodyMessage: string;
  nextStepAction: string;
  safetyNotice: string;
  voiceScript: string;
  labels: {
    aiModelScore: string;
    imageQuality: string;
    predictionStability: string;
    explanationConsistency: string;
    reliabilityStatus: string;
    xaiCaption: string;
    nextStepHeading: string;
    listenButton: string;
  };
  translatedValues: {
    quality: string;
    stability: string;
    consistency: string;
    reliability: string;
  };
}

interface TranslationPack {
  sectionHeader: string;
  labels: LocalizedScreeningMessage['labels'];
  levels: {
    Good: string;
    Borderline: string;
    Poor: string;
    High: string;
    Moderate: string;
    Low: string;
    ACCEPTABLE_SCREENING_DISPLAY: string;
    UNCERTAIN_HUMAN_REVIEW: string;
  };
  outcomes: {
    SCREENING_POSSIBLE_SIGNS: {
      badge: string;
      headline: string;
      body: string;
      nextStep: string;
      spoken: string;
    };
    SCREENING_NO_APPARENT_SIGNS: {
      badge: string;
      headline: string;
      body: string;
      nextStep: string;
      spoken: string;
    };
    UNCERTAIN_LOW_QUALITY: {
      badge: string;
      headline: string;
      body: string;
      nextStep: string;
      spoken: string;
    };
    UNCERTAIN_RELIABILITY_FAILED: {
      badge: string;
      headline: string;
      body: string;
      nextStep: string;
      spoken: string;
    };
    UNCERTAIN_BORDERLINE: {
      badge: string;
      headline: string;
      body: string;
      nextStep: string;
      spoken: string;
    };
  };
  safetyNotice: string;
}

const TRANSLATIONS: Record<SupportedLanguage, TranslationPack> = {
  en: {
    sectionHeader: 'Screening Result',
    labels: {
      aiModelScore: 'Raw AI score (not certainty)',
      imageQuality: 'Photo clarity',
      predictionStability: 'Result consistency',
      explanationConsistency: 'AI focus match',
      reliabilityStatus: 'Review status',
      xaiCaption:
        'Highlighted spots show where the AI looked in the photo. This is not a medical diagnosis.',
      nextStepHeading: 'What to do next',
      listenButton: 'Listen to Result',
    },
    levels: {
      Good: 'Clear',
      Borderline: 'Okay',
      Poor: 'Blurry or dark',
      High: 'Consistent',
      Moderate: 'Slightly varied',
      Low: 'Unstable',
      ACCEPTABLE_SCREENING_DISPLAY: 'Clear enough to show',
      UNCERTAIN_HUMAN_REVIEW: 'Uncertain — Needs eye doctor review',
    },
    outcomes: {
      SCREENING_POSSIBLE_SIGNS: {
        badge: 'Possible Signs Found',
        headline: 'An eye specialist should take a look at this scan',
        body: 'The screening tool noticed small spots in the retina photo that look similar to diabetic eye changes. This is only an early check, not a medical diagnosis.',
        nextStep:
          'Please visit an eye doctor or clinic soon for a proper eye examination.',
        spoken:
          'Here is your eye screening result. The photo is clear, and the tool noticed a few small spots that look similar to early diabetic eye changes. Remember, this tool is not a doctor. Please visit an eye specialist soon for a proper checkup.',
      },
      SCREENING_NO_APPARENT_SIGNS: {
        badge: 'No Apparent Signs',
        headline: 'No obvious signs were flagged in this eye photo',
        body: 'The photo was clear and stable, and the tool did not notice obvious warning signs. However, a computer check never replaces a real eye doctor.',
        nextStep:
          'Please keep up with your regular eye checkups as advised by your doctor.',
        spoken:
          'Here is your eye screening result. The photo is clear, and no obvious warning signs were noticed. Still, this tool is not a doctor, so please continue your regular eye checkups.',
      },
      UNCERTAIN_LOW_QUALITY: {
        badge: 'Uncertain — Retake Photo',
        headline: 'This eye photo is too blurry or dark to trust',
        body: 'Because the photo is unclear, any AI score on this image cannot be trusted. Dr.Screening safely refuses to guess.',
        nextStep:
          'Please take a brighter, clearer photo of the eye or visit an eye specialist.',
        spoken:
          'This result is uncertain. The eye photo is too dark or blurry to check safely. Please take a clearer photo in good light, or visit an eye doctor directly.',
      },
      UNCERTAIN_RELIABILITY_FAILED: {
        badge: 'Uncertain — Needs Doctor Review',
        headline: 'The AI result was not steady enough to trust',
        body: 'When tested with small lighting and framing checks, the AI answer changed too much. To keep you safe, the result is marked uncertain.',
        nextStep:
          'Please take a fresh eye photo and have an eye specialist review it.',
        spoken:
          'This result is uncertain. The tool gave an unsteady answer when double-checking the photo, so we should not rely on it. Please take another clear photo or ask an eye doctor to check it.',
      },
      UNCERTAIN_BORDERLINE: {
        badge: 'Uncertain — Needs Doctor Review',
        headline: 'This scan is borderline and needs a doctor’s eyes',
        body: 'The image sits close to the decision boundary and was not completely steady across safety checks.',
        nextStep:
          'Please share this eye scan with an eye specialist for a careful review.',
        spoken:
          'This result is uncertain. The scan looks borderline, so an eye specialist should look at it directly to give you the right advice.',
      },
    },
    safetyNotice:
      'Educational & research tool only · AI is not a doctor and does not diagnose.',
  },
  hi: {
    sectionHeader: 'जांच का परिणाम',
    labels: {
      aiModelScore: 'मॉडल का स्कोर (पक्का नहीं)',
      imageQuality: 'फोटो की सफाई',
      predictionStability: 'परिणाम की स्थिरता',
      explanationConsistency: 'फोकस की स्थिरता',
      reliabilityStatus: 'भरोसे की स्थिति',
      xaiCaption:
        'रंगीन हिस्सा सिर्फ यह दिखाता है कि कंप्यूटर ने फोटो के किस भाग को देखा। यह बीमारी की पुष्टि नहीं है।',
      nextStepHeading: 'आगे क्या करें',
      listenButton: 'परिणाम सुनें',
    },
    levels: {
      Good: 'साफ',
      Borderline: 'ठीक-ठाक',
      Poor: 'धुंधली या कम रोशनी',
      High: 'स्थिर',
      Moderate: 'थोड़ा बदलाव',
      Low: 'अस्थिर',
      ACCEPTABLE_SCREENING_DISPLAY: 'दिखाने के लिए उपयुक्त',
      UNCERTAIN_HUMAN_REVIEW: 'अनिश्चित — डॉक्टर से जांच कराएं',
    },
    outcomes: {
      SCREENING_POSSIBLE_SIGNS: {
        badge: 'संभावित संकेत मिले',
        headline: 'आंखों के डॉक्टर से इसकी जांच करवाना जरूरी है',
        body: 'इस फोटो में ऐसे हल्के निशान दिखे हैं जो शुगर से जुड़ी आंखों की समस्या के शुरुआती संकेत हो सकते हैं। यह केवल शुरुआती जांच है, डॉक्टर की रिपोर्ट नहीं।',
        nextStep:
          'कृपया जल्द ही किसी नेत्र विशेषज्ञ या आंखों के डॉक्टर से अपनी आंखों की पूरी जांच करवाएं।',
        spoken:
          'आपकी आंख की जांच का परिणाम तैयार है। फोटो साफ है, और इसमें कुछ ऐसे छोटे निशान दिखे हैं जिन्हें आंखों के डॉक्टर को दिखाना जरूरी है। ध्यान रहे, यह कंप्यूटर डॉक्टर नहीं है। कृपया जल्द ही किसी आंखों के डॉक्टर से जांच करवाएं।',
      },
      SCREENING_NO_APPARENT_SIGNS: {
        badge: 'कोई बड़ा संकेत नहीं',
        headline: 'इस फोटो में कोई स्पष्ट समस्या नहीं दिखी',
        body: 'फोटो साफ थी और जांच में कोई बड़ा संकेत नहीं मिला। फिर भी, कंप्यूटर जांच कभी भी डॉक्टर की जगह नहीं ले सकती।',
        nextStep:
          'अपने डॉक्टर की सलाह के अनुसार समय-समय पर आंखों की नियमित जांच करवाते रहें।',
        spoken:
          'आपकी आंख की जांच का परिणाम तैयार है। फोटो साफ है और इसमें कोई बड़ा संकेत नहीं मिला है। फिर भी यह कंप्यूटर डॉक्टर की जगह नहीं ले सकता, इसलिए समय पर आंखों की जांच करवाते रहें।',
      },
      UNCERTAIN_LOW_QUALITY: {
        badge: 'अनिश्चित — दोबारा फोटो लें',
        headline: 'यह फोटो धुंधली या बहुत अंधेरी है',
        body: 'फोटो साफ न होने के कारण कंप्यूटर के स्कोर पर भरोसा नहीं किया जा सकता। आपकी सुरक्षा के लिए परिणाम को अनिश्चित रखा गया है।',
        nextStep:
          'कृपया अच्छी रोशनी में दोबारा साफ फोटो लें या सीधे आंखों के डॉक्टर को दिखाएं।',
        spoken:
          'यह परिणाम अनिश्चित है। आंख की यह फोटो बहुत धुंधली या अंधेरी है, इसलिए इस पर भरोसा नहीं किया जा सकता। कृपया अच्छी रोशनी में साफ फोटो दोबारा लें या आंखों के डॉक्टर से मिलें।',
      },
      UNCERTAIN_RELIABILITY_FAILED: {
        badge: 'अनिश्चित — डॉक्टर की सलाह लें',
        headline: 'कंप्यूटर का परिणाम पूरी तरह स्थिर नहीं है',
        body: 'फोटो की दोबारा जांच करने पर परिणाम बार-बार बदल रहा था। इसलिए इस नतीजे पर भरोसा करना सही नहीं है।',
        nextStep:
          'कृपया एक नई साफ फोटो लें और आंखों के डॉक्टर से जांच करवाएं।',
        spoken:
          'यह परिणाम अनिश्चित है। दोबारा जांच करने पर कंप्यूटर का जवाब स्थिर नहीं रहा, इसलिए इस पर भरोसा न करें। कृपया नई साफ फोटो लें या आंखों के डॉक्टर से जांच करवाएं।',
      },
      UNCERTAIN_BORDERLINE: {
        badge: 'अनिश्चित — डॉक्टर की सलाह लें',
        headline: 'इस फोटो की जांच डॉक्टर द्वारा होना जरूरी है',
        body: 'यह परिणाम सीमा के बहुत करीब है और पूरी तरह पक्का नहीं है।',
        nextStep:
          'कृपया इस रिपोर्ट और आंख की फोटो को किसी नेत्र विशेषज्ञ को दिखाएं।',
        spoken:
          'यह परिणाम अनिश्चित है। यह जांच सीमा पर है, इसलिए सही सलाह के लिए कृपया आंखों के डॉक्टर से जांच करवाएं।',
      },
    },
    safetyNotice:
      'यह केवल शिक्षा और शोध के लिए है · कंप्यूटर डॉक्टर नहीं है।',
  },
  kn: {
    sectionHeader: 'ತಪಾಸಣಾ ಫಲಿತಾಂಶ',
    labels: {
      aiModelScore: 'ಕಂಪ್ಯೂಟರ್ ಅಂಕ (ಖಚಿತವಲ್ಲ)',
      imageQuality: 'ಚಿತ್ರದ ಸ್ಪಷ್ಟತೆ',
      predictionStability: 'ಫಲಿತಾಂಶದ ಸ್ಥಿರತೆ',
      explanationConsistency: 'ಗಮನದ ಸ್ಥಿರತೆ',
      reliabilityStatus: 'ನಂಬಿಕೆಯ ಸ್ಥಿತಿ',
      xaiCaption:
        'ಬಣ್ಣದ ಗುರುತು ಕಂಪ್ಯೂಟರ್ ಎಲ್ಲಿ ನೋಡಿದೆ ಎಂಬುದನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ. ಇದು ವೈದ್ಯಕೀಯ ನಿರ್ಣಯವಲ್ಲ.',
      nextStepHeading: 'ಮುಂದೇನು ಮಾಡಬೇಕು',
      listenButton: 'ಫಲಿತಾಂಶ ಕೇಳಿ',
    },
    levels: {
      Good: 'ಸ್ಪಷ್ಟವಾಗಿದೆ',
      Borderline: 'ಸಾಧಾರಣ',
      Poor: 'ಮಸುಕಾಗಿದೆ',
      High: 'ಸ್ಥಿರವಾಗಿದೆ',
      Moderate: 'ಸ್ವಲ್ಪ ಬದಲಾವಣೆ',
      Low: 'ಅಸ್ಥಿರವಾಗಿದೆ',
      ACCEPTABLE_SCREENING_DISPLAY: 'ತೋರಿಸಲು ಸೂಕ್ತವಾಗಿದೆ',
      UNCERTAIN_HUMAN_REVIEW: 'ಅನಿಶ್ಚಿತ — ವೈದ್ಯರ ಪರಿಶೀಲನೆ ಅಗತ್ಯ',
    },
    outcomes: {
      SCREENING_POSSIBLE_SIGNS: {
        badge: 'ಸಂಭವನೀಯ ಲಕ್ಷಣಗಳು',
        headline: 'ಕಣ್ಣಿನ ವೈದ್ಯರಿಂದ ಪರಿಶೀಲನೆ ಮಾಡಿಸಿಕೊಳ್ಳುವುದು ಉತ್ತಮ',
        body: 'ಈ ಕಣ್ಣಿನ ಚಿತ್ರದಲ್ಲಿ ಸಕ್ಕರೆ ಕಾಯಿಲೆಗೆ ಸಂಬಂಧಿಸಿದ ಕೆಲವು ಸಣ್ಣ ಬದಲಾವಣೆಗಳಂತೆ ಕಾಣುವ ಗುರುತುಗಳಿವೆ. ಇದು ಕೇವಲ ಪ್ರಾಥಮಿಕ ಸೂಚನೆ ಮಾತ್ರ, ವೈದ್ಯಕೀಯ ತೀರ್ಪಲ್ಲ.',
        nextStep:
          'ದಯವಿಟ್ಟು ಶೀಘ್ರದಲ್ಲೇ ನೇತ್ರ ತಜ್ಞರನ್ನು ಭೇಟಿ ಮಾಡಿ ಕಣ್ಣಿನ ಸಂಪೂರ್ಣ ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ.',
        spoken:
          'ನಿಮ್ಮ ಕಣ್ಣಿನ ತಪಾಸಣಾ ಫಲಿತಾಂಶ ಸಿದ್ಧವಾಗಿದೆ. ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿದೆ ಮತ್ತು ಇದರಲ್ಲಿ ಕಣ್ಣಿನ ವೈದ್ಯರು ಗಮನಿಸಬೇಕಾದ ಕೆಲವು ಸಣ್ಣ ಗುರುತುಗಳು ಕಂಡುಬಂದಿವೆ. ನೆನಪಿಡಿ, ಈ ಯಂತ್ರವು ವೈದ್ಯರಲ್ಲ. ದಯವಿಟ್ಟು ಶೀಘ್ರದಲ್ಲೇ ಕಣ್ಣಿನ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.',
      },
      SCREENING_NO_APPARENT_SIGNS: {
        badge: 'ಸ್ಪಷ್ಟ ಲಕ್ಷಣಗಳಿಲ್ಲ',
        headline: 'ಈ ಚಿತ್ರದಲ್ಲಿ ಯಾವುದೇ ಪ್ರಮುಖ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
        body: 'ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿದೆ ಮತ್ತು ದೊಡ್ಡ ಎಚ್ಚರಿಕೆಯ ಗುರುತುಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಆದರೆ ಕಂಪ್ಯೂಟರ್ ಎಂದಿಗೂ ಕಣ್ಣಿನ ವೈದ್ಯರಿಗೆ ಬದಲಿಯಲ್ಲ.',
        nextStep:
          'ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯಂತೆ ನಿಯಮಿತವಾಗಿ ಕಣ್ಣಿನ ತಪಾಸಣೆಯನ್ನು ಮುಂದುವರಿಸಿ.',
        spoken:
          'ನಿಮ್ಮ ಕಣ್ಣಿನ ತಪಾಸಣಾ ಫಲಿತಾಂಶ ಸಿದ್ಧವಾಗಿದೆ. ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿದೆ ಮತ್ತು ಯಾವುದೇ ಪ್ರಮುಖ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಆದರೂ, ನಿಯಮಿತವಾಗಿ ಕಣ್ಣಿನ ವೈದ್ಯರ ಬಳಿ ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳುವುದನ್ನು ಮುಂದುವರಿಸಿ.',
      },
      UNCERTAIN_LOW_QUALITY: {
        badge: 'ಅನಿಶ್ಚಿತ — ಮತ್ತೆ ಚಿತ್ರ ತೆಗೆಯಿರಿ',
        headline: 'ಈ ಚಿತ್ರವು ತುಂಬಾ ಮಸುಕಾಗಿದೆ ಅಥವಾ ಕತ್ತಲೆಯಾಗಿದೆ',
        body: 'ಚಿತ್ರ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲದ ಕಾರಣ ಇದರ ಮೇಲೆ ನಂಬಿಕೆ ಇಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಸುರಕ್ಷತೆಗಾಗಿ ಫಲಿತಾಂಶವನ್ನು ಅನಿಶ್ಚಿತ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.',
        nextStep:
          'ದಯವಿಟ್ಟು ಉತ್ತಮ ಬೆಳಕಿನಲ್ಲಿ ಸ್ಪಷ್ಟವಾದ ಹೊಸ ಚಿತ್ರ ತೆಗೆಯಿರಿ ಅಥವಾ ಕಣ್ಣಿನ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.',
        spoken:
          'ಈ ಫಲಿತಾಂಶವು ಅನಿಶ್ಚಿತವಾಗಿದೆ. ಕಣ್ಣಿನ ಚಿತ್ರವು ತುಂಬಾ ಮಸುಕಾಗಿರುವುದರಿಂದ ಇದನ್ನು ನಂಬಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಉತ್ತಮ ಬೆಳಕಿನಲ್ಲಿ ಮತ್ತೊಂದು ಸ್ಪಷ್ಟ ಚಿತ್ರ ತೆಗೆಯಿರಿ ಅಥವಾ ಕಣ್ಣಿನ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.',
      },
      UNCERTAIN_RELIABILITY_FAILED: {
        badge: 'ಅನಿಶ್ಚಿತ — ವೈದ್ಯರ ಸಲಹೆ ಪಡೆಯಿರಿ',
        headline: 'ಕಂಪ್ಯೂಟರ್ ಫಲಿತಾಂಶವು ಸ್ಥಿರವಾಗಿಲ್ಲ',
        body: 'ಚಿತ್ರವನ್ನು ಮರುಪರೀಕ್ಷಿಸಿದಾಗ ಉತ್ತರ ಬದಲಾಗುತ್ತಿದೆ. ಆದ್ದರಿಂದ ಈ ಅಂಕವನ್ನು ನಂಬುವುದು ಸುರಕ್ಷಿತವಲ್ಲ.',
        nextStep:
          'ದಯವಿಟ್ಟು ಹೊಸ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ತೆಗೆಯಿರಿ ಮತ್ತು ಕಣ್ಣಿನ ವೈದ್ಯರಿಂದ ಪರಿಶೀಲಿಸಿಕೊಳ್ಳಿ.',
        spoken:
          'ಈ ಫಲಿತಾಂಶವು ಅನಿಶ್ಚಿತವಾಗಿದೆ. ಮರುಪರೀಕ್ಷೆಯಲ್ಲಿ ಉತ್ತರ ಸ್ಥಿರವಾಗಿಲ್ಲದ ಕಾರಣ ಇದನ್ನು ನಂಬಬೇಡಿ. ದಯವಿಟ್ಟು ಹೊಸ ಚಿತ್ರ ತೆಗೆಯಿರಿ ಮತ್ತು ಕಣ್ಣಿನ ವೈದ್ಯರ ಸಲಹೆ ಪಡೆಯಿರಿ.',
      },
      UNCERTAIN_BORDERLINE: {
        badge: 'ಅನಿಶ್ಚಿತ — ವೈದ್ಯರ ಸಲಹೆ ಪಡೆಯಿರಿ',
        headline: 'ಈ ಚಿತ್ರವನ್ನು ನೇತ್ರ ತಜ್ಞರು ಪರಿಶೀಲಿಸಬೇಕಾಗಿದೆ',
        body: 'ಫಲಿತಾಂಶವು ಗಡಿರೇಖೆಯಲ್ಲಿದ್ದು ಸಂಪೂರ್ಣವಾಗಿ ಖಚಿತವಾಗಿಲ್ಲ.',
        nextStep: 'ದಯವಿಟ್ಟು ಈ ಚಿತ್ರವನ್ನು ಕಣ್ಣಿನ ವೈದ್ಯರಿಗೆ ತೋರಿಸಿ ಸಲಹೆ ಪಡೆಯಿರಿ.',
        spoken:
          'ಈ ಫಲಿತಾಂಶವು ಅನಿಶ್ಚಿತವಾಗಿದೆ. ಸರಿಯಾದ ಸಲಹೆಗಾಗಿ ದಯವಿಟ್ಟು ಕಣ್ಣಿನ ವೈದ್ಯರಿಂದ ಪರೀಕ್ಷಿಸಿಕೊಳ್ಳಿ.',
      },
    },
    safetyNotice: 'ಶೈಕ್ಷಣಿಕ ಮತ್ತು ಸಂಶೋಧನಾ ಸಾಧನ ಮಾತ್ರ · ಕಂಪ್ಯೂಟರ್ ವೈದ್ಯರಲ್ಲ.',
  },
  mr: {
    sectionHeader: 'तपासणीचा निकाल',
    labels: {
      aiModelScore: 'मॉडेलचा स्कोर (अंतिम नाही)',
      imageQuality: 'फोटोची स्पष्टता',
      predictionStability: 'निकालाची स्थिरता',
      explanationConsistency: 'लक्ष केंद्रित स्थिरता',
      reliabilityStatus: 'विश्वासार्हता स्थिती',
      xaiCaption:
        'रंगीत भाग फक्त संगणकाने फोटोच्या कोणत्या भागाकडे पाहिले ते दाखवतो. हा वैद्यकीय सल्ला नाही.',
      nextStepHeading: 'पुढे काय करावे',
      listenButton: 'निकाल ऐका',
    },
    levels: {
      Good: 'स्पष्ट',
      Borderline: 'मध्यम',
      Poor: 'अस्पष्ट किंवा अंधारलेला',
      High: 'स्थिर',
      Moderate: 'थोडा बदल',
      Low: 'अस्थिर',
      ACCEPTABLE_SCREENING_DISPLAY: 'दाखवण्यास योग्य',
      UNCERTAIN_HUMAN_REVIEW: 'अनिश्चित — डॉक्टरांची तपासणी आवश्यक',
    },
    outcomes: {
      SCREENING_POSSIBLE_SIGNS: {
        badge: 'संभाव्य लक्षणे',
        headline: 'नेत्रतज्ञांकडून डोळ्यांची तपासणी करून घ्यावी',
        body: 'या फोटोमध्ये मधुमेहामुळे डोळ्यांवर होणाऱ्या बदलांसारखे काही लहान ठिपके दिसले आहेत. ही फक्त प्राथमिक तपासणी आहे, वैद्यकीय निदान नाही.',
        nextStep:
          'कृपया लवकरात लवकर डोळ्यांच्या डॉक्टरांची भेट घेऊन संपूर्ण तपासणी करा.',
        spoken:
          'तुमच्या डोळ्यांच्या तपासणीचा निकाल तयार आहे. फोटो स्पष्ट आहे आणि त्यामध्ये काही लहान खुणा दिसल्या आहेत ज्या नेत्रतज्ञांनी पाहणे गरजेचे आहे. लक्षात ठेवा, हा संगणक डॉक्टर नाही. कृपया लवकरच डोळ्यांच्या डॉक्टरांकडे जा.',
      },
      SCREENING_NO_APPARENT_SIGNS: {
        badge: 'स्पष्ट लक्षणे नाहीत',
        headline: 'या फोटोमध्ये कोणतीही मोठी लक्षणे आढळली नाहीत',
        body: 'फोटो स्पष्ट होता आणि कोणतेही मोठे संकेत दिसले नाहीत. तरीही, संगणक तपासणी डॉक्टरांची जागा घेऊ शकत नाही.',
        nextStep:
          'डॉक्टरांच्या सल्ल्यानुसार नियमित डोळ्यांची तपासणी सुरू ठेवा.',
        spoken:
          'तुमच्या डोळ्यांच्या तपासणीचा निकाल तयार आहे. फोटो स्पष्ट आहे आणि कोणतीही मोठी लक्षणे दिसलेली नाहीत. तरीही, नियमितपणे डोळ्यांची तपासणी करून घेत राहा.',
      },
      UNCERTAIN_LOW_QUALITY: {
        badge: 'अनिश्चित — पुन्हा फोटो घ्या',
        headline: 'हा फोटो खूप अस्पष्ट किंवा अंधारलेला आहे',
        body: 'फोटो स्पष्ट नसल्यामुळे या निकालावर विश्वास ठेवता येत नाही. सुरक्षिततेसाठी निकाल अनिश्चित ठेवला आहे.',
        nextStep:
          'कृपया चांगल्या प्रकाशात स्पष्ट फोटो पुन्हा घ्या किंवा डोळ्यांच्या डॉक्टरांना दाखवा.',
        spoken:
          'हा निकाल अनिश्चित आहे. डोळ्याचा हा फोटो खूप अस्पष्ट किंवा अंधारलेला असल्यामुळे त्यावर विश्वास ठेवता येणार नाही. कृपया चांगल्या प्रकाशात पुन्हा स्पष्ट फोटो घ्या किंवा डोळ्यांच्या डॉक्टरांना भेटा.',
      },
      UNCERTAIN_RELIABILITY_FAILED: {
        badge: 'अनिश्चित — डॉक्टरांचा सल्ला घ्या',
        headline: 'संगणकाचा निकाल स्थिर नाही',
        body: 'फोटोची पुन्हा पडताळणी केल्यावर निकाल बदलत होता, त्यामुळे यावर विसंबून राहणे सुरक्षित नाही.',
        nextStep:
          'कृपया नवीन स्पष्ट फोटो घ्या आणि डोळ्यांच्या डॉक्टरांकडून तपासून घ्या.',
        spoken:
          'हा निकाल अनिश्चित आहे. पडताळणी करताना निकाल स्थिर राहिला नाही, त्यामुळे यावर अवलंबून राहू नका. कृपया नवीन फोटो घ्या आणि डोळ्यांच्या डॉक्टरांचा सल्ला घ्या.',
      },
      UNCERTAIN_BORDERLINE: {
        badge: 'अनिश्चित — डॉक्टरांचा सल्ला घ्या',
        headline: 'या फोटोसाठी नेत्रतज्ञांचा सल्ला आवश्यक आहे',
        body: 'निकाल सीमेवर आहे आणि पूर्णपणे खात्रीशीर नाही.',
        nextStep: 'कृपया हा फोटो डोळ्यांच्या डॉक्टरांना दाखवा.',
        spoken:
          'हा निकाल अनिश्चित आहे. योग्य सल्ल्यासाठी कृपया डोळ्यांच्या डॉक्टरांकडून तपासणी करून घ्या.',
      },
    },
    safetyNotice: 'केवळ शैक्षणिक आणि संशोधन साधन · संगणक डॉक्टर नाही.',
  },
  ta: {
    sectionHeader: 'பரிசோதனை முடிவு',
    labels: {
      aiModelScore: 'கணினி மதிப்பெண் (உறுதி அல்ல)',
      imageQuality: 'படத்தின் தெளிவு',
      predictionStability: 'முடிவின் நிலைத்தன்மை',
      explanationConsistency: 'கவன நிலைத்தன்மை',
      reliabilityStatus: 'நம்பகத்தன்மை',
      xaiCaption:
        'நிறமிடப்பட்ட பகுதி கணினி எங்கே கவனித்தது என்பதை மட்டும் காட்டுகிறது. இது மருத்துவ முடிவு அல்ல.',
      nextStepHeading: 'அடுத்து என்ன செய்ய வேண்டும்',
      listenButton: 'முடிவைக் கேளுங்கள்',
    },
    levels: {
      Good: 'தெளிவானது',
      Borderline: 'சுமார்',
      Poor: 'மங்கலானது அல்லது இருண்டது',
      High: 'நிலையானது',
      Moderate: 'சிறிது மாறுபடுகிறது',
      Low: 'நிலையற்றது',
      ACCEPTABLE_SCREENING_DISPLAY: 'காண்பிக்க ஏற்றது',
      UNCERTAIN_HUMAN_REVIEW: 'உறுதியற்றது — மருத்துவர் ஆய்வு தேவை',
    },
    outcomes: {
      SCREENING_POSSIBLE_SIGNS: {
        badge: 'சாத்தியமான அறிகுறிகள்',
        headline: 'கண் மருத்துவரை அணுகி பரிசோதிப்பது நல்லது',
        body: 'இந்தப் படத்தில் சர்க்கரை நோயால் கண்ணில் ஏற்படும் மாற்றங்களைப் போன்ற சில சிறிய புள்ளிகள் தென்படுகின்றன. இது ஆரம்பத் தகவல் மட்டுமே, மருத்துவத் தீர்ப்பு அல்ல.',
        nextStep:
          'தயவுசெய்து விரைவில் கண் மருத்துவரைச் சந்தித்து முழுமையான பரிசோதனை செய்து கொள்ளுங்கள்.',
        spoken:
          'உங்கள் கண் பரிசோதனை முடிவு தயாராக உள்ளது. படம் தெளிவாக உள்ளது, ஆனால் கண் மருத்துவர் பார்க்க வேண்டிய சில சிறிய அடையாளங்கள் தென்படுகின்றன. இந்தக் கருவி மருத்துவர் அல்ல. தயவுசெய்து விரைவில் கண் மருத்துவரைச் சந்தியுங்கள்.',
      },
      SCREENING_NO_APPARENT_SIGNS: {
        badge: 'தெளிவான அறிகுறிகள் இல்லை',
        headline: 'இந்தப் படத்தில் பெரிய அறிகுறிகள் எதுவும் தெரியவில்லை',
        body: 'படம் தெளிவாக இருந்தது, பெரிய எச்சரிக்கை அறிகுறிகள் எதுவும் இல்லை. இருப்பினும், கணினி ஒரு மருத்துவருக்கு மாற்றாகாது.',
        nextStep:
          'உங்கள் மருத்துவர் ஆலோசனைப்படி வழக்கமான கண் பரிசோதனையைத் தொடருங்கள்.',
        spoken:
          'உங்கள் கண் பரிசோதனை முடிவு தயாராக உள்ளது. படம் தெளிவாக உள்ளது, பெரிய அறிகுறிகள் எதுவும் இல்லை. ஆனாலும், வழக்கமான கண் பரிசோதனையைத் தொடருங்கள்.',
      },
      UNCERTAIN_LOW_QUALITY: {
        badge: 'உறுதியற்றது — மீண்டும் படம் எடுக்கவும்',
        headline: 'இந்தப் படம் மிகவும் மங்கலாகவோ இருட்டாகவோ உள்ளது',
        body: 'படம் தெளிவாக இல்லாததால் இந்த முடிவை நம்ப முடியாது. பாதுகாப்பிற்காக முடிவு உறுதியற்றதாகக் காட்டப்படுகிறது.',
        nextStep:
          'தயவுசெய்து நல்ல வெளிச்சத்தில் தெளிவான புதிய படம் எடுக்கவும் அல்லது கண் மருத்துவரைச் சந்திக்கவும்.',
        spoken:
          'இந்த முடிவு உறுதியற்றது. படம் மிகவும் மங்கலாகவோ இருட்டாகவோ இருப்பதால் இதை நம்ப முடியாது. தயவுசெய்து நல்ல வெளிச்சத்தில் தெளிவான படம் எடுக்கவும் அல்லது கண் மருத்துவரைப் பாருங்கள்.',
      },
      UNCERTAIN_RELIABILITY_FAILED: {
        badge: 'உறுதியற்றது — மருத்துவர் ஆலோசனை தேவை',
        headline: 'கணினியின் முடிவு நிலையாக இல்லை',
        body: 'படத்தை மறுபரிசோதனை செய்தபோது முடிவு மாறியது. எனவே இந்த மதிப்பெண்ணை நம்ப வேண்டாம்.',
        nextStep:
          'தயவுசெய்து புதிய தெளிவான படம் எடுத்து கண் மருத்துவரிடம் காட்டுங்கள்.',
        spoken:
          'இந்த முடிவு உறுதியற்றது. மறுபரிசோதனையில் முடிவு நிலையாக இல்லாததால் இதை நம்ப வேண்டாம். தயவுசெய்து புதிய படம் எடுத்து கண் மருத்துவரை அணுகுங்கள்.',
      },
      UNCERTAIN_BORDERLINE: {
        badge: 'உறுதியற்றது — மருத்துவர் ஆலோசனை தேவை',
        headline: 'இந்தப் படத்தைக் கண் மருத்துவர் பார்க்க வேண்டும்',
        body: 'முடிவு எல்லைக்கோட்டில் உள்ளதால் முழுமையாக உறுதிப்படுத்த முடியவில்லை.',
        nextStep: 'தயவுசெய்து கண் மருத்துவரைச் சந்தித்து ஆலோசனை பெறுங்கள்.',
        spoken:
          'இந்த முடிவு உறுதியற்றது. சரியான ஆலோசனைக்கு தயவுசெய்து கண் மருத்துவரைப் பாருங்கள்.',
      },
    },
    safetyNotice: 'கல்வி மற்றும் ஆராய்ச்சி கருவி மட்டுமே · கணினி மருத்துவர் அல்ல.',
  },
  bn: {
    sectionHeader: 'স্ক্রিনিং ফলাফল',
    labels: {
      aiModelScore: 'মডেলের স্কোর (নিশ্চিত নয়)',
      imageQuality: 'ছবির স্বচ্ছতা',
      predictionStability: 'ফলাফলের স্থায়িত্ব',
      explanationConsistency: 'ফোকাসের সামঞ্জস্য',
      reliabilityStatus: 'নির্ভরযোগ্যতা',
      xaiCaption:
        'রঙিন অংশ শুধু দেখায় কম্পিউটার ছবির কোন জায়গায় নজর দিয়েছে। এটি চিকিৎসা নির্ণয় নয়।',
      nextStepHeading: 'এরপর কী করবেন',
      listenButton: 'ফলাফল শুনুন',
    },
    levels: {
      Good: 'পরিষ্কার',
      Borderline: 'মোটামুটি',
      Poor: 'ঝাপসা বা অন্ধকার',
      High: 'স্থির',
      Moderate: 'সামান্য পরিবর্তনশীল',
      Low: 'অস্থির',
      ACCEPTABLE_SCREENING_DISPLAY: 'দেখানোর উপযোগী',
      UNCERTAIN_HUMAN_REVIEW: 'অনিশ্চিত — ডাক্তারের পরামর্শ নিন',
    },
    outcomes: {
      SCREENING_POSSIBLE_SIGNS: {
        badge: 'সম্ভাব্য লক্ষণ',
        headline: 'চক্ষু বিশেষজ্ঞের কাছে চোখ পরীক্ষা করানো উচিত',
        body: 'এই ছবিতে ডায়াবেটিসজনিত চোখের পরিবর্তনের মতো কিছু ছোট দাগ দেখা গেছে। এটি কেবল প্রাথমিক পরীক্ষা, কোনো চূড়ান্ত রোগ নির্ণয় নয়।',
        nextStep:
          'অনুগ্রহ করে দ্রুত একজন চক্ষু বিশেষজ্ঞের কাছে গিয়ে সম্পূর্ণ চোখ পরীক্ষা করান।',
        spoken:
          'আপনার চোখের পরীক্ষার ফলাফল তৈরি হয়েছে। ছবিটি পরিষ্কার এবং এতে এমন কিছু ছোট চিহ্ন দেখা গেছে যা চক্ষু ডাক্তারের দেখা উচিত। মনে রাখবেন, এই যন্ত্র ডাক্তার নয়। অনুগ্রহ করে দ্রুত একজন চক্ষু বিশেষজ্ঞের সাথে দেখা করুন।',
      },
      SCREENING_NO_APPARENT_SIGNS: {
        badge: 'স্পষ্ট কোনো লক্ষণ নেই',
        headline: 'এই ছবিতে উল্লেখযোগ্য কোনো লক্ষণ দেখা যায়নি',
        body: 'ছবিটি পরিষ্কার ছিল এবং বড় কোনো সতর্কতামূলক লক্ষণ পাওয়া যায়নি। তবুও, কম্পিউটার কখনোই ডাক্তারের বিকল্প নয়।',
        nextStep:
          'আপনার ডাক্তারের পরামর্শ অনুযায়ী নিয়মিত চোখ পরীক্ষা চালিয়ে যান।',
        spoken:
          'আপনার চোখের পরীক্ষার ফলাফল তৈরি হয়েছে। ছবিটি পরিষ্কার এবং বড় কোনো লক্ষণ দেখা যায়নি। তবুও নিয়মিত চক্ষু ডাক্তারের কাছে পরীক্ষা করিয়ে নেবেন।',
      },
      UNCERTAIN_LOW_QUALITY: {
        badge: 'অনিশ্চিত — আবার ছবি তুলুন',
        headline: 'এই ছবিটি খুব ঝাপসা বা অন্ধকার',
        body: 'ছবি পরিষ্কার না হওয়ায় এই ফলাফলের ওপর ভরসা করা নিরাপদ নয়। তাই ফলাফলটি অনিশ্চিত রাখা হয়েছে।',
        nextStep:
          'অনুগ্রহ করে ভালো আলোতে পরিষ্কার ছবি তুলুন অথবা সরাসরি চক্ষু ডাক্তার দেখান।',
        spoken:
          'এই ফলাফলটি অনিশ্চিত। চোখের ছবিটি খুব ঝাপসা বা অন্ধকার হওয়ায় এর ওপর ভরসা করা যাচ্ছে না। অনুগ্রহ করে ভালো আলোতে আরেকটি পরিষ্কার ছবি তুলুন অথবা চক্ষু ডাক্তারের সাথে দেখা করুন।',
      },
      UNCERTAIN_RELIABILITY_FAILED: {
        badge: 'অনিশ্চিত — ডাক্তারের পরামর্শ নিন',
        headline: 'কম্পিউটারের ফলাফলটি স্থির নয়',
        body: 'ছবিটি পুনরায় যাচাই করার সময় ফলাফল বদলে যাচ্ছিল। তাই এই স্কোরের ওপর নির্ভর করা উচিত নয়।',
        nextStep:
          'অনুগ্রহ করে নতুন একটি পরিষ্কার ছবি তুলুন এবং চক্ষু বিশেষজ্ঞকে দেখান।',
        spoken:
          'এই ফলাফলটি অনিশ্চিত। যাচাই করার সময় ফলাফল স্থির থাকেনি, তাই এর ওপর নির্ভর করবেন না। অনুগ্রহ করে নতুন ছবি তুলুন এবং চক্ষু ডাক্তারের পরামর্শ নিন।',
      },
      UNCERTAIN_BORDERLINE: {
        badge: 'অনিশ্চিত — ডাক্তারের পরামর্শ নিন',
        headline: 'এই ছবিটি চক্ষু বিশেষজ্ঞের দেখা প্রয়োজন',
        body: 'ফলাফলটি সীমানার কাছাকাছি থাকায় নিশ্চিতভাবে বলা যাচ্ছে না।',
        nextStep: 'অনুগ্রহ করে একজন চক্ষু ডাক্তারের পরামর্শ নিন।',
        spoken:
          'এই ফলাফলটি অনিশ্চিত। সঠিক পরামর্শের জন্য অনুগ্রহ করে একজন চক্ষু ডাক্তারের কাছে পরীক্ষা করান।',
      },
    },
    safetyNotice: 'শুধুমাত্র শিক্ষামূলক ও গবেষণা টুল · কম্পিউটার ডাক্তার নয়।',
  },
};

export function localizeScreeningResult(
  result: ScreeningResult,
  language: SupportedLanguage
): LocalizedScreeningMessage {
  const pack = TRANSLATIONS[language];
  const langMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];
  const outcome = pack.outcomes[result.reliability.summaryCode];

  const translatedValues = {
    quality: pack.levels[result.imageQuality.level],
    stability: pack.levels[result.predictionStability.level],
    consistency: pack.levels[result.explanationConsistency.level],
    reliability: pack.levels[result.reliability.status],
  };

  return {
    language,
    languageName: langMeta.nativeName,
    englishLanguageName: langMeta.name,
    speechLocale: langMeta.speechLocale,
    sectionHeader: pack.sectionHeader,
    outcomeBadge: outcome.badge,
    headline: outcome.headline,
    bodyMessage: outcome.body,
    nextStepAction: outcome.nextStep,
    safetyNotice: pack.safetyNotice,
    voiceScript: outcome.spoken,
    labels: pack.labels,
    translatedValues,
  };
}
