/* The mission planner's entry (mission.html; its own build, vite.mission.config.ts). The console's type and colour, then the page. */
import '../styles/fonts.css';
import '../styles/tokens.css';
import '../styles/base.css';
import { mount } from 'svelte';
import Mission from './Mission.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('#app is missing from mission.html');

export default mount(Mission, { target });
