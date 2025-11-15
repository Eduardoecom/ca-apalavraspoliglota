export type Language = 'pt' | 'en' | 'es' | 'fr';

export interface WordDefinition {
  word: string;
  en: string;
  es: string;
  fr: string;
  pt: string;
}

export interface Level {
  size: number;
  directions: Direction[];
  words: WordDefinition[];
}

export interface WordData {
  originalWord: string;
  gridWord: string;
  listWord: string;
  translation: string;
  isFound: boolean;
  colorClass?: string;
  coords?: { x: number; y: number }[];
  direction?: Direction;
}

export interface Cell {
  letter: string;
  x: number;
  y: number;
}

export type Grid = Cell[][];

export type Direction = 
  | 'horizontal' | 'vertical' 
  | 'horizontalReverse' | 'verticalReverse'
  | 'diagonalDown' | 'diagonalUp'
  | 'diagonalDownReverse' | 'diagonalUpReverse';

export interface Translations {
  [key: string]: { [key: string]: string };
}

export interface BonusSentence {
  tense: string;
  sentence: string;
  translation: string;
  explanation: string;
}

// Types for the new Secret Door feature with example sentences for all words
export type Tense = 'present' | 'past' | 'future';

export interface TenseExample {
  sentence: string;
  translation: string;
}

export interface WordTenseExamples {
  present: TenseExample;
  past: TenseExample;
  future: TenseExample;
}

export type LanguageExamples = Record<Language, WordTenseExamples>;

export type AllWordsExampleData = Record<string, LanguageExamples>;
