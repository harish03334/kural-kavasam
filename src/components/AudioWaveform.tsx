/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface AudioWaveformProps {
  levels: number[];
  isListening: boolean;
  threatColor?: string;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  levels,
  isListening,
  threatColor = 'rgb(245, 158, 11)',
}) => {
  return (
    <div className="w-full flex items-center justify-center gap-1.5 h-14 px-4 py-2">
      {levels.map((level, idx) => {
        // Compute bar height between 8px and 52px
        const heightPx = isListening ? Math.max(8, Math.round(level * 52)) : 6;
        const opacity = isListening ? Math.max(0.4, level) : 0.25;

        return (
          <div
            key={idx}
            className="w-1.5 rounded-full transition-all duration-75 ease-out"
            style={{
              height: `${heightPx}px`,
              backgroundColor: isListening ? threatColor : 'rgb(100, 116, 139)',
              opacity,
              boxShadow: isListening && level > 0.4 ? `0 0 10px ${threatColor}` : 'none',
            }}
          />
        );
      })}
    </div>
  );
};
