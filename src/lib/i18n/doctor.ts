import type { DoctorLanguage, FieldStatus, PatientLanguage } from "@/lib/clinical/types";

export interface DoctorCopy {
  queueTitle: string;
  summaryLanguageLabel: string;
  signOutButton: string;
  shownInView: string;
  pendingReview: string;
  reviewedLabel: string;
  filterAll: string;
  filterAllLangs: string;
  searchPlaceholder: string;
  searchButton: string;
  queueDisclaimer: string;
  updatingQueue: string;
  noMatchingRows: string;
  syntheticBadge: string;
  unclearSingular: string;
  unclearPlural: string;
  urgentSymptomsBadge: string;
  langNames: Record<PatientLanguage, string>;
  backToQueue: string;
  patientConfirmedLabel: string;
  notRecorded: string;
  syntheticNotice: string;
  urgentBannerTitle: string;
  urgentBannerBody: string;
  aiSummaryEyebrow: string;
  uncertainHeading: string;
  fieldStatuses: Record<FieldStatus, string>;
  missingLabel: string;
  originalWordsHeading: string;
  originalTranscriptLabel: string;
  verifiedTranscriptHeading: string;
  followupAnswersHeading: string;
  verifiedPrefix: string;
  originalAnswerPrefix: string;
  correctionHistoryHeading: string;
  clinicianEyebrow: string;
  clinicalNotesHeading: string;
  noteSavedToast: string;
  addNoteLabel: string;
  notePlaceholder: string;
  markReviewedCheckbox: string;
  savingNote: string;
  saveAndReviewButton: string;
  saveNoteButton: string;
  savedNotesHeading: string;
  noNotesYet: string;
  reviewedOnPrefix: string;
  printSummaryButton: string;
  downloadTxtButton: string;
  provenanceNote: string;
  voiceHeading: string;
  voicePlay: string;
  voiceLoading: string;
  voiceUnavailable: string;
  voiceBadge: string;
  impactHeading: string;
  impactAvgIntake: string;
  impactFieldsCaptured: string;
  impactFollowups: string;
  impactTimeSaved: string;
  impactEstimateNote: string;
  judgeVoiceHint: string;
  judgeVoiceCta: string;
}

