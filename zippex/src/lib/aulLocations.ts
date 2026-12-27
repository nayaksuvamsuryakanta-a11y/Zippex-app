export const AUL_PIN_CODE = "754219";

export const AUL_DEFAULTS = {
  block: "Aul",
  district: "Kendrapara",
  state: "Odisha",
  pinCode: "754219",
};

export const AUL_VILLAGES_SAHIS = [
  "Aul",
  "Balisahi",
  "Aul Hat",
  "Patkura Road",
  "Madhuban",
  "Kuhudi",
  "Govindpur",
  "Danpur",
  "Atal",
  "Dasipur",
  "Kakat",
  "Nuagan",
  "Demal",
  "Sanamanpur",
  "Singiri",
  "Mendhapur",
  "Ketupur",
  "Padmanabhpur",
] as const;

export const AUL_LANDMARKS = [
  "Aul Bus Stand",
  "Aul Hat",
  "Patkura Road",
  "Hospital Road",
  "College Square",
  "Maa Tarini Temple Area",
  "Block Office",
  "Aul High School",
  "Bypass Road Petrol Pump",
  "SBI Aul Branch",
] as const;

export function formatAulAddress(params: {
  houseWard?: string;
  villageSahi?: string;
  landmark?: string;
  block: string;
  district: string;
  state: string;
  pinCode: string;
}): string {
  return [
    params.houseWard?.trim(),
    params.villageSahi?.trim(),
    params.landmark?.trim()
      ? params.landmark.trim().toLowerCase().startsWith("near ")
        ? params.landmark.trim()
        : `Near ${params.landmark.trim()}`
      : "",
    `Block: ${params.block.trim() || AUL_DEFAULTS.block}`,
    `Dist: ${params.district.trim() || AUL_DEFAULTS.district}`,
    `${params.state.trim() || AUL_DEFAULTS.state} - ${params.pinCode.trim()}`,
  ]
    .filter(Boolean)
    .join(", ");
}
