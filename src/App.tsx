import React, { useState, useEffect, useCallback, useRef } from 'react';

// Simple game constants
const GRID_SIZE = 16;
const PLAYER_SIZE = 2;
const ENEMY_SIZE = 2;
const GAME_SPEED = 200;

interface Position {
  x: number;
  y: number;
}

interface Enemy extends Position {
  direction: 'up' | 'down' | 'left' | 'right';
}

export default function App() {
  const [isPowered, setIsPowered] = useState(false);
  const [playerPos, setPlayerPos] = useState<Position>({ x: 7, y: 7 });
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const enemySpawnRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize enemies
  const spawnEnemy = useCallback(() => {
    const directions: ('up' | 'down' | 'left' | 'right')[] = ['up', 'down', 'left', 'right'];
    const newEnemy: Enemy = {
      x: Math.random() > 0.5 ? 0 : GRID_SIZE - 1,
      y: Math.random() * (GRID_SIZE - 2) + 1,
      direction: directions[Math.floor(Math.random() * directions.length)],
    };
    setEnemies(prev => [...prev, newEnemy]);
  }, []);

  // Game loop
  useEffect(() => {
    if (!isPowered || !gameStarted || gameOver) {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      if (enemySpawnRef.current) clearInterval(enemySpawnRef.current);
      return;
    }

    // Spawn enemies periodically
    enemySpawnRef.current = setInterval(() => {
      if (enemies.length < 8) {
        spawnEnemy();
      }
    }, 2000);

    // Game loop
    gameLoopRef.current = setInterval(() => {
      setEnemies(prevEnemies => {
        const updatedEnemies = prevEnemies.map(enemy => {
          let newX = enemy.x;
          let newY = enemy.y;

          switch (enemy.direction) {
            case 'up':
              newY -= 1;
              if (newY < 1) enemy.direction = 'down';
              break;
            case 'down':
              newY += 1;
              if (newY > GRID_SIZE - 2) enemy.direction = 'up';
              break;
            case 'left':
              newX -= 1;
              if (newX < 1) enemy.direction = 'right';
              break;
            case 'right':
              newX += 1;
              if (newX > GRID_SIZE - 2) enemy.direction = 'left';
              break;
          }

          return { ...enemy, x: newX, y: newY };
        });

        // Check collision with player
        updatedEnemies.forEach(enemy => {
          if (
            Math.abs(enemy.x - playerPos.x) < PLAYER_SIZE &&
            Math.abs(enemy.y - playerPos.y) < PLAYER_SIZE
          ) {
            setGameOver(true);
          }
        });

        return updatedEnemies;
      });
    }, GAME_SPEED);

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      if (enemySpawnRef.current) clearInterval(enemySpawnRef.current);
    };
  }, [isPowered, gameStarted, gameOver, playerPos, enemies.length, spawnEnemy]);

  // Handle player movement
  const movePlayer = useCallback((dx: number, dy: number) => {
    if (!isPowered || !gameStarted || gameOver) return;
    
    setPlayerPos(prev => {
      const newX = Math.max(1, Math.min(GRID_SIZE - 2, prev.x + dx));
      const newY = Math.max(1, Math.min(GRID_SIZE - 2, prev.y + dy));
      return { x: newX, y: newY };
    });
  }, [isPowered, gameStarted, gameOver]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPowered) return;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          movePlayer(0, -1);
          break;
        case 'ArrowDown':
        case 's':
          movePlayer(0, 1);
          break;
        case 'ArrowLeft':
        case 'a':
          movePlayer(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
          movePlayer(1, 0);
          break;
        case 'Enter':
        case ' ':
          if (!gameStarted || gameOver) {
            setGameStarted(true);
            setGameOver(false);
            setScore(0);
            setEnemies([]);
            setPlayerPos({ x: 7, y: 7 });
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPowered, gameStarted, gameOver, movePlayer]);

  // Score tracking
  useEffect(() => {
    if (isPowered && gameStarted && !gameOver) {
      const interval = setInterval(() => {
        setScore(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isPowered, gameStarted, gameOver]);

  const togglePower = () => {
    setIsPowered(!isPowered);
    if (isPowered) {
      setGameStarted(false);
      setGameOver(false);
      setScore(0);
      setEnemies([]);
      setPlayerPos({ x: 7, y: 7 });
    }
  };

  const startGame = () => {
    if (isPowered && !gameStarted) {
      setGameStarted(true);
      setScore(0);
      setEnemies([]);
      setPlayerPos({ x: 7, y: 7 });
    }
  };

  const resetGame = () => {
    setGameOver(false);
    setScore(0);
    setEnemies([]);
    setPlayerPos({ x: 7, y: 7 });
    setGameStarted(true);
  };

  // Render the LCD screen
  const renderScreen = () => {
    if (!isPowered) {
      return (
        <div className="w-full h-full bg-gray-900 flex items-center justify-center">
          <div className="text-gray-700 text-xs font-mono">OFF</div>
        </div>
      );
    }

    if (!gameStarted) {
      return (
        <div className="w-full h-full bg-green-900 flex flex-col items-center justify-center p-2">
          <div className="text-green-400 font-mono text-xs text-center mb-4">
            <div className="mb-2">GAME BOY</div>
            <div className="text-green-500">DOT MATRIX</div>
          </div>
          <div className="text-green-400 font-mono text-xs text-center">
            <div>←→↑↓ to move</div>
            <div className="mt-2 text-green-500">PRESS START</div>
          </div>
        </div>
      );
    }

    if (gameOver) {
      return (
        <div className="w-full h-full bg-green-900 flex flex-col items-center justify-center p-2">
          <div className="text-red-400 font-mono text-xs text-center mb-2">GAME OVER</div>
          <div className="text-green-400 font-mono text-xs text-center mb-4">
            SCORE: {score}
          </div>
          <div className="text-green-500 font-mono text-xs">PRESS START</div>
        </div>
      );
    }

    // Render game grid
    const grid: React.ReactNode[] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      const row: React.ReactNode[] = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        const isPlayer = 
          x >= playerPos.x && x < playerPos.x + PLAYER_SIZE &&
          y >= playerPos.y && y < playerPos.y + PLAYER_SIZE;
        
        const isEnemy = enemies.some(enemy => 
          x >= enemy.x && x < enemy.x + ENEMY_SIZE &&
          y >= enemy.y && y < enemy.y + ENEMY_SIZE
        );

        if (isPlayer) {
          row.push(
            <div key={`${x}-${y}`} className="bg-green-400 w-full h-full" />
          );
        } else if (isEnemy) {
          row.push(
            <div key={`${x}-${y}`} className="bg-green-700 w-full h-full" />
          );
        } else {
          row.push(
            <div key={`${x}-${y}`} className="bg-green-900 w-full h-full" />
          );
        }
      }
      grid.push(
        <div key={y} className="flex">
          {row}
        </div>
      );
    }

    return (
      <div className="w-full h-full bg-green-900 p-1">
        <div className="flex justify-between text-green-400 font-mono text-xs mb-1 px-1">
          <span>SCORE: {score}</span>
          <span>ENEMIES: {enemies.length}</span>
        </div>
        <div className="grid gap-px bg-green-800 p-px" style={{ 
          gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` 
        }}>
          {grid.map((row: React.ReactNode, rowIndex: number) => (
            <div key={rowIndex} className="flex">
              {React.Children.map(row, (cell: React.ReactNode, cellIndex: number) => (
                <div key={cellIndex} className="w-3 h-3">
                  {cell}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-black p-4">
      <div className="relative">
        {/* Game Boy Body */}
        <div className="bg-gradient-to-b from-gray-300 to-gray-400 rounded-t-3xl rounded-b-2xl p-6 shadow-2xl" 
             style={{ 
               width: '340px',
               height: '520px',
               boxShadow: 'inset 2px 2px 8px rgba(255,255,255,0.3), inset -2px -2px 8px rgba(0,0,0,0.3), 0 20px 60px rgba(0,0,0,0.5)'
             }}>
          
          {/* Screen bezel */}
          <div className="bg-gray-700 rounded-t-xl rounded-b-lg p-4 mb-6 shadow-inner"
               style={{ boxShadow: 'inset 2px 2px 6px rgba(0,0,0,0.5)' }}>
            
            {/* Power LED */}
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-3 h-3 rounded-full transition-all duration-300 ${
                isPowered ? 'bg-red-500 shadow-lg shadow-red-500/50' : 'bg-red-900'
              }`} />
              <span className="text-gray-400 text-xs font-semibold">BATTERY</span>
            </div>

            {/* LCD Screen */}
            <div className="bg-gray-800 p-2 rounded"
                 style={{ boxShadow: 'inset 2px 2px 8px rgba(0,0,0,0.8)' }}>
              <div className="bg-green-800 p-1 rounded-sm">
                <div className="w-full h-48 overflow-hidden" style={{ aspectRatio: '1/1' }}>
                  {renderScreen()}
                </div>
              </div>
            </div>

            {/* Screen label */}
            <div className="text-center mt-2">
              <span className="text-gray-500 text-xs font-semibold tracking-wider">DOT MATRIX WITH STEREO SOUND</span>
            </div>
          </div>

          {/* Controls area */}
          <div className="flex justify-between items-start px-2">
            {/* D-Pad */}
            <div className="relative w-32 h-32">
              <div className="absolute inset-0 flex items-center justify-center">
                {/* Cross shape */}
                <div className="relative">
                  <div className="w-12 h-36 bg-gradient-to-b from-gray-800 to-gray-900 rounded absolute left-1/2 -translate-x-1/2 shadow-lg"
                       style={{ boxShadow: '2px 2px 4px rgba(0,0,0,0.5)' }} />
                  <div className="w-36 h-12 bg-gradient-to-b from-gray-800 to-gray-900 rounded absolute top-1/2 -translate-y-1/2 shadow-lg"
                       style={{ boxShadow: '2px 2px 4px rgba(0,0,0,0.5)' }} />
                  
                  {/* D-pad buttons */}
                  <button
                    onClick={() => movePlayer(0, -1)}
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 bg-gradient-to-b from-gray-700 to-gray-800 rounded-t cursor-pointer hover:from-gray-600 hover:to-gray-700 active:from-gray-800 active:to-gray-900 transition-all shadow-md"
                    style={{ boxShadow: '1px 1px 3px rgba(0,0,0,0.5)' }}
                    disabled={!isPowered}
                  />
                  <button
                    onClick={() => movePlayer(0, 1)}
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-12 bg-gradient-to-b from-gray-700 to-gray-800 rounded-b cursor-pointer hover:from-gray-600 hover:to-gray-700 active:from-gray-800 active:to-gray-900 transition-all shadow-md"
                    style={{ boxShadow: '1px 1px 3px rgba(0,0,0,0.5)' }}
                    disabled={!isPowered}
                  />
                  <button
                    onClick={() => movePlayer(-1, 0)}
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 bg-gradient-to-b from-gray-700 to-gray-800 rounded-l cursor-pointer hover:from-gray-600 hover:to-gray-700 active:from-gray-800 active:to-gray-900 transition-all shadow-md"
                    style={{ boxShadow: '1px 1px 3px rgba(0,0,0,0.5)' }}
                    disabled={!isPowered}
                  />
                  <button
                    onClick={() => movePlayer(1, 0)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 bg-gradient-to-b from-gray-700 to-gray-800 rounded-r cursor-pointer hover:from-gray-600 hover:to-gray-700 active:from-gray-800 active:to-gray-900 transition-all shadow-md"
                    style={{ boxShadow: '1px 1px 3px rgba(0,0,0,0.5)' }}
                    disabled={!isPowered}
                  />
                  
                  {/* Center cap */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-gradient-to-b from-gray-750 to-gray-850 rounded-full" />
                </div>
              </div>
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-gray-600 text-xs font-bold">
                SELECT
              </div>
            </div>

            {/* A/B Buttons */}
            <div className="flex flex-col items-end gap-4">
              <div className="relative">
                <button
                  onClick={startGame}
                  className="w-14 h-14 bg-gradient-to-b from-red-600 to-red-700 rounded-full cursor-pointer hover:from-red-500 hover:to-red-600 active:from-red-700 active:to-red-800 transition-all shadow-lg"
                  style={{ boxShadow: '3px 3px 6px rgba(0,0,0,0.4)' }}
                  disabled={!isPowered}
                />
                <span className="absolute -bottom-6 right-0 text-gray-600 text-xs font-bold">A</span>
              </div>
              <div className="relative">
                <button
                  onClick={resetGame}
                  className="w-14 h-14 bg-gradient-to-b from-red-600 to-red-700 rounded-full cursor-pointer hover:from-red-500 hover:to-red-600 active:from-red-700 active:to-red-800 transition-all shadow-lg"
                  style={{ boxShadow: '3px 3px 6px rgba(0,0,0,0.4)' }}
                  disabled={!isPowered}
                />
                <span className="absolute -bottom-6 left-0 text-gray-600 text-xs font-bold">B</span>
              </div>
            </div>
          </div>

          {/* Start/Select buttons */}
          <div className="flex justify-center gap-8 mt-8">
            <button
              onClick={() => {}}
              className="w-16 h-4 bg-gradient-to-b from-gray-600 to-gray-700 rounded-full transform rotate-12 cursor-pointer hover:from-gray-500 hover:to-gray-600 active:from-gray-700 active:to-gray-800 transition-all shadow-md"
              style={{ boxShadow: '1px 1px 3px rgba(0,0,0,0.4)' }}
              disabled={!isPowered}
            />
            <button
              onClick={startGame}
              className="w-16 h-4 bg-gradient-to-b from-gray-600 to-gray-700 rounded-full transform rotate-12 cursor-pointer hover:from-gray-500 hover:to-gray-600 active:from-gray-700 active:to-gray-800 transition-all shadow-md"
              style={{ boxShadow: '1px 1px 3px rgba(0,0,0,0.4)' }}
              disabled={!isPowered}
            />
          </div>
          <div className="flex justify-center gap-10 mt-2">
            <span className="text-gray-600 text-xs font-bold">SELECT</span>
            <span className="text-gray-600 text-xs font-bold">START</span>
          </div>

          {/* Speaker holes */}
          <div className="absolute bottom-8 right-6 flex gap-1">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="w-2 h-8 bg-gray-800 rounded-full" 
                   style={{ boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.5)' }} />
            ))}
          </div>

          {/* Nintendo logo */}
          <div className="absolute top-4 left-6">
            <span className="text-gray-600 text-xs font-bold tracking-wider">Nintendo</span>
          </div>
        </div>

        {/* Power switch */}
        <button
          onClick={togglePower}
          className={`absolute -right-12 top-20 w-8 h-24 rounded-lg cursor-pointer transition-all ${
            isPowered 
              ? 'bg-gradient-to-b from-green-500 to-green-700' 
              : 'bg-gradient-to-b from-gray-500 to-gray-700'
          }`}
          style={{ boxShadow: '2px 2px 8px rgba(0,0,0,0.5)' }}
        >
          <div className={`w-full h-1/2 rounded-t transition-all ${
            isPowered ? 'bg-green-400' : 'bg-gray-400'
          }`} />
        </button>
        <span className="absolute -right-10 top-44 text-gray-400 text-xs font-bold rotate-90">POWER</span>

        {/* Instructions */}
        <div className="absolute -left-64 top-1/2 -translate-y-1/2 w-56 bg-slate-800/80 backdrop-blur-sm rounded-lg p-4 text-white text-xs">
          <h3 className="font-bold mb-2 text-green-400">CONTROLS</h3>
          <div className="space-y-1 text-gray-300">
            <div>⬆️⬇️⬅️➡️ or WASD: Move</div>
            <div>ENTER/SPACE or A: Start Game</div>
            <div>B: Reset Game</div>
            <div>Toggle power switch to turn on</div>
          </div>
          <h3 className="font-bold mt-3 mb-2 text-green-400">GAME</h3>
          <div className="text-gray-300">
            Avoid the green enemies! Survive as long as possible to earn points.
          </div>
        </div>
      </div>
    </div>
  );
}
