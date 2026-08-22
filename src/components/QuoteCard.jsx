'use client';
import React, { useState, useEffect } from 'react';
import { getRandomQuote } from '../quote';

const QuoteCard = ({ refreshInterval = 30000, darkMode = false }) => {
  const [currentQuote, setCurrentQuote] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const textPrimary = "text-slate-300";
  const textAccent = "text-cyan-400";

  const refreshQuote = () => {
    setIsLoading(true);
    const newQuote = getRandomQuote();
    setCurrentQuote(newQuote);
    setIsLoading(false);
  };

  useEffect(() => {
    refreshQuote();
  }, []);

  useEffect(() => {
    if (refreshInterval > 0) {
      const interval = setInterval(refreshQuote, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval]);

  if (isLoading || !currentQuote) {
    return (
      <div className="relative overflow-hidden rounded-2xl p-4 flex flex-col transition-all duration-500 h-full">
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-10 h-10 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin"></div>
            <div className="text-slate-500 text-sm font-medium animate-pulse">Discovering wisdom...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl flex flex-col transition-all duration-500 h-full group" style={{ padding: "10px" }}>
      {/* Header */}
      <div className="relative z-10">
        <div className="flex justify-center items-center">
          <div className="px-6 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/20">
            <div className={`text-md 2xl:text-2xl font-semibold tracking-wide ${textAccent} flex items-center space-x-2`} style={{ textShadow: '0 0 8px rgba(0,240,255,0.4)' }}>
              <span>Daily Wisdom</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quote content */}
      <div className="relative z-10 flex-1 flex flex-col justify-center overflow-hidden w-full">
        <blockquote className={`${textPrimary} text-sm sm:text-sm md:text-sm lg:text-sm xl:text-lg leading-relaxed overflow-hidden flex-1 flex items-center w-full font-light`}>
          <div className="w-full text-center relative">
            <div className="relative">
              <div className="px-8 leading-relaxed font-medium">
                <span className="break-words hyphens-auto">{currentQuote.text}</span>
              </div>
            </div>
          </div>
        </blockquote>

        {/* Author */}
        <footer className="relative z-10 w-full mb-8">
          <div className="flex justify-center">
            <div className="px-6 py-3 rounded-2xl bg-violet-500/10 border border-violet-500/20">
              <cite className={`${textAccent} text-md font-semibold not-italic flex items-center space-x-2 tracking-wide`}>
                <span>— {currentQuote.author}</span>
              </cite>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default QuoteCard;
