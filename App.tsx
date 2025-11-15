import React, { useState, useEffect, useMemo, FC, useRef, useCallback } from 'react';
import { useWordSearchGame } from './hooks/useWordSearchGame';
import { translations, levelData, getAllWords } from './data/gameData';
import { getBonusSentences, getAllWordsExamples } from './services/geminiService';
import { Language, Cell, WordData, BonusSentence, WordDefinition, AllWordsExampleData, Tense } from './types';
import { speak, stopSpeaking } from './services/speechService';

// Helper to get translation text
const useTranslation = (lang: Language) => {
    return (key: string) => translations[lang]?.[key] || translations['pt'][key];
};

// --- UI COMPONENTS ---

interface StartScreenProps {
    onStartGame: (settings: { level: number }) => void;
    onShowStory: () => void;
    lang: Language;
    onLangChange: (lang: Language) => void;
}

const StartScreen: FC<StartScreenProps> = ({ onStartGame, onShowStory, lang, onLangChange }) => {
    const [level, setLevel] = useState(() => {
        const savedLevel = localStorage.getItem('polyglot-word-search-level');
        return savedLevel ? parseInt(savedLevel, 10) : 0;
    });
    const t = useTranslation(lang);

    const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onLangChange(e.target.value as Language);
    };

    const handleLevelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newLevel = parseInt(e.target.value, 10);
        setLevel(newLevel);
    };

    const handleStart = () => {
        onStartGame({ level });
    };

    return (
        <div className="flex flex-col items-center justify-center text-center p-4">
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-lg transition-transform duration-300 ease-in-out hover:-translate-y-1 hover:shadow-xl w-full max-w-md">
                <h2 className="font-title text-3xl font-bold text-[#0a2342] mb-6">{t('start-title')}</h2>
                <div className="space-y-6 text-left">
                    <div className="control-group">
                        <label htmlFor="language-select" className="block mb-2 font-semibold text-[#1b4965] text-lg">{t('interface-lang-label')}</label>
                        <select id="language-select" value={lang} onChange={handleLanguageChange} className="w-full p-3 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1b4965] focus:border-[#1b4965] appearance-none bg-no-repeat bg-right-4" style={{backgroundImage: `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="%232c3e50" d="M7 10l5 5 5-5z"/></svg>')`}}>
                            <option value="pt">Português</option>
                            <option value="en">English</option>
                            <option value="es">Español</option>
                            <option value="fr">Français</option>
                        </select>
                    </div>
                    <div className="control-group">
                        <label htmlFor="difficulty-select" className="block mb-2 font-semibold text-[#1b4965] text-lg">{t('difficulty-label')}</label>
                        <select id="difficulty-select" value={level} onChange={handleLevelChange} className="w-full p-3 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1b4965] focus:border-[#1b4965] appearance-none bg-no-repeat bg-right-4" style={{backgroundImage: `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="%232c3e50" d="M7 10l5 5 5-5z"/></svg>')`}}>
                            {levelData.map((_, index) => (
                                <option key={index} value={index}>{`${t('level-text')} ${index + 1}`}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <button onClick={handleStart} className="w-full mt-8 bg-[#dc3545] text-white font-bold text-xl py-3 rounded-lg shadow-md hover:bg-[#c82333] transition-all duration-300 transform hover:-translate-y-0.5">
                    {t('start-game')}
                </button>
                <button onClick={onShowStory} className="w-full mt-3 bg-gray-500 text-white font-bold text-lg py-3 rounded-lg shadow-md hover:bg-gray-600 transition-all duration-300 transform hover:-translate-y-0.5">
                    {t('game-story-button')}
                </button>
            </div>
        </div>
    );
};

interface TutorialModalProps {
    isOpen: boolean;
    onClose: () => void;
    t: (key: string) => string;
}

const TutorialModal: FC<TutorialModalProps> = ({ isOpen, onClose, t }) => {
    if (!isOpen) return null;

    const createMarkup = (htmlString: string) => {
        const sanitized = htmlString.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return { __html: sanitized };
    };

    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-lg w-full transform transition-all animate-in fade-in-0 zoom-in-95">
                <h2 className="font-title text-2xl font-bold text-[#0a2342] border-b pb-2 mb-4">{t('tutorial-title')}</h2>
                <div className="text-gray-700 space-y-4">
                    <p dangerouslySetInnerHTML={createMarkup(t('tutorial-p1'))}></p>
                    <ul className="space-y-2 list-none p-0">
                        <li className="flex items-start"><span className="mr-2">👉</span> <span dangerouslySetInnerHTML={createMarkup(t('tutorial-li1'))}></span></li>
                        <li className="flex items-start"><span className="mr-2">👉</span> <span dangerouslySetInnerHTML={createMarkup(t('tutorial-li2'))}></span></li>
                        <li className="flex items-start"><span className="mr-2">👉</span> {t('tutorial-li3')}</li>
                        <li className="flex items-start"><span className="mr-2">👉</span> {t('tutorial-li4')}</li>
                    </ul>
                    <p>{t('tutorial-p2')}</p>
                </div>
                <button onClick={onClose} className="w-full mt-6 bg-emerald-500 text-white font-bold text-lg py-3 rounded-lg shadow-md hover:bg-emerald-600 transition-all duration-300 transform hover:-translate-y-0.5">
                    {t('close-tutorial')}
                </button>
            </div>
        </div>
    );
};

interface GameStoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onOpenSecretDoor: () => void;
    t: (key: string) => string;
}

