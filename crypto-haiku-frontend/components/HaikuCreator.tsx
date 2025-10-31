'use client';

import { useState } from 'react';
import { useCryptoHaiku } from '../hooks/useCryptoHaiku';
import { Season, SEASONS } from '../fhevm/internal/constants';

const SEASON_OPTIONS = [
  { value: 0 as Season, label: '🌸 Spring', description: '樱花盛开，生命觉醒' },
  { value: 1 as Season, label: '☀️ Summer', description: '烈日炎炎，生机勃勃' },
  { value: 2 as Season, label: '🍂 Autumn', description: '落叶纷飞，收获季节' },
  { value: 3 as Season, label: '❄️ Winter', description: '白雪皑皑，静谧沉思' },
];

export function HaikuCreator() {
  const { createHaiku, createStatus, isReady } = useCryptoHaiku();

  const [lines, setLines] = useState(['', '', '']);
  const [selectedSeason, setSelectedSeason] = useState<Season>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLineChange = (index: number, value: string) => {
    const newLines = [...lines];
    newLines[index] = value;
    setLines(newLines);
  };

  const validateHaiku = () => {
    // Check 5-7-5 syllable structure (simplified)
    const syllableCounts = lines.map(line => {
      // Very basic syllable counting - in production you'd use a proper library
      return line.trim().split(/\s+/).filter(word => word.length > 0).length;
    });

    return (
      syllableCounts[0] > 0 && syllableCounts[0] <= 5 &&
      syllableCounts[1] > 0 && syllableCounts[1] <= 7 &&
      syllableCounts[2] > 0 && syllableCounts[2] <= 5
    );
  };

  const handleSubmit = async () => {
    if (!validateHaiku()) {
      alert('Please ensure your haiku follows the 5-7-5 syllable structure.');
      return;
    }

    const haikuContent = lines.join('\n');
    if (!haikuContent.trim()) {
      alert('Please enter your haiku.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createHaiku({
        content: haikuContent,
        season: selectedSeason,
      });

      // Reset form
      setLines(['', '', '']);
      alert('Haiku created successfully! 🎋');
    } catch (error) {
      console.error('Failed to create haiku:', error);
      alert('Failed to create haiku. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Initializing FHEVM...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">✏️ Create Your Haiku</h1>
          <p className="text-lg text-slate-600">
            Express your zen through the traditional 5-7-5 form
          </p>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-slate-200/50">
          {/* Season Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">
              Choose Season / 选择季语
            </label>
            <div className="grid grid-cols-2 gap-4">
              {SEASON_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSelectedSeason(option.value)}
                  className={`p-6 rounded-xl border-2 transition-all duration-300 hover:scale-105 ${
                    selectedSeason === option.value
                      ? 'border-blue-600 bg-blue-600/10 shadow-lg'
                      : 'border-slate-200/50 hover:border-blue-600/70 bg-white/50'
                  }`}
                >
                  <div className="font-medium text-left">{option.label}</div>
                  <div className="text-xs text-slate-600 text-left mt-1">
                    {option.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Haiku Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">
              Your Haiku / 您的俳句
            </label>
            <div className="space-y-3">
              {lines.map((line, index) => (
                <div key={index} className="relative">
                  <input
                    type="text"
                    value={line}
                    onChange={(e) => handleLineChange(index, e.target.value)}
                    placeholder={
                      index === 0 ? "First line (5 syllables)" :
                      index === 1 ? "Second line (7 syllables)" :
                      "Third line (5 syllables)"
                    }
                    className="w-full px-6 py-4 text-center bg-white/50 border border-slate-200/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600/50 transition-all duration-200 text-lg"
                    maxLength={50}
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-slate-600">
                    {index === 0 && "5音"}
                    {index === 1 && "7音"}
                    {index === 2 && "5音"}
                  </div>
                </div>
              ))}
            </div>

            {/* Preview */}
            {(lines[0] || lines[1] || lines[2]) && (
              <div className="mt-6 p-4 bg-slate-100 rounded-lg">
                <div className="text-sm text-slate-600 mb-2">Preview / 预览</div>
                <div className="haiku-text">
                  {lines.map((line, index) => (
                    <div key={index} className={`haiku-line ${line ? 'fade-in' : ''}`}>
                      {line || '...'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex justify-center">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || createStatus === 'loading' || !validateHaiku()}
              className="px-12 py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-xl font-semibold text-lg hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {isSubmitting || createStatus === 'loading' ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600-foreground"></div>
                  <span>Creating...</span>
                </div>
              ) : (
                '🎋 Create Haiku'
              )}
            </button>
          </div>

          {/* Status Messages */}
          {createStatus === 'error' && (
            <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">
                Failed to create haiku. Please try again.
              </p>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-6 p-4 bg-slate-100 rounded-lg">
            <h3 className="font-medium mb-2">Haiku Guide / 俳句指南</h3>
            <ul className="text-sm text-slate-600 space-y-1">
              <li>• Traditional 5-7-5 syllable structure</li>
              <li>• Include seasonal reference (季语)</li>
              <li>• Capture a moment of enlightenment</li>
              <li>• Your creation will be encrypted and anonymous</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
