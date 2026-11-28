import { useState } from "react";
import type { Landmark, Landmarks } from "../jannegram";
import Earth from "./_earth";
import Marker from "./_marker";
import { useMarkerPicking } from "./_use-marker-picking";

type Props = {
  landmarks: Landmarks;
  markerHover: string | null;
  onMarkerHover: (id: string | null) => void;
  onMarkerClick: (landmark: Landmark) => void;
};

export default function EarthGroup({
  landmarks,
  markerHover,
  onMarkerHover,
  onMarkerClick,
}: Props) {
  const [selected, setSelected] = useState<string>();

  function handleMarkerClick(landmark: Landmark) {
    setSelected(landmark.id);
    onMarkerClick(landmark);
  }

  useMarkerPicking({
    landmarks,
    hover: markerHover,
    onHover: onMarkerHover,
    onSelect: handleMarkerClick,
  });

  return (
    <group>
      <Earth />
      {landmarks.map((landmark) => (
        <Marker
          key={landmark.id}
          selected={selected === landmark.id}
          hover={markerHover === landmark.id}
          lat={landmark.location.latitude}
          lon={landmark.location.longitude}
        />
      ))}
    </group>
  );
}
