/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  RotateCcw, 
  Hand as HandIcon, 
  Layers, 
  ChevronRight,
  Info,
  Heart,
  Diamond,
  Club,
  Spade
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Card, Suit, Rank, GameStatus, createDeck, shuffle, SUITS } from './types';

// --- Components ---

const SuitIcon = ({ suit, className = "w-6 h-6" }: { suit: Suit, className?: string }) => {
  switch (suit) {
    case 'hearts': return <Heart className={`${className} text-red-500 fill-red-500`} />;
    case 'diamonds': return <Diamond className={`${className} text-red-500 fill-red-500`} />;
    case 'clubs': return <Club className={`${className} text-slate-900 fill-slate-900`} />;
    case 'spades': return <Spade className={`${className} text-slate-900 fill-slate-900`} />;
  }
};

const PlayingCard = ({ 
  card, 
  isFaceUp = true, 
  onClick, 
  isPlayable = false,
  className = "",
  style = {}
}: { 
  card: Card, 
  isFaceUp?: boolean, 
  onClick?: () => void, 
  isPlayable?: boolean,
  className?: string,
  style?: React.CSSProperties,
  key?: React.Key
}) => {
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  
  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.5, opacity: 0, y: -50 }}
      whileHover={isPlayable ? { y: -10, scale: 1.05 } : {}}
      onClick={isPlayable ? onClick : undefined}
      style={style}
      className={`
        relative w-20 h-28 sm:w-24 sm:h-36 rounded-xl border-2 shadow-lg cursor-pointer select-none
        ${isFaceUp ? 'bg-white border-slate-200' : 'bg-indigo-700 border-indigo-400'}
        ${isPlayable ? 'ring-4 ring-yellow-400 ring-offset-2' : ''}
        ${className}
      `}
    >
      {isFaceUp ? (
        <div className={`p-2 h-full flex flex-col justify-between ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
          <div className="flex flex-col items-start leading-none">
            <span className="text-lg sm:text-xl font-bold">{card.rank}</span>
            <SuitIcon suit={card.suit} className="w-4 h-4" />
          </div>
          <div className="flex justify-center">
            <SuitIcon suit={card.suit} className="w-8 h-8 sm:w-10 sm:h-10 opacity-20" />
          </div>
          <div className="flex flex-col items-end leading-none rotate-180">
            <span className="text-lg sm:text-xl font-bold">{card.rank}</span>
            <SuitIcon suit={card.suit} className="w-4 h-4" />
          </div>
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center p-2">
          <div className="w-full h-full border-2 border-indigo-400/30 rounded-lg flex items-center justify-center">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center">
              <span className="text-white/20 font-bold text-2xl">T</span>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

const SuitPicker = ({ onSelect }: { onSelect: (suit: Suit) => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center">
        <h2 className="text-2xl font-bold mb-6 text-slate-800">选择一个花色</h2>
        <div className="grid grid-cols-2 gap-4">
          {SUITS.map(suit => (
            <button
              key={suit}
              onClick={() => onSelect(suit)}
              className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-slate-100 hover:border-indigo-500 hover:bg-indigo-50 transition-all group"
            >
              <SuitIcon suit={suit} className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform" />
              <span className="capitalize font-semibold text-slate-700">{suit === 'hearts' ? '红心' : suit === 'diamonds' ? '方块' : suit === 'clubs' ? '梅花' : '黑桃'}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [aiHand, setAiHand] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [currentSuit, setCurrentSuit] = useState<Suit | null>(null);
  const [gameStatus, setGameStatus] = useState<GameStatus>('start_screen');
  const [turn, setTurn] = useState<'player' | 'ai'>('player');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [message, setMessage] = useState("轮到你了！匹配花色或点数。");

  // Initialize Game
  const initGame = useCallback(() => {
    const newDeck = shuffle(createDeck());
    const pHand = newDeck.splice(0, 8);
    const aHand = newDeck.splice(0, 8);
    const firstDiscard = newDeck.pop()!;
    
    setDeck(newDeck);
    setPlayerHand(pHand);
    setAiHand(aHand);
    setDiscardPile([firstDiscard]);
    setCurrentSuit(firstDiscard.suit);
    setGameStatus('playing');
    setTurn('player');
    setMessage("匹配花色或点数！");
  }, []);

  const topDiscard = useMemo(() => discardPile[discardPile.length - 1], [discardPile]);

  const isValidMove = useCallback((card: Card) => {
    if (!topDiscard) return false;
    if (card.rank === '8') return true;
    return card.suit === currentSuit || card.rank === topDiscard.rank;
  }, [topDiscard, currentSuit]);

  const playCard = (card: Card, isPlayer: boolean) => {
    if (isPlayer) {
      setPlayerHand(prev => prev.filter(c => c.id !== card.id));
    } else {
      setAiHand(prev => prev.filter(c => c.id !== card.id));
    }

    setDiscardPile(prev => [...prev, card]);
    setCurrentSuit(card.suit);

    if (card.rank === '8') {
      if (isPlayer) {
        setGameStatus('choosing_suit');
      } else {
        // AI chooses a suit (most frequent in hand)
        const suitsInHand = aiHand.filter(c => c.id !== card.id).map(c => c.suit);
        const counts = SUITS.map(s => ({ suit: s, count: suitsInHand.filter(sh => sh === s).length }));
        const bestSuit = counts.sort((a, b) => b.count - a.count)[0].suit;
        setCurrentSuit(bestSuit);
        setMessage(`AI 打出了 8 并选择了 ${bestSuit === 'hearts' ? '红心' : bestSuit === 'diamonds' ? '方块' : bestSuit === 'clubs' ? '梅花' : '黑桃'}！`);
        checkWin(aiHand.length - 1, false);
        setTurn('player');
      }
    } else {
      checkWin(isPlayer ? playerHand.length - 1 : aiHand.length - 1, isPlayer);
      setTurn(isPlayer ? 'ai' : 'player');
      setMessage(isPlayer ? "AI 正在思考..." : "轮到你了！");
    }
  };

  const checkWin = (handCount: number, isPlayer: boolean) => {
    if (handCount === 0) {
      setGameStatus(isPlayer ? 'player_won' : 'ai_won');
      if (isPlayer) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }
  };

  const drawCard = (isPlayer: boolean) => {
    if (deck.length === 0) {
      setMessage("牌堆已空！跳过回合。");
      setTurn(isPlayer ? 'ai' : 'player');
      return;
    }

    const newDeck = [...deck];
    const card = newDeck.pop()!;
    setDeck(newDeck);

    if (isPlayer) {
      setPlayerHand(prev => [...prev, card]);
      if (!isValidMove(card)) {
        setTurn('ai');
        setMessage("没有摸到可出的牌。AI 的回合。");
      } else {
        setMessage("你摸到了一张可以出的牌！");
      }
    } else {
      setAiHand(prev => [...prev, card]);
      if (!isValidMove(card)) {
        setTurn('player');
        setMessage("AI 摸了一张牌但无法出牌。轮到你了。");
      }
    }
  };

  // AI Logic
  useEffect(() => {
    if (turn === 'ai' && gameStatus === 'playing') {
      setIsAiThinking(true);
      const timer = setTimeout(() => {
        const playableCards = aiHand.filter(isValidMove);
        
        if (playableCards.length > 0) {
          const nonEight = playableCards.find(c => c.rank !== '8');
          if (nonEight) {
            playCard(nonEight, false);
          } else {
            playCard(playableCards[0], false);
          }
        } else {
          drawCard(false);
        }
        setIsAiThinking(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [turn, aiHand, gameStatus, isValidMove]);

  const handleSuitSelect = (suit: Suit) => {
    setCurrentSuit(suit);
    setGameStatus('playing');
    setTurn('ai');
    const suitName = suit === 'hearts' ? '红心' : suit === 'diamonds' ? '方块' : suit === 'clubs' ? '梅花' : '黑桃';
    setMessage(`你选择了 ${suitName}。AI 的回合。`);
  };

  return (
    <div className="min-h-screen bg-emerald-900 text-white font-sans overflow-hidden flex flex-col">
      {/* Start Screen */}
      <AnimatePresence>
        {gameStatus === 'start_screen' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-emerald-950 p-6"
          >
            <div className="max-w-2xl w-full text-center">
              <motion.div
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-12"
              >
                <div className="w-24 h-24 bg-indigo-600 rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-2xl rotate-3">
                  <span className="text-5xl font-black">8</span>
                </div>
                <h1 className="text-5xl sm:text-7xl font-black tracking-tighter mb-4 italic">
                  CRAZY EIGHTS
                </h1>
                <p className="text-emerald-400 font-bold tracking-widest uppercase">Tina's Special Edition</p>
              </motion.div>

              <motion.div 
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="grid sm:grid-cols-3 gap-4 mb-12"
              >
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <div className="text-indigo-400 mb-2 flex justify-center"><Layers className="w-6 h-6" /></div>
                  <h3 className="font-bold mb-1">匹配出牌</h3>
                  <p className="text-xs text-white/60">打出与弃牌堆顶部花色或点数相同的牌。</p>
                </div>
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <div className="text-yellow-400 mb-2 flex justify-center"><RotateCcw className="w-6 h-6" /></div>
                  <h3 className="font-bold mb-1">万能 8 点</h3>
                  <p className="text-xs text-white/60">数字 8 是万能牌，可以随时打出并改变当前花色。</p>
                </div>
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <div className="text-emerald-400 mb-2 flex justify-center"><Trophy className="w-6 h-6" /></div>
                  <h3 className="font-bold mb-1">清空获胜</h3>
                  <p className="text-xs text-white/60">第一个出完手中所有牌的玩家获得胜利！</p>
                </div>
              </motion.div>

              <motion.button
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={initGame}
                className="px-12 py-5 bg-white text-emerald-950 rounded-full font-black text-2xl shadow-2xl hover:bg-indigo-50 transition-colors flex items-center justify-center gap-3 mx-auto"
              >
                开始游戏
                <ChevronRight className="w-6 h-6" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="p-4 flex justify-between items-center bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            <span className="font-bold text-xl">T</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight hidden sm:block">Tina's Crazy Eights</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full text-sm font-medium">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>牌堆: {deck.length}</span>
          </div>
          <button 
            onClick={initGame}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="重新开始"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Game Board */}
      <main className="flex-1 relative flex flex-col items-center justify-between p-4 sm:p-8">
        
        {/* AI Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-white/60 text-sm font-medium uppercase tracking-widest">
            <HandIcon className="w-4 h-4" />
            <span>AI 对手 ({aiHand.length})</span>
          </div>
          <div className="flex -space-x-12 sm:-space-x-16 overflow-visible h-32 sm:h-40 items-center justify-center">
            <AnimatePresence>
              {aiHand.map((card, idx) => (
                <PlayingCard 
                  key={card.id} 
                  card={card} 
                  isFaceUp={false} 
                  className="shadow-xl"
                />
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Center Area: Draw & Discard */}
        <div className="flex items-center gap-8 sm:gap-16 my-8">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <div 
              onClick={() => turn === 'player' && gameStatus === 'playing' && drawCard(true)}
              className={`
                relative w-20 h-28 sm:w-24 sm:h-36 rounded-xl border-2 border-indigo-400/50 bg-indigo-800 shadow-2xl cursor-pointer
                transition-transform hover:scale-105 active:scale-95
                ${turn === 'player' && gameStatus === 'playing' ? 'ring-4 ring-yellow-400 ring-offset-4 ring-offset-emerald-900' : 'opacity-80'}
              `}
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <Layers className="w-8 h-8 text-white/20" />
              </div>
              {/* Stack Effect */}
              <div className="absolute -top-1 -left-1 w-full h-full rounded-xl border-2 border-indigo-400/30 bg-indigo-800 -z-10"></div>
              <div className="absolute -top-2 -left-2 w-full h-full rounded-xl border-2 border-indigo-400/20 bg-indigo-800 -z-20"></div>
            </div>
            <span className="text-xs font-bold text-white/40 uppercase tracking-tighter">摸牌</span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative w-20 h-28 sm:w-24 sm:h-36">
              <AnimatePresence mode="popLayout">
                {discardPile.slice(-3).map((card, idx) => (
                  <PlayingCard 
                    key={card.id} 
                    card={card} 
                    className="absolute inset-0 shadow-2xl"
                    style={{ 
                      transform: `rotate(${(idx - 1) * 5}deg) translate(${idx * 2}px, ${idx * 2}px)`,
                      zIndex: idx 
                    }}
                  />
                ))}
              </AnimatePresence>
              {/* Current Suit Indicator */}
              {currentSuit && (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-4 -right-4 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center z-50 border-2 border-emerald-500"
                >
                  <SuitIcon suit={currentSuit} className="w-6 h-6" />
                </motion.div>
              )}
            </div>
            <span className="text-xs font-bold text-white/40 uppercase tracking-tighter">弃牌</span>
          </div>
        </div>

        {/* Player Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-4 w-full justify-center">
            <div className="h-px flex-1 bg-white/10"></div>
            <div className="bg-white/10 px-4 py-1 rounded-full flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${turn === 'player' ? 'bg-yellow-400 animate-pulse' : 'bg-white/20'}`}></div>
              <span className="text-xs font-bold uppercase tracking-widest">{message}</span>
            </div>
            <div className="h-px flex-1 bg-white/10"></div>
          </div>
          
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 max-w-4xl px-4">
            <AnimatePresence>
              {playerHand.map((card) => (
                <PlayingCard 
                  key={card.id} 
                  card={card} 
                  isPlayable={turn === 'player' && gameStatus === 'playing' && isValidMove(card)}
                  onClick={() => playCard(card, true)}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {gameStatus === 'choosing_suit' && (
          <SuitPicker onSelect={handleSuitSelect} />
        )}

        {(gameStatus === 'player_won' || gameStatus === 'ai_won') && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-10 max-w-sm w-full shadow-2xl text-center text-slate-900"
            >
              <div className={`w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center ${gameStatus === 'player_won' ? 'bg-yellow-100 text-yellow-600' : 'bg-slate-100 text-slate-600'}`}>
                <Trophy className="w-12 h-12" />
              </div>
              <h2 className="text-3xl font-black mb-2">
                {gameStatus === 'player_won' ? '大获全胜！' : '遗憾落败'}
              </h2>
              <p className="text-slate-500 mb-8">
                {gameStatus === 'player_won' 
                  ? '你清空了手牌，赢得了比赛！' 
                  : 'AI 技高一筹，下次再接再厉吧！'}
              </p>
              <button
                onClick={initGame}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                再玩一局
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer / Info */}
      <footer className="p-4 flex justify-center">
        <div className="flex items-center gap-6 text-white/40 text-xs font-medium uppercase tracking-tighter">
          <div className="flex items-center gap-1">
            <Info className="w-3 h-3" />
            <span>8 是万能牌</span>
          </div>
          <div className="flex items-center gap-1">
            <ChevronRight className="w-3 h-3" />
            <span>匹配花色或点数</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
