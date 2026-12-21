
import { MapPin, ChevronDown } from "lucide-react";

const distances = [
  { value: "5", label: "Within 5 km" },
  { value: "10", label: "Within 10 km" },
  { value: "20", label: "Within 20 km" },
  { value: "25", label: "Within 25 km" },
  { value: "all", label: "Any distance" },
];

export default function LocationFilter({ value = "all", onChange }) {
  return (
    <div className="hg-location-filter">
      <div className="hg-location-filter-icon">
        <MapPin size={19} />
      </div>

      <div className="hg-location-filter-content">
        <label htmlFor="worker-distance">
          Search radius
        </label>

        <div className="hg-location-select-wrap">
          <select
            id="worker-distance"
            value={String(value)}
            onChange={(event) => onChange?.(event.target.value)}
          >
            {distances.map((distance) => (
              <option key={distance.value} value={distance.value}>
                {distance.label}
              </option>
            ))}
          </select>

          <ChevronDown
            className="hg-location-chevron"
            size={17}
          />
        </div>
      </div>
    </div>
  );
}
