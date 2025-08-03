import { useState, useEffect } from "react";
import { useKeyboardControls } from "@react-three/drei";
import { useBridgeGame } from "../../lib/stores/useBridgeGame";
import { useAudio } from "../../lib/stores/useAudio";
import { Card, CardContent } from "./card";
import { Button } from "./button";

export default function DiceRoller() {
  const { rollDice, currentPlayer, gamePhase, isNPCTurn, npcAction, isOnlineGame, authenticatedUser, pendingDiceEffect, hasRolledThisTurn: globalHasRolledThisTurn } = useBridgeGame();
  const { playHit } = useAudio();
  const [isRolling, setIsRolling] = useState(false);
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [rollAnimation, setRollAnimation] = useState(0);
  const [autoRollTimer, setAutoRollTimer] = useState<number>(0);
  const [autoRollActive, setAutoRollActive] = useState(false);
  const [localHasRolledThisTurn, setLocalHasRolledThisTurn] = useState(false);
  
  // Use server state for online games BUT also check local state for immediate blocking
  const hasRolledThisTurn = isOnlineGame ? (globalHasRolledThisTurn || localHasRolledThisTurn) : localHasRolledThisTurn;

  // Keyboard controls
  const [subscribeKeys, getKeys] = useKeyboardControls();

  useEffect(() => {
    const unsubscribe = subscribeKeys(
      (state) => state.rollDice,
      (pressed) => {
        if (pressed && gamePhase === 'playing' && currentPlayer && !isRolling && !currentPlayer.isNPC && !isNPCTurn && !hasRolledThisTurn) {
          handleRollDice();
        }
      }
    );

    return unsubscribe;
  }, [gamePhase, currentPlayer, isRolling, isNPCTurn]);

  // Clear dice state when team selection is completed
  useEffect(() => {
    if (!pendingDiceEffect && diceValue !== null && !isRolling) {
      // Only clear dice after a longer delay to avoid conflicts
      const timer = setTimeout(() => {
        setDiceValue(null);
        setRollAnimation(0);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [pendingDiceEffect, diceValue, isRolling]);

  // Reset local hasRolledThisTurn when turn changes
  useEffect(() => {
    setLocalHasRolledThisTurn(false);
  }, [currentPlayer]);

  // Auto-roll timer for current player
  useEffect(() => {
    if (gamePhase === 'playing' && currentPlayer && !isRolling && !pendingDiceEffect && !isNPCTurn && !hasRolledThisTurn) {
      // Only start timer for human players in their turn
      const isMyTurn = !isOnlineGame || 
        (authenticatedUser && (
          currentPlayer.id === authenticatedUser.uniqueId || 
          currentPlayer.name === authenticatedUser.name ||
          (currentPlayer as any).serverId === authenticatedUser.uniqueId ||
          (currentPlayer as any).localId === authenticatedUser.uniqueId
        ));

      if (isMyTurn && !currentPlayer.isNPC) {
        setAutoRollActive(true);
        setAutoRollTimer(20);

        const countdown = setInterval(() => {
          setAutoRollTimer(prev => {
            if (prev <= 1) {
              clearInterval(countdown);
              setAutoRollActive(false);
              handleRollDice(); // Auto-roll when timer reaches 0
              return 0;
            }
            return prev - 1;
          });
        }, 1000);

        return () => {
          clearInterval(countdown);
          setAutoRollActive(false);
          setAutoRollTimer(0);
        };
      }
    } else {
      setAutoRollActive(false);
      setAutoRollTimer(0);
    }
  }, [gamePhase, currentPlayer, isRolling, pendingDiceEffect, isNPCTurn, isOnlineGame, authenticatedUser, hasRolledThisTurn]);

  const handleRollDice = async () => {
    console.log('🎲 ATTEMPTING TO ROLL DICE:', {
      playerName: currentPlayer?.name,
      isOnlineGame,
      hasRolledThisTurn,
      globalHasRolledThisTurn,
      localHasRolledThisTurn,
      isRolling,
      pendingDiceEffect: !!pendingDiceEffect,
      gamePhase,
      isNPCTurn
    });
    
    if (isRolling || gamePhase !== 'playing' || !currentPlayer || isNPCTurn || pendingDiceEffect || hasRolledThisTurn) {
      console.log('❌ Cannot roll - conditions not met');
      return;
    }
    
    // Clear auto-roll timer when manually rolling
    setAutoRollActive(false);
    setAutoRollTimer(0);
    
    // Only allow real players to roll dice manually
    if (currentPlayer.isNPC) return;
    
    // Mark that player has rolled this turn IMMEDIATELY to prevent multiple clicks
    // For offline games, use local state; for online games, use temporary local state until server confirms
    if (!isOnlineGame) {
      setLocalHasRolledThisTurn(true);
    } else {
      // Temporarily block in online games until server response
      setLocalHasRolledThisTurn(true);
    }

    // In online games, only allow the authenticated user to roll when it's their turn
    if (isOnlineGame && authenticatedUser) {
      const isMyTurn = currentPlayer.id === authenticatedUser.uniqueId || 
                      currentPlayer.name === authenticatedUser.name ||
                      (currentPlayer as any).serverId === authenticatedUser.uniqueId ||
                      (currentPlayer as any).localId === authenticatedUser.uniqueId;
      if (!isMyTurn) {
        console.log('Not your turn in online game', { 
          currentPlayerId: currentPlayer.id, 
          currentPlayerName: currentPlayer.name,
          currentPlayerServerId: (currentPlayer as any).serverId,
          currentPlayerLocalId: (currentPlayer as any).localId,
          authenticatedUserId: authenticatedUser.uniqueId,
          authenticatedUserName: authenticatedUser.name
        });
        return;
      }
    }

    setIsRolling(true);
    setDiceValue(null);
    
    // Play sound effect
    playHit();

    // Animate dice rolling
    let animationCount = 0;
    const rollInterval = setInterval(() => {
      setRollAnimation(Math.floor(Math.random() * 6) + 1);
      animationCount++;
      
      if (animationCount >= 15) {
        clearInterval(rollInterval);
        
        // Get final dice result
        const result = Math.floor(Math.random() * 6) + 1;
        setDiceValue(result);
        setRollAnimation(result);
        setIsRolling(false);
        
        // Show dice result for 3 seconds before applying effect (reduced from 8 seconds)
        setTimeout(() => {
          rollDice(result);
          // Reset after a delay to show next turn (unless waiting for team selection)
          setTimeout(() => {
            const state = useBridgeGame.getState();
            if (!state.pendingDiceEffect) {
              setDiceValue(null);
              setRollAnimation(0);
            }
          }, 2000);
        }, 3000);
      }
    }, 150);
  };

  const getDiceDisplay = (value: number, isAnimating: boolean = false) => {
    // Show animation gif while rolling
    if (isAnimating && isRolling) {
      return (
        <img 
          src="/assets/DADO ANIMACION LANZAMIENTO.gif" 
          alt="Dice Rolling" 
          style={{ 
            imageRendering: 'pixelated',
            filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5))'
          }} 
        />
      );
    }
    
    // Show specific dice result images
    if (value >= 1 && value <= 6) {
      return (
        <img 
          src={`/assets/DADO ${value}.png`} 
          alt={`Dice ${value}`} 
          style={{ 
            imageRendering: 'pixelated',
            filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5))'
          }} 
        />
      );
    }
    
    // Show closed dice when ready to roll
    return (
      <img 
        src="/assets/DADO CERRADO.png" 
        alt="Dice Closed" 
        style={{ 
          imageRendering: 'pixelated',
          filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5))'
        }} 
      />
    );
  };

  const getDiceEffect = (value: number) => {
    const effects = {
      1: "🎯 Añadir 1 tabla a tu equipo",
      2: "🔄 Robar 1 tabla de otro equipo (selecciona equipo)",
      3: "🤝 Añadir 1 tabla a tu equipo + 1 tabla a otro equipo (selecciona equipo)",
      4: "↔️ Intercambiar todas las tablas con otro equipo (selecciona equipo)",
      5: "❌ Perder 1 tabla de tu equipo",
      6: "🎁 Dar 1 tabla nueva a otro equipo (selecciona equipo)"
    };
    return effects[value as keyof typeof effects] || "";
  };

  if (gamePhase !== 'playing' || !currentPlayer) {
    return null;
  }

  // Check if it's the authenticated user's turn in online games
  const isMyTurn = isOnlineGame && authenticatedUser 
    ? currentPlayer.id === authenticatedUser.uniqueId || 
      currentPlayer.name === authenticatedUser.name ||
      (currentPlayer as any).serverId === authenticatedUser.uniqueId ||
      (currentPlayer as any).localId === authenticatedUser.uniqueId
    : !currentPlayer.isNPC; // In offline games, only show for non-NPC players

  // Show NPC turn information
  if (isNPCTurn && currentPlayer.isNPC) {
    return (
      <Card className="bg-black/90 border-4 border-purple-400 min-w-[300px]">
        <CardContent className="p-6 text-center">
          <div className="mb-4">
            <div className="text-purple-400 pixel-text font-bold text-lg mb-2">
              🤖 Turno del NPC 🤖
            </div>
            <div className="text-white text-sm mb-2">
              {npcAction}
            </div>
            <div className="text-purple-300 text-xs">
              {currentPlayer.name} ({currentPlayer.teamColor})
            </div>
          </div>
          
          <div className="mb-6">
            <div className="mb-2 flex justify-center">
              {npcAction.includes('preparando') && (
                <img 
                  src="/assets/DADO CERRADO.png" 
                  alt="NPC preparing" 
                  className="animate-pulse"
                  style={{ 
                    imageRendering: 'pixelated',
                    filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5)) hue-rotate(280deg)'
                  }} 
                />
              )}
              {npcAction.includes('lanzando') && (
                <img 
                  src="/assets/DADO ANIMACION LANZAMIENTO.gif" 
                  alt="NPC rolling" 
                  className="animate-bounce"
                  style={{ 
                    imageRendering: 'pixelated',
                    filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5)) hue-rotate(280deg)'
                  }} 
                />
              )}
              {npcAction.includes('obtuvo') && '✨'}
              {!npcAction.includes('preparando') && !npcAction.includes('lanzando') && !npcAction.includes('obtuvo') && '🤖'}
            </div>
          </div>

          <div className="w-full p-3 bg-purple-900/30 border border-purple-600 rounded text-purple-300 text-sm">
            {npcAction.includes('preparando') && 'Preparando lanzamiento...'}
            {npcAction.includes('lanzando') && 'Lanzando dado...'}
            {npcAction.includes('obtuvo') && 'Aplicando resultado...'}
            {!npcAction.includes('preparando') && !npcAction.includes('lanzando') && !npcAction.includes('obtuvo') && 'Procesando turno...'}
          </div>
        </CardContent>
      </Card>
    );
  }

  // If it's not the player's turn, show waiting message instead of dice roller
  if (!isMyTurn) {
    return (
      <Card className="bg-black/90 border-4 border-orange-400 min-w-[300px]">
        <CardContent className="p-6 text-center">
          <div className="mb-4">
            <div className="text-orange-400 pixel-text font-bold text-lg mb-2">
              ⏳ Esperando Turno ⏳
            </div>
            <div className="text-white text-sm">
              Es el turno de {currentPlayer.name}
            </div>
            <div className="text-orange-300 text-xs mt-1">
              ({currentPlayer.teamColor})
            </div>
          </div>
          
          <div className="mb-6">
            <div className="mb-2 flex justify-center animate-pulse">
              <img 
                src="/assets/DADO CERRADO.png" 
                alt="Waiting for turn" 
                style={{ 
                  imageRendering: 'pixelated',
                  filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5)) brightness(0.7)'
                }} 
              />
            </div>
          </div>

          <div className="w-full p-3 bg-orange-900/30 border border-orange-600 rounded text-orange-300 text-sm">
            Espera tu turno para lanzar el dado
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-black/90 border-4 border-cyan-400 min-w-[300px]">
      <CardContent className="p-6 text-center">
        <div className="mb-4">
          <div className="text-cyan-400 pixel-text font-bold text-lg mb-2">
            🎲 Lanzar el Dado 🎲
          </div>
          <div className="text-white text-sm">
            Tu turno
          </div>
          <div className="text-cyan-300 text-xs mt-1">
            ({currentPlayer.teamColor})
          </div>
          {/* Auto-roll countdown timer */}
          {autoRollActive && autoRollTimer > 0 && (
            <div className="text-red-400 text-sm pixel-text font-bold animate-pulse mt-2 bg-red-900/20 rounded p-2 border border-red-600">
              ⏰ Lanzamiento automático en: {autoRollTimer}s
            </div>
          )}
        </div>

        <div className="mb-6">
          <div 
            className={`mb-2 transition-all duration-100 flex justify-center ${
              isRolling ? 'animate-bounce' : ''
            }`}
          >
            {isRolling ? getDiceDisplay(rollAnimation, true) : 
             diceValue ? getDiceDisplay(diceValue, false) : 
             getDiceDisplay(0)}
          </div>
          
          {diceValue && !isRolling && (
            <div className="text-cyan-300 text-sm bg-cyan-900/30 rounded p-2 border border-cyan-600">
              {getDiceEffect(diceValue)}
            </div>
          )}
        </div>

        <Button
          onClick={handleRollDice}
          disabled={isRolling || hasRolledThisTurn}
          className={`w-full font-bold text-lg py-3 transition-all ${
            isRolling || hasRolledThisTurn
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
              : 'bg-cyan-600 hover:bg-cyan-500 text-black border-2 border-cyan-400'
          }`}
        >
          {isRolling ? 'Lanzando...' : hasRolledThisTurn ? 'YA LANZASTE ESTE TURNO' : 'LANZAR DADO (ESPACIO)'}
        </Button>

        {diceValue && !isRolling && (
          <div className="mt-3 text-cyan-400 text-sm animate-pulse">
            Aplicando efecto...
          </div>
        )}
      </CardContent>
    </Card>
  );
}
