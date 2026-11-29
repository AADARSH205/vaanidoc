import { APPROVED_QUESTION_IDS } from "@/lib/clinical/question-bank";
import type {
  ConsultationAnswerRecord,
  ConsultationRecord,
  CorrectionRecord,
  StructuredSummary,
} from "@/lib/clinical/types";

export const SYNTHETIC_DEMO_CODES = new Set([
  "VD-DEMO01",
  "VD-HN2074",
  "VD-UR9150",
  "VD-MR6391",
  "VD-MK5528",
]);

export function isSyntheticDemoCode(code: string | null | undefined): boolean {
  return Boolean(code && SYNTHETIC_DEMO_CODES.has(code));
}

export interface DemoConsultationSeed {
  consultation: Omit<ConsultationRecord, "reviewed_by"> & { reviewed_by_demo: boolean };
  answers: Omit<ConsultationAnswerRecord, "id" | "consultation_id" | "created_at" | "updated_at">[];
  corrections: Omit<CorrectionRecord, "id" | "consultation_id" | "created_at">[];
  doctorNoteText: string | null;
}

function emptySummary(): StructuredSummary {
  const s = {} as StructuredSummary;
  for (const id of APPROVED_QUESTION_IDS) {
    s[id] = {
      status: "not_reported",
      value: null,
      source_ref: null,
      source_quote: null,
      uncertain: false,
      uncertainty_note: null,
    };
  }
  return s;
}

