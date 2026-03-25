import React from 'react';
import { motion } from 'framer-motion';

export const Watermark: React.FC = () => {
  // Deterministic pseudo-random number generator
  const getRandom = (index: number, seedOffset: number = 0) => {
    const x = Math.sin(index * 12.9898 + seedOffset) * 43758.5453;
    return x - Math.floor(x);
  };

  // Helper to generate a wavy circular path
  // Accepts explicit shape parameters to ensure parallelism within a group
  const generateWavyPath = (
    centerX: number, 
    centerY: number, 
    baseRadius: number, 
    frequency: number,
    amplitude: number,
    phase: number,
    freq2: number,
    amp2: number,
    freq3: number,
    amp3: number
  ) => {
    const points = [];
    const steps = 400; // Increased resolution for smoother wild curves
    
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      
      // Three wave components to break symmetry and create an organic "liquid" shape
      const wave1 = amplitude * Math.sin(frequency * angle + phase);
      const wave2 = amp2 * Math.sin(freq2 * angle + phase / 2); 
      const wave3 = amp3 * Math.sin(freq3 * angle - phase);
      
      const r = baseRadius + wave1 + wave2 + wave3;
      
      const x = centerX + r * Math.cos(angle);
      const y = centerY + r * Math.sin(angle);
      
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    return points.join(' ') + ' Z';
  };

  // Function to render a group of lines
  const renderGroup = (
    centerX: number,
    centerY: number,
    count: number,
    seedPrefix: number,
    startRadius: number,
    radiusStep: number,
    options: {
      ampMultiplier?: number;
      freqMultiplier?: number;
      complexity?: number;
      forcedFrequency?: number;
    } = {}
  ) => {
    const { ampMultiplier = 1, freqMultiplier = 1, complexity = 1, forcedFrequency } = options;

    const useForced = forcedFrequency !== undefined;

    // Determine base frequency
    const baseFreq = useForced 
      ? forcedFrequency 
      : (3 + Math.floor(getRandom(0, seedPrefix + 1) * 3));

    const frequency = baseFreq * freqMultiplier; 
    
    // Main amplitude
    const amplitude = (15 + getRandom(0, seedPrefix + 2) * 20) * ampMultiplier; 
    const phase = getRandom(0, seedPrefix + 3) * Math.PI * 2;
    
    // If forced frequency is used, we disable the secondary and tertiary wave components
    // to strictly adhere to the wave count (avoiding interference that looks like more waves).
    // Otherwise, we calculate them as before to add randomness.
    
    const freq2 = useForced ? 0 : (2 + Math.floor(getRandom(0, seedPrefix + 10) * 2)) * freqMultiplier;
    const amp2 = useForced ? 0 : (10 + getRandom(0, seedPrefix + 11) * 10) * ampMultiplier;
    
    const freq3 = useForced ? 0 : (5 + Math.floor(getRandom(0, seedPrefix + 20) * 4)) * freqMultiplier * complexity; 
    const amp3 = useForced ? 0 : (5 + getRandom(0, seedPrefix + 21) * 8) * ampMultiplier * complexity;

    return Array.from({ length: count }).map((_, i) => {
      // Linear spacing without random offset to keep them tight and parallel
      const baseRadius = startRadius + i * radiusStep;
      
      // Slight variation in stroke width for texture (Thinner: 0.5 - 1.5)
      const strokeWidth = 0.5 + getRandom(i, seedPrefix + 5) * 1.0;

      return (
        <motion.path
          key={`${seedPrefix}-${i}`}
          d={generateWavyPath(centerX, centerY, baseRadius, frequency, amplitude, phase, freq2, amp2, freq3, amp3)}
          stroke="url(#gold-gradient)"
          strokeWidth={strokeWidth}
          fill="none"
          initial={{ rotate: 0, scale: 0.95 }}
          animate={{ 
            rotate: 360,
            scale: [0.95, 1.05, 0.95], // Breathing
          }}
          transition={{
            rotate: {
              duration: 80 + i * 2, // Rotate slowly
              repeat: Infinity,
              ease: "linear" 
            },
            scale: {
              duration: 8,
              repeat: Infinity,
              ease: "easeInOut"
            }
          }}
        />
      );
    });
  };

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      <svg
        className="w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 800 800"
      >
        <defs>
          <linearGradient id="gold-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f5b700" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#f5b700" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#f5b700" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* First Watermark: Centralized in the viewbox (400, 400) */}
        {/* Adjusted: Forced to 5 waves. Secondary/Tertiary waves suppressed by logic above. */}
        {renderGroup(400, 400, 12, 100, 250, 10, { 
          ampMultiplier: 2.5, 
          freqMultiplier: 1.0, 
          complexity: 1.0, // Complexity doesn't matter much when forced, but resetting to 1.0 is cleaner
          forcedFrequency: 5 
        })}

        {/* Second Watermark: Shifted lower to occupy the right half (from -200 to 350) */}
        {renderGroup(1000, 200, 12, 300, 550, 15)}

      </svg>
    </div>
  );
};