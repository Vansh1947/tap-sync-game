import { useRef, useState, useCallback, useEffect } from 'react';
import { useGameLoop } from '../hooks/useGameLoop';
import { useSound } from '../hooks/useSound';

const TAUNTS = [
    "Again?", "Ouch.", "Slip up.", "Fatigue sets in.", "Predictable.", "Hesitation is defeat.", "Not quite.", "Too slow.", "Mediocre.", "Disappointing."
];

const PRAISE_LOW = [
    "Not bad.", "Okay.", "Adequate.", "Keep going.", "Steady.", "Acceptable."
];

const PRAISE_HIGH = [
    "Sharp.", "Clean.", "Flow state.", "Precise.", "Locked in.", "Unstoppable.", "Godlike.", "Ascended."
];

const GameCanvas = () => {
    const [gameState, setGameState] = useState('menu'); // menu, playing, gameover_taunt, gameover_ui
    const [playerName, setPlayerName] = useState(localStorage.getItem('playerName') || '');
    const [nameInput, setNameInput] = useState('');
    const [isNameSet, setIsNameSet] = useState(!!localStorage.getItem('playerName'));
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [isHit, setIsHit] = useState(false); // For pulse effect

    // Psychological State
    const [failStreak, setFailStreak] = useState(0);
    const [psychoMode, setPsychoMode] = useState(''); // 'judgment', 'intimidation', ''
    const [animTrigger, setAnimTrigger] = useState(''); // 'smirk', 'fake-assist'
    const [feedbackText, setFeedbackText] = useState(''); // Text overlay
    const [activeTaunt, setActiveTaunt] = useState(''); // Persist taunt for game over

    const playerRef = useRef(null);
    const positionRef = useRef(50);
    const directionRef = useRef(1);
    const speedRef = useRef(0.5); // base speed

    const { playHit, playFail, playStart, playLaugh, playGlitch, playRelief } = useSound();

    // Target Zone (centered, width 20%)
    const targetZone = { start: 40, end: 60 };

    const showFeedback = (text, duration = 1000) => {
        setFeedbackText(text);
        setTimeout(() => setFeedbackText(''), duration);
    };

    const handleNameSubmit = (e) => {
        e.preventDefault();
        if (nameInput.trim()) {
            const name = nameInput.trim().substring(0, 10); // Limit length
            setPlayerName(name);
            localStorage.setItem('playerName', name);
            setIsNameSet(true);
            playStart(); // Satisfying sound on entry
        }
    };

    const resetGame = () => {
        // If intimidation mode, don't play start sound? No, let's keep it creepy.
        if (failStreak < 10) playStart();

        setGameState('playing');
        setScore(0);
        positionRef.current = 50;
        directionRef.current = 1;
        speedRef.current = 0.5;
        setFeedbackText('');
        setActiveTaunt('');

        // Trigger Fake Assist if streak is 7
        if (failStreak === 7) {
            setAnimTrigger('fake-assist');
            setTimeout(() => setAnimTrigger(''), 1000);
        }
    };

    const checkCollision = useCallback(() => {
        const pos = positionRef.current;

        if (pos >= targetZone.start && pos <= targetZone.end) {
            // Success
            playHit();
            const newScore = score + 1;
            setScore(newScore);

            // SAFETY VALVE: Beat High Score -> Redemption
            if (newScore > highScore && highScore > 0 && failStreak > 0) {
                playRelief();
                setFailStreak(0);
                setPsychoMode('');
                showFeedback("REDEMPTION", 2000);
                // Maybe a visual flash of light?
            } else if (newScore % 10 === 0) {
                // Appreciation every 10 points
                // HARDER APPRECIATION:
                // < 50: Low tier
                // >= 50: High tier
                let msg;
                if (newScore < 50) {
                    msg = PRAISE_LOW[Math.floor(Math.random() * PRAISE_LOW.length)];
                } else {
                    msg = PRAISE_HIGH[Math.floor(Math.random() * PRAISE_HIGH.length)];
                }
                showFeedback(msg.toUpperCase());
            }

            // Speed Progression: Increase every 5 points
            if (newScore % 5 === 0) {
                // Increase speed slightly more significantly since it's less frequent
                speedRef.current = Math.min(speedRef.current * 1.1 + 0.05, 4.0);
            }

            // Trigger Pulse
            setIsHit(true);
            setTimeout(() => setIsHit(false), 200);

        } else {
            // Fail
            const newStreak = failStreak + 1;
            setFailStreak(newStreak);

            // GAME OVER SEQUENCE
            // 1. Pick Taunt
            const taunt = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
            setActiveTaunt(taunt);

            // 2. Show Taunt Screen (gameover_taunt)
            setGameState('gameover_taunt');

            // 3. Delay then UI (gameover_ui)
            // HIDE TAUNT when switching to UI
            setTimeout(() => {
                setGameState('gameover_ui');
            }, 1500);

            if (score > highScore) setHighScore(score);

            // Psychological Reactions
            if (newStreak === 3) {
                setPsychoMode('judgment');
            } else if (newStreak === 5) {
                playLaugh();
                setAnimTrigger('smirk');
                setTimeout(() => setAnimTrigger(''), 1000);
            } else if (newStreak === 10) {
                setPsychoMode('intimidation');
                playGlitch();
            } else {
                // Normal Fail
                playFail();
            }
        }
    }, [score, highScore, failStreak, playHit, playFail, playLaugh, playGlitch, playRelief]);

    const loop = useCallback((deltaTime) => {
        if (gameState !== 'playing') return;

        // Update position
        const move = directionRef.current * speedRef.current * (deltaTime / 16);
        positionRef.current += move;

        // Bounce logic
        if (positionRef.current >= 95 || positionRef.current <= 5) {
            directionRef.current *= -1;
        }

        // Apply to DOM
        if (playerRef.current) {
            playerRef.current.style.left = `${positionRef.current}%`;
        }
    }, [gameState]);

    useGameLoop(loop);

    const handleTap = (e) => {
        if (!isNameSet) return; // Don't start game if clicking randomly on name screen

        // Strictly block interaction during taunt phase
        if (gameState === 'gameover_taunt') return;

        if (gameState === 'menu' || gameState === 'gameover_ui') {
            resetGame();
        } else {
            checkCollision();
        }
    };

    // Keyboard support for desktop
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === 'Space') {
                if (gameState === 'gameover_taunt') return;

                if (gameState === 'menu' || gameState === 'gameover_ui') {
                    resetGame();
                } else {
                    checkCollision();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [gameState, checkCollision]);

    // Dynamic Styles
    const containerClass = `w-full h-screen bg-slate-900 flex flex-col items-center justify-center relative overflow-hidden select-none cursor-pointer touch-manipulation
    ${gameState.startsWith('gameover') ? 'animate-shake' : ''}
    ${psychoMode === 'judgment' ? 'judgment-mode' : ''}
    ${psychoMode === 'intimidation' ? 'intimidation-mode' : ''}`;

    return (
        <div className={containerClass} onClick={handleTap}>
            {/* Dynamic Feedback Text (In-game) */}
            {feedbackText && gameState === 'playing' && (
                <div className="absolute top-1/4 w-full text-center z-20 pointer-events-none">
                    <span className="text-cyan-400 font-bold text-2xl tracking-widest uppercase animate-pulse shadow-black drop-shadow-md">
                        {feedbackText}
                    </span>
                </div>
            )}

            {/* Score */}
            <div className={`absolute top-20 text-white/10 text-[10rem] font-bold pointer-events-none leading-none select-none transition-transform duration-100 ${isHit ? 'scale-110 text-white/20' : ''}`}>
                {score}
            </div>

            {/* Instructions / High Score */}
            <div className="absolute top-4 right-4 text-white/50 font-mono text-lg">
                Best: {highScore} <br />
                {failStreak > 0 && <span className="text-red-500/30 text-sm">Frustration: {failStreak}</span>}
            </div>

            {/* Game Track */}
            <div className={`relative w-full h-32 flex items-center bg-white/5 border-y border-white/10 ${animTrigger === 'smirk' ? 'animate-smirk' : ''}`}>

                {/* Target Zone */}
                <div
                    className={`absolute h-full border-x-2 box-border transition-colors duration-100
            ${isHit ? 'bg-green-500/40 border-green-400' : 'bg-green-500/20 border-green-500/50'}
            ${animTrigger === 'fake-assist' ? 'animate-fake-assist' : ''}`}
                    style={{
                        left: `${targetZone.start}%`,
                        width: `${targetZone.end - targetZone.start}%`
                    }}
                />

                {/* Player / Moving Object */}
                <div
                    ref={playerRef}
                    className={`absolute w-12 h-12 bg-cyan-400 rounded-full shadow-[0_0_30px_rgba(34,211,238,0.6)] transform -translate-x-1/2 will-change-transform ${isHit ? 'animate-pulse-success bg-white' : ''}`}
                    style={{ left: '50%' }}
                />
            </div>

            {/* UI Overlay */}
            {gameState !== 'playing' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-10 p-4 text-center overflow-y-auto">

                    {/* Game Over Taunt Phase - SHOWS TAUNT */}
                    {gameState === 'gameover_taunt' && (
                        <div className="flex flex-col items-center animate-pulse px-4 w-full">
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-red-800 mb-6 tracking-tighter drop-shadow-lg max-w-full break-words text-center">
                                GAME OVER
                            </h1>
                            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-widest uppercase drop-shadow-md max-w-full break-words text-center">
                                {activeTaunt}
                            </h2>
                        </div>
                    )}

                    {/* Game Over UI Phase / Menu - HIDES TAUNT, SHOWS UI */}
                    {(gameState === 'gameover_ui' || gameState === 'menu') && (
                        <>
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-4 tracking-tighter drop-shadow-lg px-4 max-w-full break-words text-center">
                                {gameState === 'menu' ? 'TAP SYNC' : 'GAME OVER'}
                            </h1>

                            {!isNameSet ? (
                                <div className="flex flex-col items-center gap-4 z-50 mt-4">
                                    <p className="text-white/70 font-mono text-sm">IDENTIFY YOURSELF</p>
                                    <form onSubmit={handleNameSubmit} className="flex flex-col gap-3">
                                        <input
                                            autoFocus
                                            type="text"
                                            value={nameInput}
                                            onChange={(e) => setNameInput(e.target.value)}
                                            placeholder="ENTER NAME"
                                            className="bg-black/50 border border-cyan-500/50 text-cyan-400 text-center text-xl font-bold py-2 px-4 rounded focus:outline-none focus:border-cyan-400 w-48 uppercase tracking-widest placeholder-white/20"
                                            maxLength={10}
                                        />
                                        <button
                                            type="submit"
                                            disabled={!nameInput.trim()}
                                            className="bg-cyan-600/20 border border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/20 py-2 px-6 rounded font-mono uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Confirm
                                        </button>
                                        <div className="text-white/20 text-xs">Max 10 chars</div>
                                    </form>
                                </div>
                            ) : (
                                <>
                                    {gameState === 'gameover_ui' && (
                                        <div className="mb-8 w-full flex flex-col items-center fade-in">
                                            <div className="text-white text-4xl font-bold mb-4 animate-bounce">
                                                Score: {score}
                                            </div>
                                        </div>
                                    )}

                                    <div className="px-8 py-4 bg-white/10 rounded-full border border-white/20 hover:bg-white/20 transition-all active:scale-95 animate-pulse cursor-pointer">
                                        <span className="text-white font-mono uppercase tracking-widest text-lg">
                                            {gameState === 'menu' ? 'Tap to Start' : 'Tap ANYWHERE to Restart'}
                                        </span>
                                    </div>

                                    <div className="mt-8 text-white/30 text-xs font-mono">
                                        Player: <span className="text-cyan-400">{playerName}</span> <br />
                                        (Tap name to change - Not Implemented yet, clear cache to reset)
                                    </div>

                                    <div className="mt-2 text-white/30 text-xs font-mono">
                                        Or Press SPACE
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default GameCanvas;