export function buildDemoSeedConsultations(baseNowMs = Date.now()): DemoConsultationSeed[] {
  const ts = (minutesAgo: number) => new Date(baseNowMs - minutesAgo * 60_000).toISOString();

  // Entry 1 (keeps ID 1111... & VD-DEMO01 for existing API route tests)
  const s1 = emptySummary();
  s1.main_concern = {
    status: "reported",
    value: "Fever and throat pain",
    source_ref: "initial_transcript",
    source_quote: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
    uncertain: false,
    uncertainty_note: null,
  };
  s1.symptom_location = {
    status: "reported",
    value: "Throat",
    source_ref: "initial_transcript",
    source_quote: "घशात दुखत आहे",
    uncertain: false,
    uncertainty_note: null,
  };
  s1.duration = {
    status: "reported",
    value: "3 days",
    source_ref: "initial_transcript",
    source_quote: "तीन दिवसांपासून",
    uncertain: false,
    uncertainty_note: null,
  };
  s1.severity = {
    status: "reported",
    value: "Moderate, difficulty swallowing",
    source_ref: "question:severity",
    source_quote: "मध्यम त्रास आहे, गिळताना दुखतं.",
    uncertain: false,
    uncertainty_note: null,
  };
  s1.allergies = {
    status: "no",
    value: null,
    source_ref: "question:allergies",
    source_quote: "नाही, कोणतीही अॅलर्जी नाही.",
    uncertain: false,
    uncertainty_note: null,
  };
  s1.current_medications = {
    status: "unknown",
    value: null,
    source_ref: "question:current_medications",
    source_quote: "दुकानदाराने दिलेली एक गोळी घेतली, नाव माहित नाही.",
    uncertain: true,
    uncertainty_note: "Patient took an unnamed tablet from pharmacy.",
  };

  // Entry 2: Hindi cough + evening fever
  const s2 = emptySummary();
  s2.main_concern = {
    status: "reported",
    value: "Dry cough and mild evening fever",
    source_ref: "initial_transcript",
    source_quote: "दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
    uncertain: false,
    uncertainty_note: null,
  };
  s2.symptom_location = {
    status: "reported",
    value: "Throat / chest",
    source_ref: "initial_transcript",
    source_quote: "सूखी खाँसी",
    uncertain: false,
    uncertainty_note: null,
  };
  s2.duration = {
    status: "reported",
    value: "2 days",
    source_ref: "initial_transcript",
    source_quote: "दो दिन से",
    uncertain: false,
    uncertainty_note: null,
  };
  s2.severity = {
    status: "reported",
    value: "Mild to moderate, worse at night",
    source_ref: "question:severity",
    source_quote: "हल्का से मध्यम, रात को ज्यादा खांसी आती है.",
    uncertain: false,
    uncertainty_note: null,
  };
  s2.current_medications = {
    status: "no",
    value: null,
    source_ref: "question:current_medications",
    source_quote: "नहीं, अभी कोई दवाई नहीं ली.",
    uncertain: false,
    uncertainty_note: null,
  };
  s2.relevant_history = {
    status: "reported",
    value: "Daily blood pressure tablets for 4 years",
    source_ref: "question:relevant_history",
    source_quote: "चार साल से ब्लड प्रेशर की नियमित गोली चल रही है.",
    uncertain: false,
    uncertainty_note: null,
  };

  // Entry 3: Hindi chest heaviness urgent red flag (chronological order, not triaged)
  const s3 = emptySummary();
  s3.main_concern = {
    status: "reported",
    value: "Chest heaviness and mild dizziness",
    source_ref: "initial_transcript",
    source_quote: "सुबह से सीने में भारीपन और थोड़ा चक्कर जैसा लग रहा है।",
    uncertain: false,
    uncertainty_note: null,
  };
  s3.symptom_location = {
    status: "reported",
    value: "Chest",
    source_ref: "initial_transcript",
    source_quote: "सीने में भारीपन",
    uncertain: false,
    uncertainty_note: null,
  };
  s3.duration = {
    status: "reported",
    value: "Since this morning",
    source_ref: "initial_transcript",
    source_quote: "सुबह से",
    uncertain: false,
    uncertainty_note: null,
  };
  s3.allergies = {
    status: "unknown",
    value: null,
    source_ref: "question:allergies",
    source_quote: "पता नहीं",
    uncertain: true,
    uncertainty_note: "Patient unsure about medicine allergies.",
  };

  // Entry 4: Marathi ear pain (Reviewed with Doctor Note)
  const s4 = emptySummary();
  s4.main_concern = {
    status: "reported",
    value: "Right ear pain and reduced hearing",
    source_ref: "initial_transcript",
    source_quote: "काल रात्रीपासून उजव्या कानात दुखत आहे आणि थोडं कमी ऐकू येत आहे.",
    uncertain: false,
    uncertainty_note: null,
  };
  s4.symptom_location = {
    status: "reported",
    value: "Right ear",
    source_ref: "initial_transcript",
    source_quote: "उजव्या कानात",
    uncertain: false,
    uncertainty_note: null,
  };
  s4.duration = {
    status: "reported",
    value: "Since last night",
    source_ref: "initial_transcript",
    source_quote: "काल रात्रीपासून",
    uncertain: false,
    uncertainty_note: null,
  };
  s4.severity = {
    status: "reported",
    value: "Sharp pain when touching ear",
    source_ref: "question:severity",
    source_quote: "हाताने स्पर्श केल्यास जोरात दुखतं.",
    uncertain: false,
    uncertainty_note: null,
  };
  s4.allergies = {
    status: "no",
    value: null,
    source_ref: "question:allergies",
    source_quote: "नाही",
    uncertain: false,
    uncertainty_note: null,
  };

  // Entry 5: Marathi stomach pain + nausea (Reviewed with edit history & note)
  const s5 = emptySummary();
  s5.main_concern = {
    status: "reported",
    value: "Upper abdominal pain and nausea",
    source_ref: "initial_transcript",
    source_quote: "पाच दिवसांपासून पोटात दुखतंय आणि मळमळ होत आहे.",
    uncertain: false,
    uncertainty_note: null,
  };
  s5.symptom_location = {
    status: "reported",
    value: "Upper stomach",
    source_ref: "initial_transcript",
    source_quote: "पोटात",
    uncertain: false,
    uncertainty_note: null,
  };
  s5.duration = {
    status: "reported",
    value: "5 days",
    source_ref: "initial_transcript",
    source_quote: "पाच दिवसांपासून",
    uncertain: false,
    uncertainty_note: null,
  };
  s5.associated_symptoms = {
    status: "reported",
    value: "Nausea after meals",
    source_ref: "initial_transcript",
    source_quote: "मळमळ होत आहे",
    uncertain: false,
    uncertainty_note: null,
  };
  s5.current_medications = {
    status: "reported",
    value: "Antacid syrup intermittently",
    source_ref: "question:current_medications",
    source_quote: "कधीतरी अँटासिड सिरप घेतो.",
    uncertain: true,
    uncertainty_note: "Dosage and frequency not specified.",
  };

  return [
    {
      consultation: {
        id: "11111111-1111-4111-8111-111111111111",
        consultation_code: "VD-DEMO01",
        clinic_id: "default-clinic",
        session_token_hash: "seeded-demo-hash-01",
        patient_language: "mr",
        consent_given: true,
        consent_timestamp: ts(15),
        status: "submitted",
        original_transcript: "तीन दिवसांपासून ताप आणि गशात दुखत आहे.",
        edited_transcript: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
        english_translation: "I have had fever and throat pain for three days.",
        uncertain_segments: [
          {
            text: "दुकानदाराने दिलेली एक गोळी घेतली, नाव माहित नाही.",
            reason: "Medication name unknown to patient.",
            source: "question:current_medications",
          },
        ],
        emergency_flag_detected: false,
        structured_summary: s1,
        patient_summary: null,
        translated_summaries: {},
        idempotency_key: "demo-seed-key-01",
        patient_confirmed: true,
        patient_confirmed_at: ts(15),
        reviewed_at: null,
        reviewed_by_demo: false,
        created_at: ts(15),
        updated_at: ts(15),
      },
      answers: [
        {
          question_id: "severity",
          question_text_patient_lang: "तुमच्या मते हा त्रास सौम्य, मध्यम की खूप तीव्र आहे?",
          question_text_en: "In your own words, does it feel mild, moderate, or severe right now?",
          answer_status: "reported",
          original_answer: "मध्यम त्रास आहे, गिळताना दुखतं.",
          edited_answer: "मध्यम त्रास आहे, गिळताना दुखतं.",
          english_translation: "Moderate discomfort, hurts while swallowing.",
          uncertain: false,
          uncertainty_reason: null,
        },
        {
          question_id: "allergies",
          question_text_patient_lang: "तुम्हाला कोणत्याही औषधाची, अन्नाची किंवा इतर कशाची अॅलर्जी आहे का?",
          question_text_en: "Do you have any known allergies to medicines, foods, or anything else?",
          answer_status: "no",
          original_answer: "नाही, कोणतीही अॅलर्जी नाही.",
          edited_answer: "नाही, कोणतीही अॅलर्जी नाही.",
          english_translation: "No known allergies.",
          uncertain: false,
          uncertainty_reason: null,
        },
      ],
      corrections: [
        {
          target_type: "transcript",
          target_key: "main_transcript",
          previous_text: "तीन दिवसांपासून ताप आणि गशात दुखत आहे.",
          new_text: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
          edit_source: "text",
        },
      ],
      doctorNoteText: null,
    },
    {
      consultation: {
        id: "22222222-2222-4222-8222-222222222222",
        consultation_code: "VD-HN2074",
        clinic_id: "default-clinic",
        session_token_hash: "seeded-demo-hash-02",
        patient_language: "hi",
        consent_given: true,
        consent_timestamp: ts(28),
        status: "submitted",
        original_transcript: "दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
        edited_transcript: "दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
        english_translation: "I have had a dry cough and mild evening fever for two days.",
        uncertain_segments: [],
        emergency_flag_detected: false,
        structured_summary: s2,
        patient_summary: null,
        translated_summaries: {},
        idempotency_key: "demo-seed-key-02",
        patient_confirmed: true,
        patient_confirmed_at: ts(28),
        reviewed_at: null,
        reviewed_by_demo: false,
        created_at: ts(28),
        updated_at: ts(28),
      },
      answers: [
        {
          question_id: "severity",
          question_text_patient_lang: "आपके हिसाब से यह तकलीफ़ हल्की, मध्यम या ज़्यादा तेज़ है?",
          question_text_en: "In your own words, does it feel mild, moderate, or severe right now?",
          answer_status: "reported",
          original_answer: "हल्का से मध्यम, रात को ज्यादा खांसी आती है.",
          edited_answer: "हल्का से मध्यम, रात को ज्यादा खांसी आती है.",
          english_translation: "Mild to moderate, cough worsens at night.",
          uncertain: false,
          uncertainty_reason: null,
        },
        {
          question_id: "current_medications",
          question_text_patient_lang: "क्या आप अभी कोई दवाई या घरेलू उपचार ले रहे हैं?",
          question_text_en: "Are you currently taking any medicines or home remedies for this?",
          answer_status: "no",
          original_answer: "नहीं, अभी कोई दवाई नहीं ली.",
          edited_answer: "नहीं, अभी कोई दवाई नहीं ली.",
          english_translation: "Not taking any medicines for this right now.",
          uncertain: false,
          uncertainty_reason: null,
        },
        {
          question_id: "relevant_history",
          question_text_patient_lang: "क्या आपको पहले से शुगर, ब्लड प्रेशर, दमा या कोई अन्य पुरानी बीमारी है?",
          question_text_en: "Do you have any ongoing conditions such as diabetes, blood pressure, asthma, or relevant past history?",
          answer_status: "reported",
          original_answer: "चार साल से ब्लड प्रेशर की नियमित गोली चल रही है.",
          edited_answer: "चार साल से ब्लड प्रेशर की नियमित गोली चल रही है.",
          english_translation: "Taking daily blood pressure tablets for 4 years.",
          uncertain: false,
          uncertainty_reason: null,
        },
      ],
      corrections: [],
      doctorNoteText: null,
    },
    {
      consultation: {
        id: "33333333-3333-4333-8333-333333333333",
        consultation_code: "VD-UR9150",
        clinic_id: "default-clinic",
        session_token_hash: "seeded-demo-hash-03",
        patient_language: "hi",
        consent_given: true,
        consent_timestamp: ts(42),
        status: "submitted",
        original_transcript: "सुबह से सीने में भारीपन और थोड़ा चक्कर जैसा लग रहा है।",
        edited_transcript: "सुबह से सीने में भारीपन और थोड़ा चक्कर जैसा लग रहा है।",
        english_translation: "I have been feeling heaviness in my chest and mild dizziness since this morning.",
        uncertain_segments: [
          {
            text: "पता नहीं",
            reason: "Patient reported 'Unknown' for medicine allergies.",
            source: "question:allergies",
          },
        ],
        emergency_flag_detected: true,
        structured_summary: s3,
        patient_summary: null,
        translated_summaries: {},
        idempotency_key: "demo-seed-key-03",
        patient_confirmed: true,
        patient_confirmed_at: ts(42),
        reviewed_at: null,
        reviewed_by_demo: false,
        created_at: ts(42),
        updated_at: ts(42),
      },
      answers: [
        {
          question_id: "allergies",
          question_text_patient_lang: "क्या आपको किसी दवाई, खाने या किसी अन्य चीज़ से एलर्जी है?",
          question_text_en: "Do you have any known allergies to medicines, foods, or anything else?",
          answer_status: "unknown",
          original_answer: "पता नहीं",
          edited_answer: "पता नहीं",
          english_translation: "Patient unsure of allergies.",
          uncertain: true,
          uncertainty_reason: "Patient reported Unknown",
        },
      ],
      corrections: [],
      doctorNoteText: null,
    },
    {
      consultation: {
        id: "44444444-4444-4444-8444-444444444444",
        consultation_code: "VD-MR6391",
        clinic_id: "default-clinic",
        session_token_hash: "seeded-demo-hash-04",
        patient_language: "mr",
        consent_given: true,
        consent_timestamp: ts(65),
        status: "reviewed",
        original_transcript: "काल रात्रीपासून उजव्या कानात दुखत आहे आणि थोडं कमी ऐकू येत आहे.",
        edited_transcript: "काल रात्रीपासून उजव्या कानात दुखत आहे आणि थोडं कमी ऐकू येत आहे.",
        english_translation: "Since last night my right ear hurts and my hearing feels slightly muffled.",
        uncertain_segments: [],
        emergency_flag_detected: false,
        structured_summary: s4,
        patient_summary: null,
        translated_summaries: {},
        idempotency_key: "demo-seed-key-04",
        patient_confirmed: true,
        patient_confirmed_at: ts(65),
        reviewed_at: ts(58),
        reviewed_by_demo: true,
        created_at: ts(65),
        updated_at: ts(58),
      },
      answers: [
        {
          question_id: "severity",
          question_text_patient_lang: "तुमच्या मते हा त्रास सौम्य, मध्यम की खूप तीव्र आहे?",
          question_text_en: "In your own words, does it feel mild, moderate, or severe right now?",
          answer_status: "reported",
          original_answer: "हाताने स्पर्श केल्यास जोरात दुखतं.",
          edited_answer: "हाताने स्पर्श केल्यास जोरात दुखतं.",
          english_translation: "Sharp pain when touched.",
          uncertain: false,
          uncertainty_reason: null,
        },
        {
          question_id: "allergies",
          question_text_patient_lang: "तुम्हाला कोणत्याही औषधाची, अन्नाची किंवा इतर कशाची अॅलर्जी आहे का?",
          question_text_en: "Do you have any known allergies to medicines, foods, or anything else?",
          answer_status: "no",
          original_answer: "नाही",
          edited_answer: "नाही",
          english_translation: "No known allergies.",
          uncertain: false,
          uncertainty_reason: null,
        },
      ],
      corrections: [],
      doctorNoteText:
        "Otoscopy right ear: mild canal edema, intact tympanic membrane. Advised warm compress and follow-up in 48 hours.",
    },
    {
      consultation: {
        id: "55555555-5555-4555-8555-555555555555",
        consultation_code: "VD-MK5528",
        clinic_id: "default-clinic",
        session_token_hash: "seeded-demo-hash-05",
        patient_language: "mr",
        consent_given: true,
        consent_timestamp: ts(95),
        status: "reviewed",
        original_transcript: "दोन दिवसांपासून पोटात दुखतंय.",
        edited_transcript: "पाच दिवसांपासून पोटात दुखतंय आणि मळमळ होत आहे.",
        english_translation: "I have had upper stomach pain and nausea for five days.",
        uncertain_segments: [
          {
            text: "कधीतरी अँटासिड सिरप घेतो.",
            reason: "Medication dose and frequency not stated.",
            source: "question:current_medications",
          },
        ],
        emergency_flag_detected: false,
        structured_summary: s5,
        patient_summary: null,
        translated_summaries: {},
        idempotency_key: "demo-seed-key-05",
        patient_confirmed: true,
        patient_confirmed_at: ts(95),
        reviewed_at: ts(84),
        reviewed_by_demo: true,
        created_at: ts(95),
        updated_at: ts(84),
      },
      answers: [
        {
          question_id: "current_medications",
          question_text_patient_lang: "सध्या तुम्ही कोणतीही औषधे किंवा घरगुती उपचार घेत आहात का?",
          question_text_en: "Are you currently taking any medicines or home remedies for this?",
          answer_status: "reported",
          original_answer: "कधीतरी अँटासिड सिरप घेतो.",
          edited_answer: "कधीतरी अँटासिड सिरप घेतो.",
          english_translation: "Takes antacid syrup occasionally.",
          uncertain: true,
          uncertainty_reason: "Dosage not specified",
        },
      ],
      corrections: [
        {
          target_type: "transcript",
          target_key: "main_transcript",
          previous_text: "दोन दिवसांपासून पोटात दुखतंय.",
          new_text: "पाच दिवसांपासून पोटात दुखतंय आणि मळमळ होत आहे.",
          edit_source: "voice",
        },
      ],
      doctorNoteText:
        "Soft abdomen on exam with mild epigastric tenderness. Reviewed antacid usage and advised small, bland meals with hydration.",
    },
  ];
}
