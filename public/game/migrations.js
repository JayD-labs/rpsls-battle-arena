// The v1 schema was shared by releases 1.0–1.3.1. Legacy prestige did not
// reset arena progression, so carry it forward as the initial V1.4 run.
export const SAVE_VERSION=2;
export const isLegacySave=raw=>raw?.version===1;
export const supportedSave=raw=>raw?.version===1||raw?.version===SAVE_VERSION;
