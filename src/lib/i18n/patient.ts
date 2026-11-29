import type { PatientLanguage } from "@/lib/clinical/types";

export interface PatientCopy {
  appName: string;
  tagline: string;
  nonDiagnosticNotice: string;
  demoModeBanner: string;
  newPatientReset: string;
  stepLabels: [string, string, string, string, string, string];
  chooseLanguageTitle: string;
  chooseLanguageSubtitle: string;
  consentTitle: string;
  consentPoints: string[];
  consentCheckbox: string;
  consentButton: string;
  voiceTitle: string;
  voiceSubtitle: string;
  micReady: string;
  micListening: string;
  micProcessing: string;
  micPermissionDenied: string;
  micTooShort: string;
  startRecording: string;
  stopRecording: string;
  cancelRecording: string;
  retryRecording: string;
  typeInsteadLabel: string;
  typeInsteadPlaceholder: string;
  submitTextButton: string;
  followupTitle: string;
  followupSubtitle: string;
  answerVoiceHint: string;
  quickNo: string;
  quickUnknown: string;
  skipToReview: string;
  emergencyTitle: string;
  emergencyBody: string;
  emergencyExpressFinish: string;
  emergencyStopHelp: string;
  reviewTitle: string;
  reviewSubtitle: string;
  originalStoryLabel: string;
  answersSectionLabel: string;
  saveEditButton: string;
  voiceReRecordButton: string;
  editSavedNote: string;
  proceedConfirmButton: string;
  confirmTitle: string;
  confirmSubtitle: string;
  listenSummaryButton: string;
  listeningLoading: string;
  ttsUnavailableNote: string;
  uncertaintyWarningTitle: string;
  confirmCheckbox: string;
  confirmSubmitButton: string;
  backToEditButton: string;
  submittedTitle: string;
  submittedSubtitle: string;
  consultationIdLabel: string;
  doneNewPatientButton: string;
  genericError: string;
}

