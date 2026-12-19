import type { Component } from 'vue';
import AnchorsSection from './AnchorsSection.vue';
import DataSection from './DataSection.vue';
import DisplaySection from './DisplaySection.vue';
import PracticeSection from './PracticeSection.vue';
import SoundSection from './SoundSection.vue';
import StartingPairSection from './StartingPairSection.vue';

/**
 * The Settings screen, top to bottom. A ticket adds a setting by creating `<Name>Section.vue` here
 * (built from `SettingsSection` and the `Setting*` row components) and listing it on its own line.
 */
export const SETTINGS_SECTIONS: { id: string; component: Component }[] = [
  { id: 'practice', component: PracticeSection },
  { id: 'starting-pair', component: StartingPairSection },
  { id: 'display', component: DisplaySection },
  { id: 'sound', component: SoundSection },
  { id: 'anchors', component: AnchorsSection },
  { id: 'data', component: DataSection },
];
