import generatedPortalText from "./portalTranslations.generated.json";

export type SupportedLanguage =
  | "en"
  | "te"
  | "hi"
  | "ta"
  | "kn"
  | "ml"
  | "mr"
  | "bn"
  | "gu"
  | "pa"
  | "or"
  | "as"
  | "ur"
  | "ne"
  | "sa"
  | "kok"
  | "ks"
  | "sd"
  | "mai"
  | "doi";

export const languageOptions: Array<{ code: SupportedLanguage; label: string }> = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
  { code: "ta", label: "தமிழ்" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "ml", label: "മലയാളം" },
  { code: "mr", label: "मराठी" },
  { code: "bn", label: "বাংলা" },
  { code: "gu", label: "ગુજરાતી" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "or", label: "ଓଡ଼ିଆ" },
  { code: "as", label: "অসমীয়া" },
  { code: "ur", label: "اردو" },
  { code: "ne", label: "नेपाली" },
  { code: "sa", label: "संस्कृतम्" },
  { code: "kok", label: "कोंकणी" },
  { code: "ks", label: "कॉशुर" },
  { code: "sd", label: "سنڌي" },
  { code: "mai", label: "मैथिली" },
  { code: "doi", label: "डोगरी" },
];

const translations = {
  en: {
    dashboard: "Dashboard",
    submitClaim: "Submit a claim",
    claims: "Claims",
    reports: "Reports",
    notifications: "Notifications",
    signIn: "Sign in securely",
    fieldReady: "Built for the field. Clear at every step.",
  },
  te: {
    dashboard: "డాష్‌బోర్డు",
    submitClaim: "క్లెయిమ్ సమర్పించండి",
    claims: "క్లెయిమ్‌లు",
    reports: "నివేదికలు",
    notifications: "నోటిఫికేషన్లు",
    signIn: "సురక్షితంగా సైన్ ఇన్ చేయండి",
    fieldReady: "పొలానికి అనుకూలం. ప్రతి దశలో స్పష్టత.",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    submitClaim: "दावा जमा करें",
    claims: "दावे",
    reports: "रिपोर्ट",
    notifications: "सूचनाएँ",
    signIn: "सुरक्षित साइन इन",
    fieldReady: "खेत के लिए तैयार। हर कदम पर स्पष्टता।",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export function t(language: SupportedLanguage, key: TranslationKey) {
  const dictionary = translations[language as keyof typeof translations] ?? translations.en;
  return dictionary[key] ?? translations.en[key];
}

export type FarmerTextKey =
  | "newClaim"
  | "buildRecord"
  | "incident"
  | "evidenceLocation"
  | "review"
  | "describeIncident"
  | "cropType"
  | "growthStage"
  | "incidentType"
  | "incidentDate"
  | "affectedArea"
  | "surveyNumber"
  | "observation"
  | "weatherContext"
  | "uploadGallery"
  | "useCamera"
  | "cameraOptional"
  | "continue"
  | "back"
  | "submitClaim"
  | "saveExit"
  | ClaimAdditionalKey;

export type ClaimAdditionalKey =
  | "incidentHelp" | "cameraUnavailable" | "cameraPermissionDenied" | "capturePhoto" | "cancelCamera" | "assessmentPrepared" | "severityLabel" | "moderateSeverity" | "effectLabel" | "cropEffect" | "confidenceLabel" | "aiPreliminary" | "aiNeedsVerification" | "interpretationLabel" | "assessmentInterpretation" | "nextStepOne" | "nextStepTwo" | "nextStepThree" | "paddy" | "chilli" | "cotton" | "maize" | "seedling" | "vegetative" | "flowering" | "harvestReady" | "heavyRain" | "flood" | "storm" | "drought" | "hailstorm" | "hectares" | "recordedCondition" | "heavyRainfall" | "supportingWindow" | "whyIncluded" | "weatherWhy" | "weatherDisclaimer" | "evidenceHeading" | "evidenceHelp" | "evidenceAdd" | "evidenceChoice" | "prepareAssessment" | "locationHeading" | "locationHelp" | "useCurrentLocation" | "reviewHeading" | "reviewHelp" | "cropStage" | "reportedIncident" | "field" | "evidence" | "location" | "transparencyNotice" | "nextSteps" | "saveAndExit" | "submitting" | "signInToSubmit";

const farmerText = {
  en: {
    newClaim: "New crop-damage claim", buildRecord: "Build a clear record, one step at a time.", incident: "Incident", evidenceLocation: "Evidence & location", review: "Review", describeIncident: "Describe the incident", cropType: "Crop type", growthStage: "Growth stage", incidentType: "Incident type", incidentDate: "Incident date", affectedArea: "Affected land area", surveyNumber: "Survey / land number", observation: "What did you observe?", weatherContext: "Weather context", uploadGallery: "Choose from gallery or files", useCamera: "Use camera", cameraOptional: "Camera access is optional. You can upload existing images without granting camera permission.", continue: "Continue", back: "Back", submitClaim: "Submit claim for review", saveExit: "Save and exit",
  },
  te: {
    newClaim: "కొత్త పంట నష్టం క్లెయిమ్", buildRecord: "ప్రతి దశలో స్పష్టమైన రికార్డును రూపొందించండి.", incident: "సంఘటన", evidenceLocation: "ఆధారాలు మరియు స్థానం", review: "సమీక్ష", describeIncident: "సంఘటనను వివరించండి", cropType: "పంట రకం", growthStage: "పంట దశ", incidentType: "సంఘటన రకం", incidentDate: "సంఘటన తేదీ", affectedArea: "ప్రభావిత భూమి విస్తీర్ణం", surveyNumber: "సర్వే / భూమి సంఖ్య", observation: "మీరు ఏమి గమనించారు?", weatherContext: "వాతావరణ సమాచారం", uploadGallery: "గ్యాలరీ లేదా ఫైళ్ల నుంచి ఎంచుకోండి", useCamera: "కెమెరా ఉపయోగించండి", cameraOptional: "కెమెరా అనుమతి ఐచ్ఛికం. కెమెరా అనుమతి ఇవ్వకుండా ఇప్పటికే ఉన్న చిత్రాలను అప్లోడ్ చేయవచ్చు.", continue: "కొనసాగించండి", back: "వెనుకకు", submitClaim: "సమీక్ష కోసం క్లెయిమ్ సమర్పించండి", saveExit: "సేవ్ చేసి నిష్క్రమించండి",
  },
  hi: {
    newClaim: "नया फसल-क्षति दावा", buildRecord: "हर कदम पर एक स्पष्ट रिकॉर्ड तैयार करें।", incident: "घटना", evidenceLocation: "साक्ष्य और स्थान", review: "समीक्षा", describeIncident: "घटना का विवरण दें", cropType: "फसल का प्रकार", growthStage: "फसल की अवस्था", incidentType: "घटना का प्रकार", incidentDate: "घटना की तारीख", affectedArea: "प्रभावित भूमि क्षेत्र", surveyNumber: "सर्वे / भूमि संख्या", observation: "आपने क्या देखा?", weatherContext: "मौसम की जानकारी", uploadGallery: "गैलरी या फ़ाइलों से चुनें", useCamera: "कैमरा उपयोग करें", cameraOptional: "कैमरा अनुमति वैकल्पिक है। कैमरा अनुमति दिए बिना मौजूदा चित्र अपलोड किए जा सकते हैं।", continue: "जारी रखें", back: "वापस", submitClaim: "समीक्षा के लिए दावा जमा करें", saveExit: "सहेजें और बाहर निकलें",
  },
} as const;

export function farmerT(language: SupportedLanguage, key: FarmerTextKey) {
  const dictionary = farmerText[language as keyof typeof farmerText] ?? farmerText.en;
  if (key in dictionary) return dictionary[key as keyof typeof dictionary];
  const extra = farmerMore[language as keyof typeof farmerMore] ?? farmerMore.en;
  return extra[key as ClaimAdditionalKey] ?? farmerMore.en[key as ClaimAdditionalKey];
}

const farmerMore: Record<"en" | "te" | "hi", Record<ClaimAdditionalKey, string>> = {
  en: {incidentHelp: "Use details you can confirm. You can edit your draft before submitting.", cameraUnavailable: "Camera access is not available in this browser.", cameraPermissionDenied: "Camera permission was denied. You can still upload an existing image.", capturePhoto: "Capture photo", cancelCamera: "Cancel", assessmentPrepared: "Preliminary assessment prepared for your review.", severityLabel: "Severity", moderateSeverity: "Moderate", effectLabel: "Estimated crop effect", cropEffect: "of crop affected", confidenceLabel: "Confidence", aiPreliminary: "AI-assisted preliminary assessment", aiNeedsVerification: "This result is supporting evidence and requires officer verification.", interpretationLabel: "How to interpret this", assessmentInterpretation: "The image assessment estimates severity and affected percentage. An officer makes the final verification.", nextStepOne: "Your claim is timestamped and its evidence is linked to the record.", nextStepTwo: "An officer reviews location, evidence, weather context, and the AI-assisted result.", nextStepThree: "You receive a clear update if information, inspection, or a decision is needed.", paddy: "Paddy", chilli: "Chilli", cotton: "Cotton", maize: "Maize", seedling: "Seedling", vegetative: "Vegetative", flowering: "Flowering", harvestReady: "Harvest-ready", heavyRain: "Heavy rain", flood: "Flood", storm: "Storm", drought: "Drought", hailstorm: "Hailstorm", hectares: "hectares", recordedCondition: "Recorded condition", heavyRainfall: "Heavy rainfall", supportingWindow: "Supporting time window", whyIncluded: "Why it is included", weatherWhy: "It helps an officer compare the reported incident with available conditions.", weatherDisclaimer: "Weather information supports review. It does not, by itself, prove damage or guarantee compensation.", evidenceHeading: "Add clear crop evidence", evidenceHelp: "Capture wide and close views in good light. Avoid identity documents in field images.", evidenceAdd: "Add clear crop and field images", evidenceChoice: "Choose existing images, or use your device camera if you prefer.", prepareAssessment: "Prepare preliminary assessment", locationHeading: "Confirm the field location", locationHelp: "The map shows an approximate location in your claim. Adjust it if device GPS was inaccurate.", useCurrentLocation: "Use my current location", reviewHeading: "Review before submitting", reviewHelp: "Review the record below. You can return to edit anything before sending it for review.", cropStage: "Crop & stage", reportedIncident: "Reported incident", field: "Field", evidence: "Evidence", location: "Location", transparencyNotice: "Submitting a claim creates a review request. Compensation eligibility and amount are decided only after the applicable verification process.", nextSteps: "What happens next", saveAndExit: "Save and exit", submitting: "Submitting securely...", signInToSubmit: "Sign in to submit claim" },
  te: {incidentHelp: "మీరు నిర్ధారించగల వివరాలను ఉపయోగించండి. సమర్పించే ముందు మీ డ్రాఫ్ట్‌ను సవరించవచ్చు.", cameraUnavailable: "ఈ బ్రౌజర్‌లో కెమెరా అందుబాటులో లేదు.", cameraPermissionDenied: "కెమెరా అనుమతి నిరాకరించబడింది. మీరు ఇప్పటికే ఉన్న చిత్రాన్ని అప్లోడ్ చేయవచ్చు.", capturePhoto: "చిత్రం తీయండి", cancelCamera: "రద్దు చేయండి", assessmentPrepared: "మీ సమీక్ష కోసం ప్రాథమిక అంచనా సిద్ధమైంది.", severityLabel: "తీవ్రత", moderateSeverity: "మధ్యస్థం", effectLabel: "అంచనా పంట ప్రభావం", cropEffect: "పంట ప్రభావితమైంది", confidenceLabel: "నమ్మకం", aiPreliminary: "AI ఆధారిత ప్రాథమిక అంచనా", aiNeedsVerification: "ఇది మద్దతు ఆధారం మాత్రమే; అధికారి ధృవీకరణ అవసరం.", interpretationLabel: "దీన్ని ఎలా అర్థం చేసుకోవాలి", assessmentInterpretation: "చిత్ర అంచనా తీవ్రత మరియు ప్రభావిత శాతాన్ని అంచనా వేస్తుంది. తుది ధృవీకరణ అధికారి చేస్తారు.", nextStepOne: "మీ క్లెయిమ్ సమయంతో నమోదు చేయబడి ఆధారాలు రికార్డుకు జోడించబడతాయి.", nextStepTwo: "అధికారి స్థానం, ఆధారాలు, వాతావరణ సమాచారం మరియు AI అంచనాను సమీక్షిస్తారు.", nextStepThree: "సమాచారం, పరిశీలన లేదా నిర్ణయం అవసరమైతే మీకు స్పష్టమైన నవీకరణ వస్తుంది.", paddy: "వరి", chilli: "మిరప", cotton: "పత్తి", maize: "మొక్కజొన్న", seedling: "మొలక దశ", vegetative: "వృద్ధి దశ", flowering: "పుష్పించే దశ", harvestReady: "కోతకు సిద్ధం", heavyRain: "భారీ వర్షం", flood: "వరద", storm: "తుఫాను", drought: "కరువు", hailstorm: "వడగళ్ల వాన", hectares: "హెక్టార్లు", recordedCondition: "నమోదు చేసిన పరిస్థితి", heavyRainfall: "భారీ వర్షపాతం", supportingWindow: "మద్దతు సమయ వ్యవధి", whyIncluded: "ఎందుకు చేర్చబడింది", weatherWhy: "నమోదు చేసిన సంఘటనను అందుబాటులో ఉన్న పరిస్థితులతో పోల్చడానికి అధికారికి ఇది సహాయపడుతుంది.", weatherDisclaimer: "వాతావరణ సమాచారం సమీక్షకు మద్దతు ఇస్తుంది. ఇది మాత్రమే నష్టాన్ని నిరూపించదు లేదా పరిహారానికి హామీ ఇవ్వదు.", evidenceHeading: "స్పష్టమైన పంట ఆధారాలను జోడించండి", evidenceHelp: "మంచి వెలుతురులో విస్తృత మరియు దగ్గరి చిత్రాలను తీయండి. పొలం చిత్రాలలో గుర్తింపు పత్రాలను చేర్చవద్దు.", evidenceAdd: "స్పష్టమైన పంట మరియు పొలం చిత్రాలను జోడించండి", evidenceChoice: "ఇప్పటికే ఉన్న చిత్రాలను ఎంచుకోండి లేదా కావాలనుకుంటే మీ పరికరం కెమెరాను ఉపయోగించండి.", prepareAssessment: "ప్రాథమిక అంచనాను సిద్ధం చేయండి", locationHeading: "పొలం స్థానాన్ని నిర్ధారించండి", locationHelp: "మ్యాప్ మీ క్లెయిమ్‌లోని సుమారు స్థానాన్ని చూపుతుంది. పరికర GPS తప్పుగా ఉంటే దాన్ని సవరించండి.", useCurrentLocation: "నా ప్రస్తుత స్థానాన్ని ఉపయోగించండి", reviewHeading: "సమర్పించే ముందు సమీక్షించండి", reviewHelp: "క్రింద ఉన్న రికార్డును సమీక్షించండి. సమీక్ష కోసం పంపే ముందు ఏదైనా సవరించవచ్చు.", cropStage: "పంట మరియు దశ", reportedIncident: "నమోదు చేసిన సంఘటన", field: "పొలం", evidence: "ఆధారాలు", location: "స్థానం", transparencyNotice: "క్లెయిమ్ సమర్పించడం ద్వారా సమీక్ష అభ్యర్థన సృష్టించబడుతుంది. వర్తించే ధృవీకరణ ప్రక్రియ తర్వాత మాత్రమే పరిహార అర్హత మరియు మొత్తం నిర్ణయించబడతాయి.", nextSteps: "తదుపరి ఏమి జరుగుతుంది", saveAndExit: "సేవ్ చేసి నిష్క్రమించండి", submitting: "సురక్షితంగా సమర్పిస్తోంది...", signInToSubmit: "క్లెయిమ్ సమర్పించడానికి సైన్ ఇన్ చేయండి" },
  hi: {incidentHelp: "वे विवरण दर्ज करें जिनकी आप पुष्टि कर सकते हैं। जमा करने से पहले आप ड्राफ्ट संपादित कर सकते हैं।", cameraUnavailable: "इस ब्राउज़र में कैमरा उपलब्ध नहीं है।", cameraPermissionDenied: "कैमरा अनुमति अस्वीकार हुई। आप मौजूदा चित्र अपलोड कर सकते हैं।", capturePhoto: "चित्र लें", cancelCamera: "रद्द करें", assessmentPrepared: "आपकी समीक्षा के लिए प्रारंभिक आकलन तैयार है।", severityLabel: "गंभीरता", moderateSeverity: "मध्यम", effectLabel: "अनुमानित फसल प्रभाव", cropEffect: "फसल प्रभावित", confidenceLabel: "विश्वास", aiPreliminary: "AI-सहायक प्रारंभिक आकलन", aiNeedsVerification: "यह सहायक साक्ष्य है और अधिकारी सत्यापन आवश्यक है।", interpretationLabel: "इसे कैसे समझें", assessmentInterpretation: "चित्र आकलन गंभीरता और प्रभावित प्रतिशत का अनुमान लगाता है। अंतिम सत्यापन अधिकारी करते हैं।", nextStepOne: "आपका दावा समय सहित दर्ज होगा और साक्ष्य रिकॉर्ड से जुड़ेंगे।", nextStepTwo: "अधिकारी स्थान, साक्ष्य, मौसम संदर्भ और AI परिणाम की समीक्षा करेंगे।", nextStepThree: "यदि जानकारी, निरीक्षण या निर्णय की आवश्यकता होगी तो आपको स्पष्ट अपडेट मिलेगा।", paddy: "धान", chilli: "मिर्च", cotton: "कपास", maize: "मक्का", seedling: "अंकुर अवस्था", vegetative: "वृद्धि अवस्था", flowering: "फूल आने की अवस्था", harvestReady: "कटाई के लिए तैयार", heavyRain: "भारी बारिश", flood: "बाढ़", storm: "तूफान", drought: "सूखा", hailstorm: "ओलावृष्टि", hectares: "हेक्टेयर", recordedCondition: "दर्ज स्थिति", heavyRainfall: "भारी वर्षा", supportingWindow: "सहायक समय अवधि", whyIncluded: "यह क्यों शामिल है", weatherWhy: "यह अधिकारी को दर्ज घटना की उपलब्ध परिस्थितियों से तुलना करने में मदद करता है।", weatherDisclaimer: "मौसम की जानकारी समीक्षा में सहायता देती है। यह अकेले नुकसान सिद्ध नहीं करती या मुआवजे की गारंटी नहीं देती।", evidenceHeading: "स्पष्ट फसल साक्ष्य जोड़ें", evidenceHelp: "अच्छे प्रकाश में चौड़े और नज़दीकी दृश्य लें। खेत की छवियों में पहचान दस्तावेज़ शामिल न करें।", evidenceAdd: "स्पष्ट फसल और खेत छवियाँ जोड़ें", evidenceChoice: "मौजूदा छवियाँ चुनें, या चाहें तो अपने डिवाइस का कैमरा इस्तेमाल करें।", prepareAssessment: "प्रारंभिक आकलन तैयार करें", locationHeading: "खेत का स्थान सत्यापित करें", locationHelp: "मानचित्र आपके दावे में अनुमानित स्थान दिखाता है। GPS गलत हो तो उसे ठीक करें।", useCurrentLocation: "मेरा वर्तमान स्थान उपयोग करें", reviewHeading: "जमा करने से पहले समीक्षा करें", reviewHelp: "नीचे के रिकॉर्ड की समीक्षा करें। समीक्षा के लिए भेजने से पहले आप कुछ भी संपादित कर सकते हैं।", cropStage: "फसल और अवस्था", reportedIncident: "दर्ज घटना", field: "खेत", evidence: "साक्ष्य", location: "स्थान", transparencyNotice: "दावा जमा करने से समीक्षा अनुरोध बनता है। मुआवजा पात्रता और राशि लागू सत्यापन प्रक्रिया के बाद ही तय होती है।", nextSteps: "आगे क्या होगा", saveAndExit: "सहेजें और बाहर निकलें", submitting: "सुरक्षित रूप से जमा हो रहा है...", signInToSubmit: "दावा जमा करने के लिए साइन इन करें" },
};

export type PortalTextKey =
  | "farmerPortal"   | "adminTitle"
  | "adminDashboard"
  | "adminDescription"
  | "registeredFarmers"
  | "registeredOfficers"
  | "totalClaims"
  | "openClaims"
  | "totalFarmerAccounts"
  | "totalOfficerAccounts"
  | "includingDraftClaims"
  | "claimsAwaitingAction"
  | "programmeMonitoring"
  | "claimProcessingProgress"
  | "claimsAcrossStages"
  | "loadingStatistics"
  | "noClaimRecords"
  | "monthlyClaims"
  | "monthlyClaimsDescription"
  | "farmerRegistrations"
  | "farmerRegistrationsDescription"
  | "analytics"
  | "loadingChartData"
  | "noMonthlyRecords"
  | "compensationTracking"
  | "compensationProgress"
  | "compensationProcessedDescription"
  | "processed"
  | "latestActivity"
  | "recentClaims"
  | "loadingRecentClaims"
  | "noClaimsAvailable"
  | "forwardedForCompensation"
  | "compensationProcessed"
  | "submitted"
  | "viewAllClaims"
  | "unableToLoadStatistics"| "officerPortal" | "governmentPortal" | "dashboard" | "claims" | "newClaim" | "locations" | "reports" | "officers" | "overview" | "welcomeFarmer" | "welcomeOfficer" | "welcomeGovernment" | "activeClaims" | "assignedClaims" | "allClaims" | "compensation" | "notifications" | "weather" | "viewClaims" | "submitClaim" | "reviewClaims" | "manageOfficers" | "programmeReports" | "claimStatus" | "underReview" | "clarificationNeeded" | "approvedInspection" | "verified" | "rejected" | "noClaims" | "recentActivity" | "fieldLocation" | "logout" | "settings" | "language" | "claimUpdates" | "open" | "review" | "today" | "secureAccess" | "evidence" | "claimDetailLoading" | "claimDetailError" | "aiAssessment" | "confidence" | "aiDisclosure" | "supportingEvidence" | "preliminaryReport" | "readyForReview" | "manualVerification" | "officerQueueHelp" | "reportSubmittedByFarmer" | "cropTypeReport" | "reportedIncidentReport" | "landAndSurvey" | "imagesAttached" | "farmerDescription" | "weatherSupportsOnly" | "weatherDisclaimerPortal" | "inspectionAndVerification" | "officerManualHelp" | "inspectionDateTime" | "inspectionLocation" | "inspectionLocationPlaceholder" | "officerNotes" | "officerNotesPlaceholder" | "manualVerificationChecklist" | "farmerDetailsMatch" | "evidenceReviewed" | "inspectionCompleted" | "scheduleInspection" | "confirmVerified" | "verificationGuard" | "inspectionDetailsRequired" | "verificationChecklistRequired" | "verificationSent" | "farmerNotified" | "decisionFailed" | "previewDecisionSaved" | "profile" | "profileDetails" | "mobileNumber" | "state" | "district" | "taluk" | "village" | "saveProfile" | "saving" | "profileSaved" | "profileSaveFailed";
  
const portalText = {
  en: {
    farmerPortal: "Farmer Portal", officerPortal: "Officer Portal", governmentPortal: "Admin Portal", dashboard: "Dashboard", claims: "Claims", newClaim: "New Claim", locations: "Farm Locations", reports: "Reports", officers: "Officers", overview: "Overview", welcomeFarmer: "Your farm, claims, and next steps in one place.", welcomeOfficer: "Review evidence and record clear verification decisions.", welcomeGovernment: "Manage officers, claims, compensation, and programme performance.", activeClaims: "Active Claims", assignedClaims: "Assigned Claims", allClaims: "All Claims", compensation: "Compensation", notifications: "Notifications", weather: "Weather Context", viewClaims: "View Claims", submitClaim: "Submit Claim", reviewClaims: "Review Claims", manageOfficers: "Manage Officers", programmeReports: "Programme Reports", claimStatus: "Claim Status", underReview: "Under Review", clarificationNeeded: "Clarification Needed", approvedInspection: "Approved for Inspection", verified: "Verified", noClaims: "No claims to display", recentActivity: "Recent Activity", fieldLocation: "Field Location", logout: "Log out", settings: "Settings", language: "Language", claimUpdates: "Claim Updates", open: "Open", review: "Review", today: "Today", secureAccess: "Role-based access is protected.", profile: "Profile", profileDetails: "Profile details", mobileNumber: "Mobile number", state: "State", district: "District", taluk: "Mandal / Taluk", village: "Village", saveProfile: "Save profile", saving: "Saving…", profileSaved: "Profile saved.", profileSaveFailed: "Profile could not be saved.", evidence: "Evidence", claimDetailLoading: "Loading protected claim report…", claimDetailError: "The protected claim report could not be loaded. Refresh and try again.", aiAssessment: "AI-assisted assessment", confidence: "confidence", aiDisclosure: "AI assistance supports review and does not replace officer verification.", supportingEvidence: "Supporting evidence", preliminaryReport: "Preliminary report", readyForReview: "Ready for officer review", manualVerification: "Manual officer verification", officerQueueHelp: "Open a claim to read the farmer's preliminary report, schedule inspection, and record a transparent decision.", reportSubmittedByFarmer: "Submitted by farmer for officer review", cropTypeReport: "Crop and stage", reportedIncidentReport: "Reported incident", landAndSurvey: "Land and survey", imagesAttached: "images attached", farmerDescription: "Farmer's description", weatherSupportsOnly: "Weather context is supporting evidence only.", weatherDisclaimerPortal: "Weather supports review but does not prove damage by itself.", inspectionAndVerification: "Inspection and manual verification", officerManualHelp: "Compare the farmer's report with evidence and field observations. The farmer receives the inspection details and every decision update.", inspectionDateTime: "Inspection date and time", inspectionLocation: "Inspection location", inspectionLocationPlaceholder: "Village / field location", officerNotes: "Officer notes and rationale", officerNotesPlaceholder: "Explain how the evidence matches or differs from the reported damage (minimum 20 characters).", manualVerificationChecklist: "Manual verification checklist", farmerDetailsMatch: "Farmer details, crop, incident and land record match.", evidenceReviewed: "Primary report and supporting images reviewed.", inspectionCompleted: "Inspection details are complete or the field inspection is scheduled.", scheduleInspection: "Schedule inspection", confirmVerified: "Confirm verified", verificationGuard: "Verification requires all checklist items and a written rationale.", inspectionDetailsRequired: "Add the inspection date, location, and written rationale before notifying the farmer.", verificationChecklistRequired: "Complete the manual verification checklist and provide a written rationale before confirming verified.", verificationSent: "Verified decision recorded and farmer notified.", farmerNotified: "Inspection decision recorded and farmer notified.", decisionFailed: "The officer decision could not be saved. Please try again.", previewDecisionSaved: "Preview decision saved.",
      adminTitle: "AgroIntel Administration",
    adminDashboard: "Admin Dashboard",
    adminDescription: "Monitor farmer registrations, crop damage claims, verification progress and compensation processing.",
    registeredFarmers: "Registered Farmers",
    registeredOfficers: "Registered Officers",
    totalClaims: "Total Claims",
    openClaims: "Open Claims",
    totalFarmerAccounts: "Total farmer accounts",
    totalOfficerAccounts: "Total officer accounts",
    includingDraftClaims: "Including draft claims",
    claimsAwaitingAction: "Claims awaiting action",
    programmeMonitoring: "Programme Monitoring",
    claimProcessingProgress: "Claim Processing Progress",
    claimsAcrossStages: "Distribution of claims across processing stages",
    loadingStatistics: "Loading claim statistics...",
    noClaimRecords: "No claim records are available yet.",
    monthlyClaims: "Monthly Claims",
    monthlyClaimsDescription: "Claims registered during the last six months",
    farmerRegistrations: "Farmer Registrations",
    farmerRegistrationsDescription: "New farmer registrations during the last six months",
    analytics: "Analytics",
    loadingChartData: "Loading chart data...",
    noMonthlyRecords: "No monthly records available.",
    compensationTracking: "Compensation Tracking",
    compensationProgress: "Compensation Processing Progress",
    compensationProcessedDescription: "Share of total claims marked as compensation processed",
    processed: "Processed",
    latestActivity: "Latest Activity",
    recentClaims: "Recent Claims",
    loadingRecentClaims: "Loading recent claims...",
    noClaimsAvailable: "No claims available yet.",
    forwardedForCompensation: "Forwarded for Compensation",
    compensationProcessed: "Compensation Processed",
    submitted: "Submitted",
    viewAllClaims: "View All Claims",
    unableToLoadStatistics: "Unable to load dashboard statistics. Please refresh the page.",
  },
  te: {
  adminTitle: "AgroIntel పరిపాలన",
adminDashboard: "అడ్మిన్ డాష్‌బోర్డు",
adminDescription: "రైతుల నమోదు, పంట నష్టం క్లెయిమ్‌లు, ధృవీకరణ పురోగతి మరియు పరిహారం ప్రక్రియను పర్యవేక్షించండి.",

registeredFarmers: "నమోదైన రైతులు",
registeredOfficers: "నమోదైన అధికారులు",
totalClaims: "మొత్తం క్లెయిమ్‌లు",
openClaims: "పెండింగ్ క్లెయిమ్‌లు",

totalFarmerAccounts: "మొత్తం రైతుల ఖాతాలు",
totalOfficerAccounts: "మొత్తం అధికారుల ఖాతాలు",
includingDraftClaims: "డ్రాఫ్ట్ క్లెయిమ్‌లతో సహా",
claimsAwaitingAction: "చర్య కోసం వేచి ఉన్న క్లెయిమ్‌లు",

programmeMonitoring: "కార్యక్రమ పర్యవేక్షణ",
claimProcessingProgress: "క్లెయిమ్‌ల ప్రాసెసింగ్ పురోగతి",
claimsAcrossStages: "ప్రాసెసింగ్ దశల వారీగా క్లెయిమ్‌ల వివరాలు",
loadingStatistics: "క్లెయిమ్ గణాంకాలను లోడ్ చేస్తోంది...",
noClaimRecords: "ఇంకా క్లెయిమ్ రికార్డులు అందుబాటులో లేవు.",

monthlyClaims: "నెలవారీ క్లెయిమ్‌లు",
monthlyClaimsDescription: "గత ఆరు నెలల్లో నమోదైన క్లెయిమ్‌లు",
farmerRegistrations: "రైతుల నమోదు",
farmerRegistrationsDescription: "గత ఆరు నెలల్లో కొత్తగా నమోదైన రైతులు",

analytics: "విశ్లేషణ",
loadingChartData: "చార్ట్ వివరాలను లోడ్ చేస్తోంది...",
noMonthlyRecords: "నెలవారీ రికార్డులు అందుబాటులో లేవు.",

compensationTracking: "పరిహారం పర్యవేక్షణ",
compensationProgress: "పరిహారం ప్రాసెసింగ్ పురోగతి",
compensationProcessedDescription: "పరిహారం ప్రాసెసింగ్ పూర్తయిన క్లెయిమ్‌ల శాతం",
processed: "పూర్తయింది",

latestActivity: "తాజా కార్యకలాపాలు",
recentClaims: "ఇటీవలి క్లెయిమ్‌లు",
loadingRecentClaims: "ఇటీవలి క్లెయిమ్‌లను లోడ్ చేస్తోంది...",
noClaimsAvailable: "ఇంకా క్లెయిమ్‌లు అందుబాటులో లేవు.",

forwardedForCompensation: "పరిహారం కోసం పంపబడింది",
compensationProcessed: "పరిహారం ప్రాసెసింగ్ పూర్తయింది",
submitted: "సమర్పించబడింది",
rejected: "తిరస్కరించబడింది",

viewAllClaims: "అన్ని క్లెయిమ్‌లను చూడండి",
unableToLoadStatistics: "డాష్‌బోర్డు గణాంకాలను లోడ్ చేయలేకపోయాము. దయచేసి రిఫ్రెష్ చేయండి.",
},
  hi: {
    farmerPortal: "किसान पोर्टल", officerPortal: "अधिकारी पोर्टल", governmentPortal: "सरकारी पोर्टल", dashboard: "डैशबोर्ड", claims: "दावे", newClaim: "नया दावा", locations: "खेत के स्थान", reports: "रिपोर्ट", officers: "अधिकारी", overview: "सारांश", welcomeFarmer: "आपका खेत, दावे और अगले कदम एक ही स्थान पर।", welcomeOfficer: "साक्ष्यों की समीक्षा करें और स्पष्ट सत्यापन निर्णय दर्ज करें।", welcomeGovernment: "अधिकारियों, दावों, मुआवजे और कार्यक्रम प्रदर्शन का प्रबंधन करें।", activeClaims: "सक्रिय दावे", assignedClaims: "आवंटित दावे", allClaims: "सभी दावे", compensation: "मुआवजा", notifications: "सूचनाएँ", weather: "मौसम संदर्भ", viewClaims: "दावे देखें", submitClaim: "दावा जमा करें", reviewClaims: "दावों की समीक्षा करें", manageOfficers: "अधिकारियों का प्रबंधन करें", programmeReports: "कार्यक्रम रिपोर्ट", claimStatus: "दावे की स्थिति", underReview: "समीक्षा में", clarificationNeeded: "स्पष्टीकरण आवश्यक", approvedInspection: "निरीक्षण के लिए स्वीकृत", verified: "सत्यापित", noClaims: "दिखाने के लिए कोई दावा नहीं", recentActivity: "हाल की गतिविधि", fieldLocation: "खेत का स्थान", logout: "लॉग आउट", settings: "सेटिंग", language: "भाषा", claimUpdates: "दावा अपडेट", open: "खोलें", review: "समीक्षा", today: "आज", secureAccess: "भूमिका-आधारित पहुँच सुरक्षित है।", profile: "प्रोफ़ाइल", profileDetails: "प्रोफ़ाइल विवरण", mobileNumber: "मोबाइल नंबर", state: "राज्य", district: "ज़िला", taluk: "मंडल / तालुक", village: "गाँव", saveProfile: "प्रोफ़ाइल सहेजें", saving: "सहेजा जा रहा है…", profileSaved: "प्रोफ़ाइल सहेजी गई।", profileSaveFailed: "प्रोफ़ाइल सहेजी नहीं जा सकी।", evidence: "साक्ष्य", claimDetailLoading: "सुरक्षित दावा रिपोर्ट लोड हो रही है…", claimDetailError: "सुरक्षित दावा रिपोर्ट लोड नहीं हो सकी। रीफ्रेश करके फिर प्रयास करें।", aiAssessment: "AI-सहायक आकलन", confidence: "विश्वास", aiDisclosure: "AI सहायता समीक्षा में सहायक है और अधिकारी सत्यापन का स्थान नहीं लेती।", supportingEvidence: "सहायक साक्ष्य", preliminaryReport: "प्रारंभिक रिपोर्ट", readyForReview: "अधिकारी समीक्षा के लिए तैयार", manualVerification: "अधिकारी का मैन्युअल सत्यापन", officerQueueHelp: "किसान की प्रारंभिक रिपोर्ट पढ़ने, निरीक्षण तय करने और पारदर्शी निर्णय दर्ज करने के लिए दावा खोलें।", reportSubmittedByFarmer: "अधिकारी समीक्षा के लिए किसान द्वारा जमा", cropTypeReport: "फसल और अवस्था", reportedIncidentReport: "दर्ज घटना", landAndSurvey: "भूमि और सर्वेक्षण", imagesAttached: "चित्र संलग्न", farmerDescription: "किसान का विवरण", weatherSupportsOnly: "मौसम संदर्भ केवल सहायक साक्ष्य है।", weatherDisclaimerPortal: "मौसम समीक्षा में सहायता करता है, लेकिन अकेले नुकसान सिद्ध नहीं करता।", inspectionAndVerification: "निरीक्षण और मैन्युअल सत्यापन", officerManualHelp: "किसान की रिपोर्ट की साक्ष्य और खेत निरीक्षण से तुलना करें। निरीक्षण विवरण और हर निर्णय अपडेट किसान को भेजा जाएगा।", inspectionDateTime: "निरीक्षण की तारीख और समय", inspectionLocation: "निरीक्षण स्थान", inspectionLocationPlaceholder: "गाँव / खेत का स्थान", officerNotes: "अधिकारी की टिप्पणी और कारण", officerNotesPlaceholder: "बताएँ कि साक्ष्य दर्ज नुकसान से कैसे मेल खाते हैं (कम से कम 20 अक्षर)।", manualVerificationChecklist: "मैन्युअल सत्यापन चेकलिस्ट", farmerDetailsMatch: "किसान का विवरण, फसल, घटना और भूमि रिकॉर्ड मेल खाते हैं।", evidenceReviewed: "प्रारंभिक रिपोर्ट और चित्रों की समीक्षा की गई।", inspectionCompleted: "निरीक्षण विवरण पूरे हैं या खेत निरीक्षण तय है।", scheduleInspection: "निरीक्षण तय करें", confirmVerified: "सत्यापित की पुष्टि करें", verificationGuard: "सत्यापन के लिए सभी चेकलिस्ट आइटम और लिखित कारण आवश्यक हैं।", inspectionDetailsRequired: "किसान को सूचित करने से पहले निरीक्षण तारीख, स्थान और लिखित कारण जोड़ें।", verificationChecklistRequired: "सत्यापित करने से पहले चेकलिस्ट पूरी करें और कारण लिखें।", verificationSent: "सत्यापन निर्णय दर्ज किया गया और किसान को सूचित किया गया।", farmerNotified: "निरीक्षण निर्णय दर्ज किया गया और किसान को सूचित किया गया।", decisionFailed: "अधिकारी का निर्णय सहेजा नहीं जा सका। फिर प्रयास करें।", previewDecisionSaved: "पूर्वावलोकन निर्णय सहेजा गया।",
      adminTitle: "AgroIntel प्रशासन",
    adminDashboard: "एडमिन डैशबोर्ड",
    adminDescription: "किसान पंजीकरण, फसल नुकसान दावों, सत्यापन की प्रगति और मुआवजा प्रक्रिया की निगरानी करें।",
    registeredFarmers: "पंजीकृत किसान",
    registeredOfficers: "पंजीकृत अधिकारी",
    totalClaims: "कुल दावे",
    openClaims: "लंबित दावे",
    totalFarmerAccounts: "कुल किसान खाते",
    totalOfficerAccounts: "कुल अधिकारी खाते",
    includingDraftClaims: "ड्राफ्ट दावों सहित",
    claimsAwaitingAction: "कार्रवाई की प्रतीक्षा में दावे",
    programmeMonitoring: "कार्यक्रम निगरानी",
    claimProcessingProgress: "दावा प्रक्रिया की प्रगति",
    claimsAcrossStages: "प्रक्रिया के विभिन्न चरणों में दावों का विवरण",
    loadingStatistics: "दावों के आँकड़े लोड हो रहे हैं...",
    noClaimRecords: "अभी कोई दावा रिकॉर्ड उपलब्ध नहीं है।",
    monthlyClaims: "मासिक दावे",
    monthlyClaimsDescription: "पिछले छह महीनों में पंजीकृत दावे",
    farmerRegistrations: "किसान पंजीकरण",
    farmerRegistrationsDescription: "पिछले छह महीनों में नए पंजीकृत किसान",
    analytics: "विश्लेषण",
    loadingChartData: "चार्ट डेटा लोड हो रहा है...",
    noMonthlyRecords: "कोई मासिक रिकॉर्ड उपलब्ध नहीं है।",
    compensationTracking: "मुआवजा निगरानी",
    compensationProgress: "मुआवजा प्रक्रिया की प्रगति",
    compensationProcessedDescription: "मुआवजा प्रक्रिया पूरी हुए कुल दावों का प्रतिशत",
    processed: "पूरा हुआ",
    latestActivity: "नवीनतम गतिविधि",
    recentClaims: "हाल के दावे",
    loadingRecentClaims: "हाल के दावे लोड हो रहे हैं...",
    noClaimsAvailable: "अभी कोई दावा उपलब्ध नहीं है।",
    forwardedForCompensation: "मुआवजे के लिए भेजा गया",
    compensationProcessed: "मुआवजा प्रक्रिया पूरी हुई",
    submitted: "जमा किया गया",
    viewAllClaims: "सभी दावे देखें",
    unableToLoadStatistics: "डैशबोर्ड आँकड़े लोड नहीं हो सके। कृपया पेज रीफ्रेश करें।",
  },
} as const;

const completePortalText = Object.fromEntries(
  Object.keys({
    ...portalText,
    ...generatedPortalText,
  }).map((language) => [
    language,
    {
      ...(
        portalText as unknown as Record<
          string,
          Record<string, string>
        >
      )[language],
      ...(
        generatedPortalText as unknown as Record<
          string,
          Record<string, string>
        >
      )[language],
    },
  ])
) as Partial<
  Record<SupportedLanguage, Partial<Record<PortalTextKey, string>>>
>;

export function portalT(language: SupportedLanguage, key: PortalTextKey) {
  const dictionary = completePortalText[language];

  return (
    dictionary?.[key] ||
    (portalText.en as Partial<Record<PortalTextKey, string>>)[key] ||
    key
  );
}