import { useEffect, useState } from 'react';

const Leaderboard = ({ newScore, playerName }) => {
    const [scores, setScores] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // 1. Submit the new score (fire and forget pattern for speed)
        if (newScore > 0) {
            fetch('http://localhost:8000/scores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ score: newScore, player_name: playerName || "Anonymous" }),
            }).catch(err => console.error("Failed to submit score:", err));
        }

        // 2. Fetch Leaderboard
        fetch('http://localhost:8000/leaderboard')
            .then(res => res.json())
            .then(data => {
                setScores(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch leaderboard:", err);
                setLoading(false);
            });
    }, [newScore]);

    if (loading) return <div className="text-white/50 animate-pulse">Loading Leaderboard...</div>;

    return (
        <div className="bg-black/40 p-6 rounded-xl border border-white/10 max-w-sm w-full backdrop-blur-md">
            <h2 className="text-xl font-bold text-cyan-400 mb-4 tracking-wider uppercase text-center border-b border-white/10 pb-2">Global Top 5</h2>

            <div className="space-y-2">
                {scores.length === 0 ? (
                    <div className="text-center text-white/30 italic py-4">No scores yet. Be the first!</div>
                ) : (
                    scores.map((s, i) => (
                        <div key={s.id || i} className={`flex justify - between items - center ${s.score === newScore ? 'bg-white/10 -mx-2 px-2 rounded' : ''} `}>
                            <div className="flex items-center gap-3">
                                <span className={`font - mono w - 6 text - right ${i < 3 ? 'text-yellow-400' : 'text-white/40'} `}>
                                    #{i + 1}
                                </span>
                                <span className="text-white/80 text-sm truncate max-w-[120px]">
                                    {s.player_name}
                                </span>
                            </div>
                            <span className="font-bold text-white font-mono">
                                {s.score}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Leaderboard;
