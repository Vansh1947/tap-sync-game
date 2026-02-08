import { useCallback, useRef, useEffect } from 'react';

export const useSound = () => {
    const audioContextRef = useRef(null);

    useEffect(() => {
        // Initialize AudioContext on first user interaction if needed
        // but browsers often block it until interaction.
        // We'll init it lazily in the play methods if null.
        return () => {
            audioContextRef.current?.close();
        };
    }, []);

    const getContext = () => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        return audioContextRef.current;
    };

    const playTone = (freq, type, duration, release = 0.1) => {
        const ctx = getContext();
        if (ctx.state === 'suspended') ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration + release);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + duration + release);
    };

    const playHit = useCallback(() => {
        // High pitch, happy sound (C6)
        playTone(1046.50, 'sine', 0.1);
        // Add a little harmonic
        setTimeout(() => playTone(523.25, 'triangle', 0.1), 50);
    }, []);

    const playFail = useCallback(() => {
        // Low pitch, dissonant
        playTone(150, 'sawtooth', 0.3, 0.5);
        playTone(100, 'square', 0.3, 0.5);
    }, []);

    const playStart = useCallback(() => {
        // Rising sequence
        playTone(440, 'sine', 0.1);
        setTimeout(() => playTone(554, 'sine', 0.1), 100);
        setTimeout(() => playTone(659, 'sine', 0.2), 200);
    }, []);

    const playLaugh = useCallback(() => {
        // Quick descending staccato (Mocking)
        [0, 100, 200].forEach((delay, i) => {
            setTimeout(() => playTone(400 - (i * 50), 'sawtooth', 0.05, 0.05), delay);
        });
    }, []);

    const playGlitch = useCallback(() => {
        // Random noise burst
        const ctx = getContext();
        if (ctx.state === 'suspended') ctx.resume();

        const bufferSize = ctx.sampleRate * 0.2; // 200ms
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

        noise.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
    }, []);

    const playRelief = useCallback(() => {
        // Angelic chord (C Major)
        playTone(523.25, 'sine', 1.0, 1.0); // C5
        playTone(659.25, 'sine', 1.0, 1.0); // E5
        playTone(783.99, 'sine', 1.0, 1.0); // G5
    }, []);

    return { playHit, playFail, playStart, playLaugh, playGlitch, playRelief };
};
