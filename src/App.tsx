import React, { useState, useEffect, useCallback } from 'react';
import { RotateCcw, Eye, EyeOff, Radio } from 'lucide-react';

const morseDict: { [key: string]: string } = {
  ".-": "A", "-...": "B", "-.-.": "C", "-..": "D", ".": "E",
  "..-.": "F", "--.": "G", "....": "H", "..": "I", ".---": "J",
  "-.-": "K", ".-..": "L", "--": "M", "-.": "N", "---": "O",
  ".--.": "P", "--.-": "Q", ".-.": "R", "...": "S", "-": "T",
  "..-": "U", "...-": "V", ".--": "W", "-..-": "X", "-.--": "Y",
  "--..": "Z",
  "-----": "0", ".----": "1", "..---": "2", "...--": "3", "....-": "4",
  ".....": "5", "-....": "6", "--...": "7", "---..": "8", "----.": "9"
};

// Timing constants (in milliseconds)
const TIMING = {
  DOT_THRESHOLD: 500,     // Short press < 500ms = dot
  LETTER_GAP: 1000,       // 1s pause = end of letter
  WORD_GAP: 2000,         // 2s pause = end of word
  INPUT_TIMEOUT: 3000     // 3s timeout for automatic processing
};

function App() {
  const [morseInput, setMorseInput] = useState<string>('');
  const [currentMorse, setCurrentMorse] = useState<string>('');
  const [decodedText, setDecodedText] = useState<string>('');
  const [isPressed, setIsPressed] = useState<boolean>(false);
  const [showRawMorse, setShowRawMorse] = useState<boolean>(true);
  const [pressStartTime, setPressStartTime] = useState<number | null>(null);
  const [lastInputTime, setLastInputTime] = useState<number>(0);
  
  // Timer refs
  const letterTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const wordTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const processCurrentMorse = useCallback(() => {
    if (currentMorse.length > 0) {
      const letter = morseDict[currentMorse];
      if (letter) {
        setDecodedText(prev => prev + letter);
      } else {
        setDecodedText(prev => prev + '?');
      }
      setCurrentMorse('');
    }
  }, [currentMorse]);

  const addWordSpace = useCallback(() => {
    if (decodedText.length > 0 && !decodedText.endsWith(' ')) {
      setDecodedText(prev => prev + ' ');
    }
  }, [decodedText]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.code === 'Space' && !event.repeat && pressStartTime === null) {
      event.preventDefault();
      setIsPressed(true);
      setPressStartTime(Date.now());
      
      // Clear any pending timeouts
      if (letterTimeoutRef.current) {
        clearTimeout(letterTimeoutRef.current);
        letterTimeoutRef.current = null;
      }
      if (wordTimeoutRef.current) {
        clearTimeout(wordTimeoutRef.current);
        wordTimeoutRef.current = null;
      }
    }
  }, [pressStartTime]);

  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    if (event.code === 'Space' && pressStartTime !== null) {
      event.preventDefault();
      setIsPressed(false);
      
      const pressDuration = Date.now() - pressStartTime;
      const now = Date.now();
      
      // Determine dot or dash based on press duration
      const symbol = pressDuration < TIMING.DOT_THRESHOLD ? '·' : '–';
      const morseSymbol = pressDuration < TIMING.DOT_THRESHOLD ? '.' : '-';
      
      setMorseInput(prev => prev + symbol);
      setCurrentMorse(prev => prev + morseSymbol);
      setLastInputTime(now);
      setPressStartTime(null);
      
      // Set timer for letter completion
      letterTimeoutRef.current = setTimeout(() => {
        processCurrentMorse();
        
        // Set timer for word completion
        wordTimeoutRef.current = setTimeout(() => {
          addWordSpace();
        }, TIMING.WORD_GAP - TIMING.LETTER_GAP);
      }, TIMING.LETTER_GAP);
    }
  }, [pressStartTime, processCurrentMorse, addWordSpace]);

  // Handle gaps between inputs
  useEffect(() => {
    if (lastInputTime > 0) {
      const checkGap = () => {
        const timeSinceLastInput = Date.now() - lastInputTime;
        
        if (timeSinceLastInput >= TIMING.INPUT_TIMEOUT) {
          if (currentMorse.length > 0) {
            processCurrentMorse();
          }
          if (decodedText.length > 0 && !decodedText.endsWith(' ')) {
            addWordSpace();
          }
        }
      };
      
      const gapTimer = setTimeout(checkGap, TIMING.INPUT_TIMEOUT + 100);
      return () => clearTimeout(gapTimer);
    }
  }, [lastInputTime, currentMorse, decodedText, processCurrentMorse, addWordSpace]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (letterTimeoutRef.current) clearTimeout(letterTimeoutRef.current);
      if (wordTimeoutRef.current) clearTimeout(wordTimeoutRef.current);
    };
  }, [handleKeyDown, handleKeyUp]);

  const resetAll = () => {
    setMorseInput('');
    setCurrentMorse('');
    setDecodedText('');
    setLastInputTime(0);
    
    if (letterTimeoutRef.current) {
      clearTimeout(letterTimeoutRef.current);
      letterTimeoutRef.current = null;
    }
    if (wordTimeoutRef.current) {
      clearTimeout(wordTimeoutRef.current);
      wordTimeoutRef.current = null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-blue-600 rounded-xl">
              <Radio className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900">Morse Code Decoder</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Press and hold the spacebar to input Morse code. Short press for dots, long press for dashes.
          </p>
        </div>

        {/* Instructions Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">How to Use</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span><strong>Short press (&lt;0.5s):</strong> Dot (·)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span><strong>Long press (≥0.5s):</strong> Dash (–)</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span><strong>1s pause:</strong> End of letter</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span><strong>2s+ pause:</strong> End of word</span>
              </div>
            </div>
          </div>
        </div>

        

        {/* Control Buttons */}
        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={resetAll}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
          >
            <RotateCcw className="w-4 h-4" />
            Reset All
          </button>
          
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Morse Input Display */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Morse Input Display</h3>
            <div className="min-h-32 p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
              <div className="font-mono text-2xl text-gray-800 break-all leading-relaxed">
                {morseInput || (
                  <span className="text-gray-400 italic">
                    Your dots and dashes will appear here...
                  </span>
                )}
              </div>
            </div>
            
          </div>

          {/* Decoded Text */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Decoded Text</h3>
            <div className="min-h-32 p-4 bg-green-50 rounded-lg border-2 border-dashed border-green-200">
              <div className="text-2xl text-gray-800 break-words leading-relaxed">
                {decodedText || (
                  <span className="text-gray-400 italic">
                    Decoded letters will appear here...
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        
      </div>
    </div>
  );
}

export default App;