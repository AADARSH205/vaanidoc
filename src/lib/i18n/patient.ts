import type { PatientLanguage } from "@/lib/clinical/types";

export interface SamplePhrase {
  label: string;
  text: string;
}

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
  sampleChipsLabel: string;
  samplePhrases: SamplePhrase[];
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
    appName: "VaaniDoc",
    tagline: "प्रत्येक रुग्ण ऐकला जाईल, त्याच्या स्वतःच्या भाषेत.",
    nonDiagnosticNotice:
      "ही सुविधा फक्त डॉक्टर भेटीपूर्वी तक्रार नोंदवण्यासाठी आहे. येथून कोणतेही निदान किंवा औषध सुचवले जात नाही.",
    demoModeBanner:
      "प्रिव्ह्यू मोड: नमुना माहिती तात्पुरती जतन होत आहे (रुग्णालयाच्या मुख्य डेटाबेसमध्ये नाही)",
    newPatientReset: "नवीन रुग्ण",
    stepLabels: ["भाषा", "संमती", "आवाज", "प्रश्न", "तपासा", "खात्री"],
    chooseLanguageTitle: "तुमची भाषा निवडा",
    chooseLanguageSubtitle: "तुमचा त्रास सांगण्यासाठी मराठी किंवा हिंदी निवडा.",
    consentTitle: "माहिती आणि संमती",
    consentPoints: [
      "तुम्ही सांगितलेली लक्षणे, उत्तरे आणि केलेले बदल येथे नोंदवले जातील.",
      "तुमचे मूळ शब्द तसेच ठेवून डॉक्टरांसाठी त्यांच्या भाषेत सारांश तयार होईल.",
      "तुमचा आवाज जतन केला जात नाही; फक्त लिहिलेला मजकूर जतन होतो.",
      "फक्त तपासणी करणारे अधिकृत डॉक्टरच ही माहिती पाहू शकतील.",
    ],
    consentCheckbox: "माझी ही माहिती डॉक्टरांना दाखवण्यासाठी नोंदवण्यास माझी संमती आहे.",
    consentButton: "पुढे जा",
    voiceTitle: "तुमचा त्रास सांगा",
    voiceSubtitle: "माइक बटण दाबून आरामात बोला. बोलून झाल्यावर थांबवा.",
    micReady: "बोलण्यासाठी तयार",
    micListening: "ऐकत आहे, तुमची तक्रार सांगा",
    micProcessing: "मजकूर तयार होत आहे...",
    micPermissionDenied:
      "माइक वापरण्याची परवानगी मिळाली नाही. परवानगी द्या किंवा खाली टाइप करून पाठवा.",
    micTooShort: "आवाज खूप छोटा किंवा अस्पष्ट होता. पुन्हा बोला किंवा खाली टाइप करा.",
    startRecording: "बोलायला सुरुवात करा",
    stopRecording: "थांबवा आणि पुढे जा",
    cancelRecording: "रद्द करा",
    retryRecording: "पुन्हा प्रयत्न करा",
    typeInsteadLabel: "किंवा येथे टाइप करा",
    typeInsteadPlaceholder: "उदा. मला तीन दिवसांपासून ताप आणि घशात दुखत आहे",
    submitTextButton: "पुढे पाठवा",
    sampleChipsLabel: "नमुना वाक्य वापरून पहा",
    samplePhrases: [
      {
        label: "ताप आणि घसा दुखणे",
        text: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
      },
      {
        label: "थोडं अस्वस्थ (अस्पष्ट)",
        text: "थोडं अस्वस्थ",
      },
      {
        label: "छातीत दुखणे (तातडीची सूचना)",
        text: "सकाळपासून छातीत खूप दुखत आहे आणि दम लागत आहे.",
      },
    ],
    followupTitle: "एक छोटा प्रश्न",
    followupSubtitle: "डॉक्टरांना पूर्ण माहिती मिळावी म्हणून एक एक प्रश्न विचारला जात आहे.",
    answerVoiceHint: "बोलून किंवा टाइप करून उत्तर द्या",
    quickNo: "नाही",
    quickUnknown: "माहित नाही",
    skipToReview: "थेट तपासणीकडे जा",
    emergencyTitle: "तातडीची सूचना: कृपया लगेच मदत घ्या",
    emergencyBody:
      "तुम्ही सांगितलेली लक्षणे तातडीच्या तपासणीची असू शकतात. कृपया लगेच रुग्णालयातील कर्मचाऱ्यांशी बोला किंवा 108 / 112 वर संपर्क साधा.",
    emergencyExpressFinish: "लगेच तपासा आणि पाठवा",
    emergencyStopHelp: "थांबा आणि मदत घ्या",
    reviewTitle: "तुमची माहिती तपासा आणि दुरुस्त करा",
    reviewSubtitle:
      "डॉक्टरांकडे पाठवण्यापूर्वी तुमचे शब्द बरोबर आहेत का ते पाहून घ्या.",
    originalStoryLabel: "तुमची मुख्य तक्रार",
    answersSectionLabel: "प्रश्नांची उत्तरे",
    saveEditButton: "बदल जतन करा",
    voiceReRecordButton: "पुन्हा बोला",
    editSavedNote: "बदल जतन केले आणि सारांश अद्ययावत झाला.",
    proceedConfirmButton: "अंतिम सारांश पहा",
    confirmTitle: "अंतिम खात्री",
    confirmSubtitle:
      "हा सारांश तुमच्या शब्दांवरून तयार केला आहे. वाचून बरोबर वाटल्यास पाठवा.",
    listenSummaryButton: "सारांश ऐका",
    listeningLoading: "आवाज तयार होत आहे...",
    ttsUnavailableNote: "आवाज सध्या सुरू होत नाही; कृपया वरचा मजकूर वाचून तपासा.",
    uncertaintyWarningTitle: "कृपया ही माहिती नीट तपासा",
    confirmCheckbox: "हा सारांश माझ्या म्हणण्याप्रमाणे बरोबर आहे.",
    confirmSubmitButton: "खात्री करून डॉक्टरांकडे पाठवा",
    backToEditButton: "मागे जाऊन दुरुस्त करा",
    submittedTitle: "तुमची माहिती सुरक्षितरीत्या पोहोचली",
    submittedSubtitle: "तपासणीच्या वेळी डॉक्टरांना हा क्रमांक दाखवा.",
    consultationIdLabel: "नोंदणी क्रमांक",
    doneNewPatientButton: "पूर्ण झाले, नवीन रुग्ण",
    genericError: "तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा.",
  },
  hi: {
    appName: "VaaniDoc",
    tagline: "हर मरीज़ की बात, उन्हीं की भाषा में.",
    nonDiagnosticNotice:
      "यह सुविधा केवल डॉक्टर से मिलने से पहले परेशानी लिखवाने के लिए है. यहाँ कोई जांच या दवाई नहीं बताई जाती.",
    demoModeBanner:
      "प्रीव्यू मोड: सैंपल डेटा अस्थायी मेमोरी में है (अस्पताल के मुख्य डेटाबेस में सेव नहीं)",
    newPatientReset: "नया मरीज़",
    stepLabels: ["भाषा", "सहमति", "आवाज़", "सवाल", "जाँचें", "पुष्टि"],
    chooseLanguageTitle: "अपनी भाषा चुनें",
    chooseLanguageSubtitle: "अपनी परेशानी बताने के लिए मराठी या हिंदी चुनें.",
    consentTitle: "जानकारी और सहमति",
    consentPoints: [
      "आपके बताए लक्षण, सवालों के जवाब और किए गए सुधार यहाँ दर्ज होंगे.",
      "आपके मूल शब्द सुरक्षित रखकर डॉक्टर की भाषा में सारांश बनाया जाएगा.",
      "आपकी आवाज़ की रिकॉर्डिंग सेव नहीं होती; केवल लिखा हुआ टेक्स्ट सेव होता है.",
      "केवल अधिकृत डॉक्टर ही यह जानकारी देख सकते हैं.",
    ],
    consentCheckbox: "डॉक्टर को दिखाने के लिए अपनी जानकारी दर्ज करने की मेरी सहमति है.",
    consentButton: "आगे बढ़ें",
    voiceTitle: "अपनी परेशानी बताएँ",
    voiceSubtitle: "नीचे दिया माइक बटन दबाकर आराम से बोलें. पूरा होने पर रोकें.",
    micReady: "बोलने के लिए तैयार",
    micListening: "सुन रहा हूँ, अपनी बात बोलें",
    micProcessing: "टेक्स्ट तैयार हो रहा है...",
    micPermissionDenied:
      "माइक की अनुमति नहीं मिली. कृपया अनुमति दें या नीचे टाइप करके भेजें.",
    micTooShort: "आवाज़ बहुत कम या छोटी थी. दोबारा बोलें या नीचे टाइप करें.",
    startRecording: "बोलना शुरू करें",
    stopRecording: "रोकें और आगे बढ़ें",
    cancelRecording: "रद्द करें",
    retryRecording: "दोबारा कोशिश करें",
    typeInsteadLabel: "या यहाँ टाइप करें",
    typeInsteadPlaceholder: "जैसे: मुझे दो दिन से सूखी खाँसी और हल्का बुख़ार है",
    submitTextButton: "आगे भेजें",
    sampleChipsLabel: "सैंपल वाक्य चुनें",
    samplePhrases: [
      {
        label: "खाँसी और हल्का बुख़ार",
        text: "मुझे दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
      },
      {
        label: "अस्पष्ट परेशानी",
        text: "कुछ अजीब लग रहा है",
      },
      {
        label: "सीने में भारीपन (आपात चेतावनी)",
        text: "सुबह से सीने में भारीपन और सांस लेने में तकलीफ हो रही है।",
      },
    ],
    followupTitle: "एक छोटा सवाल",
    followupSubtitle: "डॉक्टर को पूरी बात मिल सके, इसलिए एक बार में एक सवाल पूछा जा रहा है.",
    answerVoiceHint: "बोलकर या टाइप करके जवाब दें",
    quickNo: "नहीं",
    quickUnknown: "पता नहीं",
    skipToReview: "सीधे जाँच पर जाएँ",
    emergencyTitle: "आपातकालीन सूचना: कृपया तुरंत मदद लें",
    emergencyBody:
      "आपके बताए लक्षणों पर तुरंत ध्यान देने की ज़रूरत हो सकती है. कृपया अभी अस्पताल स्टाफ को बताएँ या 108 / 112 पर कॉल करें.",
    emergencyExpressFinish: "तुरंत जाँचें और भेजें",
    emergencyStopHelp: "रुकें और मदद लें",
    reviewTitle: "अपनी जानकारी जाँचें और सुधारें",
    reviewSubtitle:
      "डॉक्टर को भेजने से पहले देख लें कि आपके शब्द सही दर्ज हुए हैं.",
    originalStoryLabel: "आपकी मुख्य बात",
    answersSectionLabel: "सवालों के जवाब",
    saveEditButton: "सुधार सेव करें",
    voiceReRecordButton: "फिर से बोलें",
    editSavedNote: "सुधार सेव हो गया और सारांश अपडेट कर दिया गया.",
    proceedConfirmButton: "अंतिम सारांश देखें",
    confirmTitle: "अंतिम पुष्टि",
    confirmSubtitle:
      "यह सारांश आपके बताए शब्दों पर आधारित है. सही लगे तो डॉक्टर को भेजें.",
    listenSummaryButton: "सारांश सुनें",
    listeningLoading: "आवाज़ तैयार हो रही है...",
    ttsUnavailableNote: "अभी आवाज़ नहीं चल पा रही है; कृपया ऊपर लिखा पाठ पढ़ लें.",
    uncertaintyWarningTitle: "कृपया इस हिस्से को ध्यान से जाँचें",
    confirmCheckbox: "ऊपर लिखा सारांश मेरे कहे अनुसार सही है.",
    confirmSubmitButton: "पुष्टि करके डॉक्टर को भेजें",
    backToEditButton: "पीछे जाकर सुधारें",
    submittedTitle: "आपकी जानकारी सुरक्षित रूप से पहुँच गई",
    submittedSubtitle: "डॉक्टर को दिखाने के लिए यह नंबर अपने पास रखें.",
    consultationIdLabel: "पंजीकरण नंबर",
    doneNewPatientButton: "पूरा हुआ, नया मरीज़",
    genericError: "तकनीकी समस्या आई है. कृपया दोबारा प्रयास करें.",
  },
};

export function getPatientCopy(lang: PatientLanguage): PatientCopy {
  return PATIENT_COPY[lang];
}
