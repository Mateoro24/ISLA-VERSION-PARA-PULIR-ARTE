import React, { useState, useEffect } from 'react';

interface LoadingScreenProps {
  onLoadingComplete: () => void;
}

export default function LoadingScreen({ onLoadingComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [currentTip, setCurrentTip] = useState(0);

  const loadingTips = [
    "Preparando las sillas de playa Habbo...",
    "Colocando parasoles de verano...",
    "Inflando los flotadores de la piscina...",
    "Montando las sombrillas rayadas...",
    "Organizando los muebles de playa...",
    "Activando el modo verano Habbo..."
  ];

  useEffect(() => {
    const duration = 5000; // 5 seconds
    const interval = 50; // Update every 50ms
    const increment = 100 / (duration / interval);

    const timer = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + increment;
        if (newProgress >= 100) {
          clearInterval(timer);
          setTimeout(() => onLoadingComplete(), 200);
          return 100;
        }
        return newProgress;
      });
    }, interval);

    // Change tips every 800ms
    const tipTimer = setInterval(() => {
      setCurrentTip(prev => (prev + 1) % loadingTips.length);
    }, 800);

    return () => {
      clearInterval(timer);
      clearInterval(tipTimer);
    };
  }, [onLoadingComplete]);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        backgroundImage: `url('/assets/FONDO JUEGO.png')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated'
      }}
    >
      {/* Surfing animations */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Large surfer sticker - positioned strategically on the upper right area */}
        <div className="absolute top-16 right-16 animate-bounce" style={{ animationDelay: '0.5s', imageRendering: 'pixelated' }}>
          <img 
            src="/assets/STICKER SURFER.gif" 
            alt="Surfer" 
            style={{ 
              imageRendering: 'pixelated',
              filter: 'drop-shadow(4px 4px 8px rgba(0,0,0,0.3))'
            }} 
          />
        </div>
        
        {/* Small surfing animation positioned near center-left */}
        <div className="absolute top-1/3 left-16 animate-pulse" style={{ animationDelay: '1s', imageRendering: 'pixelated' }}>
          <img 
            src="/assets/surfista mini gif.gif" 
            alt="Mini Surfer" 
            style={{ 
              imageRendering: 'pixelated',
              filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.3))'
            }} 
          />
        </div>
      </div>

      {/* Main loading card with wooden background - no border */}
      <div 
        className="relative z-10 text-center max-w-md w-full mx-4"
        style={{
          backgroundImage: `url('/assets/FONDO DE LA PANTALLA.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          borderRadius: '0px',
          imageRendering: 'pixelated'
        }}
      >
        {/* Title area without background */}
        <div 
          style={{
            padding: '16px 8px 8px 8px',
            borderRadius: '0px'
          }}
        >
          <div className="flex justify-center">
            <img 
              src="/assets/titulo del juego.png"
              alt="LA ISLA - Título del juego"
              className="max-h-12 object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
        
        <div className="p-6">

          
          {/* Beach-themed progress bar */}
          <div className="relative mb-4">
            <div className="flex items-center gap-2">
              <div 
                className="flex-1 h-8 relative rounded-full overflow-hidden"
                style={{ 
                  background: 'linear-gradient(180deg, #8B4513 0%, #A0522D 50%, #8B4513 100%)',
                  border: '2px solid #654321',
                  imageRendering: 'pixelated',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3)'
                }}
              >
                <div 
                  className="h-full transition-all duration-300 ease-out rounded-full" 
                  style={{ 
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, #FFD700 0%, #FFA500 30%, #FF8C00 60%, #FF6347 100%)',
                    imageRendering: 'pixelated',
                    boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.4)',
                    border: progress > 0 ? '1px solid #FF6347' : 'none'
                  }}
                ></div>
              </div>
              {/* Mini surfer next to progress bar */}
              <img 
                src="/assets/surfista mini gif.gif" 
                alt="Loading Surfer" 
                style={{ 
                  imageRendering: 'pixelated'
                }} 
              />
            </div>
            <div className="text-amber-100 pixel-text font-bold text-sm mt-2 pixel-text pixel-scale-100" style={{ 
              textShadow: '2px 2px 0px #8B4513'
            }}>
              CARGANDO... {Math.round(progress)}%
            </div>
          </div>
          
          {/* Loading tip with Habbo font styling */}
          <div 
            className="text-white font-medium text-sm pixel-text pixel-scale-100"
            style={{ 
              textShadow: '1px 1px 0px #000000'
            }}
          >
            {loadingTips[currentTip]}
          </div>
          

        </div>
      </div>
    </div>
  );
}