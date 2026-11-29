import type { PatientLanguage } from "@/lib/clinical/types";

export interface LandingCopy {
  headerStartIntake: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  trustSignals: [string, string, string];
  howHeading: string;
  howSubtitle: string;
  steps: Array<{ badge: string; title: string; body: string; tone: "cobalt" | "pine" }>;
  clinicsEyebrow: string;
  clinicsHeading: string;
  clinicsSubtitle: string;
  clinicsCards: Array<{ title: string; body: string }>;
  clinicsPilotCta: string;
  clinicsPortalCta: string;
  privacyHeading: string;
  privacySubtitle: string;
  privacyCards: Array<{ title: string; body: string }>;
  faqHeading: string;
  faqSubtitle: string;
  faqs: Array<{ question: string; answer: string }>;
  footerDisclaimer: string;
  footerPrivacy: string;
  footerTerms: string;
  footerContact: string;
  footerClinician: string;
}

const LANDING_COPY: Record<PatientLanguage, LandingCopy> = {
  en: {
    headerStartIntake: "Start intake",
    heroEyebrow: "Pre-consultation voice intake for clinics in India",
    heroTitle: "Every patient heard, in their own voice",
    heroSubtitle:
      "Patients often struggle to explain symptoms when they and their doctor speak different languages. Speak naturally in Marathi, Hindi, or English before your visit, check every captured word, and share a clear summary with your doctor.",
    heroPrimaryCta: "Start patient intake (मराठी / हिन्दी / EN)",
    heroSecondaryCta: "Clinician sign in",
    trustSignals: [
      "Marathi, Hindi & English",
      "Ready for OPD clinic pilots",
      "You review every word before sharing",
    ],
    howHeading: "Three steps before you see the doctor",
    howSubtitle:
      "Built so patients stay in control of their words from first recording to final confirmation.",
    steps: [
      {
        badge: "01 Speak",
        title: "Explain in Marathi, Hindi, or English",
        body: "Pick your preferred language, review initial consent, and describe your concern by voice (processed securely in real time) or typing. One short follow-up question at a time clarifies missing details.",
        tone: "cobalt",
      },
      {
        badge: "02 Verify",
        title: "Check, edit, and listen back",
        body: "Read your captured words and follow-up answers before submitting. Fix any misheard word by typing or re-recording while your original words remain saved in history.",
        tone: "cobalt",
      },
      {
        badge: "03 Share",
        title: "Confirm to send to your doctor",
        body: "Read or listen to the final summary in your language and confirm submission explicitly. A reference code appears once your clinic receives it.",
        tone: "pine",
      },
    ],
    clinicsEyebrow: "For clinics and outpatient doctors",
    clinicsHeading: "Clear pre-visit notes in the doctor's language",
    clinicsSubtitle:
      "Help busy OPDs reduce language friction before the patient enters the room, without changing your clinical judgment.",
    clinicsCards: [
      {
        title: "What doctors receive",
        body: "A structured intake note in English, Hindi, or Marathi alongside the patient's exact original words, correction history, and any unclear items flagged.",
      },
      {
        title: "How it fits your OPD workflow",
        body: "Patients complete intake on their own phone or a waiting-room tablet. Submissions appear in chronological order with clinician notes kept strictly separate.",
      },
      {
        title: "Pilot & deployment options",
        body: "Free OPD pilot setup for outpatient clinics and community health centers, with clinic-scoped access and zero patient fees.",
      },
    ],
    clinicsPilotCta: "Request a free clinic pilot",
    clinicsPortalCta: "Open clinician portal",
    privacyHeading: "Privacy, retention, and clinical safety",
    privacySubtitle:
      "Clear boundaries on who sees your summary, how long records are kept, and how your voice is handled.",
    privacyCards: [
      {
        title: "Supported languages",
        body: "Full patient interface, speech capture, and audio readback in Marathi, Hindi, and English. Doctors can view summaries in English, Hindi, or Marathi.",
      },
      {
        title: "Data retention & access",
        body: "Your voice audio is discarded immediately after transcription and never stored by default. Verified text summaries are visible only to authorized clinicians at your clinic and can be deleted upon request via your clinic desk or hello@vaanidoc.in.",
      },
      {
        title: "Non-diagnostic scope",
        body: "Reports clearly distinguish Yes, No, Unknown, and Not reported without guessing. VaaniDoc never diagnoses, prescribes, or reorders patients automatically.",
      },
    ],
    faqHeading: "Frequently asked questions",
    faqSubtitle: "Answers for patients and outpatient clinics.",
    faqs: [
      {
        question: "What if I'm not comfortable with my phone's microphone?",
        answer:
          "You do not have to use the microphone. You can type your symptoms directly at any step, or ask a family member or clinic staff member to type on your behalf.",
      },
      {
        question: "Can I type or edit my words if something was misheard?",
        answer:
          "Yes. After speaking, you review your captured transcript and can edit any word by typing or re-recording before you confirm submission.",
      },
      {
        question: "Who sees my summary, and how long is it kept?",
        answer:
          "Only authorized clinicians at your clinic can view your submitted summary. Raw voice audio is discarded right after transcription, and text records are kept only for your clinic's consultation workflow and can be deleted upon request.",
      },
      {
        question: "Is this a diagnosis or medical advice?",
        answer:
          "No. VaaniDoc only organizes what you report before your visit. All medical evaluation, diagnosis, and treatment decisions belong strictly to your doctor.",
      },
    ],
    footerDisclaimer:
      "VaaniDoc prepares pre-consultation notes only and does not provide medical diagnosis or treatment.",
    footerPrivacy: "Privacy Policy",
    footerTerms: "Terms of Use",
    footerContact: "hello@vaanidoc.in",
    footerClinician: "Clinician sign in",
  },
  mr: {
    headerStartIntake: "नोंदणी सुरू करा",
    heroEyebrow: "भारतातील बाह्यरुग्ण दवाखान्यांसाठी पूर्व-तपासणी आवाज सहाय्यक",
    heroTitle: "प्रत्येक रुग्ण ऐकला जाईल, त्याच्या स्वतःच्या भाषेत",
    heroSubtitle:
      "डॉक्टर आणि रुग्णाची भाषा वेगळी असल्यास त्रास नीट सांगणे कठीण होते. तपासणीपूर्वी मराठी, हिन्दी किंवा English मध्ये सहज बोला, प्रत्येक शब्द तपासा आणि डॉक्टरांच्या भाषेत स्पष्ट सारांश पाठवा.",
    heroPrimaryCta: "रुग्ण नोंदणी सुरू करा (मराठी / हिन्दी / EN)",
    heroSecondaryCta: "डॉक्टर लॉगिन",
    trustSignals: [
      "मराठी, हिन्दी आणि English",
      "OPD पायलटसाठी तयार",
      "तुम्ही तपासल्यानंतरच सारांश पाठवला जातो",
    ],
    howHeading: "डॉक्टरांना भेटण्यापूर्वी तीन सोप्या पायऱ्या",
    howSubtitle: "रुग्णाचे स्वतःचे शब्द सुरुवातीपासून शेवटच्या खात्रीपर्यंत सुरक्षित राहतात.",
    steps: [
      {
        badge: "01 बोला",
        title: "मराठी, हिन्दी किंवा English मध्ये सांगा",
        body: "तुमची भाषा निवडा, संमती द्या आणि आवाजाद्वारे (सुरक्षितपणे प्रक्रिया केलेला आवाज) किंवा टाइप करून तुमचा त्रास सांगा. राहिलेली माहिती विचारण्यासाठी एक छोटा प्रश्न विचारला जातो.",
        tone: "cobalt",
      },
      {
        badge: "02 तपासा",
        title: "मजकूर वाचा, दुरुस्त करा आणि ऐका",
        body: "पाठवण्यापूर्वी तुमचा नोंदवलेला त्रास आणि उत्तरे तपासा. चुकीचा शब्द टाइप करून किंवा पुन्हा बोलून सुधारा; तुमचे मूळ शब्द इतिहासात जतन राहतात.",
        tone: "cobalt",
      },
      {
        badge: "03 पाठवा",
        title: "खात्री करून डॉक्टरांना पाठवा",
        body: "तुमच्या भाषेतील अंतिम सारांश वाचा किंवा ऐका आणि पाठवण्याची खात्री करा. दवाखान्याकडे नोंद होताच संदर्भ क्रमांक दिसेल.",
        tone: "pine",
      },
    ],
    clinicsEyebrow: "दवाखाने आणि बाह्यरुग्ण डॉक्टरांसाठी",
    clinicsHeading: "डॉक्टरांच्या भाषेत स्पष्ट पूर्व-तपासणी सारांश",
    clinicsSubtitle:
      "रुग्ण कक्षात येण्यापूर्वीच भाषेतील अडथळा कमी करा आणि तपासणीचा वेळ वाचवा.",
    clinicsCards: [
      {
        title: "डॉक्टरांना काय मिळते",
        body: "English, हिन्दी किंवा मराठी भाषेतील मुद्देसूद सारांश, तसेच रुग्णाचे मूळ शब्द, सुधारणा इतिहास आणि अस्पष्ट नोंदींची खूण.",
      },
      {
        title: "OPD कामात कसे बसते",
        body: "रुग्ण स्वतःच्या फोनवर किंवा प्रतीक्षा कक्षातील टॅबलेटवर माहिती भरतात. नोंदी वेळेनुसार दिसतात आणि डॉक्टरांच्या नोट्स वेगळ्या राहतात.",
      },
      {
        title: "मोफत पायलट सुविधा",
        body: "बाह्यरुग्ण दवाखाने आणि आरोग्य केंद्रांसाठी मोफत पायलट सेटअप, रुग्णासाठी कोणतेही शुल्क नाही.",
      },
    ],
    clinicsPilotCta: "मोफत क्लिनिक पायलट मागवा",
    clinicsPortalCta: "डॉक्टर पोर्टल उघडा",
    privacyHeading: "गोपनीयता, डेटा जतन आणि सुरक्षितता",
    privacySubtitle: "तुमची माहिती कोण पाहू शकते आणि ती किती काळ ठेवली जाते याची स्पष्ट माहिती.",
    privacyCards: [
      {
        title: "उपलब्ध भाषा",
        body: "रुग्णांसाठी मराठी, हिन्दी आणि English मध्ये बोलण्याची व ऐकण्याची सोय. डॉक्टरांना English, हिन्दी किंवा मराठीत सारांश पाहता येतो.",
      },
      {
        title: "डेटा जतन आणि अधिकार",
        body: "लिखाण तयार होताच आवाजाचे रेकॉर्डिंग लगेच नष्ट केले जाते. तपासलेले मजकूर सारांश फक्त तुमच्या दवाखान्यातील अधिकृत डॉक्टरांना दिसतात आणि विनंतीवरून (hello@vaanidoc.in) काढून टाकता येतात.",
      },
      {
        title: "निदान किंवा औषध नाही",
        body: "अहवालात होय, नाही, माहित नाही आणि नोंदवलेले नाही हे स्पष्ट वेगळे दाखवले जाते. VaaniDoc कोणतेही निदान किंवा औषध सुचवत नाही.",
      },
    ],
    faqHeading: "नेहमी विचारले जाणारे प्रश्न",
    faqSubtitle: "रुग्ण आणि दवाखान्यांसाठी महत्त्वाची उत्तरे.",
    faqs: [
      {
        question: "मला फोनचा माइक वापरायचा नसेल तर?",
        answer:
          "माइक वापरणे बंधनकारक नाही. तुम्ही कोणत्याही टप्प्यावर थेट टाइप करून तुमचा त्रास सांगू शकता.",
      },
      {
        question: "एखादा शब्द चुकीचा नोंदवला गेला तर दुरुस्त करता येतो का?",
        answer:
          "होय. बोलल्यानंतर तुम्ही सर्व मजकूर पाहून टाइप करून किंवा पुन्हा बोलून दुरुस्ती करू शकता.",
      },
      {
        question: "माझा सारांश कोण पाहते आणि तो किती वेळ राहतो?",
        answer:
          "फक्त तुमच्या दवाखान्यातील अधिकृत डॉक्टर तुमचा सारांश पाहू शकतात. आवाजाची ऑडिओ फाईल लगेच काढून टाकली जाते आणि मजकूर विनंतीवरून डिलीट करता येतो.",
      },
      {
        question: "हे वैद्यकीय निदान आहे का?",
        answer:
          "नाही. VaaniDoc फक्त तपासणीपूर्वी तुमची तक्रार व्यवस्थित नोंदवते. सर्व वैद्यकीय निर्णय डॉक्टर घेतात.",
      },
    ],
    footerDisclaimer:
      "VaaniDoc फक्त डॉक्टर भेटीपूर्वी तक्रार नोंदवण्यासाठी आहे; येथून कोणतेही निदान किंवा उपचार दिले जात नाहीत.",
    footerPrivacy: "गोपनीयता धोरण",
    footerTerms: "वापर अटी",
    footerContact: "hello@vaanidoc.in",
    footerClinician: "डॉक्टर लॉगिन",
  },
  hi: {
    headerStartIntake: "शुरू करें",
    heroEyebrow: "भारत के बाह्यरोगी क्लीनिक के लिए पूर्व-परामर्श आवाज़ सहायक",
    heroTitle: "हर मरीज़ सुना जाएगा, अपनी ही भाषा में",
    heroSubtitle:
      "जब डॉक्टर और मरीज़ की भाषा अलग हो, तो परेशानी ठीक से समझाना मुश्किल होता है. जाँच से पहले मराठी, हिन्दी या English में सहज बोलें, हर शब्द जाँचें और डॉक्टर की भाषा में स्पष्ट सारांश भेजें.",
    heroPrimaryCta: "मरीज़ पंजीकरण शुरू करें (मराठी / हिन्दी / EN)",
    heroSecondaryCta: "डॉक्टर लॉगिन",
    trustSignals: [
      "मराठी, हिन्दी और English",
      "OPD पायलट के लिए तैयार",
      "आपकी पुष्टि के बाद ही डॉक्टर को भेजा जाता है",
    ],
    howHeading: "डॉक्टर से मिलने से पहले तीन आसान चरण",
    howSubtitle: "पहली रिकॉर्डिंग से अंतिम पुष्टि तक मरीज़ के शब्द उसके नियंत्रण में रहते हैं.",
    steps: [
      {
        badge: "01 बोलें",
        title: "मराठी, हिन्दी या English में बताएँ",
        body: "अपनी भाषा चुनें, सहमति दें और बोलकर (आपकी आवाज़ सुरक्षित रूप से प्रोसेस होती है) या टाइप करके अपनी समस्या बताएँ. छूटी जानकारी के लिए एक छोटा सवाल पूछा जाता है.",
        tone: "cobalt",
      },
      {
        badge: "02 जाँचें",
        title: "लिखा हुआ देखें, सुधारें और सुनें",
        body: "भेजने से पहले अपने शब्द और सवालों के जवाब जाँचें. किसी भी गलत शब्द को टाइप करके या दोबारा बोलकर सुधारें; आपके मूल शब्द इतिहास में सुरक्षित रहते हैं.",
        tone: "cobalt",
      },
      {
        badge: "03 भेजें",
        title: "पुष्टि करके डॉक्टर को भेजें",
        body: "अपनी भाषा में अंतिम सारांश पढ़ें या सुनें और भेजने की पुष्टि करें. क्लीनिक में दर्ज होते ही संदर्भ कोड मिल जाता है.",
        tone: "pine",
      },
    ],
    clinicsEyebrow: "क्लीनिक और बाह्यरोगी डॉक्टरों के लिए",
    clinicsHeading: "डॉक्टर की भाषा में स्पष्ट पूर्व-परामर्श सारांश",
    clinicsSubtitle:
      "मरीज़ के कक्ष में आने से पहले ही भाषा की बाधा कम करें और परामर्श का समय बचाएँ.",
    clinicsCards: [
      {
        title: "डॉक्टर को क्या मिलता है",
        body: "English, हिन्दी या मराठी में व्यवस्थित सारांश, साथ ही मरीज़ के मूल शब्द, सुधार का इतिहास और अस्पष्ट अंशों की जानकारी.",
      },
      {
        title: "OPD वर्कफ़्लो में फिट",
        body: "मरीज़ अपने फ़ोन या वेटिंग-रूम टैबलेट पर जानकारी देते हैं. सभी मामले समय के क्रम से दिखते हैं और डॉक्टर के नोट्स अलग रहते हैं.",
      },
      {
        title: "निःशुल्क पायलट विकल्प",
        body: "बाह्यरोगी क्लीनिक और स्वास्थ्य केंद्रों के लिए निःशुल्क पायलट सेटअप, मरीज़ों के लिए कोई शुल्क नहीं.",
      },
    ],
    clinicsPilotCta: "निःशुल्क क्लीनिक पायलट मांगें",
    clinicsPortalCta: "डॉक्टर पोर्टल खोलें",
    privacyHeading: "गोपनीयता, डेटा अवधि और सुरक्षा",
    privacySubtitle: "आपकी जानकारी कौन देख सकता है और कितने समय तक रखी जाती है.",
    privacyCards: [
      {
        title: "समर्थित भाषाएँ",
        body: "मरीज़ों के लिए मराठी, हिन्दी और English में बोलने और सुनने की सुविधा. डॉक्टर English, हिन्दी या मराठी में सारांश देख सकते हैं.",
      },
      {
        title: "डेटा अवधि और पहुँच",
        body: "लिखाई बनते ही आवाज़ की ऑडिओ तुरंत हटा दी जाती है. सत्यापित टेक्स्ट सारांश केवल आपके क्लीनिक के अधिकृत डॉक्टर देख सकते हैं और अनुरोध पर (hello@vaanidoc.in) हटाए जा सकते हैं.",
      },
      {
        title: "कोई निदान या दवा नहीं",
        body: "रिपोर्ट में हाँ, नहीं, पता नहीं और जानकारी नहीं को स्पष्ट अलग दिखाया जाता है. VaaniDoc कभी निदान या दवा नहीं लिखता.",
      },
    ],
    faqHeading: "अक्सर पूछे जाने वाले सवाल",
    faqSubtitle: "मरीज़ों और क्लीनिक के लिए मुख्य जानकारी.",
    faqs: [
      {
        question: "अगर मैं फ़ोन के माइक का उपयोग नहीं करना चाहूँ तो?",
        answer:
          "माइक का उपयोग ज़रूरी नहीं है. आप किसी भी चरण में सीधे टाइप करके अपनी परेशानी लिख सकते हैं.",
      },
      {
        question: "क्या मैं गलत सुना गया शब्द सुधार सकता हूँ?",
        answer:
          "हाँ. बोलने के बाद आप पूरा पाठ देख सकते हैं और पुष्टि करने से पहले टाइप या दोबारा बोलकर सुधार सकते हैं.",
      },
      {
        question: "मेरा सारांश कौन देखता है और यह कब तक रहता है?",
        answer:
          "केवल आपके क्लीनिक के अधिकृत डॉक्टर ही आपका सारांश देख सकते हैं. आवाज़ रिकॉर्डिंग तुरंत हटा दी जाती है और लिखित सारांश अनुरोध पर डिलीट किया जा सकता है.",
      },
      {
        question: "क्या यह मेडिकल निदान है?",
        answer:
          "नहीं. VaaniDoc केवल डॉक्टर से मिलने से पहले आपकी बात को व्यवस्थित करता है. सभी चिकित्सकीय निर्णय डॉक्टर ही लेते हैं.",
      },
    ],
    footerDisclaimer:
      "VaaniDoc केवल परामर्श से पहले जानकारी दर्ज करता है; यह कोई मेडिकल निदान या उपचार नहीं है.",
    footerPrivacy: "गोपनीयता नीति",
    footerTerms: "उपयोग की शर्तें",
    footerContact: "hello@vaanidoc.in",
    footerClinician: "डॉक्टर लॉगिन",
  },
};

export function getLandingCopy(lang: PatientLanguage): LandingCopy {
  return LANDING_COPY[lang];
}
