import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Volume2, VolumeX, Music } from 'lucide-react';
import './index.css';

// --- Types ---
type Point = { x: number; y: number };

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2; // Decrease interval by this amount per food eaten
const MIN_SPEED = 50;

const TRACKS = [
  {
    id: 1,
    title: 'Neon Pulse (AI Gen)',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
  },
  {
    id: 2,
    title: 'Cybernetic Dreams (AI Gen)',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
  },
  {
    id: 3,
    title: 'Synthetic Grid (AI Gen)',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
  },
];

// --- Helper Functions ---
const getRandomFoodPosition = (snake: Point[]): Point => {
  let newFood: Point;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    // eslint-disable-next-line no-loop-func
    const isOnSnake = snake.some((segment) => segment.x === newFood.x && segment.y === newFood.y);
    if (!isOnSnake) break;
  }
  return newFood;
};

// --- Main Application ---
export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [dir, setDir] = useState<Point>({ x: 0, y: -1 });
  const [nextDir, setNextDir] = useState<Point>({ x: 0, y: -1 });
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);
  
  const gameLoopRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const speedRef = useRef(INITIAL_SPEED);

  // --- Music Player State ---
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);

  // --- Game Logic ---
  const resetGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setDir({ x: 0, y: -1 });
    setNextDir({ x: 0, y: -1 });
    setScore(0);
    setGameOver(false);
    speedRef.current = INITIAL_SPEED;
    setFood({ x: 5, y: 5 }); // initial fixed or random could be used
    setIsGameRunning(true);
  }, []);

  const startGame = () => {
    resetGame();
  };

  const updateGame = useCallback((time: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = time;
    const deltaTime = time - lastTimeRef.current;

    if (deltaTime >= speedRef.current) {
      lastTimeRef.current = time;

      if (gameOver || !isGameRunning) return;

      setSnake((prevSnake) => {
        const currentDir = nextDir;
        setDir(currentDir); // Lock in the direction for this turn

        const head = prevSnake[0];
        const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

        // Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          setIsGameRunning(false);
          return prevSnake;
        }

        // Self Collision
        if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setIsGameRunning(false);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => s + 10);
          setFood(getRandomFoodPosition(newSnake));
          speedRef.current = Math.max(MIN_SPEED, speedRef.current - SPEED_INCREMENT);
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    }

    gameLoopRef.current = requestAnimationFrame(updateGame);
  }, [gameOver, isGameRunning, nextDir, food]);

  useEffect(() => {
    if (isGameRunning) {
      gameLoopRef.current = requestAnimationFrame(updateGame);
    }
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [isGameRunning, updateGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault(); // Prevent scrolling
      }

      if (!isGameRunning && !gameOver && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
         setIsGameRunning(true);
      }

      setNextDir((prevNextDir) => {
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
            return dir.y !== 1 ? { x: 0, y: -1 } : prevNextDir;
          case 'ArrowDown':
          case 's':
            return dir.y !== -1 ? { x: 0, y: 1 } : prevNextDir;
          case 'ArrowLeft':
          case 'a':
            return dir.x !== 1 ? { x: -1, y: 0 } : prevNextDir;
          case 'ArrowRight':
          case 'd':
            return dir.x !== -1 ? { x: 1, y: 0 } : prevNextDir;
          default:
            return prevNextDir;
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dir, isGameRunning, gameOver]);


  // --- Music Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipForward = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const skipBack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current) {
      // When track index changes, play it if we were already playing
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
      }
    }
  }, [currentTrackIndex]);

  const handleAudioEnded = () => {
    skipForward();
  };

  return (
    <div className="w-full min-h-screen bg-black text-gray-100 flex flex-col overflow-hidden p-4 md:p-8 relative select-none font-sans screen-tear">
      <div className="static-noise"></div>
      <div className="scanlines"></div>
      
      {/* Container to separate from extreme background glitch */}
      <div className="relative z-10 flex flex-col h-full w-full max-w-7xl mx-auto border-4 border-[#f0f] p-4 shadow-[0_0_20px_#f0f,inset_0_0_20px_#0ff] bg-black/80">
      
        <header className="flex flex-col md:flex-row justify-between md:items-end mb-8 gap-4 border-b-4 border-[#0ff] pb-6 border-dashed">
          <div>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-[#0ff] uppercase glitch" data-text="SYNTH-SNAKE">
              SYNTH-SNAKE
            </h1>
            <p className="text-xl md:text-2xl uppercase tracking-widest text-[#f0f] mt-2 font-bold animate-pulse">
              &gt; SYSTEM_OVERRIDE: AUDIO_SYNC_ENGAGED
            </p>
          </div>
          <div className="flex gap-6 md:gap-12 text-left md:text-right">
            <div className="flex flex-col">
              <span className="text-lg uppercase tracking-widest text-[#0ff] font-bold mb-1">SCORE_REGISTER</span>
              <span className="text-5xl md:text-7xl font-mono tabular-nums text-white glitch" data-text={score.toString().padStart(5, '0')}>{score.toString().padStart(5, '0')}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-lg uppercase tracking-widest text-[#f0f] font-bold mb-1">PREV_MAX_ADDR</span>
              <span className="text-5xl md:text-7xl font-mono tabular-nums text-white/40">0x16A8</span>
            </div>
          </div>
        </header>

        <main className="flex-1 grid grid-cols-1 lg:grid-cols-[300px_1fr_300px] gap-8 items-stretch min-h-0">
          
          {/* Left aside: Library */}
          <aside className="border-4 border-[#0ff] bg-black p-4 flex flex-col hidden lg:flex shadow-[0_0_15px_#0ff]">
            <h2 className="text-3xl text-[#f0f] mb-6 font-bold uppercase underline decoration-dashed underline-offset-8">DATA_BANKS</h2>
            <div className="space-y-4 flex-1">
              {TRACKS.map((track, idx) => {
                 const isActive = idx === currentTrackIndex;
                 return isActive ? (
                   <div key={track.id} className="p-4 bg-[#0ff]/20 border-l-8 border-[#0ff]">
                     <p className="text-xl font-bold text-[#0ff] mb-1 animate-pulse">&gt;&gt; ACTIVE_STREAM</p>
                     <h3 className="text-2xl font-bold truncate text-white">{track.title}</h3>
                   </div>
                 ) : (
                   <div key={track.id} className="p-4 border-2 border-dashed border-[#f0f]/40 hover:border-[#f0f] hover:bg-[#f0f]/10 cursor-pointer" onClick={() => { setCurrentTrackIndex(idx); setIsPlaying(true); }}>
                     <p className="text-xl font-bold text-white/40 mb-1">WAITING...</p>
                     <h3 className="text-2xl font-bold truncate text-white/60">{track.title}</h3>
                   </div>
                 )
              })}
            </div>
            <div className="mt-auto">
              <div className="h-4 w-full bg-white/10 border-2 border-[#0ff]">
                <div className="h-full bg-[#0ff] shadow-[0_0_10px_#0ff]" style={{ width: `${audioRef.current ? (audioRef.current.currentTime / (audioRef.current.duration || 1)) * 100 : 0}%` }}></div>
              </div>
            </div>
          </aside>

          {/* Center: Game Container */}
          <section className="relative border-4 border-[#f0f] bg-black flex flex-col items-center justify-center p-2 min-h-[400px] shadow-[0_0_20px_#f0f,inset_0_0_20px_#0ff]">
            <div 
               className="grid gap-0 relative z-10 w-full max-w-[500px]" 
               style={{ 
                 gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                 aspectRatio: '1 / 1'
               }}
            >
               {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                  const x = i % GRID_SIZE;
                  const y = Math.floor(i / GRID_SIZE);
                  
                  const isHead = snake[0].x === x && snake[0].y === y;
                  const isBody = snake.some((seg, idx) => idx !== 0 && seg.x === x && seg.y === y);
                  const isFood = food.x === x && food.y === y;

                  let cellClasses = "w-full h-full";
                  
                  if (isHead) {
                    cellClasses += " bg-[#0ff] border-2 border-white shadow-[0_0_10px_#0ff] z-10 scale-110";
                  } else if (isBody) {
                    cellClasses += " bg-[#0ff] opacity-80 border-2 border-[#0ff]/50";
                  } else if (isFood) {
                    cellClasses += " bg-[#f0f] shadow-[0_0_15px_#f0f] animate-ping border-2 border-white scale-75";
                  } else {
                    cellClasses += " border border-white/5";
                  }

                  return <div key={i} className={cellClasses} />;
               })}
            </div>

            <div className="absolute bottom-2 right-2 z-10 font-mono text-right bg-black/80 px-2 border border-[#0ff]">
              <p className="text-xl text-[#0ff] uppercase font-bold">RES: 20x20 // LATENCY: {speedRef.current}ms</p>
            </div>

            {!isGameRunning && !gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 text-center z-20 border-[8px] border-double border-[#0ff]">
                <h2 className="text-5xl md:text-7xl font-bold text-[#f0f] mb-6 glitch" data-text="SYSTEM_IDLE">SYSTEM_IDLE</h2>
                <p className="text-[#0ff] mb-8 text-3xl max-w-[350px]">AWAITING_INPUT (W/A/S/D)</p>
                <button 
                  onClick={startGame}
                  className="px-10 py-5 bg-[#0ff] text-black border-4 border-white hover:bg-white hover:text-black hover:border-[#f0f] transition-colors font-bold uppercase text-4xl shadow-[10px_10px_0px_#f0f] active:shadow-[2px_2px_0px_#f0f] active:translate-y-2 active:translate-x-2"
                >
                  EXECUTE
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 z-20 border-[8px] border-dashed border-[#f0f]">
                <h2 className="text-6xl md:text-8xl font-black text-[#f0f] mb-6 uppercase tracking-widest glitch" data-text="GAME_OVER">
                  GAME_OVER
                </h2>
                <p className="text-[#0ff] mb-10 text-4xl">FINAL SCORE: {score.toString().padStart(5, '0')}</p>
                <button 
                  onClick={resetGame}
                  className="flex items-center justify-center gap-4 px-10 py-5 bg-[#f0f] text-black border-4 border-white hover:bg-white hover:text-black hover:border-[#0ff] transition-colors font-bold uppercase text-4xl shadow-[10px_10px_0px_#0ff] active:shadow-[2px_2px_0px_#0ff] active:translate-y-2 active:translate-x-2 w-[400px]"
                >
                  <RotateCcw className="w-8 h-8" />
                  RETRY
                </button>
              </div>
            )}
          </section>

          {/* Right aside: Playback / Visualizer */}
          <aside className="flex flex-col gap-8">
            <div className="border-4 border-[#0ff] bg-black p-6 shadow-[0_0_15px_#f0f]">
              <h2 className="text-3xl uppercase font-bold mb-6 text-[#f0f] underline decoration-dashed underline-offset-8">AUDIO_CTRL</h2>
              
              <div className="mb-8 hidden lg:block border-2 border-[#0ff] p-4 bg-[#0ff]/10">
                 <p className="text-xl text-[#0ff] mb-2 font-mono uppercase blink-[2s]">&gt; TARGET: STREAM_0{currentTrackIndex + 1}</p>
                 <p className="text-3xl font-bold truncate text-white">{TRACKS[currentTrackIndex].title}</p>
              </div>

              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <button onClick={skipBack} className="text-[#f0f] hover:text-white hover:bg-[#f0f]/20 border-2 border-transparent hover:border-[#f0f] p-2 transition-all">
                    <SkipBack className="w-10 h-10" />
                  </button>
                  <button 
                    onClick={togglePlay}
                    className="w-20 h-20 bg-[#0ff] flex items-center justify-center text-black border-4 border-white hover:bg-[#f0f] hover:border-white hover:text-white transition-all shadow-[5px_5px_0px_#f0f]"
                  >
                    {isPlaying ? <Pause className="w-10 h-10 fill-current" /> : <Play className="w-10 h-10 fill-current ml-2" />}
                  </button>
                  <button onClick={skipForward} className="text-[#0ff] hover:text-white hover:bg-[#0ff]/20 border-2 border-transparent hover:border-[#0ff] p-2 transition-all">
                     <SkipForward className="w-10 h-10" />
                  </button>
                </div>

                <div className="flex items-center gap-4 w-full mt-4 bg-black border-2 border-[#f0f] p-4">
                  <button onClick={() => setIsMuted(!isMuted)} className="text-[#0ff] hover:text-white">
                     {isMuted || volume === 0 ? <VolumeX className="w-8 h-8" /> : <Volume2 className="w-8 h-8" />}
                  </button>
                  
                  <div className="flex-1 h-6 bg-white/10 relative group border-2 border-white/20">
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.01" 
                      value={isMuted ? 0 : volume} 
                      onChange={(e) => {
                        setVolume(parseFloat(e.target.value));
                        if (isMuted) setIsMuted(false);
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className="h-full bg-[#f0f]" style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}></div>
                  </div>
                </div>
              </div>

              <audio 
                ref={audioRef}
                src={TRACKS[currentTrackIndex].url}
                onEnded={handleAudioEnded}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />
            </div>

            {/* Visualizer (Fake) */}
            <div className="border-4 border-[#f0f] bg-black p-6 flex-1 hidden lg:flex flex-col shadow-[0_0_15px_#0ff]">
              <h2 className="text-3xl uppercase font-bold mb-6 text-[#0ff] underline decoration-dashed underline-offset-8">WAVE_FORM</h2>
              <div className="flex items-end gap-2 flex-1 h-48 pt-10 border-b-4 border-[#0ff] pb-2">
                <div className={`w-full bg-[#0ff] transition-all duration-75 ${isPlaying ? 'h-[80%]' : 'h-[10%]'}`}></div>
                <div className={`w-full bg-[#f0f] transition-all duration-75 ${isPlaying ? 'h-[30%]' : 'h-[15%]'}`}></div>
                <div className={`w-full bg-[#0ff] transition-all duration-75 ${isPlaying ? 'h-[90%]' : 'h-[20%]'}`}></div>
                <div className={`w-full bg-white transition-all duration-75 shadow-[0_0_15px_#fff] ${isPlaying ? 'h-[100%]' : 'h-[25%]'}`}></div>
                <div className={`w-full bg-[#f0f] transition-all duration-75 ${isPlaying ? 'h-[50%]' : 'h-[20%]'}`}></div>
                <div className={`w-full bg-[#0ff] transition-all duration-75 ${isPlaying ? 'h-[70%]' : 'h-[15%]'}`}></div>
                <div className={`w-full bg-[#f0f] transition-all duration-75 ${isPlaying ? 'h-[40%]' : 'h-[10%]'}`}></div>
              </div>
            </div>
          </aside>

        </main>

        <footer className="mt-8 flex flex-col md:flex-row justify-between items-center text-2xl font-mono text-[#0ff] z-10 gap-2 overflow-hidden shrink-0 font-bold border-t-4 border-dashed border-[#f0f] pt-4">
          <div className="flex gap-4">
            <span className="bg-[#f0f] text-black px-2">CMD: [W/A/S/D]_MOVE</span>
          </div>
          <div className="animate-pulse">STATUS: ONLINE // UPLINK: STABLE</div>
        </footer>
      </div>
    </div>
  );
}
