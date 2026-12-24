// Fixed, invented unit-test fixture for one known local one-step recipe.
// No captured user data, credentials, live endpoint, or general-purpose solver.
import type { VerifyRequest, InputMode } from '@craftcha/core';

export function unitTrace(id: string, renderedAt: number, mode: InputMode = 'touch'): VerifyRequest {
  const keyboard=mode==='keyboard';
  return {
    challengeId:id,inputMode:mode,viewport:{w:1024,h:800,dpr:1},
    actions:[
      {t:1021,op:'MOVE',from:'inv:0',to:'grid:4',qty:1},
      {t:1984,op:'CRAFT_TAKE',to:'inv:0',times:1}
    ],
    telemetry:{
      renderedAt,firstInteractMs:540,trustedRatio:1,
      slotHits:[
        {slot:'inv:0',rx:.31,ry:.44,t:540,source:keyboard?'keyboard':'pointer'},
        {slot:'grid:4',rx:.48,ry:.69,t:1020,source:keyboard?'keyboard':'pointer'},
        {slot:'output',rx:.59,ry:.32,t:1984,source:keyboard?'keyboard':'pointer'}
      ],
      pointerTrack:keyboard?[]:[[540,80,240,0],[75,0,0,2],[405,70,-50,0],[90,0,0,2],[874,60,10,0]]
    }
  };
}
export const unitId='chg_'+'0'.repeat(32);
