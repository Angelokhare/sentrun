import React, { useEffect, useRef, useState } from "react";
import "./Game.css";
import sentientQuestions from "./data/sentientQuestions";

const BASE_COIN_SPEED = 5; // base speed for 1000px width
const JUMP_HEIGHT = 90;
const JUMP_FRAMES = 30;
const JUMP_WINDOW = 500;
const COIN_MIN_JUMP_DELAY = 400;
const COIN_WIDTH = 40;
const HYDRANT_WIDTH = 50;

type QuizAnswerState = {
  selectedOption: string | null;
  isCorrect: boolean | null;
};

export const Game: React.FC = () => {
  // Runner & game states
  const [runnerY, setRunnerY] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [coins, setCoins] = useState<{ id: number; x: number }[]>([]);
  const [hydrants, setHydrants] = useState<{ id: number; x: number }[]>([]);
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [coinsCollected, setCoinsCollected] = useState(0);

  // Trivia states
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<typeof sentientQuestions>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [answerState, setAnswerState] = useState<QuizAnswerState>({ selectedOption: null, isCorrect: null });
  const [, setCorrectAnswersCount] = useState(0);

  const coinIdRef = useRef(0);
  const hydrantIdRef = useRef(0);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const runnerRef = useRef<HTMLImageElement | null>(null);
  const lastJumpTimeRef = useRef<number | null>(null);

  // Audio refs
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const jumpSoundRef = useRef<HTMLAudioElement | null>(null);
  const coinSoundRef = useRef<HTMLAudioElement | null>(null);
  const gameOverSoundRef = useRef<HTMLAudioElement | null>(null);

// Disable scrolling while game is active
// useEffect(() => {
//     if (started) {
//       document.body.style.overflow = "hidden";
//     } else {
//       document.body.style.overflow = "auto";
//     }
//     return () => {
//       document.body.style.overflow = "auto";
//     };
//   }, [started]);

  

  // Initialize audio
  useEffect(() => {
    bgMusicRef.current = new Audio("/sounds/BackSound.mp3");
    bgMusicRef.current.loop = true;
    bgMusicRef.current.volume = 0.5;

    jumpSoundRef.current = new Audio("/sounds/jump.mp3");
    jumpSoundRef.current.volume = 0.7;

    coinSoundRef.current = new Audio("/sounds/coin.wav");
    coinSoundRef.current.volume = 0.9;

    gameOverSoundRef.current = new Audio("/sounds/gameover.wav");
    gameOverSoundRef.current.volume = 1;
  }, []);

  // Play/Pause music on game start/stop
  useEffect(() => {
    if (started && !gameOver) {
      bgMusicRef.current?.play().catch(() => {});
    } else {
      bgMusicRef.current?.pause();
      bgMusicRef.current!.currentTime = 0;
    }
  }, [started, gameOver]);

  // Spawn coins
  useEffect(() => {
    if (!started || gameOver) return;
    const interval = setInterval(() => {
      if (bgRef.current) {
        const containerWidth = bgRef.current.offsetWidth;
        setCoins((prev) => [...prev, { id: coinIdRef.current++, x: containerWidth - COIN_WIDTH }]);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [started, gameOver]);

  // Spawn hydrants
  useEffect(() => {
    if (!started || gameOver) return;
    const interval = setInterval(() => {
      if (bgRef.current) {
        const containerWidth = bgRef.current.offsetWidth;
        setHydrants((prev) => [...prev, { id: hydrantIdRef.current++, x: containerWidth - HYDRANT_WIDTH }]);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [started, gameOver]);

  // Move coins and hydrants
  useEffect(() => {
    if (!started || gameOver) return;
    const moveInterval = setInterval(() => {
      const containerWidth = bgRef.current?.offsetWidth || 1000;
      const scaledSpeed = (BASE_COIN_SPEED * containerWidth) / 1000;

      // Coins
      setCoins((prev) =>
        prev
          .map((coin) => ({ ...coin, x: coin.x - scaledSpeed }))
          .filter((coin) => {
            if (runnerRef.current && bgRef.current) {
              const runnerRect = runnerRef.current.getBoundingClientRect();
              const bgRect = bgRef.current.getBoundingClientRect();

              const coinRect = {
                left: bgRect.left + coin.x + 10,
                right: bgRect.left + coin.x + COIN_WIDTH,
                top: bgRect.bottom - 90,
                bottom: bgRect.bottom - 60,
              };

              const feetY = runnerRect.bottom;
              const horizontalOverlap =
                runnerRect.left < coinRect.right && runnerRect.right > coinRect.left;
              const verticalOverlap = feetY >= coinRect.bottom - 5;

              if (horizontalOverlap && verticalOverlap) {
                const now = Date.now();
                if (!lastJumpTimeRef.current || now - lastJumpTimeRef.current >= COIN_MIN_JUMP_DELAY) {
                  coinSoundRef.current?.play().catch(() => {});
                  setScore((s) => s + 100);
                  setCoinsCollected((c) => c + 1);
                  return false;
                }
              }
            }
            return coin.x + COIN_WIDTH > 0;
          })
      );

      // Hydrants
      setHydrants((prev) =>
        prev
          .map((hydrant) => ({ ...hydrant, x: hydrant.x - scaledSpeed }))
          .filter((hydrant) => {
            if (runnerRef.current && bgRef.current) {
              const runnerRect = runnerRef.current.getBoundingClientRect();
              const bgRect = bgRef.current.getBoundingClientRect();

              const hydrantX = bgRect.left + hydrant.x;
              const runnerX = runnerRect.left + runnerRect.width / 2;

              if (hydrantX <= runnerX && hydrantX > runnerX - scaledSpeed) {
                const now = Date.now();
                if (!lastJumpTimeRef.current || now - lastJumpTimeRef.current > JUMP_WINDOW) {
                  setGameOver(true);
                  gameOverSoundRef.current?.play().catch(() => {});
                  return false;
                }
              }
            }
            return hydrant.x + HYDRANT_WIDTH > 0;
          })
      );
    }, 16);
    return () => clearInterval(moveInterval);
  }, [started, gameOver]);

  // Score over time
  useEffect(() => {
    if (!started || gameOver) return;
    const interval = setInterval(() => setScore((s) => s + 1), 100);
    return () => clearInterval(interval);
  }, [started, gameOver]);

  // Jump logic
  useEffect(() => {
    if (!isJumping || !started || gameOver) return;
    let frame = 0;
    const jumpInterval = setInterval(() => {
      frame++;
      if (frame <= JUMP_FRAMES) setRunnerY((prev) => prev + JUMP_HEIGHT / JUMP_FRAMES);
      else if (frame <= JUMP_FRAMES * 2) setRunnerY((prev) => Math.max(0, prev - JUMP_HEIGHT / JUMP_FRAMES));
      else {
        setIsJumping(false);
        clearInterval(jumpInterval);
      }
    }, 16);
    return () => clearInterval(jumpInterval);
  }, [isJumping, started, gameOver]);

  const handleJump = () => {
    if (!started || gameOver) return;
    if (!isJumping) {
      jumpSoundRef.current?.play().catch(() => {});
      setIsJumping(true);
      lastJumpTimeRef.current = Date.now();
    }
  };

  useEffect(() => {
    if (!started || gameOver) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") handleJump();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [started, gameOver]);

  const restartGame = () => {
    setCoins([]);
    setHydrants([]);
    setRunnerY(0);
    setIsJumping(false);
    setGameOver(false);
    setStarted(true);
    setScore(0);
    setCoinsCollected(0);
    lastJumpTimeRef.current = null;
  };

  // Trivia logic
  const openQuiz = () => {
    const shuffled = [...sentientQuestions].sort(() => Math.random() - 0.5).slice(0, 3);
    setQuizQuestions(shuffled);
    setCurrentQuizIndex(0);
    setAnswerState({ selectedOption: null, isCorrect: null });
    setCorrectAnswersCount(0);
    setShowQuiz(true);
  };

  const handleQuizClose = () => {
    setShowQuiz(false);
    restartGame();
  };

  const currentQuestion = quizQuestions[currentQuizIndex];

  return (
    <div className="game">
      <div className="scoreboard">
        <div className="score">{score.toString().padStart(5, "0")}</div>
        <div className="coins-collected">Coins: {coinsCollected}</div>
      </div>

      <div className="title-container">
        <div className="game-title">
          <img src="/logo.png" alt="Logo" className="game-logo" />
          <span>Sentrun</span>
        </div>
      </div>

      <div
        className={`background-container ${!started || gameOver ? "blurred" : ""}`}
        ref={bgRef}
        onClick={handleJump}
      >
        <img src="/background.png" className="background" alt="Background" />
        <img
          ref={runnerRef}
          src="/runner.gif"
          className="runner"
          style={{ bottom: `${runnerY}px` }}
          alt="Runner"
        />
        {coins.map((coin) => (
          <img key={coin.id} src="/coin.png" className="coin" style={{ left: `${coin.x}px` }} alt="Coin" />
        ))}
        {hydrants.map((hydrant) => (
          <img key={hydrant.id} src="/hydrant.png" className="hydrant" style={{ left: `${hydrant.x}px` }} alt="Hydrant" />
        ))}
      </div>

      {!started && !gameOver && (
        <div className="start-overlay">
          <button className="start-button" onClick={() => setStarted(true)}>
            Start Game
          </button>
        </div>
      )}

      {/* Game Over Overlay */}
      {gameOver && !showQuiz && (
        <div className="start-overlay">
          <div className="fail-content">
          <img
  src="cancel.png"
  alt="Cancel"
  className="cancel-btn"
  onClick={() => {
    setShowQuiz(false);
    restartGame();
  }}
  style={{
    cursor: "pointer",
    width: 30,
    height: 30,
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 9999,        // <-- ensure it's on top
    pointerEvents: "auto", // <-- enable clicking
  }}
/>
            <h2>❌ Game Over!</h2>
            <p style={{ cursor: "pointer", textDecoration: "underline" }} onClick={openQuiz}>
              Click here to answer trivia & earn trials
            </p>
            <img className="fail-image" src="injury.png" alt="Fail" />
            <button className="reset-button" onClick={restartGame}>
              Try Again??
            </button>
          </div>
        </div>
      )}

      {/* Quiz Overlay */}
      {showQuiz && currentQuestion && (
        <div className="fail-popup">
          <div className="fail-content">
          <img
  src="cancel.png"
  alt="Cancel"
  className="cancel-btn"
  onClick={() => {
    setShowQuiz(false);
    restartGame();
  }}
  style={{
    cursor: "pointer",
    width: 30,
    height: 30,
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 9999,        // <-- ensure it's on top
    pointerEvents: "auto", // <-- enable clicking
  }}
/>
            <div>
              <strong>Question {currentQuizIndex + 1} / 3</strong>
            </div>
            <h3>{currentQuestion.question}</h3>
            {currentQuestion.options.map((opt, idx) => {
              const optionLetter = String.fromCharCode(65 + idx);
              const isSelected = answerState.selectedOption === optionLetter;
              const isCorrectAnswer = currentQuestion.answer === optionLetter;
              let bgColor = "transparent";
              if (answerState.selectedOption !== null) {
                if (isCorrectAnswer) bgColor = "#4CAF50";
                if (isSelected && !isCorrectAnswer) bgColor = "#f44336";
              }
              return (
                <button
                  key={optionLetter}
                  onClick={() => {
                    if (answerState.selectedOption) return;
                    const isCorrect = optionLetter === currentQuestion.answer;
                    setAnswerState({ selectedOption: optionLetter, isCorrect });
                    if (isCorrect) setCorrectAnswersCount((prev) => prev + 1);
                  }}
                  disabled={answerState.selectedOption !== null}
                  style={{
                    display: "block",
                    width: "100%",
                    marginBottom: 8,
                    padding: "10px",
                    backgroundColor: bgColor,
                    color: bgColor === "transparent" ? "black" : "white",
                    border: "1px solid #ccc",
                    borderRadius: 6,
                    cursor: answerState.selectedOption === null ? "pointer" : "default",
                    textAlign: "left",
                    transition: "0.3s ease",
                  }}
                >
                  <strong>{optionLetter}. </strong>
                  {opt}
                </button>
              );
            })}
            {answerState.selectedOption && currentQuizIndex < 2 && (
              <button
                className="reset-button"
                style={{ marginTop: 20 }}
                onClick={() => {
                  setCurrentQuizIndex((prev) => prev + 1);
                  setAnswerState({ selectedOption: null, isCorrect: null });
                }}
              >
                Next
              </button>
            )}
            {answerState.selectedOption && currentQuizIndex === 2 && (
              <button
                className="reset-button"
                style={{ marginTop: 20 }}
                onClick={handleQuizClose}
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}

      <footer className="footer">
        Innovated with 🤍 by{" "}
        <a href="https://x.com/snicholasxiv" target="_blank" rel="noopener noreferrer">
          @Bandz (✧ᴗ✧)
        </a>
      </footer>
    </div>
  );
};