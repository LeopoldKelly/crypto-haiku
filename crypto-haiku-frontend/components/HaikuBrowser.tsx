'use client';

import { useState, useEffect, useCallback } from 'react';
import { useCryptoHaiku } from '../hooks/useCryptoHaiku';
import { Season, SEASONS } from '../fhevm/internal/constants';

interface Haiku {
  id: number;
  author: string;
  timestamp: number;
  season: Season;
  content?: string;
  isEncrypted: boolean;
}

const SEASON_FILTERS = [
  { value: null, label: 'All Seasons', icon: '🌈' },
  { value: 0 as Season, label: 'Spring', icon: '🌸' },
  { value: 1 as Season, label: 'Summer', icon: '☀️' },
  { value: 2 as Season, label: 'Autumn', icon: '🍂' },
  { value: 3 as Season, label: 'Winter', icon: '❄️' },
];

export function HaikuBrowser() {
  const {
    getTotalHaikuCount,
    getHaikuMetadata,
    getEncryptedHaiku,
    decryptHaiku,
    toggleLike,
    addComment,
    likeStatus,
    decryptStatus,
    isReady,
    contractAddress
  } = useCryptoHaiku();

  const [haikuList, setHaikuList] = useState<Haiku[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');

  // Load haiku list
  const loadHaikuList = useCallback(async () => {
    if (!isReady) {
      return;
    }
    
    setIsLoading(true);
    try {
      const totalCount = await getTotalHaikuCount();
      const haikus: Haiku[] = [];

      // Load recent haiku (last 50 for demo)
      const startId = Math.max(1, totalCount - 49);
      for (let id = startId; id <= totalCount; id++) {
        try {
          const metadata = await getHaikuMetadata(id);
          if (!selectedSeason || metadata.season === selectedSeason) {
            haikus.push({
              id,
              author: metadata.author,
              timestamp: metadata.timestamp,
              season: metadata.season,
              isEncrypted: true,
            });
          }
        } catch (error) {
          // Skip invalid haiku
          continue;
        }
      }

      setHaikuList(haikus.reverse()); // Show newest first
    } catch (error) {
      console.error('Failed to load haiku list:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isReady, getTotalHaikuCount, getHaikuMetadata, selectedSeason]);

  // Load haiku list when ready or season changes
  useEffect(() => {
    loadHaikuList();
  }, [loadHaikuList]);

  const currentHaiku = haikuList[currentIndex];

  const handleDecrypt = async () => {
    if (!currentHaiku || !contractAddress) return;

    try {
      const encryptedHandle = await getEncryptedHaiku(currentHaiku.id);
      const decrypted = await decryptHaiku(encryptedHandle, contractAddress, currentHaiku.id);

      setHaikuList(prev => prev.map(h =>
        h.id === currentHaiku.id
          ? { ...h, content: decrypted.toString(), isEncrypted: false }
          : h
      ));
    } catch (error) {
      console.error('Failed to decrypt haiku:', error);
    }
  };

  const handleLike = async () => {
    if (!currentHaiku) return;

    try {
      await toggleLike(currentHaiku.id, true);
      // In a real app, you'd update the UI with the new like count
    } catch (error) {
      console.error('Failed to like haiku:', error);
    }
  };

  const handleComment = async () => {
    if (!currentHaiku || !newComment.trim()) return;

    try {
      await addComment(currentHaiku.id, newComment);
      setNewComment('');
      // In a real app, you'd refresh comments
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % haikuList.length);
    setShowComments(false);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + haikuList.length) % haikuList.length);
    setShowComments(false);
  };

  const goToRandom = () => {
    const randomIndex = Math.floor(Math.random() * haikuList.length);
    setCurrentIndex(randomIndex);
    setShowComments(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading zen moments...</p>
        </div>
      </div>
    );
  }

  if (haikuList.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">🧘</div>
          <h2 className="text-2xl font-bold mb-2">No Haiku Found</h2>
          <p className="text-slate-600 mb-6">
            {selectedSeason !== null
              ? `No haiku found for ${SEASONS[selectedSeason]}. Try a different season.`
              : 'Be the first to create a haiku and share your zen moment!'
            }
          </p>
          <button
            onClick={() => setSelectedSeason(null)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-600/90 transition-colors"
          >
            Browse All Seasons
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Season Filter */}
      <div className="fixed top-20 left-4 z-10">
        <div className="bg-white/90 backdrop-blur-lg rounded-xl p-3 border border-slate-200/50 shadow-lg">
          <div className="flex space-x-1">
            {SEASON_FILTERS.map((filter) => (
              <button
                key={filter.value?.toString() || 'all'}
                onClick={() => setSelectedSeason(filter.value)}
                className={`px-3 py-2 rounded text-sm font-medium transition-colors ${
                  selectedSeason === filter.value
                    ? 'bg-blue-600 text-white'
                    : 'hover:bg-blue-50'
                }`}
              >
                <span className="mr-1">{filter.icon}</span>
                <span className="hidden sm:inline">{filter.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="max-w-2xl w-full">
          {currentHaiku && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-slate-200/50 overflow-hidden">
              {/* Haiku Content */}
              <div className="p-8 text-center">
                {currentHaiku.isEncrypted ? (
                  <div className="space-y-6">
                    <div className="text-6xl opacity-50">🔒</div>
                    <div>
                      <p className="text-lg text-slate-600 mb-4">
                        This haiku is encrypted
                      </p>
                      <button
                        onClick={handleDecrypt}
                        disabled={decryptStatus === 'loading'}
                        className="px-8 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-xl font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:hover:scale-100"
                      >
                        {decryptStatus === 'loading' ? 'Decrypting...' : '🗝️ Decrypt & View'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="haiku-text">
                    {currentHaiku.content?.split('\n').map((line, index) => (
                      <div key={index} className="haiku-line">
                        {line}
                      </div>
                    ))}
                  </div>
                )}

                {/* Metadata */}
                <div className="mt-6 text-sm text-slate-600">
                  <div className="flex items-center justify-center space-x-4">
                    <span>{SEASON_FILTERS.find(f => f.value === currentHaiku.season)?.icon} {SEASONS[currentHaiku.season]}</span>
                    <span>•</span>
                    <span>{new Date(currentHaiku.timestamp * 1000).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="border-t border-slate-200 p-4">
                <div className="flex items-center justify-center space-x-6">
                  <button
                    onClick={goToPrevious}
                    className="p-2 hover:bg-blue-50 rounded-full transition-colors"
                    title="Previous"
                  >
                    ←
                  </button>

                  <button
                    onClick={goToRandom}
                    className="p-2 hover:bg-blue-50 rounded-full transition-colors"
                    title="Random"
                  >
                    🎲
                  </button>

                  <button
                    onClick={handleLike}
                    disabled={likeStatus === 'loading'}
                    className="flex items-center space-x-1 p-2 hover:bg-blue-50 rounded-full transition-colors"
                    title="Like"
                  >
                    <span>❤️</span>
                    <span className="text-sm">Like</span>
                  </button>

                  <button
                    onClick={() => setShowComments(!showComments)}
                    className="flex items-center space-x-1 p-2 hover:bg-blue-50 rounded-full transition-colors"
                    title="Comments"
                  >
                    <span>💬</span>
                    <span className="text-sm">Comments</span>
                  </button>

                  <button
                    onClick={goToNext}
                    className="p-2 hover:bg-blue-50 rounded-full transition-colors"
                    title="Next"
                  >
                    →
                  </button>
                </div>

                {/* Comments Section */}
                {showComments && (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <div className="space-y-3">
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Share your thoughts..."
                          className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                          maxLength={200}
                        />
                        <button
                          onClick={handleComment}
                          disabled={!newComment.trim()}
                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-600/90 transition-colors disabled:opacity-50"
                        >
                          Comment
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Progress Indicator */}
          <div className="text-center mt-6">
            <div className="text-sm text-slate-600">
              {currentIndex + 1} of {haikuList.length} haiku
            </div>
            <div className="flex justify-center space-x-1 mt-2">
              {Array.from({ length: Math.min(10, haikuList.length) }, (_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full ${
                    i === (currentIndex % 10) ? 'bg-blue-600' : 'bg-slate-100'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