const DOCTOR_COPY: Record<DoctorLanguage, DoctorCopy> = {
  en: {
    queueTitle: "Outpatient intake queue",
    summaryLanguageLabel: "Summary language",
    signOutButton: "Sign out",
    shownInView: "Shown in view",
    pendingReview: "Pending review",
    reviewedLabel: "Reviewed",
    filterAll: "All",
    filterAllLangs: "All languages",
    searchPlaceholder: "Search code or symptom",
    searchButton: "Search",
    queueDisclaimer:
      "Sorted chronologically by submission time. VaaniDoc does not triage or reorder patients. Items marked Synthetic sample contain fictional demonstration records.",
    updatingQueue: "Updating queue...",
    noMatchingRows: "No submitted consultations match the current filter.",
    syntheticBadge: "Synthetic sample",
    unclearSingular: "unclear segment",
    unclearPlural: "unclear segments",
    urgentSymptomsBadge: "Urgent symptoms mentioned",
    langNames: { mr: "Marathi", hi: "Hindi", en: "English" },
    backToQueue: "Queue",
    patientConfirmedLabel: "Patient confirmed",
    notRecorded: "Not recorded",
    syntheticNotice:
      "Synthetic sample record: fictional patient data created for outpatient clinic demonstration.",
    urgentBannerTitle: "Urgent symptoms mentioned (patient-reported, not triaged)",
    urgentBannerBody: "Verify the patient transcript below during clinical assessment.",
    aiSummaryEyebrow: "Patient-reported via intake assistant (not a diagnosis)",
    uncertainHeading: "Uncertain or unclear segments",
    fieldStatuses: {
      reported: "Reported",
      no: "No",
      unknown: "Unknown",
      not_reported: "Not reported",
    },
    missingLabel: "missing",
    originalWordsHeading: "Original patient words and follow-up answers",
    originalTranscriptLabel: "Original transcript",
    verifiedTranscriptHeading: "Verified transcript and English translation",
    followupAnswersHeading: "Follow-up answers",
    verifiedPrefix: "Verified",
    originalAnswerPrefix: "Original answer",
    correctionHistoryHeading: "Correction history",
    clinicianEyebrow: "Clinician-authored section (separate from AI summary)",
    clinicalNotesHeading: "Clinical notes and sign-off",
    noteSavedToast: "Clinical note saved.",
    addNoteLabel: "Add clinical note",
    notePlaceholder: "Write exam findings, assessment, or next steps",
    markReviewedCheckbox: "Mark intake as reviewed",
    savingNote: "Saving note...",
    saveAndReviewButton: "Save note and mark reviewed",
    saveNoteButton: "Save clinical note",
    savedNotesHeading: "Saved clinical notes",
    noNotesYet: "No clinical notes added yet.",
    reviewedOnPrefix: "Reviewed on",
    printSummaryButton: "Print summary",
    downloadTxtButton: "Download .txt",
    provenanceNote: "Every field is traced to the patient's exact words.",
    voiceHeading: "Patient's own voice",
    voicePlay: "Play original recording",
    voiceLoading: "Loading voice clip...",
    voiceUnavailable: "The voice clip could not be loaded.",
    voiceBadge: "Voice saved",
    impactHeading: "Measured intake",
    impactAvgIntake: "Avg intake time",
    impactFieldsCaptured: "Fields captured",
    impactFollowups: "Follow-ups answered",
    impactTimeSaved: "Clinician time saved*",
    impactEstimateNote:
      "*Measured intake time compared with a 4-minute manual history-taking baseline. An estimate, not a clinical claim.",
    judgeVoiceHint:
      "Hear it yourself: record a 10-second intake, then open it from this queue and play the patient's own voice.",
    judgeVoiceCta: "Open patient intake",
  },
  hi: {
    queueTitle: "बाह्यरोगी जाँच सूची",
    summaryLanguageLabel: "सारांश भाषा",
    signOutButton: "साइन आउट",
    shownInView: "कुल मामले",
    pendingReview: "समीक्षा शेष",
    reviewedLabel: "समीक्षित",
    filterAll: "सभी",
    filterAllLangs: "सभी भाषाएँ",
    searchPlaceholder: "कोड या लक्षण खोजें",
    searchButton: "खोजें",
    queueDisclaimer:
      "जमा समय के क्रम से सूचीबद्ध. VaaniDoc स्वचालित ट्राइएज या प्राथमिकता तय नहीं करता. 'काल्पनिक सैंपल' लेबल वाले रिकॉर्ड केवल डेमो के लिए हैं.",
    updatingQueue: "सूची अपडेट हो रही है...",
    noMatchingRows: "वर्तमान फ़िल्टर से कोई जमा किया गया परामर्श मेल नहीं खाता.",
    syntheticBadge: "काल्पनिक सैंपल",
    unclearSingular: "अस्पष्ट अंश",
    unclearPlural: "अस्पष्ट अंश",
    urgentSymptomsBadge: "तत्काल ध्यान देने योग्य लक्षण",
    langNames: { mr: "मराठी", hi: "हिन्दी", en: "अंग्रेज़ी" },
    backToQueue: "सूची",
    patientConfirmedLabel: "मरीज़ की पुष्टि",
    notRecorded: "दर्ज नहीं",
    syntheticNotice:
      "काल्पनिक सैंपल रिकॉर्ड: बाह्यरोगी क्लिनिक प्रदर्शन के लिए बनाया गया काल्पनिक डेटा.",
    urgentBannerTitle: "तत्काल ध्यान देने योग्य लक्षण बताए गए (मरीज़ द्वारा दर्ज, ट्राइएज नहीं)",
    urgentBannerBody: "कृपया क्लिनिकल जाँच के दौरान नीचे दिए मरीज़ के मूल शब्द सत्यापित करें.",
    aiSummaryEyebrow: "मरीज़ द्वारा सहायक को बताई जानकारी (यह मेडिकल निदान नहीं है)",
    uncertainHeading: "अस्पष्ट या संदिग्ध अंश",
    fieldStatuses: {
      reported: "दर्ज",
      no: "नहीं",
      unknown: "पता नहीं",
      not_reported: "जानकारी नहीं",
    },
    missingLabel: "अप्राप्त",
    originalWordsHeading: "मरीज़ के मूल शब्द और सवालों के जवाब",
    originalTranscriptLabel: "मूल ट्रांसक्रिप्ट",
    verifiedTranscriptHeading: "मरीज़ द्वारा सत्यापित पाठ और अंग्रेज़ी अनुवाद",
    followupAnswersHeading: "फ़ॉलो-अप सवालों के जवाब",
    verifiedPrefix: "सत्यापित",
    originalAnswerPrefix: "मूल जवाब",
    correctionHistoryHeading: "सुधार इतिहास",
    clinicianEyebrow: "डॉक्टर द्वारा लिखा भाग (AI सारांश से अलग)",
    clinicalNotesHeading: "क्लिनिकल नोट्स और पुष्टि",
    noteSavedToast: "क्लिनिकल नोट सेव हो गया.",
    addNoteLabel: "क्लिनिकल नोट जोड़ें",
    notePlaceholder: "जाँच के निष्कर्ष, आकलन या अगले कदम लिखें",
    markReviewedCheckbox: "समीक्षित के रूप में चिह्नित करें",
    savingNote: "सेव हो रहा है...",
    saveAndReviewButton: "नोट सेव करें और समीक्षित चिह्नित करें",
    saveNoteButton: "क्लिनिकल नोट सेव करें",
    savedNotesHeading: "सेव किए गए क्लिनिकल नोट्स",
    noNotesYet: "अभी कोई क्लिनिकल नोट नहीं जोड़ा गया है.",
    reviewedOnPrefix: "समीक्षा तिथि",
    printSummaryButton: "प्रिंट करें",
    downloadTxtButton: ".txt डाउनलोड",
    provenanceNote: "हर जानकारी मरीज़ के मूल शब्दों से जोड़ी गई है.",
    voiceHeading: "मरीज़ की अपनी आवाज़",
    voicePlay: "मूल रिकॉर्डिंग चलाएँ",
    voiceLoading: "आवाज़ लोड हो रही है...",
    voiceUnavailable: "आवाज़ की क्लिप लोड नहीं हो सकी.",
    voiceBadge: "आवाज़ सुरक्षित",
    impactHeading: "मापा गया इनटेक",
    impactAvgIntake: "औसत इनटेक समय",
    impactFieldsCaptured: "दर्ज जानकारी",
    impactFollowups: "उत्तर दिए फ़ॉलो-अप",
    impactTimeSaved: "डॉक्टर का बचा समय*",
    impactEstimateNote:
      "*मापा गया इनटेक समय, 4 मिनट के मैन्युअल इतिहास-लेखन के आधार की तुलना में. यह अनुमान है, चिकित्सीय दावा नहीं.",
    judgeVoiceHint:
      "स्वयं सुनें: 10 सेकंड का इनटेक रिकॉर्ड करें, फिर इस सूची से खोलकर मरीज़ की अपनी आवाज़ चलाएँ.",
    judgeVoiceCta: "मरीज़ इनटेक खोलें",
  },
  mr: {
    queueTitle: "बाह्यरुग्ण तपासणी यादी",
    summaryLanguageLabel: "सारांश भाषा",
    signOutButton: "साइन आउट",
    shownInView: "एकूण नोंदी",
    pendingReview: "तपासणी बाकी",
    reviewedLabel: "तपासलेले",
    filterAll: "सर्व",
    filterAllLangs: "सर्व भाषा",
    searchPlaceholder: "कोड किंवा लक्षण शोधा",
    searchButton: "शोधा",
    queueDisclaimer:
      "नोंदणी वेळेनुसार क्रमाने मांडलेले. VaaniDoc रुग्णांचा प्राधान्यक्रम ठरवत नाही. 'काल्पनिक नमुना' चिन्हांकित नोंदी फक्त डेमोसाठी आहेत.",
    updatingQueue: "यादी अद्ययावत होत आहे...",
    noMatchingRows: "निवडलेल्या निकषांनुसार कोणतीही नोंद आढळली नाही.",
    syntheticBadge: "काल्पनिक नमुना",
    unclearSingular: "अस्पष्ट भाग",
    unclearPlural: "अस्पष्ट भाग",
    urgentSymptomsBadge: "तातडीची लक्षणे नोंदवली",
    langNames: { mr: "मराठी", hi: "हिन्दी", en: "इंग्रजी" },
    backToQueue: "यादी",
    patientConfirmedLabel: "रुग्णाने खात्री केली",
    notRecorded: "नोंदवलेले नाही",
    syntheticNotice:
      "काल्पनिक नमुना नोंद: बाह्यरुग्ण विभागाच्या प्रात्यक्षिकासाठी तयार केलेली काल्पनिक माहिती.",
    urgentBannerTitle: "तातडीची लक्षणे नोंदवली (रुग्णाने सांगितलेली, ट्रायज नाही)",
    urgentBannerBody: "कृपया तपासणीदरम्यान खालील रुग्णाचे मूळ शब्द तपासा.",
    aiSummaryEyebrow: "रुग्णाने सहाय्यकाकडे नोंदवलेली माहिती (हे वैद्यकीय निदान नाही)",
    uncertainHeading: "अस्पष्ट किंवा संदिग्ध भाग",
    fieldStatuses: {
      reported: "नोंदवले",
      no: "नाही",
      unknown: "माहित नाही",
      not_reported: "नोंदवलेले नाही",
    },
    missingLabel: "अप्राप्त",
    originalWordsHeading: "रुग्णाचे मूळ शब्द आणि प्रश्नांची उत्तरे",
    originalTranscriptLabel: "मूळ नोंद",
    verifiedTranscriptHeading: "रुग्णाने तपासलेला मजकूर आणि इंग्रजी अर्थ",
    followupAnswersHeading: "प्रश्नांची उत्तरे",
    verifiedPrefix: "तपासलेले",
    originalAnswerPrefix: "मूळ उत्तर",
    correctionHistoryHeading: "दुरुस्ती इतिहास",
    clinicianEyebrow: "डॉक्टरांचा स्वतंत्र विभाग (AI सारांशापासून वेगळा)",
    clinicalNotesHeading: "वैद्यकीय नोंदी आणि पडताळणी",
    noteSavedToast: "वैद्यकीय नोंद जतन केली.",
    addNoteLabel: "वैद्यकीय नोंद लिहा",
    notePlaceholder: "तपासणीचे निष्कर्ष, निरीक्षण किंवा पुढील सूचना लिहा",
    markReviewedCheckbox: "तपासणी पूर्ण म्हणून चिन्हांकित करा",
    savingNote: "जतन होत आहे...",
    saveAndReviewButton: "नोंद जतन करून पूर्ण चिन्हांकित करा",
    saveNoteButton: "वैद्यकीय नोंद जतन करा",
    savedNotesHeading: "जतन केलेल्या वैद्यकीय नोंदी",
    noNotesYet: "अद्याप कोणतीही वैद्यकीय नोंद जोडलेली नाही.",
    reviewedOnPrefix: "तपासणी दिनांक",
    printSummaryButton: "प्रिंट करा",
    downloadTxtButton: ".txt डाउनलोड",
    provenanceNote: "प्रत्येक नोंद रुग्णाच्या मूळ शब्दांशी जोडलेली आहे.",
    voiceHeading: "रुग्णाचा स्वतःचा आवाज",
    voicePlay: "मूळ रेकॉर्डिंग ऐका",
    voiceLoading: "आवाज लोड होत आहे...",
    voiceUnavailable: "आवाजाची क्लिप लोड होऊ शकली नाही.",
    voiceBadge: "आवाज जतन",
    impactHeading: "मोजलेले इनटेक",
    impactAvgIntake: "सरासरी इनटेक वेळ",
    impactFieldsCaptured: "नोंदवलेली माहिती",
    impactFollowups: "उत्तर दिलेले पुढील प्रश्न",
    impactTimeSaved: "डॉक्टरांचा वाचलेला वेळ*",
    impactEstimateNote:
      "*मोजलेला इनटेक वेळ, 4 मिनिटांच्या स्वतः इतिहास घेण्याच्या आधाराशी तुलना. हा अंदाज आहे, वैद्यकीय दावा नाही.",
    judgeVoiceHint:
      "स्वतः ऐका: 10 सेकंदाचे इनटेक रेकॉर्ड करा, नंतर या यादीतून उघडून रुग्णाचा स्वतःचा आवाज ऐका.",
    judgeVoiceCta: "रुग्ण इनटेक उघडा",
  },
};

export function getDoctorCopy(lang: DoctorLanguage): DoctorCopy {
  return DOCTOR_COPY[lang];
}
