// Type declarations for makefun CLI
export interface DossierOptions {
  repoDir: string;
  outputDir: string;
  gameDir: string;
  screenshotsDir: string;
}

export async function buildDossier(options: DossierOptions): Promise<void>;
export async function checkSubmission(options: DossierOptions): Promise<boolean>;