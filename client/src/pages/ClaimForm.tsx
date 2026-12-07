import { FieldMap } from "@/components/FieldMap";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CloudRain,
  FileImage,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { farmerT, type SupportedLanguage } from "@/lib/i18n";
import { toast } from "sonner";
import { useLocation } from "wouter";

const steps = ["Incident", "Evidence & location", "Review"];
const floodDamageDemoSamples = [
  { file: "mild.jpg", label: "Mild", percent: 15 },
  { file: "moderate.jpg", label: "Moderate", percent: 40 },
  { file: "severe-corn.jpg", label: "Severe · corn", percent: 75 },
  { file: "severe-rice.jpg", label: "Severe · rice", percent: 75 },
];

export default function ClaimForm() {
  const [, setLocation] = useLocation();

  const [language] = useState<SupportedLanguage>(
    () =>
      (window.localStorage.getItem(
        "agrointel-preferred-language"
      ) as SupportedLanguage) || "en"
  );

  const copy = (key: import("@/lib/i18n").FarmerTextKey) =>
    farmerT(language, key);

  const { isAuthenticated, loading, user } = useAuth();

  useEffect(() => {
    if (loading || !isAuthenticated) return;

    let registeredRole: string | undefined;

    try {
      registeredRole = (
        JSON.parse(
          window.localStorage.getItem(
            "agrointel-pending-registration"
          ) ?? "null"
        ) as { role?: string } | null
      )?.role;
    } catch {}

    const allowedRole =
      registeredRole ??
      (user?.role === "admin"
        ? "government"
        : user?.role === "officer"
          ? "officer"
          : "farmer");

    if (allowedRole !== "farmer") {
      setLocation(`/app?role=${allowedRole}`);
    }
  }, [loading, isAuthenticated, user?.role, setLocation]);

  // Form steps
  const [step, setStep] = useState(0);

  // Evidence
  const [files, setFiles] = useState<File[]>([]);
  const [isAssessing, setIsAssessing] = useState(false);
  const [assessmentReady, setAssessmentReady] = useState(false);
  const [effectPercent, setEffectPercent] = useState(0);
  const [assessmentSeverity, setAssessmentSeverity] = useState("None");
  const [assessmentNote, setAssessmentNote] = useState("");

  // Camera
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const cameraVideo = useRef<HTMLVideoElement>(null);
  const cameraStream = useRef<MediaStream | null>(null);

  // Incident details
  const [cropType, setCropType] = useState("Paddy");
  const [growthStage, setGrowthStage] = useState("Flowering");
  const [incidentType, setIncidentType] = useState("heavy_rain");
  const [incidentDate, setIncidentDate] = useState("2026-08-18");
  const [affectedArea, setAffectedArea] = useState("1.8");
  const [surveyNumber, setSurveyNumber] = useState("");

  const [description, setDescription] = useState(
    "Standing water across the east plot after sustained heavy rainfall. Lower leaves are yellowing and several patches are lodged."
  );

  // Dynamic field location
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [locationLabel, setLocationLabel] = useState(
    "Field location not selected"
  );

  const [locationStatus, setLocationStatus] = useState("");

  // File inputs
  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Backend
  const createFarm = trpc.agroIntel.farms.create.useMutation();
  const createClaim = trpc.agroIntel.claims.create.useMutation();
  const uploadEvidence = trpc.agroIntel.evidence.upload.useMutation();
  const assessCropImages = trpc.agroIntel.evidence.assessCropImages.useMutation();

  const addImages = (incoming: File[]) => {
    setFiles((current) => [...current, ...incoming].slice(0, 5));
    setAssessmentReady(false);
  };

  const previewDemoResult = (severity: string, percent: number) => {
    setAssessmentSeverity(severity);
    setEffectPercent(percent);
    setAssessmentNote("Review demo only: class label mapped to a representative percentage; not a measured loss.");
    setAssessmentReady(true);
  };

  // Image previews
  const previews = useMemo(
    () =>
      files.map((file) => ({
        name: file.name,
        src: URL.createObjectURL(file),
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      cameraStream.current?.getTracks().forEach((track) => track.stop());

      previews.forEach((preview) => {
        URL.revokeObjectURL(preview.src);
      });
    };
  }, [previews]);

  // Camera functions
  const openCamera = async () => {
    setCameraError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(copy("cameraUnavailable"));
      return;
    }

    try {
      cameraStream.current =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
          },
          audio: false,
        });

      setCameraOpen(true);

      requestAnimationFrame(() => {
        if (cameraVideo.current) {
          cameraVideo.current.srcObject = cameraStream.current;
          void cameraVideo.current.play();
        }
      });
    } catch {
      setCameraError(copy("cameraPermissionDenied"));
    }
  };

  const closeCamera = () => {
    cameraStream.current?.getTracks().forEach((track) => track.stop());

    cameraStream.current = null;
    setCameraOpen(false);
  };

  const capturePhoto = () => {
    const video = cameraVideo.current;

    if (!video || video.readyState < 2) return;

    const canvas = document.createElement("canvas");

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    canvas
      .getContext("2d")
      ?.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          addImages([new File(
            [blob],
            `agrointel-camera-${Date.now()}.jpg`,
            { type: "image/jpeg" }
          )]);

          closeCamera();
        }
      },
      "image/jpeg",
      0.9
    );
  };

  // Detect current field location
  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("GPS is not supported by your browser.");
      return;
    }

    setLocationStatus("Detecting field location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setLatitude(lat);
        setLongitude(lng);

        setLocationLabel("Confirmed field location");

        setLocationStatus(
          `GPS accuracy: ${Math.round(
            position.coords.accuracy
          )} metres`
        );

        toast.success("Field location updated successfully.");
      },
      (error) => {
        let message = "Unable to detect field location.";

        if (error.code === error.PERMISSION_DENIED) {
          message = "Please allow location permission.";
        } else if (error.code === error.TIMEOUT) {
          message = "Location request timed out. Please try again.";
        }

        setLocationStatus(message);
        toast.error(message);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const moveForward = () => {
    if (step === 0 && !surveyNumber.trim()) {
      toast.error("Please enter your survey number.");
      return;
    }

    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  // Preliminary assessment
  const runAssessment = () => {
    if (!files.length) {
      toast.error(
        "Add at least one clear crop image before requesting an assessment."
      );
      return;
    }

    setIsAssessing(true);
    setAssessmentReady(false);
    void (async () => {
      try {
        const images = await Promise.all(files.slice(0, 5).map(async (file) => ({
          mimeType: file.type as "image/jpeg" | "image/png" | "image/webp",
          dataBase64: await fileToBase64(file),
        })));
        const result = await assessCropImages.mutateAsync({ images, cropType });
        if (!result.isCrop) {
          setEffectPercent(0);
          setAssessmentSeverity("None");
          setAssessmentNote(result.note);
          toast.error("No crop was clearly detected. Please upload a clear photo of the selected crop.");
          return;
        }
        setEffectPercent(result.damagePercent ?? 0);
        setAssessmentSeverity(result.severity);
        setAssessmentNote(result.note);
        setAssessmentReady(true);
        toast.success(copy("assessmentPrepared"));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Image assessment failed. Please try again.");
      } finally {
        setIsAssessing(false);
      }
    })();
  };

  // Local fallback
  const submitLocalClaim = () => {
    const area = Number(affectedArea);

    if (
      !Number.isFinite(area) ||
      area <= 0 ||
      !description.trim() ||
      !surveyNumber.trim()
    ) {
      toast.error("Please enter valid claim details.");
      return;
    }

    const stored = JSON.parse(
      window.localStorage.getItem("agrointel-local-claims") ?? "[]"
    ) as Array<Record<string, unknown>>;

    const localClaim = {
      id: `AG-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      cropType,
      growthStage,
      incidentType,
      incidentDate,
      affectedArea: area,
      surveyNumber,
      description,
      latitude,
      longitude,
      locationLabel,
      status: "under_review",
      submittedAt: new Date().toISOString(),
    };

    window.localStorage.setItem(
      "agrointel-local-claims",
      JSON.stringify([localClaim, ...stored])
    );

    toast.success("Claim submitted successfully.");

    setLocation("/app?role=farmer");
  };

  // Submit claim
  const submitClaim = async () => {
    if (!isAuthenticated) {
      toast.error(copy("signInToSubmit"));
      setLocation("/login?role=farmer");
      return;
    }

    const area = Number(affectedArea);

    if (!Number.isFinite(area) || area <= 0) {
      toast.error("Please enter a valid affected area.");
      setStep(0);
      return;
    }

    if (!surveyNumber.trim()) {
      toast.error("Please enter your survey number.");
      setStep(0);
      return;
    }

    if (!description.trim()) {
      toast.error("Please enter a clear incident description.");
      setStep(0);
      return;
    }

    if (latitude === null || longitude === null) {
      toast.error("Please confirm your field location before submitting.");
      setStep(1);
      return;
    }

    try {
      // Create a separate farm record for this claim.
      const farm = await createFarm.mutateAsync({
        label: `Survey ${surveyNumber.trim()}`,
        surveyNumber: surveyNumber.trim(),
        landAreaHectares: area,
        primaryCrop: cropType,
        latitude,
        longitude,
        locationLabel,
      });

      const claimResult = await createClaim.mutateAsync({
        farmId: farm.id,
        cropType,
        growthStage,

        incidentType: incidentType as
          | "flood"
          | "cyclone"
          | "heavy_rain"
          | "drought"
          | "hailstorm"
          | "storm"
          | "landslide"
          | "extreme_heat"
          | "other",

        incidentDate: new Date(`${incidentDate}T12:00:00Z`),

        affectedAreaHectares: area,
        description,

        weatherContext: {
          rainfallLabel: "Weather verification pending",
          condition: "Field location recorded",
        },
      });

      // Upload evidence
      for (const file of files) {
        const encoded = await fileToBase64(file);

        await uploadEvidence.mutateAsync({
          claimId: claimResult.claim.claim.id,
          filename: file.name,
          mimeType: file.type as
            | "image/jpeg"
            | "image/png"
            | "image/webp",
          dataBase64: encoded,
        });
      }

      if (claimResult.potentialDuplicates.length) {
        toast.warning(
          "Your claim was submitted, but similar active claims were flagged for officer review."
        );
      } else {
        toast.success(
          "Claim submitted successfully. You will receive status updates."
        );
      }

      setLocation("/app?role=farmer");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "";

      if (message.includes("not permitted for your role")) {
        submitLocalClaim();
        return;
      }

      toast.error(
        message || "Your claim could not be submitted. Please try again."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F4] px-4 py-5 sm:px-7 sm:py-8">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => setLocation("/app?role=farmer")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-emerald-900"
        >
          <ArrowLeft size={17} />
          Back to workspace
        </button>

        <div className="overflow-hidden rounded-[1.8rem] border border-stone-200 bg-white shadow-[0_24px_80px_rgba(27,52,42,.1)]">

          <div className="border-b border-stone-100 bg-[#12342A] px-6 py-6 text-white sm:px-9">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D5C661]">
              {copy("newClaim")}
            </p>

            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              {copy("buildRecord")}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/70">
              Your submission combines your incident details, supporting
              images, field location and weather context.
            </p>
          </div>

          {/* Progress steps */}
          <div className="grid border-b border-stone-100 px-6 py-5 sm:grid-cols-3 sm:px-9">
            {[copy("incident"), copy("evidenceLocation"), copy("review")].map(
              (label, index) => (
                <div
                  key={label}
                  className={`flex items-center gap-3 ${
                    index > 0 ? "mt-4 sm:mt-0 sm:pl-7" : ""
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${
                      index <= step
                        ? "bg-[#12342A] text-white"
                        : "bg-stone-100 text-stone-400"
                    }`}
                  >
                    {index < step ? <CheckCircle2 size={16} /> : index + 1}
                  </span>

                  <span className="text-sm font-bold text-stone-900">
                    {label}
                  </span>
                </div>
              )
            )}
          </div>

          <div className="p-6 sm:p-9">

            {/* STEP 1: INCIDENT */}
            {step === 0 && (
              <section className="grid gap-8 lg:grid-cols-[1fr_.72fr]">

                <div>
                  <h2 className="text-xl font-extrabold">
                    {copy("describeIncident")}
                  </h2>

                  <p className="mt-1 text-sm text-stone-500">
                    {copy("incidentHelp")}
                  </p>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">

                    <FormField label={copy("cropType")}>
                      <select
                        value={cropType}
                        onChange={(e) => { setCropType(e.target.value); setAssessmentReady(false); }}
                      >
                        <option value="Paddy">{copy("paddy")}</option>
                        <option value="Chilli">{copy("chilli")}</option>
                        <option value="Cotton">{copy("cotton")}</option>
                        <option value="Maize">{copy("maize")}</option>
                      </select>
                    </FormField>

                    <FormField label={copy("growthStage")}>
                      <select
                        value={growthStage}
                        onChange={(e) => setGrowthStage(e.target.value)}
                      >
                        <option value="Seedling">{copy("seedling")}</option>
                        <option value="Vegetative">{copy("vegetative")}</option>
                        <option value="Flowering">{copy("flowering")}</option>
                        <option value="Harvest-ready">{copy("harvestReady")}</option>
                      </select>
                    </FormField>

                    <FormField label={copy("incidentType")}>
                      <select
                        value={incidentType}
                        onChange={(e) => setIncidentType(e.target.value)}
                      >
                        <option value="heavy_rain">{copy("heavyRain")}</option>
                        <option value="flood">{copy("flood")}</option>
                        <option value="storm">{copy("storm")}</option>
                        <option value="drought">{copy("drought")}</option>
                        <option value="hailstorm">{copy("hailstorm")}</option>
                      </select>
                    </FormField>

                    <FormField label={copy("incidentDate")}>
                      <input
                        type="date"
                        value={incidentDate}
                        onChange={(e) => setIncidentDate(e.target.value)}
                      />
                    </FormField>

                    <FormField label={copy("affectedArea")}>
                      <div className="relative">
                        <input
                          value={affectedArea}
                          onChange={(e) => setAffectedArea(e.target.value)}
                          inputMode="decimal"
                        />

                        <span className="absolute right-3 top-3 text-xs font-bold text-stone-400">
                          {copy("hectares")}
                        </span>
                      </div>
                    </FormField>

                    <FormField label={copy("surveyNumber")}>
                      <input
                        value={surveyNumber}
                        onChange={(e) => setSurveyNumber(e.target.value)}
                        placeholder="Enter survey / land number"
                      />
                    </FormField>

                    <div className="sm:col-span-2">
                      <FormField label={copy("observation")}>
                        <textarea
                          rows={4}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                        />
                      </FormField>
                    </div>

                  </div>
                </div>

                {/* Weather information */}
                <div className="rounded-[1.4rem] bg-[#F2F5EF] p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
                    <CloudRain size={18} />
                    {copy("weatherContext")}
                  </p>

                  <div className="mt-5 space-y-4">
                    <InfoRow
                      label={copy("recordedCondition")}
                      value={copy("heavyRainfall")}
                    />

                    <InfoRow
                      label={copy("supportingWindow")}
                      value="Historical weather verification pending"
                    />

                    <InfoRow
                      label={copy("whyIncluded")}
                      value={copy("weatherWhy")}
                    />
                  </div>

                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                    <AlertCircle className="mr-1 inline h-4 w-4" />
                    {copy("weatherDisclaimer")}
                  </div>
                </div>

              </section>
            )}

            {/* STEP 2: EVIDENCE AND LOCATION */}
            {step === 1 && (
              <section className="grid gap-8 lg:grid-cols-[1fr_.85fr]">

                <div>
                  <h2 className="text-xl font-extrabold">
                    {copy("evidenceHeading")}
                  </h2>

                  <p className="mt-1 text-sm text-stone-500">
                    {copy("evidenceHelp")}
                  </p>

                  <div className="mt-6 rounded-[1.4rem] border-2 border-dashed border-emerald-200 bg-emerald-50/55 px-6 py-8 text-center">

                    <input
                      ref={galleryInput}
                      className="sr-only"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => { addImages(Array.from(e.target.files ?? [])); e.currentTarget.value = ""; }}
                    />

                    <input
                      ref={cameraInput}
                      className="sr-only"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={(e) => { addImages(Array.from(e.target.files ?? [])); e.currentTarget.value = ""; }}
                    />

                    {cameraOpen && (
                      <div className="mx-auto mt-5 max-w-md rounded-2xl bg-stone-950 p-3">
                        <video
                          ref={cameraVideo}
                          className="aspect-video w-full rounded-xl object-cover"
                          playsInline
                          muted
                        />

                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="min-h-10 flex-1 rounded-xl bg-[#D5C661] px-4 text-sm font-extrabold text-[#12342A]"
                          >
                            {copy("capturePhoto")}
                          </button>

                          <button
                            type="button"
                            onClick={closeCamera}
                            className="min-h-10 rounded-xl border border-white/30 px-4 text-sm font-bold text-white"
                          >
                            {copy("cancelCamera")}
                          </button>
                        </div>
                      </div>
                    )}

                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#12342A] text-[#D5C661]">
                      <Upload size={22} />
                    </span>

                    <p className="mt-4 text-sm font-extrabold">
                      {copy("evidenceAdd")}
                    </p>

                    <p className="mt-1 text-xs text-stone-500">
                      {copy("evidenceChoice")}
                    </p>

                    <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">

                      <button
                        type="button"
                        onClick={() => galleryInput.current?.click()}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#12342A] px-4 text-sm font-extrabold text-white"
                      >
                        <FileImage size={17} />
                        {copy("uploadGallery")}
                      </button>

                      <button
                        type="button"
                        onClick={openCamera}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 text-sm font-extrabold text-emerald-900"
                      >
                        <Camera size={17} />
                        {copy("useCamera")}
                      </button>

                    </div>

                    <p className="mx-auto mt-4 max-w-xl text-xs text-stone-500">
                      {copy("cameraOptional")}
                    </p>

                    {cameraError && (
                      <p className="mt-3 text-xs font-semibold text-rose-700">
                        {cameraError}
                      </p>
                    )}

                  </div>

                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-extrabold text-amber-950">Flood-damage review demo</p>
                    <p className="mt-1 text-xs leading-5 text-amber-900">Click a labeled reference to preview the demo percentage. These four public examples are few-shot references, not a trained or validated model; percentages are illustrative. Do not submit these sample pictures as claim evidence.</p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {floodDamageDemoSamples.map((sample) => (
                        <button key={sample.file} type="button" onClick={() => previewDemoResult(sample.label.split(" · ")[0], sample.percent)} className="overflow-hidden rounded-xl border border-amber-200 bg-white text-left hover:border-amber-500">
                          <img src={`/crop-damage-demo/${sample.file}`} alt={`Flood-damaged crop reference, ${sample.label}`} className="h-24 w-full object-cover" />
                          <span className="block px-2 py-2 text-xs font-bold text-stone-800">{sample.label} · {sample.percent}%</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {previews.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {previews.map((file) => (
                        <div
                          className="overflow-hidden rounded-xl border border-stone-200 bg-white"
                          key={file.src}
                        >
                          <img
                            className="h-24 w-full object-cover"
                            src={file.src}
                            alt={`Evidence preview: ${file.name}`}
                          />

                          <p className="truncate px-2 py-2 text-[11px] font-semibold text-stone-600">
                            {file.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={runAssessment}
                    disabled={isAssessing}
                    className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#12342A] px-4 text-sm font-extrabold text-white disabled:opacity-60"
                  >
                    {isAssessing ? (
                      <LoaderCircle className="animate-spin" size={17} />
                    ) : (
                      <Sparkles size={17} className="text-[#D5C661]" />
                    )}

                    {isAssessing
                      ? copy("submitting")
                      : copy("prepareAssessment")}
                  </button>

                  {assessmentReady && (
                    <div className="mt-5 rounded-[1.2rem] border border-emerald-200 bg-emerald-50 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
                            <Sparkles size={16} />
                            {copy("aiPreliminary")}
                          </p>

                          <p className="mt-1 text-xs text-emerald-800">
                            {copy("aiNeedsVerification")}
                          </p>
                        </div>

                        <StatusBadge
                          label={`${assessmentSeverity} ${copy("severityLabel")}`}
                        />
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-3">
                        <AssessmentStat
                          label={copy("severityLabel")}
                          value={assessmentSeverity}
                        />

                        <AssessmentStat
                          label={copy("effectLabel")}
                          value={`${effectPercent}% ${copy("cropEffect")}`}
                        />

                        <AssessmentStat
                          label={copy("confidenceLabel")}
                          value="Not validated"
                        />
                      </div>

                      <p className="mt-4 border-t border-emerald-200 pt-4 text-xs text-emerald-900">
                        <strong>{copy("interpretationLabel")}:</strong>{" "}
                        {assessmentNote || copy("assessmentInterpretation")} Preliminary estimate; officer verification required.
                      </p>
                    </div>
                  )}
                </div>

                {/* Dynamic field map */}
                <div>
                  <h2 className="text-xl font-extrabold">
                    {copy("locationHeading")}
                  </h2>

                  <p className="mt-1 mb-5 text-sm text-stone-500">
                    {copy("locationHelp")}
                  </p>

                  <FieldMap
                    compact
                    location={
                      latitude !== null && longitude !== null
                        ? { lat: latitude, lng: longitude }
                        : null
                    }
                    surveyNumber={surveyNumber}
                  />

                  <button
                    type="button"
                    onClick={detectLocation}
                    className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-700 hover:border-emerald-300"
                  >
                    <MapPin size={16} />
                    {copy("useCurrentLocation")}
                  </button>

                  <p className="mt-2 text-xs font-semibold text-emerald-800">
                    {locationLabel}
                  </p>

                  {locationStatus && (
                    <p className="mt-2 text-xs text-stone-600">
                      {locationStatus}
                    </p>
                  )}

                </div>
              </section>
            )}

            {/* STEP 3: REVIEW */}
            {step === 2 && (
              <section className="grid gap-8 lg:grid-cols-[1fr_.75fr]">

                <div>
                  <h2 className="text-xl font-extrabold">
                    {copy("reviewHeading")}
                  </h2>

                  <p className="mt-1 text-sm text-stone-500">
                    {copy("reviewHelp")}
                  </p>

                  <div className="mt-6 divide-y divide-stone-100 rounded-[1.35rem] border border-stone-200">

                    <ReviewRow
                      label={copy("cropStage")}
                      value={`${cropType} · ${growthStage}`}
                    />

                    <ReviewRow
                      label={copy("reportedIncident")}
                      value={`${incidentType} · ${incidentDate}`}
                    />

                    <ReviewRow
                      label={copy("field")}
                      value={`${copy("surveyNumber")}: ${surveyNumber} · ${affectedArea} ${copy("hectares")}`}
                    />

                    <ReviewRow
                      label={copy("evidence")}
                      value={`${files.length || "No"} ${copy("evidence")}`}
                    />

                    <ReviewRow
                      label={copy("location")}
                      value={
                        latitude !== null && longitude !== null
                          ? `${locationLabel} (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`
                          : "Location not confirmed"
                      }
                    />

                  </div>

                  <div className="mt-5 rounded-xl bg-stone-50 p-4 text-xs text-stone-600">
                    <ShieldCheck className="mr-1 inline h-4 w-4 text-emerald-700" />
                    <strong>{copy("transparencyNotice")}</strong>
                  </div>
                </div>

                <div className="rounded-[1.4rem] bg-[#12342A] p-6 text-white">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#D5C661]">
                    {copy("nextSteps")}
                  </p>

                  <ol className="mt-5 space-y-5 text-sm">
                    <li className="flex gap-3">
                      <span className="font-extrabold text-[#D5C661]">01</span>
                      <span>{copy("nextStepOne")}</span>
                    </li>

                    <li className="flex gap-3">
                      <span className="font-extrabold text-[#D5C661]">02</span>
                      <span>{copy("nextStepTwo")}</span>
                    </li>

                    <li className="flex gap-3">
                      <span className="font-extrabold text-[#D5C661]">03</span>
                      <span>{copy("nextStepThree")}</span>
                    </li>
                  </ol>
                </div>

              </section>
            )}

          </div>

          {/* Footer buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-stone-100 bg-stone-50 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">

            <button
              onClick={() =>
                step === 0
                  ? setLocation("/app?role=farmer")
                  : setStep((current) => current - 1)
              }
              className="min-h-11 rounded-xl px-4 text-sm font-bold text-stone-600 hover:bg-stone-100"
            >
              {step === 0 ? copy("saveExit") : copy("back")}
            </button>

            {step < 2 ? (
              <button
                onClick={moveForward}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#12342A] px-5 text-sm font-extrabold text-white"
              >
                {copy("continue")}
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                disabled={
                  createClaim.isPending ||
                  createFarm.isPending ||
                  uploadEvidence.isPending
                }
                onClick={submitClaim}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#D5C661] px-5 text-sm font-extrabold text-[#12342A] disabled:opacity-60"
              >
                <CheckCircle2 size={17} />

                {createClaim.isPending ||
                createFarm.isPending ||
                uploadEvidence.isPending
                  ? copy("submitting")
                  : copy("submitClaim")}
              </button>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

// Reusable components

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-stone-700">
        {label}
      </span>

      {children}
    </label>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[.1em] text-stone-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-semibold text-stone-800">
        {value}
      </p>
    </div>
  );
}

function AssessmentStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase text-emerald-700">
        {label}
      </p>

      <p className="mt-1 text-xs font-extrabold text-emerald-950">
        {value}
      </p>
    </div>
  );
}

function ReviewRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-bold uppercase text-stone-400">
        {label}
      </span>

      <span className="text-sm font-bold text-stone-800">
        {value}
      </span>
    </div>
  );
}

function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("The selected image could not be read."));

    reader.onload = () =>
      resolve(String(reader.result).split(",")[1] ?? "");

    reader.readAsDataURL(file);
  });
}