const GameStoryModal: FC<GameStoryModalProps> = ({ isOpen, onClose, onOpenSecretDoor, t }) => {
    if (!isOpen) return null;

    const content = t('game-story-content');
    const createMarkup = (htmlString: string) => {
        const sanitized = htmlString.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return { __html: sanitized };
    };

    const handleSecretDoorClick = () => {
        onClose();
        onOpenSecretDoor();
    };

    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-2xl w-full transform transition-all animate-in fade-in-0 zoom-in-95 flex flex-col">
                <h2 className="font-title text-2xl font-bold text-[#0a2342] border-b pb-2 mb-4 flex-shrink-0">{t('game-story-title')}</h2>
                <div className="text-gray-700 space-y-4 overflow-y-auto pr-4 flex-grow" style={{ maxHeight: '70vh' }}>
                    {content.split('\n\n').map((paragraph, index) => (
                         <p key={index} dangerouslySetInnerHTML={createMarkup(paragraph)}></p>
                    ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-3 mt-6 flex-shrink-0">
                    <button onClick={onClose} className="w-full bg-gray-500 text-white font-bold text-lg py-3 rounded-lg shadow-md hover:bg-gray-600 transition-all duration-300">
                        {t('close-tutorial')}
                    </button>
                    <button onClick={handleSecretDoorClick} className="w-full bg-purple-600 text-white font-bold text-lg py-3 rounded-lg shadow-md hover:bg-purple-700 transition-all duration-300">
                       🚪 {t('secret-door-button')}
                    </button>
                </div>
            </div>
        </div>
    );
};

interface WordSearchGridProps {
    grid: Cell[][];
    onCellClick: (cell: Cell) => void;
    selectedCells: Cell[];
    foundWords: WordData[];
}

const WordSearchGrid: FC<WordSearchGridProps> = ({ grid, onCellClick, selectedCells, foundWords }) => {
    const getCellClass = (cell: Cell) => {
        let classes = 'flex items-center justify-center font-title font-bold text-xl md:text-2xl cursor-pointer select-none transition-all duration-150 border border-gray-200 text-[#343a40]';
        
        const foundWord = foundWords.find(w => w.coords?.some(c => c.x === cell.x && c.y === cell.y));
        if (foundWord) {
            return `${classes} ${foundWord.colorClass} !text-white transform scale-105 z-10`;
        }
        
        const isSelected = selectedCells.some(c => c.x === cell.x && c.y === cell.y);
        if (isSelected) {
            return `${classes} bg-[#dc3545] !text-white transform scale-110 z-20 shadow-lg`;
        }

        return `${classes} hover:bg-blue-100`;
    };
    
    if (grid.length === 0) return null;

    return (
        <div 
            className="grid aspect-square bg-white p-2 rounded-xl shadow-2xl" 
            style={{ gridTemplateColumns: `repeat(${grid.length}, minmax(0, 1fr))` }}>
            {grid.flat().map((cell) => (
                <div 
                    key={`${cell.x}-${cell.y}`} 
                    className={getCellClass(cell)} 
                    onClick={() => onCellClick(cell)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onCellClick(cell);
                        }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Letter ${cell.letter} at row ${cell.y + 1}, column ${cell.x + 1}`}
                >
                    {cell.letter}
                </div>
            ))}
        </div>
    );
};

interface WordListProps {
    words: WordData[];
    lastFoundWord: WordData | null;
    interfaceLang: Language;
    studyLang: Language;
    onStudyLangChange: (lang: Language) => void;
    t: (key: string) => string;
}

const WordListItem: FC<{ word: WordData }> = ({ word }) => {
    return (
        <li className={`flex justify-between items-center p-2 rounded-md transition-all duration-500 ${word.isFound ? `${word.colorClass} text-white shadow-md` : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2">
                <span className={`font-semibold ${word.isFound ? '' : 'text-[#343a40]'}`}>{word.listWord.toUpperCase()}</span>
            </div>
            <span className={`italic ${word.isFound ? 'opacity-90' : 'text-gray-500'}`}>{word.translation.toUpperCase()}</span>
        </li>
    );
};


const WordList: FC<WordListProps> = ({ words, lastFoundWord, interfaceLang, studyLang, onStudyLangChange, t }) => {
    const availableLangs: Language[] = ['en', 'es', 'fr', 'pt'];
    const studyOptions = availableLangs.filter(l => l !== interfaceLang);

    return (
        <div className="bg-white rounded-xl shadow-lg p-6 w-full lg:min-w-[320px] lg:max-w-sm">
            <div>
                <label htmlFor="study-language-select" className="block mb-2 font-bold text-[#1b4965]">{t('study-lang-label')}</label>
                <select 
                    id="study-language-select" 
                    value={studyLang} 
                    onChange={(e) => onStudyLangChange(e.target.value as Language)}
                    className="w-full p-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1b4965] focus:border-[#1b4965] appearance-none bg-no-repeat bg-right-4" style={{backgroundImage: `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="%232c3e50" d="M7 10l5 5 5-5z"/></svg>')`}}
                >
                    {studyOptions.map(lang => (
                        <option key={lang} value={lang}>{t(`lang-${lang}`)}</option>
                    ))}
                </select>
            </div>
            <hr className="my-4 border-gray-200" />
            <div className="overflow-y-auto max-h-[calc(100vh-350px)] sm:max-h-80 lg:max-h-[50vh] pr-2">
                <ul className="space-y-2">
                    {words.map(word => <WordListItem key={word.originalWord} word={word} />)}
                </ul>
            </div>
        </div>
    );
};

interface LevelCompleteModalProps {
    isOpen: boolean;
    onGetBonus: () => void;
    onSkip: () => void;
    t: (key: string) => string;
}

const LevelCompleteModal: FC<LevelCompleteModalProps> = ({ isOpen, onGetBonus, onSkip, t }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-md w-full text-center transform transition-all animate-in fade-in-0 zoom-in-95">
                <h2 className="font-title text-3xl font-bold text-emerald-600 mb-4">{t('level-complete')}</h2>
                <p className="text-gray-600 mb-6">{t('bonus-explanation')}</p>
                <div className="space-y-3">
                    <button onClick={onGetBonus} className="w-full bg-blue-500 text-white font-bold text-lg py-3 rounded-lg shadow-md hover:bg-blue-600 transition-all duration-300 transform hover:-translate-y-0.5">
                        {t('get-bonus')}
                    </button>
                    <button onClick={onSkip} className="w-full bg-gray-300 text-gray-800 font-bold text-lg py-3 rounded-lg shadow-md hover:bg-gray-400 transition-all duration-300 transform hover:-translate-y-0.5">
                        {t('skip-to-next')}
                    </button>
                </div>
            </div>
        </div>
    );
};

interface BonusScreenProps {
    sentences: BonusSentence[];
    onNextLevel: () => void;
    onBackToMenu: () => void;
    studyLang: Language;
    t: (key: string) => string;
}

const BonusScreen: FC<BonusScreenProps> = ({ sentences, onNextLevel, onBackToMenu, studyLang, t }) => {
    const [explanation, setExplanation] = useState<string | null>(null);

    useEffect(() => {
        return () => stopSpeaking();
    }, []);

    const handleListen = (text: string) => {
        speak(text, studyLang, null, true);
    };

    const handleListenAll = () => {
        stopSpeaking();
        sentences.forEach((s) => {
            speak(s.sentence, studyLang);
        });
    };
    
    if (!sentences || sentences.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center p-4">
                <div className="bg-white rounded-xl p-8 shadow-lg w-full max-w-lg text-gray-800">
                    <h2 className="font-title text-2xl font-bold text-[#0a2342] mb-4">Bonus Ready!</h2>
                    <p className="text-gray-600 mb-6">Congratulations on completing the level! While we couldn't create specific sentences this time, you're doing great. Let's move to the next challenge!</p>
                    <button onClick={onNextLevel} className="w-full mt-4 bg-emerald-500 text-white font-bold text-lg py-3 rounded-lg shadow-md hover:bg-emerald-600 transition-all duration-300 transform hover:-translate-y-0.5">
                        {t('skip-to-next')}
                    </button>
                     <button onClick={onBackToMenu} className="w-full mt-3 bg-gray-300 text-gray-800 font-bold py-3 rounded-lg shadow-md hover:bg-gray-400 transition-all duration-300">
                        {t('back-to-menu')}
                    </button>
                </div>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-lg w-full max-w-2xl">
                <h2 className="font-title text-3xl font-bold text-center text-[#0a2342] mb-6">Learning Bonus!</h2>
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                    {sentences.map((item, index) => (
                        <div key={index} className="bg-gray-50 p-4 rounded-lg">
                            <p className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                                <button onClick={() => handleListen(item.sentence)} aria-label={`Listen to sentence: ${item.sentence}`} className="text-blue-500 hover:text-blue-700">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" /></svg>
                                </button>
                                <span>{item.sentence}</span>
                            </p>
                            <p className="text-gray-600 italic mt-1 ml-8">{item.translation}</p>
                            <div className="text-right mt-2">
                                <button onClick={() => setExplanation(explanation === item.explanation ? null : item.explanation)} className="text-sm text-blue-600 hover:underline">
                                    {t('explanation-button')}
                                </button>
                            </div>
                            {explanation === item.explanation && (
                                <p className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">{item.explanation}</p>
                            )}
                        </div>
                    ))}
                </div>
                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <button onClick={handleListenAll} className="w-full bg-purple-500 text-white font-bold py-3 rounded-lg shadow-md hover:bg-purple-600 transition-all duration-300">
                        {t('listen-all')}
                    </button>
                    <button onClick={onNextLevel} className="w-full bg-emerald-500 text-white font-bold py-3 rounded-lg shadow-md hover:bg-emerald-600 transition-all duration-300">
                        {t('skip-to-next')}
                    </button>
                </div>
                 <button onClick={onBackToMenu} className="w-full mt-3 bg-gray-300 text-gray-800 font-bold py-3 rounded-lg shadow-md hover:bg-gray-400 transition-all duration-300">
                    {t('back-to-menu')}
                </button>
            </div>
        </div>
    );
};

const WordExampleView: FC<{
    title: string;
    tense: Tense;
    allWordsData: AllWordsExampleData;
    allGameWords: WordDefinition[];
    interfaceLang: Language;
    studyLang: Language;
    onStudyLangChange: (lang: Language) => void;
    t: (key: string) => string;
}> = ({ title, tense, allWordsData, allGameWords, interfaceLang, studyLang, onStudyLangChange, t }) => {
    
    const availableLangs: Language[] = useMemo(() => ['en', 'es', 'fr', 'pt'], []);
    const studyOptions = useMemo(() => availableLangs.filter(l => l !== interfaceLang), [interfaceLang, availableLangs]);

    const handleWordSpeak = (sentence: string, translation: string) => {
        const translationLang = interfaceLang === 'pt' && studyLang !== 'pt' ? 'pt' : 'en';

        speak(sentence, studyLang, () => {
            speak(translation, translationLang);
        }, true);
    };

    return (
        <div>
            <h3 className="font-title text-xl font-bold text-[#0a2342] mb-4">{title}</h3>
            <div className="mb-4">
                <label htmlFor={`secret-study-lang-${tense}`} className="block mb-2 font-semibold text-[#1b4965]">{t('study-lang-label')}</label>
                <select id={`secret-study-lang-${tense}`} value={studyLang} onChange={e => onStudyLangChange(e.target.value as Language)} className="w-full p-2 border rounded-md">
                    {studyOptions.map(lang => <option key={lang} value={lang}>{t(`lang-${lang}`)}</option>)}
                </select>
            </div>
            <p className="text-sm text-gray-500 mb-4">{t('click-to-listen')}</p>
            <ul className="space-y-2 max-h-[50vh] overflow-y-auto pr-2">
                {allGameWords.map(wordDef => {
                    const wordExamples = allWordsData[wordDef.word];
                    if (!wordExamples) return null;
                    const nativeWord = wordDef[interfaceLang];
                    const tenseExample = wordExamples[studyLang]?.[tense];
                    if (!tenseExample) return null;

                    return (
                         <li key={wordDef.word} onClick={() => handleWordSpeak(tenseExample.sentence, tenseExample.translation)} className="p-2 rounded-md bg-gray-50 hover:bg-blue-100 cursor-pointer">
                            <p className="font-semibold text-gray-800">{nativeWord}</p>
                            <p className="italic text-gray-600 text-sm mt-1">{tenseExample.sentence}</p>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};


const SecretDoorModal: FC<{
    isOpen: boolean;
    onClose: () => void;
    interfaceLang: Language;
    t: (key: string) => string;
}> = ({ isOpen, onClose, interfaceLang, t }) => {
    const [view, setView] = useState<'main' | 'vocabulary' | 'present' | 'past' | 'future' | 'practice'>('main');
    const [studyLang, setStudyLang] = useState<Language>(['en', 'es', 'fr', 'pt'].find(l => l !== interfaceLang) || 'en');
    
    const [allWordsData, setAllWordsData] = useState<AllWordsExampleData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // States for the new practice feature
    const [practiceLevel, setPracticeLevel] = useState(0);
    const [practiceSentences, setPracticeSentences] = useState<BonusSentence[] | null>(null);
    const [isPracticeLoading, setIsPracticeLoading] = useState(false);
    const [practiceExplanation, setPracticeExplanation] = useState<string | null>(null);

    const allGameWords = useMemo(() => getAllWords(), []);
    const availableLangs: Language[] = useMemo(() => ['en', 'es', 'fr', 'pt'], []);
    const studyOptions = useMemo(() => availableLangs.filter(l => l !== interfaceLang), [interfaceLang, availableLangs]);

    useEffect(() => {
        if (isOpen && !allWordsData && !isLoading && (view === 'present' || view === 'past' || view === 'future')) {
            const fetchExamples = async () => {
                setIsLoading(true);
                setError(null);
                try {
                    const data = await getAllWordsExamples();
                    setAllWordsData(data);
                } catch (e) {
                    setError(e instanceof Error ? e.message : 'An unknown error occurred');
                } finally {
                    setIsLoading(false);
                }
            };
            fetchExamples();
        }
        if (!isOpen) {
             setView('main'); // Reset view when closing
        }
    }, [isOpen, allWordsData, isLoading, view]);

    const handleWordSpeak = (wordDef: WordDefinition) => {
        speak(wordDef[interfaceLang], interfaceLang, () => {
            speak(wordDef[studyLang], studyLang);
        }, true);
    };

    const handleGeneratePractice = useCallback(async () => {
        setIsPracticeLoading(true);
        setPracticeSentences(null);
        setTimeout(async () => {
            try {
                const sentences = await getBonusSentences(interfaceLang, studyLang, practiceLevel);
                setPracticeSentences(sentences);
            } catch (err) {
                console.error("Error fetching practice sentences:", err);
                setPracticeSentences([]);
            } finally {
                setIsPracticeLoading(false);
            }
        }, 300);
    }, [interfaceLang, studyLang, practiceLevel]);

    const handlePracticeListen = (text: string) => {
        speak(text, studyLang, null, true);
    };

    if (!isOpen) return null;

    const renderContent = () => {
        switch (view) {
            case 'vocabulary':
                return (
                    <div>
                        <h3 className="font-title text-xl font-bold text-[#0a2342] mb-4">{t('vocabulary-title')}</h3>
                        <div className="mb-4">
                            <label htmlFor="secret-study-lang" className="block mb-2 font-semibold text-[#1b4965]">{t('study-lang-label')}</label>
                            <select id="secret-study-lang" value={studyLang} onChange={e => setStudyLang(e.target.value as Language)} className="w-full p-2 border rounded-md">
                                {studyOptions.map(lang => <option key={lang} value={lang}>{t(`lang-${lang}`)}</option>)}
                            </select>
                        </div>
                        <p className="text-sm text-gray-500 mb-4">{t('click-to-listen')}</p>
                        <ul className="space-y-2 max-h-[50vh] overflow-y-auto pr-2">
                            {allGameWords.map(wordDef => (
                                <li key={wordDef.word} onClick={() => handleWordSpeak(wordDef)} className="flex justify-between items-center p-2 rounded-md bg-gray-50 hover:bg-blue-100 cursor-pointer">
                                    <span className="font-semibold text-gray-700">{wordDef[interfaceLang]}</span>
                                    <span className="italic text-gray-500">{wordDef[studyLang]}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                );
            case 'present':
            case 'past':
            case 'future':
                if (!allWordsData) return null; // Should be handled by loading state
                return (
                    <WordExampleView
                        title={t(`${view}-tense-title`)}
                        tense={view}
                        allWordsData={allWordsData}
                        allGameWords={allGameWords}
                        interfaceLang={interfaceLang}
                        studyLang={studyLang}
                        onStudyLangChange={setStudyLang}
                        t={t}
                    />
                );
            case 'practice':
                return (
                    <div>
                        <h3 className="font-title text-xl font-bold text-[#0a2342] mb-4">{t('bonus-riddle-title')}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 p-4 bg-gray-100 rounded-lg">
                            <div>
                                <label htmlFor="practice-level-select" className="block mb-2 font-semibold text-[#1b4965]">{t('select-level-label')}</label>
                                <select id="practice-level-select" value={practiceLevel} onChange={e => setPracticeLevel(parseInt(e.target.value, 10))} className="w-full p-2 border rounded-md">
                                    {levelData.map((_, index) => (
                                        <option key={index} value={index}>{`${t('level-text')} ${index + 1}`}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="practice-study-lang" className="block mb-2 font-semibold text-[#1b4965]">{t('study-lang-label')}</label>
                                <select id="practice-study-lang" value={studyLang} onChange={e => setStudyLang(e.target.value as Language)} className="w-full p-2 border rounded-md">
                                    {studyOptions.map(lang => <option key={lang} value={lang}>{t(`lang-${lang}`)}</option>)}
                                </select>
                            </div>
                        </div>
                        <button onClick={handleGeneratePractice} disabled={isPracticeLoading} className="w-full text-lg font-semibold p-3 rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-all disabled:bg-blue-300 disabled:cursor-not-allowed">
                            {isPracticeLoading ? t('generating-riddle') : t('generate-riddle-button')}
                        </button>
                        <div className="mt-4">
                             {isPracticeLoading && (
                                <div className="flex justify-center my-4">
                                    <svg className="animate-spin h-8 w-8 text-[#1b4965]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                </div>
                            )}
                            {practiceSentences && practiceSentences.length > 0 && (
                                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2">
                                    {practiceSentences.map((item, index) => (
                                        <div key={index} className="bg-gray-50 p-4 rounded-lg">
                                            <p className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                                                <button onClick={() => handlePracticeListen(item.sentence)} aria-label={`Listen to sentence: ${item.sentence}`} className="text-blue-500 hover:text-blue-700">
                                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" /></svg>
                                                </button>
                                                <span>{item.sentence}</span>
                                            </p>
                                            <p className="text-gray-600 italic mt-1 ml-8">{item.translation}</p>
                                            <div className="text-right mt-2">
                                                <button onClick={() => setPracticeExplanation(practiceExplanation === item.explanation ? null : item.explanation)} className="text-sm text-blue-600 hover:underline">
                                                    {t('explanation-button')}
                                                </button>
                                            </div>
                                            {practiceExplanation === item.explanation && (
                                                <p className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">{item.explanation}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                            {practiceSentences && practiceSentences.length === 0 && (
                                <p className="text-center text-gray-500 mt-4">{t('no-riddle-found')}</p>
                            )}
                        </div>
                    </div>
                );
            default: // main view
                return (
                     <div className="text-center">
                        <h3 className="font-title text-2xl font-bold text-[#0a2342] mb-6">{t('secret-door-title')}</h3>
                        <div className="space-y-4">
                            <button onClick={() => setView('vocabulary')} className="w-full text-lg font-semibold p-4 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-all">📚 {t('vocabulary-button')}</button>
                            <button onClick={() => { setView('practice'); setPracticeSentences(null); }} className="w-full text-lg font-semibold p-4 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white transition-all">🧠 {t('bonus-riddle-button')}</button>
                            <hr className="my-2 border-gray-200"/>
                            <button onClick={() => setView('present')} className="w-full text-lg font-semibold p-4 rounded-lg bg-sky-500 hover:bg-sky-600 text-white transition-all">🏃 {t('present-tense-button')}</button>
                            <button onClick={() => setView('past')} className="w-full text-lg font-semibold p-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition-all">🕰️ {t('past-tense-button')}</button>
                            <button onClick={() => setView('future')} className="w-full text-lg font-semibold p-4 rounded-lg bg-rose-500 hover:bg-rose-600 text-white transition-all">🚀 {t('future-tense-button')}</button>
                        </div>
                    </div>
                );
        }
    };
    
    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-2xl w-full transform transition-all animate-in fade-in-0 zoom-in-95 flex flex-col">
                <div className="flex-grow min-h-[300px]">
                    {view !== 'main' && (
                        <button onClick={() => setView('main')} className="mb-4 text-blue-600 hover:underline">‹ {t('back-to-menu')}</button>
                    )}
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center text-center p-8 h-full">
                            <div className="flex justify-center my-4">
                                <svg className="animate-spin h-10 w-10 text-[#1b4965]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            </div>
                            <p className="text-gray-600">{t('generating-content')}</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center text-center p-8 h-full">
                             <h3 className="font-bold text-red-600">Error</h3>
                             <p className="text-gray-600">{error}</p>
                        </div>
                    ) : (
                        renderContent()
                    )}
                </div>
                <div className="flex-shrink-0 mt-6">
                    <button onClick={onClose} className="w-full bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600 transition-all">{t('close-tutorial')}</button>
                </div>
            </div>
        </div>
    );
};


const App = () => {
    const [gameState, setGameState] = useState<'start' | 'game' | 'bonus'>('start');
    const [interfaceLang, setInterfaceLang] = useState<Language>('pt');
    const [showTutorial, setShowTutorial] = useState(false);
    const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
    const [isSecretDoorOpen, setIsSecretDoorOpen] = useState(false);
    const [bonusSentences, setBonusSentences] = useState<BonusSentence[]>([]);
    const [isMusicPlaying, setIsMusicPlaying] = useState(false);
    const musicRef = useRef<HTMLAudioElement | null>(null);

    const initialLevel = useMemo(() => {
        const savedLevel = localStorage.getItem('polyglot-word-search-level');
        return savedLevel ? parseInt(savedLevel, 10) : 0;
    }, []);

    useEffect(() => {
        musicRef.current = document.getElementById('background-music') as HTMLAudioElement;
        if (musicRef.current) {
            musicRef.current.volume = 0.1;
        }
        
        const hasSeenTutorial = localStorage.getItem('polyglot-word-search-tutorial-seen');
        if (!hasSeenTutorial) {
            setShowTutorial(true);
            localStorage.setItem('polyglot-word-search-tutorial-seen', 'true');
        }
    }, []);

    const toggleMusic = () => {
        if (!musicRef.current) return;
        
        if (isMusicPlaying) {
            musicRef.current.pause();
        } else {
            musicRef.current.play().catch(e => console.error("Music play failed:", e));
        }
        setIsMusicPlaying(!isMusicPlaying);
    };

    const game = useWordSearchGame(initialLevel, interfaceLang);
    const t = useTranslation(interfaceLang);
    
    // Save level progress
    useEffect(() => {
        if (game.isGameActive) {
            localStorage.setItem('polyglot-word-search-level', String(game.currentLevelIndex));
        }
    }, [game.currentLevelIndex, game.isGameActive]);

    const handleStartGame = ({ level }: { level: number }) => {
        game.startGame(level);
        setGameState('game');
    };
    
    const handleBackToMenu = () => {
        game.setIsGameActive(false);
        setGameState('start');
    };

    const handleGetBonus = async () => {
        setGameState('bonus');
        const sentences = await getBonusSentences(interfaceLang, game.studyLanguage, game.currentLevelIndex);
        setBonusSentences(sentences);
    };

    const handleNextLevelFromBonus = () => {
        game.proceedToNextLevel();
        setGameState('game');
    };
    
    useEffect(() => {
      if (game.isGameActive && game.currentLevelIndex >= levelData.length) {
         setGameState('start');
         game.setIsGameActive(false);
         setTimeout(() => alert(t('all-levels-complete')), 100);
      }
    }, [game.currentLevelIndex, game.isGameActive, t]);

    const renderGameState = () => {
        if (gameState === 'start') {
            return <StartScreen 
                onStartGame={handleStartGame} 
                onShowStory={() => setIsStoryModalOpen(true)} 
                lang={interfaceLang}
                onLangChange={setInterfaceLang}
            />;
        }
        
        if (gameState === 'bonus') {
            return (
                <BonusScreen 
                    sentences={bonusSentences}
                    onNextLevel={handleNextLevelFromBonus} 
                    onBackToMenu={handleBackToMenu}
                    studyLang={game.studyLanguage}
                    t={t}
                />
            );
        }

        if (!game.isGameActive) {
             return <StartScreen 
                onStartGame={handleStartGame} 
                onShowStory={() => setIsStoryModalOpen(true)}
                lang={interfaceLang}
                onLangChange={setInterfaceLang}
             />;
        }
        
        const formatTime = (seconds: number) => {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
        };

        return (
            <div className="w-full max-w-7xl mx-auto p-4 lg:p-6">
                <header className="flex flex-col sm:flex-row justify-between items-center mb-4 text-white">
                    <h1 className="font-title text-3xl md:text-4xl font-extrabold tracking-tight mb-2 sm:mb-0">
                        {t('title')}
                    </h1>
                    <div className="flex items-center gap-2 sm:gap-4">
                        <div className="font-semibold text-lg bg-white/20 px-4 py-2 rounded-lg">
                            <span>{t('level-text')} {game.currentLevelIndex + 1}</span>
                        </div>
                        <div className="font-semibold text-lg bg-white/20 px-4 py-2 rounded-lg">
                            <span>Time: {formatTime(game.timeLeft)}</span>
                        </div>
                         <button onClick={toggleMusic} title={isMusicPlaying ? "Mute music" : "Play music"} className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors">
                            {isMusicPlaying ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" /><path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 0 1 0 7.072m2.828-9.9a9 9 0 0 1 0 12.728M5.586 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                            )}
                        </button>
                         <button onClick={handleBackToMenu} title={t('back-to-menu')} aria-label={t('back-to-menu')} className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h7.5" /></svg>
                        </button>
                    </div>
                </header>
                
                {game.hintText && (
                    <div className="my-2 p-2 bg-yellow-200 text-yellow-800 font-semibold rounded-md text-center animate-pulse">
                        Hint: {game.hintText}
                    </div>
                )}
                
                <main className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                    <div className="w-full lg:flex-1">
                         <WordSearchGrid 
                            grid={game.grid}
                            onCellClick={game.handleCellClick}
                            selectedCells={game.selectedCells}
                            foundWords={game.words.filter(w => w.isFound)}
                         />
                    </div>
                    <div className="w-full lg:w-auto">
                        <WordList 
                            words={game.words}
                            lastFoundWord={game.lastFoundWord}
                            interfaceLang={interfaceLang}
                            studyLang={game.studyLanguage}
                            onStudyLangChange={game.reloadForStudyLanguage}
                            t={t}
                        />
                    </div>
                </main>
                
                <TutorialModal isOpen={showTutorial} onClose={() => setShowTutorial(false)} t={t} />

                <LevelCompleteModal 
                    isOpen={game.isLevelComplete}
                    onGetBonus={handleGetBonus}
                    onSkip={game.proceedToNextLevel}
                    t={t}
                />
            </div>
        );
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center text-white">
            {renderGameState()}
            <GameStoryModal 
                isOpen={isStoryModalOpen} 
                onClose={() => setIsStoryModalOpen(false)} 
                onOpenSecretDoor={() => setIsSecretDoorOpen(true)}
                t={t} 
            />
            <SecretDoorModal
                isOpen={isSecretDoorOpen}
                onClose={() => setIsSecretDoorOpen(false)}
                interfaceLang={interfaceLang}
                t={t}
            />
        </div>
    );
};

export default App;