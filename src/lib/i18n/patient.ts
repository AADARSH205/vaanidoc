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
  stepLabels: [string, string, string, string, string, string, string];
  chooseLanguageTitle: string;
  chooseLanguageSubtitle: string;
  consentTitle: string;
  consentSeparateNote: string;
  consentPoints: string[];
  consentCheckbox: string;
  consentButton: string;
  voiceTitle: string;
  voiceSubtitle: string;
  micRequesting: string;
  micReady: string;
  micListening: string;
  micProcessing: string;
  micSuccessCaptured: string;
  micPermissionDenied: string;
  micHardwareNotFound: string;
  micTooShort: string;
  transcriptionFailed: string;
  networkTimeoutError: string;
  startRecording: string;
  stopRecording: string;
  cancelRecording: string;
  retryRecording: string;
  typeInsteadLabel: string;
  typeInsteadPlaceholder: string;
  submitTextButton: string;
  sampleChipsLabel: string;
  samplePhrases: SamplePhrase[];
  transcriptReviewTitle: string;
  transcriptReviewSubtitle: string;
  transcriptReviewFieldLabel: string;
  transcriptReviewTranslationLabel: string;
  transcriptReviewContinue: string;
  transcriptReviewRerecord: string;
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
  originalPreservedBadge: string;
  answersSectionLabel: string;
  saveEditButton: string;
  voiceReRecordButton: string;
  editSavedNote: string;
  proceedConfirmButton: string;
  confirmTitle: string;
  confirmSubtitle: string;
  confirmFinalNotice: string;
  listenSummaryButton: string;
  listenQuestionButton: string;
  listeningLoading: string;
  ttsUnavailableNote: string;
  analyzingMessage: string;
  call108: string;
  call112: string;
  uncertaintyWarningTitle: string;
  confirmCheckbox: string;
  confirmSubmitButton: string;
  backToEditButton: string;
  submittedTitle: string;
  submittedSubtitle: string;
  consultationIdLabel: string;
  doneNewPatientButton: string;
  notReportedShort: string;
  genericError: string;
}

