import type { PatientLanguage, QuestionId } from "./types";

/**
 * MVP Clinician-Reviewable Starter Copy.
 * Clinician sign-off is required before live clinical deployment.
 * All follow-up prompts strictly stay inside this fixed 8-topic bank (PRD FR-06 / Section 9).
 */
export const APPROVED_QUESTION_IDS: readonly QuestionId[] = [
  "main_concern",
  "symptom_location",
  "duration",
  "severity",
  "associated_symptoms",
  "current_medications",
  "allergies",
  "relevant_history",
] as const;

export interface ApprovedQuestion {
  id: QuestionId;
  topicLabel: {
    en: string;
    hi: string;
    mr: string;
  };
  prompts: {
    mr: string;
    hi: string;
    en: string;
  };
}

export const QUESTION_BANK: Record<QuestionId, ApprovedQuestion> = {
  main_concern: {
    id: "main_concern",
    topicLabel: {
      en: "Main concern",
      hi: "मुख्य समस्या",
      mr: "मुख्य तक्रार",
    },
    prompts: {
      mr: "आज तुम्हाला नेमका कोणता त्रास होत आहे ते तुमच्या शब्दांत सांगाल का?",
      hi: "आज आपको मुख्य रूप से क्या परेशानी हो रही है, कृपया अपने शब्दों में बताएँ।",
      en: "Could you share in your own words what main health concern brings you in today?",
    },
  },
  symptom_location: {
    id: "symptom_location",
    topicLabel: {
      en: "Symptom location",
      hi: "लक्षण का स्थान",
      mr: "त्रासाचे ठिकाण",
    },
    prompts: {
      mr: "हा त्रास किंवा वेदना शरीराच्या नेमक्या कोणत्या भागात होत आहेत?",
      hi: "यह परेशानी या दर्द शरीर के किस हिस्से में हो रहा है?",
      en: "Where in your body are you feeling this discomfort or symptom?",
    },
  },
  duration: {
    id: "duration",
    topicLabel: {
      en: "Duration",
      hi: "अवधि",
      mr: "कालावधी",
    },
    prompts: {
      mr: "हा त्रास कधीपासून सुरू झाला आहे आणि तेव्हापासून तो वाढला आहे का?",
      hi: "यह परेशानी कब से शुरू हुई है और तब से कैसी चल रही है?",
      en: "When did this start, and has it changed since it began?",
    },
  },
  severity: {
    id: "severity",
    topicLabel: {
      en: "Patient-reported severity",
      hi: "मरीज़ द्वारा बताई गई गंभीरता",
      mr: "रुग्णाने सांगितलेली तीव्रता",
    },
    prompts: {
      mr: "तुमच्या मते हा त्रास सौम्य, मध्यम की खूप तीव्र आहे?",
      hi: "आपके हिसाब से यह तकलीफ़ हल्की, मध्यम या ज़्यादा तेज़ है?",
      en: "In your own words, does it feel mild, moderate, or severe right now?",
    },
  },
  associated_symptoms: {
    id: "associated_symptoms",
    topicLabel: {
      en: "Associated symptoms",
      hi: "अन्य जुड़े लक्षण",
      mr: "इतर लक्षणे",
    },
    prompts: {
      mr: "यासोबत ताप, मळमळ, चक्कर, खोकला किंवा इतर काही त्रास होत आहे का?",
      hi: "क्या इसके साथ बुख़ार, मतली, चक्कर, खाँसी या कोई और लक्षण भी हैं?",
      en: "Are you also having any other symptoms such as fever, nausea, dizziness, or cough?",
    },
  },
  current_medications: {
    id: "current_medications",
    topicLabel: {
      en: "Current medications",
      hi: "वर्तमान दवाइयाँ",
      mr: "सध्याची औषधे",
    },
    prompts: {
      mr: "सध्या तुम्ही कोणतीही औषधे किंवा घरगुती उपचार घेत आहात का?",
      hi: "क्या आप अभी कोई दवाई या घरेलू उपचार ले रहे हैं?",
      en: "Are you currently taking any medicines or home remedies for this?",
    },
  },
  allergies: {
    id: "allergies",
    topicLabel: {
      en: "Allergies",
      hi: "एलर्जी",
      mr: "अॅलर्जी",
    },
    prompts: {
      mr: "तुम्हाला कोणत्याही औषधाची, अन्नाची किंवा इतर कशाची अॅलर्जी आहे का?",
      hi: "क्या आपको किसी दवाई, खाने या किसी अन्य चीज़ से एलर्जी है?",
      en: "Do you have any known allergies to medicines, foods, or anything else?",
    },
  },
  relevant_history: {
    id: "relevant_history",
    topicLabel: {
      en: "Relevant medical history",
      hi: "संबंधित पिछला स्वास्थ्य इतिहास",
      mr: "संबंधित वैद्यकीय इतिहास",
    },
    prompts: {
      mr: "तुम्हाला मधुमेह, रक्तदाब, दमा किंवा आधीचे कोणतेही जुने आजार आहेत का?",
      hi: "क्या आपको पहले से शुगर, ब्लड प्रेशर, दमा या कोई अन्य पुरानी बीमारी है?",
      en: "Do you have any ongoing conditions such as diabetes, blood pressure, asthma, or relevant past history?",
    },
  },
};

export function getQuestionById(id: QuestionId): ApprovedQuestion {
  return QUESTION_BANK[id];
}

export function getLocalizedPrompt(id: QuestionId, lang: PatientLanguage): string {
  return QUESTION_BANK[id].prompts[lang];
}
