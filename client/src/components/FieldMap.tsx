import { MapPin } from "lucide-react";
import { MapView } from "./Map";

type FieldMapProps = {
  compact?: boolean;
  location?: {
    lat: number;
    lng: number;
  } | null;
  surveyNumber?: string;
  plotName?: string;
};

export function FieldMap({
  compact = false,
  location,
  surveyNumber,
  plotName,
}: FieldMapProps) {
  if (!location) {
    return (
      <div className="rounded-[1.35rem] border border-amber-200 bg-amber-50 p-5">
        <div className="flex items-center gap-3">
          <MapPin className="text-amber-700" />
          <div>
            <p className="font-bold text-stone-900">
              Field location not selected
            </p>
            <p className="text-sm text-stone-600">
              Please select or confirm your field location on the map.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[1.35rem] border border-emerald-100 bg-[#E7F0E8]">
      <div className={compact ? "h-48" : "h-72"}>
        <MapView
          className="h-full"
          initialCenter={location}
          initialZoom={15}
          onMapReady={(map) => {
            const Marker =
              window.google?.maps?.marker?.AdvancedMarkerElement;

            if (Marker) {
              new Marker({
                map,
                position: location,
                title: "Claim field location",
              });
            }
          }}
        />
      </div>

      <div className="flex items-center gap-3 bg-white px-4 py-3">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-emerald-800">
          <MapPin size={16} />
        </span>

        <div className="min-w-0">
          <p className="text-sm font-bold text-stone-900">
            Survey {surveyNumber || "Not provided"}
            {plotName ? ` · ${plotName}` : ""}
          </p>

          <p className="truncate text-xs text-stone-500">
            Field location · {location.lat.toFixed(6)},{" "}
            {location.lng.toFixed(6)}
          </p>
        </div>
      </div>
    </div>
  );
}