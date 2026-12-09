import { registerPlugin } from '@capacitor/core';
import { isNativeAndroid } from './health';
import { stepsToday, type Snap } from './stepcalc';

type Plugin = {
  status(): Promise<{ available: boolean; granted: boolean }>;
  ask(): Promise<{ available: boolean; granted: boolean }>;
  start(): Promise<void>;
  history(): Promise<{ snaps: Snap[] }>;
};
const StepCounter = registerPlugin<Plugin>('StepCounter');

export type PhoneSteps = { steps: number; state: 'ok' | 'denied' | 'unavailable' };

// Counts steps with the phone's own sensor. No other app needed.
export async function phoneSteps(ask: boolean): Promise<PhoneSteps> {
  if (!isNativeAndroid()) return { steps: 0, state: 'unavailable' };
  try {
    let st = await StepCounter.status();
    if (!st.available) return { steps: 0, state: 'unavailable' };
    if (!st.granted && ask) st = await StepCounter.ask();
    if (!st.granted) return { steps: 0, state: 'denied' };
    await StepCounter.start();
    const { snaps } = await StepCounter.history();
    return { steps: stepsToday(snaps), state: 'ok' };
  } catch {
    return { steps: 0, state: 'unavailable' };
  }
}
