import {defaultSources} from '../../src/source-defaults.js';

/** Prevent tests from importing the developer's real ~/.workbuddy / ~/.cursor logs. */
export function isolateStoreSources(store) {
  store.setSetting(
    'sources',
    defaultSources().map(({id, path}) => ({id, path, enabled: false})),
  );
}