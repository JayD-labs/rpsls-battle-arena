let audio;
const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
export function suspendSound(){try{audio?.suspend().catch(()=>{});}catch{}}
export function unlockSound(){try{audio??=new Audio();audio.resume().catch(()=>{});}catch{}}
export function playSound(result,enabled) {
  if(!enabled||document.hidden||!Audio) return;
  try {
    audio??=new Audio();
    audio.resume().catch(()=>{});
    const notes=result===1?[392,523.25,659.25]:result===0?[330,392]:[294,220];
    notes.forEach((f,i)=>{
      const oscillator=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+i*.088;
      oscillator.type='triangle';oscillator.frequency.value=f;
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.10,t+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.19);
      oscillator.connect(gain);gain.connect(audio.destination);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};oscillator.start(t);oscillator.stop(t+.20);
    });
  }catch{}
}
