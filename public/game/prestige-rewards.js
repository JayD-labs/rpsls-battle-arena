export const PRESTIGE_REWARDS=Object.freeze([
  {
    "stage": 1,
    "title": "Wiedergeboren",
    "color": "#d2b4ff",
    "id": "prestige-1"
  },
  {
    "stage": 3,
    "title": "Veteran",
    "color": "#9fdcff",
    "id": "prestige-3"
  },
  {
    "stage": 5,
    "title": "Ascendant",
    "color": "#7ef0cc",
    "id": "prestige-5"
  },
  {
    "stage": 10,
    "title": "Unsterblich",
    "color": "#f4cd83",
    "id": "prestige-10"
  },
  {
    "stage": 15,
    "title": "Overlord",
    "color": "#fb91b5",
    "id": "prestige-15"
  },
  {
    "stage": 25,
    "title": "Transzendent",
    "color": "#b59bff",
    "id": "prestige-25"
  },
  {
    "stage": 50,
    "title": "Eternal",
    "color": "#9ee8f5",
    "id": "prestige-50"
  },
  {
    "stage": 100,
    "title": "Infinity",
    "color": "#f5e8a4",
    "id": "prestige-100"
  }
]);
export const hasPrestigeReward=(s,id)=>PRESTIGE_REWARDS.some(r=>r.id===id&&s.progress.prestige>=r.stage);
export const availablePrestigeRewards=s=>PRESTIGE_REWARDS.filter(r=>s.progress.prestige>=r.stage);
export const prestigeAchievements=PRESTIGE_REWARDS.map(r=>['prestige-stage-'+r.stage,r.title,'Prestige '+r.stage,0,s=>s.progress.prestige>=r.stage,'medal']);
