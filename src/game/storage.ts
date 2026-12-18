import { CampaignSaveData, OfficeId, OfficeRecord } from './types';

const STORAGE_KEY = 'suara_rakyat_campaign_v1';

const DEFAULT_RECORD: OfficeRecord = {
  won: false,
  bestPercent: 0,
  bestVotes: 0,
  stars: 0,
};

export function loadCampaignSave(): CampaignSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error('empty');
    const parsed = JSON.parse(raw) as Partial<CampaignSaveData>;
    return {
      records: {
        lurah: parsed.records?.lurah ?? { ...DEFAULT_RECORD },
        walikota: parsed.records?.walikota ?? { ...DEFAULT_RECORD },
        gubernur: parsed.records?.gubernur ?? { ...DEFAULT_RECORD },
        presiden: parsed.records?.presiden ?? { ...DEFAULT_RECORD },
      },
      selectedCandidate: parsed.selectedCandidate ?? 'budi',
      selectedOffice: parsed.selectedOffice ?? 'lurah',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return {
      records: {
        lurah: { ...DEFAULT_RECORD },
        walikota: { ...DEFAULT_RECORD },
        gubernur: { ...DEFAULT_RECORD },
        presiden: { ...DEFAULT_RECORD },
      },
      selectedCandidate: 'budi',
      selectedOffice: 'lurah',
      muted: false,
    };
  }
}

export function saveCampaignData(data: CampaignSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordOfficeResult(
  data: CampaignSaveData,
  officeId: OfficeId,
  percent: number,
  votes: number,
  won: boolean
): CampaignSaveData {
  const prev = data.records[officeId];
  const stars = !won ? prev.stars : percent >= 80 ? 3 : percent >= 65 ? 2 : 1;
  const next: CampaignSaveData = {
    ...data,
    records: {
      ...data.records,
      [officeId]: {
        won: prev.won || won,
        bestPercent: Math.max(prev.bestPercent, percent),
        bestVotes: Math.max(prev.bestVotes, votes),
        stars: Math.max(prev.stars, stars),
      },
    },
  };
  saveCampaignData(next);
  return next;
}
