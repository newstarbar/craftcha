import { describe,expect,it } from 'vitest';
import { TelemetryCollector,decodePointerTrackForViz } from '../src/telemetry.js';
import { buildSpriteStyle } from '../src/renderer.js';
describe('accessibility evidence and safe presentation',()=>{
  it('preserves real button events after long pointer movement without accumulating more than the server limit',()=>{
    const c=new TelemetryCollector();c.reset(1000);c.recordPointer(0,5,12,true,'mouse',1200);
    for(let i=0;i<4400;i++)c.recordPointer(1,i%43,70,true,'mouse',1220+i*17);
    c.recordPointer(2,7,6,true,'mouse',78000);
    const src=c.snapshot().pointerTrack;expect(src.length).toBeLessThanOrEqual(4096);
    const track=decodePointerTrackForViz(src);
    expect(track[0]).toEqual({evt:0,t:200,x:5,y:12});expect(track.at(-1)).toEqual({evt:2,t:77000,x:7,y:6});
  });
  it('records a focused keyboard activation with no invented pointer movement and resets modality',()=>{
    const c=new TelemetryCollector();c.reset(4000);c.recordSlotHit('grid:4',.5,.5,true,4800,'keyboard');
    expect(c.getInputMode()).toBe('keyboard');expect(c.snapshot().slotHits[0]?.source).toBe('keyboard');expect(c.snapshot().pointerTrack).toEqual([]);
    c.reset();expect(c.getInputMode()).toBe('mouse');expect(c.snapshot().slotHits).toEqual([]);
  });
  it('renders expected PNG atlases and declines unsupported sprite sources',()=>{
    const atlas={image:'data:image/png;base64,AA==',tileSize:32,rects:{sprite:[0,0] as const}};
    expect(buildSpriteStyle(atlas,'sprite')).toContain('background-image:');
    expect(buildSpriteStyle({...atlas,image:'not a PNG atlas'},'sprite')).toBe('');
  });
});
