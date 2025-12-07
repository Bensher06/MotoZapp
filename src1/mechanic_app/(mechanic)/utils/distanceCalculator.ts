export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Haversine distance in kilometers
export const calculateDistanceKm = (a: Coordinates, b: Coordinates): number => {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const c =
    2 *
    Math.atan2(
      Math.sqrt(
        sinDLat * sinDLat +
          sinDLon * sinDLon * Math.cos(lat1) * Math.cos(lat2),
      ),
      Math.sqrt(
        1 -
          (sinDLat * sinDLat +
            sinDLon * sinDLon * Math.cos(lat1) * Math.cos(lat2)),
      ),
    );
  return R * c;
};

const toRad = (value: number) => (value * Math.PI) / 180;



