export const profileAvatars = [
  { id: "default", name: "Classic", motif: "classic" },
  { id: "emerald-sentinel", name: "Briar Sentinel", motif: "briar" },
  { id: "verdant-warden", name: "Flux Runner", motif: "runner" },
  { id: "stormforged", name: "Granite Heart", motif: "granite" },
  { id: "cipher-guardian", name: "Circuit Knight", motif: "circuit" },
  { id: "lumen-aegis", name: "Hexlight", motif: "hexlight" },
  { id: "nightstar", name: "Nightstar", motif: "nightstar" },
  { id: "crownfire", name: "Crownfire", motif: "crownfire" },
  { id: "astral-scribe", name: "Astral Scribe", motif: "astral" },
  { id: "vanguard-vale", name: "Vanguard Vale", motif: "vanguard" },
];

const retiredAvatarIds = new Set([
  "emerald-sentinel",
  "verdant-warden",
  "lumen-aegis",
  "vanguard-vale",
]);

export const profileAvatarChoices = profileAvatars.filter(
  (avatar) => !retiredAvatarIds.has(avatar.id),
);