const PATIENT_COPY: Record<PatientLanguage, PatientCopy> = {
  mr: {
    appName: "VaaniDoc",
    tagline: "प्रत्येक रुग्ण ऐकला जाईल, त्याच्या स्वतःच्या भाषेत.",
    nonDiagnosticNotice:
      "ही सुविधा फक्त डॉक्टर भेटीपूर्वी तक्रार नोंदवण्यासाठी आहे. येथून कोणतेही निदान किंवा औषध सुचवले जात नाही.",
    demoModeBanner:
      "प्रिव्ह्यू मोड: नमुना माहिती काल्पनिक असून फक्त तात्पुरत्या मेमरीमध्ये आहे (रुग्णालयाच्या डेटाबेसमध्ये जतन नाही).",
    newPatientReset: "नवीन रुग्ण",
    stepLabels: ["भाषा", "संमती", "बोलणे", "मजकूर", "प्रश्न", "दुरुस्ती", "पाठवा"],
    chooseLanguageTitle: "तुमची भाषा निवडा",
    chooseLanguageSubtitle: "तुमचा त्रास सांगण्यासाठी मराठी किंवा हिंदी निवडा.",
    consentTitle: "माहिती आणि सुरुवातीची संमती",
    consentSeparateNote:
      "ही संमती फक्त तुमचे शब्द लिहून घेण्यासाठी आहे. डॉक्टरकडे पाठवण्यापूर्वी तुम्ही संपूर्ण सारांश पाहून वेगळी अंतिम खात्री कराल.",
    consentPoints: [
      "तुम्ही सांगितलेली लक्षणे, उत्तरे आणि केलेले बदल येथे नोंदवले जातील.",
      "तुमचे मूळ शब्द तसेच ठेवून डॉक्टरांसाठी त्यांच्या भाषेत सारांश तयार होईल.",
      "तुमचा कच्चा आवाज (ऑडिओ) सेव्ह केला जात नाही; फक्त लिहिलेला मजकूर जतन होतो.",
      "फक्त या क्लिनिकमधील अधिकृत डॉक्टरच ही माहिती पाहू शकतील.",
    ],
    consentCheckbox: "माझी माहिती नोंदवण्यास आणि सारांश तयार करण्यास माझी संमती आहे.",
    consentButton: "पुढे जा",
    voiceTitle: "तुमचा त्रास सांगा",
    voiceSubtitle: "माइक बटण दाबून आरामात बोला किंवा खाली टाइप करा.",
    micRequesting: "माइक परवानगी तपासत आहे...",
    micReady: "बोलण्यासाठी तयार",
    micListening: "ऐकत आहे, तुमची तक्रार सांगा",
    micProcessing: "आवाजाचे मजकुरात रूपांतर होत आहे...",
    micSuccessCaptured: "तुमचे बोलणे नोंदवले गेले.",
    micPermissionDenied:
      "माइक वापरण्याची परवानगी नाकारली आहे. ब्राउझरमध्ये परवानगी द्या किंवा खाली टाइप करा.",
    micHardwareNotFound:
      "या उपकरणावर माइक सापडला नाही. कृपया खाली टाइप करून माहिती द्या.",
    micTooShort:
      "आवाज खूप छोटा, शांत किंवा फक्त पार्श्वभूमीचा गोंगाट होता. कृपया पुन्हा स्पष्ट बोला किंवा खाली टाइप करा.",
    transcriptionFailed:
      "आवाज मजकुरात रूपांतरित करता आला नाही. कृपया पुन्हा प्रयत्न करा किंवा खाली टाइप करा.",
    networkTimeoutError:
      "नेटवर्कला जास्त वेळ लागला. कृपया पुन्हा प्रयत्न करा; तुमचा मजकूर सुरक्षित आहे.",
    startRecording: "बोलायला सुरुवात करा",
    stopRecording: "थांबवा आणि पुढे जा",
    cancelRecording: "रद्द करा",
    retryRecording: "पुन्हा प्रयत्न करा",
    typeInsteadLabel: "किंवा येथे टाइप करा",
    typeInsteadPlaceholder: "उदा. मला तीन दिवसांपासून ताप आणि घशात दुखत आहे",
    submitTextButton: "हा मजकूर वापरा",
    sampleChipsLabel: "चाचणीसाठी काल्पनिक नमुना वाक्ये (खऱ्या रुग्णाचा डेटा नाही)",
    samplePhrases: [
      {
        label: "काल्पनिक: ताप आणि घसा दुखणे",
        text: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
      },
      {
        label: "काल्पनिक: अस्पष्ट तक्रार",
        text: "थोडं अस्वस्थ",
      },
      {
        label: "काल्पनिक: छातीत दुखणे (तातडीची सूचना)",
        text: "सकाळपासून छातीत खूप दुखत आहे आणि दम लागत आहे.",
      },
    ],
    transcriptReviewTitle: "तुमचे बोललेले शब्द तपासा",
    transcriptReviewSubtitle:
      "ऐकण्यात काही चूक झाली असल्यास येथे दुरुस्त करा किंवा पुन्हा रेकॉर्ड करा. मूळ नोंद सुरक्षित ठेवली जाईल.",
    transcriptReviewFieldLabel: "नोंदवलेली तक्रार (मराठी)",
    transcriptReviewTranslationLabel: "डॉक्टरांसाठी इंग्रजी अर्थ",
    transcriptReviewContinue: "बरोबर आहे, प्रश्नांकडे जा",
    transcriptReviewRerecord: "पुन्हा बोला",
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
    reviewTitle: "संपूर्ण माहिती तपासा आणि दुरुस्त करा",
    reviewSubtitle:
      "डॉक्टरांकडे पाठवण्यापूर्वी तुमची तक्रार व सर्व उत्तरे बरोबर आहेत का ते पहा.",
    originalStoryLabel: "तुमची मुख्य तक्रार",
    originalPreservedBadge: "तुमच्या पहिल्या नोंदीतील मूळ शब्द सुरक्षित आहेत",
    answersSectionLabel: "प्रश्नांची उत्तरे",
    saveEditButton: "बदल जतन करा",
    voiceReRecordButton: "पुन्हा बोला",
    editSavedNote: "बदल जतन केले आणि इतिहास नोंदवला गेला.",
    proceedConfirmButton: "अंतिम सारांश पहा",
    confirmTitle: "अंतिम खात्री आणि पाठवणे",
    confirmSubtitle:
      "हा सारांश तुम्ही तपासलेल्या शब्दांवर आधारित आहे. खालील खात्री केल्यावरच माहिती डॉक्टरकडे जाईल.",
    confirmFinalNotice:
      "हे वैद्यकीय निदान किंवा उपचार नाही. माहिती डेटाबेसमध्ये सुरक्षित नोंदवली गेल्यानंतरच नोंदणी क्रमांक दिसेल.",
    listenSummaryButton: "सारांश ऐका",
    listenQuestionButton: "प्रश्न ऐका",
    listeningLoading: "आवाज तयार होत आहे...",
    ttsUnavailableNote: "आवाज सध्या सुरू होत नाही; कृपया वरचा मजकूर वाचून तपासा.",
    analyzingMessage: "तुमचे शब्द समजून घेत आहोत…",
    call108: "108 रुग्णवाहिकेला कॉल करा",
    call112: "112 आपत्कालीन हेल्पलाइनला कॉल करा",
    uncertaintyWarningTitle: "कृपया ही अस्पष्ट माहिती नीट तपासा",
    confirmCheckbox: "मी वाचलेला सारांश माझ्या म्हणण्याप्रमाणे बरोबर आहे आणि तो डॉक्टरकडे पाठवायचा आहे.",
    confirmSubmitButton: "खात्री करून डॉक्टरांकडे पाठवा",
    backToEditButton: "मागे जाऊन दुरुस्त करा",
    submittedTitle: "तुमची माहिती सुरक्षितरीत्या नोंदवली गेली",
    submittedSubtitle: "तपासणीच्या वेळी डॉक्टरांना हा नोंदणी क्रमांक दाखवा.",
    consultationIdLabel: "नोंदणी क्रमांक",
    doneNewPatientButton: "पूर्ण झाले, नवीन रुग्ण",
    notReportedShort: "नोंदवलेले नाही",
    genericError: "तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा.",
  },
  hi: {
    appName: "VaaniDoc",
    tagline: "हर मरीज़ की बात, उन्हीं की भाषा में.",
    nonDiagnosticNotice:
      "यह सुविधा केवल डॉक्टर से मिलने से पहले परेशानी दर्ज कराने के लिए है. यहाँ कोई जांच या दवाई नहीं बताई जाती.",
    demoModeBanner:
      "प्रीव्यू मोड: सैंपल डेटा काल्पनिक है और केवल अस्थायी मेमोरी में है (अस्पताल के डेटाबेस में सेव नहीं).",
    newPatientReset: "नया मरीज़",
    stepLabels: ["भाषा", "सहमति", "बोलें", "टेक्स्ट", "सवाल", "सुधार", "भेजें"],
    chooseLanguageTitle: "अपनी भाषा चुनें",
    chooseLanguageSubtitle: "अपनी परेशानी बताने के लिए मराठी या हिंदी चुनें.",
    consentTitle: "जानकारी और शुरुआती सहमति",
    consentSeparateNote:
      "यह सहमति केवल आपकी बात लिखने के लिए है. डॉक्टर को भेजने से पहले आप पूरा सारांश देखकर अलग से अंतिम पुष्टि करेंगे.",
    consentPoints: [
      "आपके बताए लक्षण, सवालों के जवाब और किए गए सुधार यहाँ दर्ज होंगे.",
      "आपके मूल शब्द सुरक्षित रखकर डॉक्टर की भाषा में सारांश बनाया जाएगा.",
      "आपकी कच्ची आवाज़ (ऑडियो) सेव नहीं की जाती; केवल लिखा हुआ टेक्स्ट सेव होता है.",
      "केवल इसी क्लिनिक के अधिकृत डॉक्टर यह जानकारी देख सकते हैं.",
    ],
    consentCheckbox: "मैं अपनी जानकारी दर्ज करने और सारांश तैयार करने की सहमति देता/देती हूँ.",
    consentButton: "आगे बढ़ें",
    voiceTitle: "अपनी परेशानी बताएँ",
    voiceSubtitle: "माइक बटन दबाकर आराम से बोलें या नीचे टाइप करें.",
    micRequesting: "माइक अनुमति की जाँच हो रही है...",
    micReady: "बोलने के लिए तैयार",
    micListening: "सुन रहा हूँ, अपनी बात बोलें",
    micProcessing: "आवाज़ को टेक्स्ट में बदला जा रहा है...",
    micSuccessCaptured: "आपकी बात दर्ज कर ली गई.",
    micPermissionDenied:
      "माइक की अनुमति नहीं मिली है. ब्राउज़र में अनुमति दें या नीचे टाइप करें.",
    micHardwareNotFound:
      "इस डिवाइस पर माइक नहीं मिला. कृपया नीचे टाइप करके अपनी परेशानी लिखें.",
    micTooShort:
      "आवाज़ बहुत कम, छोटी या केवल शोर थी. कृपया दोबारा स्पष्ट बोलें या नीचे टाइप करें.",
    transcriptionFailed:
      "आवाज़ से टेक्स्ट नहीं बन पाया. कृपया दोबारा कोशिश करें या नीचे टाइप करें.",
    networkTimeoutError:
      "नेटवर्क में ज़्यादा समय लगा. कृपया दोबारा प्रयास करें; आपका टेक्स्ट सुरक्षित है.",
    startRecording: "बोलना शुरू करें",
    stopRecording: "रोकें और आगे बढ़ें",
    cancelRecording: "रद्द करें",
    retryRecording: "दोबारा कोशिश करें",
    typeInsteadLabel: "या यहाँ टाइप करें",
    typeInsteadPlaceholder: "जैसे: मुझे दो दिन से सूखी खाँसी और हल्का बुख़ार है",
    submitTextButton: "यह टेक्स्ट इस्तेमाल करें",
    sampleChipsLabel: "जाँच के लिए काल्पनिक सैंपल वाक्य (असली मरीज़ का डेटा नहीं)",
    samplePhrases: [
      {
        label: "काल्पनिक: खाँसी और हल्का बुख़ार",
        text: "मुझे दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
      },
      {
        label: "काल्पनिक: अस्पष्ट परेशानी",
        text: "कुछ अजीब लग रहा है",
      },
      {
        label: "काल्पनिक: सीने में भारीपन (आपात चेतावनी)",
        text: "सुबह से सीने में भारीपन और सांस लेने में तकलीफ हो रही है।",
      },
    ],
    transcriptReviewTitle: "अपनी बोली हुई बात जाँचें",
    transcriptReviewSubtitle:
      "अगर सुनने में कोई शब्द गलत लिखा गया हो तो यहीं सुधारें या फिर से बोलें. आपकी मूल बात सुरक्षित रहेगी.",
    transcriptReviewFieldLabel: "दर्ज की गई मुख्य बात (हिन्दी)",
    transcriptReviewTranslationLabel: "डॉक्टर के लिए अंग्रेज़ी अर्थ",
    transcriptReviewContinue: "सही है, आगे के सवालों पर जाएँ",
    transcriptReviewRerecord: "फिर से बोलें",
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
    reviewTitle: "पूरी जानकारी जाँचें और सुधारें",
    reviewSubtitle:
      "डॉक्टर को भेजने से पहले देख लें कि आपकी बात और सभी जवाब सही लिखे हैं.",
    originalStoryLabel: "आपकी मुख्य बात",
    originalPreservedBadge: "आपकी पहली रिकॉर्डिंग के मूल शब्द सुरक्षित हैं",
    answersSectionLabel: "सवालों के जवाब",
    saveEditButton: "सुधार सेव करें",
    voiceReRecordButton: "फिर से बोलें",
    editSavedNote: "सुधार सेव हो गया और बदलाव का इतिहास दर्ज कर दिया गया.",
    proceedConfirmButton: "अंतिम सारांश देखें",
    confirmTitle: "अंतिम पुष्टि और भेजना",
    confirmSubtitle:
      "यह सारांश आपके जाँचे गए शब्दों पर आधारित है. नीचे पुष्टि करने के बाद ही यह डॉक्टर तक पहुँचेगा.",
    confirmFinalNotice:
      "यह कोई मेडिकल निदान या सलाह नहीं है. डेटाबेस में सुरक्षित सेव होने के बाद ही पंजीकरण नंबर दिखेगा.",
    listenSummaryButton: "सारांश सुनें",
    listenQuestionButton: "सवाल सुनें",
    listeningLoading: "आवाज़ तैयार हो रही है...",
    ttsUnavailableNote: "अभी आवाज़ नहीं चल पा रही है; कृपया ऊपर लिखा पाठ पढ़ लें.",
    analyzingMessage: "आपकी बात समझी जा रही है…",
    call108: "108 एम्बुलेंस को कॉल करें",
    call112: "112 आपातकालीन हेल्पलाइन पर कॉल करें",
    uncertaintyWarningTitle: "कृपया इस अस्पष्ट हिस्से को ध्यान से जाँचें",
    confirmCheckbox: "मैंने पढ़ा सारांश मेरे कहे अनुसार सही है और मैं इसे डॉक्टर को भेजना चाहता/चाहती हूँ.",
    confirmSubmitButton: "पुष्टि करके डॉक्टर को भेजें",
    backToEditButton: "पीछे जाकर सुधारें",
    submittedTitle: "आपकी जानकारी सुरक्षित रूप से दर्ज हो गई",
    submittedSubtitle: "जाँच के समय डॉक्टर को यह पंजीकरण नंबर दिखाएँ.",
    consultationIdLabel: "पंजीकरण नंबर",
    doneNewPatientButton: "पूरा हुआ, नया मरीज़",
    notReportedShort: "दर्ज नहीं",
    genericError: "तकनीकी समस्या आई है. कृपया दोबारा प्रयास करें.",
  },
  en: {
    appName: "VaaniDoc",
    tagline: "Every patient heard, in their own voice.",
    nonDiagnosticNotice:
      "This assistant records your symptoms before your appointment. It does not diagnose, prescribe, or recommend treatment.",
    demoModeBanner:
      "Preview mode: synthetic sample data stored in memory only (not saved to a clinic database).",
    newPatientReset: "New patient",
    stepLabels: ["Language", "Consent", "Speak", "Transcript", "Questions", "Edit", "Submit"],
    chooseLanguageTitle: "Choose your language",
    chooseLanguageSubtitle: "Select Marathi, Hindi, or English to explain your health concern.",
    consentTitle: "Privacy and initial consent",
    consentSeparateNote:
      "This initial consent only lets us capture and organize your words. Before anything goes to your doctor, you will review and confirm the final summary separately.",
    consentPoints: [
      "Your described symptoms, follow-up answers, and corrections will be recorded.",
      "Your original words stay preserved while a structured summary is prepared for your doctor.",
      "Raw audio recordings are not saved by default; only verified text is stored.",
      "Only authorized doctors at this clinic can view your submission.",
    ],
    consentCheckbox: "I consent to recording my intake details to prepare a summary for my doctor.",
    consentButton: "Continue",
    voiceTitle: "Describe what brings you in",
    voiceSubtitle: "Tap the microphone and speak naturally, or type below.",
    micRequesting: "Checking microphone permission...",
    micReady: "Ready to listen",
    micListening: "Listening, speak comfortably",
    micProcessing: "Converting speech to text...",
    micSuccessCaptured: "Speech captured cleanly.",
    micPermissionDenied:
      "Microphone permission was denied. Allow access in your browser settings or type below.",
    micHardwareNotFound:
      "No microphone was detected on this device. Please type your concern below.",
    micTooShort:
      "Audio was too quiet, short, or steady background noise. Please try again clearly or type below.",
    transcriptionFailed:
      "Could not transcribe that recording. Please retry or type below.",
    networkTimeoutError:
      "The network took too long to respond. Please retry; your text is preserved.",
    startRecording: "Start speaking",
    stopRecording: "Stop and continue",
    cancelRecording: "Cancel",
    retryRecording: "Try again",
    typeInsteadLabel: "Or type here instead",
    typeInsteadPlaceholder: "Example: I have had a dry cough and mild fever for three days",
    submitTextButton: "Use this text",
    sampleChipsLabel: "Synthetic sample phrases (for testing only, not real patient data)",
    samplePhrases: [
      {
        label: "Synthetic: Fever and sore throat",
        text: "I have had fever and pain when swallowing for the last three days.",
      },
      {
        label: "Synthetic: Unclear complaint",
        text: "Feeling a bit off",
      },
      {
        label: "Synthetic: Chest tightness (urgent alert)",
        text: "I have chest pain and trouble breathing since this morning.",
      },
    ],
    transcriptReviewTitle: "Review what we captured",
    transcriptReviewSubtitle:
      "Fix any misheard words below or re-record. Your original words remain saved in history.",
    transcriptReviewFieldLabel: "Captured complaint (English)",
    transcriptReviewTranslationLabel: "Prepared clinical wording",
    transcriptReviewContinue: "Looks right, continue to questions",
    transcriptReviewRerecord: "Re-record",
    followupTitle: "Follow-up question",
    followupSubtitle: "One clinician-approved question at a time so nothing important is missed.",
    answerVoiceHint: "Answer by speaking or typing",
    quickNo: "No",
    quickUnknown: "Unknown",
    skipToReview: "Skip to review",
    emergencyTitle: "Urgent symptoms noticed: seek immediate help",
    emergencyBody:
      "Your description includes symptoms that may need urgent medical attention. Please alert clinic staff right away or call 108 / 112.",
    emergencyExpressFinish: "Finish review and send now",
    emergencyStopHelp: "Stop intake and get help",
    reviewTitle: "Review and correct all details",
    reviewSubtitle:
      "Check your main concern and follow-up answers before final confirmation.",
    originalStoryLabel: "Your main concern",
    originalPreservedBadge: "Your original unedited transcript remains preserved for the doctor",
    answersSectionLabel: "Follow-up answers",
    saveEditButton: "Save change",
    voiceReRecordButton: "Re-record",
    editSavedNote: "Change saved and recorded in correction history.",
    proceedConfirmButton: "View final summary",
    confirmTitle: "Final confirmation and submit",
    confirmSubtitle:
      "This summary is built from your verified words. It will be shared with your doctor only after you confirm below.",
    confirmFinalNotice:
      "This is not a clinical diagnosis or treatment plan. Your consultation code appears only after database persistence succeeds.",
    listenSummaryButton: "Listen to summary",
    listenQuestionButton: "Listen to question",
    listeningLoading: "Preparing audio...",
    ttsUnavailableNote: "Audio playback is unavailable right now; please read the summary above.",
    analyzingMessage: "Analyzing your words…",
    call108: "Call 108 ambulance",
    call112: "Call 112 emergency helpline",
    uncertaintyWarningTitle: "Please check uncertain items carefully",
    confirmCheckbox: "I have reviewed this summary and confirm it matches what I want to share.",
    confirmSubmitButton: "Confirm and submit to doctor",
    backToEditButton: "Back to edit",
    submittedTitle: "Your intake has been saved",
    submittedSubtitle: "Show this reference code at the reception desk or to your doctor.",
    consultationIdLabel: "Consultation code",
    doneNewPatientButton: "Done, next patient",
    notReportedShort: "Not reported",
    genericError: "Something went wrong while saving. Please try again.",
  },
};

export function getPatientCopy(lang: PatientLanguage): PatientCopy {
  return PATIENT_COPY[lang];
}
