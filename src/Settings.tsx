import { useState } from 'react';
import { getSession, signOut, VERSION } from './api';
import { toggleFullscreen } from './nav';
import { setSounds, soundsOn } from './sound';

export function Settings() {
  const [sounds, set] = useState(soundsOn);
  const s = getSession()!;
  return (
    <main className="screen details settings">
      <h1>settings</h1>
      <div className="actions">
        <button
          className="btn"
          data-nav
          data-autofocus
          autoFocus
          onClick={() => {
            setSounds(!sounds);
            set(!sounds);
          }}
        >
          Menu Sounds <small>{sounds ? 'on' : 'off'}</small>
        </button>
        <button className="btn" data-nav onClick={toggleFullscreen}>
          Full Screen
        </button>
        <button className="btn" data-nav onClick={() => void signOut()}>
          Sign Out
        </button>
      </div>
      <p className="facts">
        Signed in to {s.serverName} as {s.userName}. Version {VERSION}.
      </p>
    </main>
  );
}