const PATIENT_COPY: Record<PatientLanguage, PatientCopy> = {
  mr: {
    appName: "वाणीडॉक (VaaniDoc)",
    tagline: "प्रत्येक रुग्ण ऐकला जाईल — त्याच्या स्वतःच्या भाषेत.",
    nonDiagnosticNotice:
      "ही फक्त डॉक्टर भेटीपूर्वी माहिती नोंदवण्याची सुविधा आहे. हे निदान किंवा उपचार सुचवत नाही.",
    demoModeBanner:
      "डेमो मोड — सिम्युलेटेड एआय / तात्पुरती मेमरी (रुग्णालयाच्या डेटाबेसमध्ये कायमस्वरूपी जतन नाही)",
    newPatientReset: "नवीन रुग्ण / रीसेट",
    stepLabels: ["भाषा", "संमती", "आवाज", "प्रश्न", "तपासा", "खात्री"],
    chooseLanguageTitle: "तुमची भाषा निवडा",
    chooseLanguageSubtitle: "तुम्ही तुमच्या पसंतीच्या भाषेत बोलून तुमचा त्रास सांगू शकता.",
    consentTitle: "माहिती व संमती",
    consentPoints: [
      "तुम्ही सांगितलेली लक्षणे, उत्तरे आणि तुमच्या दुरुस्त्या नोंदवल्या जातील.",
      "तुमचे मूळ शब्द जतन केले जातील आणि डॉक्टरसाठी त्यांच्या भाषेत सारांश तयार होईल.",
      "तुमचा कच्चा आवाज (ऑडिओ) आम्ही जतन करत नाही; फक्त मजकूर जतन होतो.",
      "फक्त अधिकृत डॉक्टरच ही माहिती पाहू शकतात.",
    ],
    consentCheckbox: "मी माझी माहिती डॉक्टरला दाखवण्यासाठी नोंदवण्यास संमती देतो/देते.",
    consentButton: "पुढे जा",
    voiceTitle: "तुमचा त्रास सांगा",
    voiceSubtitle: "खालील माइक बटण दाबून शांतपणे बोला. पूर्ण झाल्यावर थांबवा.",
    micReady: "बोलण्यासाठी तयार",
    micListening: "ऐकत आहे... आरामात बोला",
    micProcessing: "समजून घेत आहे...",
    micPermissionDenied:
      "माइक वापरण्याची परवानगी मिळाली नाही. कृपया परवानगी द्या किंवा खाली टाइप करा.",
    micTooShort: "आवाज खूप कमी किंवा छोटा होता. कृपया पुन्हा प्रयत्न करा किंवा खाली टाइप करा.",
    startRecording: "बोलायला सुरुवात करा",
    stopRecording: "थांबवा आणि पुढे जा",
    cancelRecording: "रद्द करा",
    retryRecording: "पुन्हा रेकॉर्ड करा",
    typeInsteadLabel: "किंवा येथे टाइप करा",
    typeInsteadPlaceholder: "उदा. मला तीन दिवसांपासून ताप आणि घशात दुखत आहे...",
    submitTextButton: "हा मजकूर पाठवा",
    followupTitle: "एक छोटा प्रश्न",
    followupSubtitle: "तुमच्या तक्रारीची पूर्ण माहिती डॉक्टरला मिळण्यासाठी एका वेळी एक प्रश्न.",
    answerVoiceHint: "आवाजाने किंवा टाइप करून उत्तर द्या",
    quickNo: "नाही",
    quickUnknown: "माहित नाही",
    skipToReview: "थेट तपासणीकडे जा",
    emergencyTitle: "तातडीची सूचना — कृपया लगेच मदत घ्या",
    emergencyBody:
      "तुमच्या बोलण्यात तातडीचा त्रास जाणवत आहे. कृपया लगेच रुग्णालयातील कर्मचाऱ्यांना कळवा किंवा 108 / 112 वर कॉल करा.",
    emergencyExpressFinish: "तातडीने तपासा आणि पाठवा",
    emergencyStopHelp: "थांबा आणि मदत घ्या",
    reviewTitle: "तुमची माहिती तपासा आणि दुरुस्त करा",
    reviewSubtitle:
      "डॉक्टरकडे पाठवण्यापूर्वी तुमचे शब्द बरोबर आहेत का ते पहा. हवे असल्यास बदल करा.",
    originalStoryLabel: "तुमची मुख्य तक्रार",
    answersSectionLabel: "प्रश्नांची उत्तरे",
    saveEditButton: "बदल जतन करा",
    voiceReRecordButton: "पुन्हा बोला",
    editSavedNote: "दुरुस्ती जतन झाली आणि सारांश अद्ययावत झाला.",
    proceedConfirmButton: "अंतिम सारांश पहा",
    confirmTitle: "शेवटची खात्री",
    confirmSubtitle:
      "हा सारांश तुमच्या शब्दांवर आधारित आहे (हे वैद्यकीय निदान नाही). बरोबर असल्यास पाठवा.",
    listenSummaryButton: "सारांश ऐका",
    listeningLoading: "आवाज तयार होत आहे...",
    ttsUnavailableNote: "सध्या आवाज प्ले होत नाही; कृपया वरचा मजकूर तपासा.",
    uncertaintyWarningTitle: "कृपया ही माहिती नीट तपासा",
    confirmCheckbox: "मी वाचलेली/ऐकलेली माहिती माझ्या म्हणण्याप्रमाणे बरोबर आहे.",
    confirmSubmitButton: "खात्री करा आणि डॉक्टरकडे पाठवा",
    backToEditButton: "मागे जाऊन दुरुस्त करा",
    submittedTitle: "तुमची माहिती सुरक्षितरीत्या पोहोचली!",
    submittedSubtitle: "डॉक्टरना हा संदर्भ क्रमांक दाखवा.",
    consultationIdLabel: "नोंदणी क्रमांक",
    doneNewPatientButton: "पूर्ण झाले — नवीन रुग्ण",
    genericError: "काहीतरी तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा.",
  },
  hi: {
    appName: "वाणीडॉक (VaaniDoc)",
    tagline: "हर मरीज़ की बात, उन्हीं की भाषा में।",
    nonDiagnosticNotice:
      "यह केवल डॉक्टर से मिलने से पहले जानकारी दर्ज करने में मदद के लिए है। यह कोई जांच या इलाज नहीं बताता।",
    demoModeBanner:
      "डेमो मोड — सिम्युलेटेड AI / अस्थायी मेमोरी (अस्पताल के डेटाबेस में स्थायी रूप से सेव नहीं)",
    newPatientReset: "नया मरीज़ / रीसेट",
    stepLabels: ["भाषा", "सहमति", "आवाज़", "सवाल", "जाँचें", "पुष्टि"],
    chooseLanguageTitle: "अपनी भाषा चुनें",
    chooseLanguageSubtitle: "आप अपनी पसंदीदा भाषा में बोलकर अपनी परेशानी बता सकते हैं।",
    consentTitle: "जानकारी और सहमति",
    consentPoints: [
      "आपके बताए गए लक्षण, जवाब और आपके द्वारा किए गए सुधार दर्ज किए जाएंगे।",
      "आपके मूल शब्द सुरक्षित रहेंगे और डॉक्टर की भाषा में सारांश तैयार होगा।",
      "आपकी कच्ची आवाज़ (ऑडियो) सेव नहीं की जाती; केवल टेक्स्ट सेव होता है।",
      "केवल अधिकृत डॉक्टर ही यह जानकारी देख सकते हैं।",
    ],
    consentCheckbox: "मैं डॉक्टर को दिखाने के लिए अपनी जानकारी दर्ज करने की सहमति देता/देती हूँ।",
    consentButton: "आगे बढ़ें",
    voiceTitle: "अपनी परेशानी बताएँ",
    voiceSubtitle: "नीचे दिए माइक बटन को दबाकर आराम से बोलें। पूरा होने पर रोकें।",
    micReady: "बोलने के लिए तैयार",
    micListening: "सुन रहा हूँ... आराम से बोलें",
    micProcessing: "समझ रहा हूँ...",
    micPermissionDenied:
      "माइक की अनुमति नहीं मिली। कृपया अनुमति दें या नीचे टाइप करें।",
    micTooShort: "आवाज़ बहुत कम या छोटी थी। कृपया फिर से बोलें या नीचे टाइप करें।",
    startRecording: "बोलना शुरू करें",
    stopRecording: "रोकें और आगे बढ़ें",
    cancelRecording: "रद्द करें",
    retryRecording: "फिर से रिकॉर्ड करें",
    typeInsteadLabel: "या यहाँ टाइप करें",
    typeInsteadPlaceholder: "जैसे: मुझे तीन दिन से तेज़ बुखार और गले में दर्द है...",
    submitTextButton: "यह जानकारी भेजें",
    followupTitle: "एक छोटा सवाल",
    followupSubtitle: "डॉक्टर को पूरी बात समझाने के लिए एक बार में एक सवाल।",
    answerVoiceHint: "बोलकर या टाइप करके जवाब दें",
    quickNo: "नहीं",
    quickUnknown: "पता नहीं",
    skipToReview: "सीधे जाँच पर जाएँ",
    emergencyTitle: "आपातकालीन सूचना — कृपया तुरंत मदद लें",
    emergencyBody:
      "आपकी बात में तुरंत ध्यान देने वाले लक्षण दिखे हैं। कृपया तुरंत अस्पताल के स्टाफ को बताएँ या 108 / 112 पर कॉल करें।",
    emergencyExpressFinish: "तुरंत जाँचें और भेजें",
    emergencyStopHelp: "रुकें और मदद लें",
    reviewTitle: "अपनी जानकारी जाँचें और सुधारें",
    reviewSubtitle:
      "डॉक्टर को भेजने से पहले देख लें कि आपके शब्द सही लिखे हैं। ज़रूरत हो तो बदलें।",
    originalStoryLabel: "आपकी मुख्य बात",
    answersSectionLabel: "सवालों के जवाब",
    saveEditButton: "सुधार सेव करें",
    voiceReRecordButton: "फिर से बोलें",
    editSavedNote: "सुधार सेव हो गया और सारांश अपडेट हो गया।",
    proceedConfirmButton: "अंतिम सारांश देखें",
    confirmTitle: "अंतिम पुष्टि",
    confirmSubtitle:
      "यह सारांश आपके बताए शब्दों पर आधारित है (यह मेडिकल निदान नहीं है)। सही होने पर भेजें।",
    listenSummaryButton: "सारांश सुनें",
    listeningLoading: "आवाज़ तैयार हो रही है...",
    ttsUnavailableNote: "अभी आवाज़ नहीं चल पा रही है; कृपया ऊपर लिखा सारांश पढ़ें।",
    uncertaintyWarningTitle: "कृपया इस हिस्से को ध्यान से जाँचें",
    confirmCheckbox: "मैंने जो पढ़ा/सुना है वह मेरे कहे अनुसार बिल्कुल सही है।",
    confirmSubmitButton: "पुष्टि करें और डॉक्टर को भेजें",
    backToEditButton: "पीछे जाकर सुधारें",
    submittedTitle: "आपकी जानकारी सुरक्षित रूप से भेज दी गई!",
    submittedSubtitle: "डॉक्टर को यह संदर्भ नंबर दिखाएँ।",
    consultationIdLabel: "पंजीकरण क्रमांक",
    doneNewPatientButton: "पूरा हुआ — नया मरीज़",
    genericError: "कुछ तकनीकी दिक्कत आई है। कृपया दोबारा कोशिश करें।",
  },
};

export function getPatientCopy(lang: PatientLanguage): PatientCopy {
  return PATIENT_COPY[lang];
}
