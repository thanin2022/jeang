/** Shared type for all help content JSON files */
export type HelpField = {
  name: string;
  description: string;
};

export type HelpGlossaryEntry = {
  term: string;
  definition: string;
};

export type HelpContent = {
  pageTitle: string;
  pagePath: string;
  overview: string;
  steps: string[];
  fields: HelpField[];
  tips: string[];
  glossary: HelpGlossaryEntry[];
};
