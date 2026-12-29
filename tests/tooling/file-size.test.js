import { fileSizeRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

fileSizeRules({ repo, dirs: ['src', 'art/models', 'tools', 'tests', 'measure'], more: ['index.html', 'vite.config.js'], width: 160 });
