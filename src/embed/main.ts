/* The embed page (embed.html, CHANGES-FROM-LEGACY.md, L102): one spacecraft on the globe or the flat map, for another page's <iframe>.
   A build of its own (vite.embed.config.ts, run after the console's and the mission planner's), so the console's entry and its chunks are
   what they were. It is the console's own stores, globe and map, and none of its bar, rail, transport or report. */
import './memory';                    // first: the stores below must find the embed's own storage, not the reader's
import './flight';                    // then how the model flies, from the address, into that storage
import '../styles/fonts.css';
import '../styles/tokens.css';
import '../styles/base.css';
import { mount } from 'svelte';
import Embed from './Embed.svelte';

const target = document.getElementById('embed');
if (!target) throw new Error('#embed is missing from embed.html');

export default mount(Embed, { target });
